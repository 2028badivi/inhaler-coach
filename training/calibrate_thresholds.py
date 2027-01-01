#!/usr/bin/env python3
"""Pick per-class confidence thresholds on the validation split.

Ultralytics mAP is threshold-free. The browser worker uses one confidence
threshold per class, so this script scores predictions at a range of thresholds,
matches them to ground truth at IoU 0.5, and picks a robust F1 threshold for each
class. A single best-F1 pick can land on a one-sample spike, so the rule is:
keep thresholds within --f1-tolerance of the best validation F1, prefer the
highest recall in that group, then pick the median threshold of its best-F1
plateau. Tune on validation only; use a separate run with --split test to report
the held-out operating point without changing the manifest.

Example:
  python training/calibrate_thresholds.py \
    --weights training/runs/inhaler_yolo_public/weights/best.pt \
    --data /path/to/dataset_final/data.yaml --imgsz 640 \
    --manifest public/models/manifest.json --apply-manifest
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import yaml


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--weights", required=True)
    parser.add_argument("--data", required=True, help="Dataset YAML with a held-out validation split")
    parser.add_argument("--split", default="val")
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--iou", type=float, default=0.5, help="IoU needed for a true positive")
    parser.add_argument("--min-score", type=float, default=0.05)
    parser.add_argument("--step", type=float, default=0.05)
    parser.add_argument("--max-score", type=float, default=0.8)
    parser.add_argument(
        "--f1-tolerance",
        type=float,
        default=0.01,
        help="Validation F1 band treated as near-best when choosing a robust threshold",
    )
    parser.add_argument(
        "--fallback-threshold",
        type=float,
        default=0.3,
        help="Keep this threshold when a class has no true positive on the calibration split",
    )
    parser.add_argument("--out", default="training/artifacts/threshold_sweep.json")
    parser.add_argument("--manifest", default=None)
    parser.add_argument("--apply-manifest", action="store_true")
    return parser.parse_args()


def class_names(names: object) -> list[str]:
    if isinstance(names, dict):
        return [str(names[key]) for key in sorted(names, key=lambda k: int(k))]
    if isinstance(names, (list, tuple)):
        return [str(item) for item in names]
    raise TypeError("Could not read class names")


def iou_matrix(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    """a: [N,4], b: [M,4] in xyxy."""
    if len(a) == 0 or len(b) == 0:
        return np.zeros((len(a), len(b)), dtype=np.float32)
    x1 = np.maximum(a[:, None, 0], b[None, :, 0])
    y1 = np.maximum(a[:, None, 1], b[None, :, 1])
    x2 = np.minimum(a[:, None, 2], b[None, :, 2])
    y2 = np.minimum(a[:, None, 3], b[None, :, 3])
    inter = np.maximum(0, x2 - x1) * np.maximum(0, y2 - y1)
    area_a = np.maximum(0, a[:, 2] - a[:, 0]) * np.maximum(0, a[:, 3] - a[:, 1])
    area_b = np.maximum(0, b[:, 2] - b[:, 0]) * np.maximum(0, b[:, 3] - b[:, 1])
    union = area_a[:, None] + area_b[None, :] - inter
    return np.where(union > 0, inter / np.maximum(union, 1e-9), 0.0)


def image_paths(data: dict, split: str) -> list[Path]:
    root = Path(data.get("path", ".")).resolve()
    value = data[split]
    if isinstance(value, list):
        return [Path(v) if Path(v).is_absolute() else root / v for v in value]
    target = Path(value)
    if not target.is_absolute():
        target = root / target
    if target.is_file():
        return [Path(line.strip()) for line in target.read_text().splitlines() if line.strip()]
    return sorted(p for p in target.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".bmp"})


def label_path(image: Path) -> Path:
    parts = list(image.parts)
    for i in range(len(parts) - 1, -1, -1):
        if parts[i] == "images":
            parts[i] = "labels"
            return Path(*parts).with_suffix(".txt")
    return image.with_suffix(".txt")


def load_gt(path: Path) -> list[tuple[int, np.ndarray]]:
    rows = []
    if not path.is_file():
        return rows
    for line in path.read_text().splitlines():
        parts = line.split()
        if len(parts) < 5:
            continue
        cls = int(float(parts[0]))
        cx, cy, w, h = map(float, parts[1:5])
        rows.append((cls, np.array([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], dtype=np.float32)))
    return rows


def main() -> int:
    args = parse_args()
    weights = Path(args.weights)
    if not weights.is_file():
        raise SystemExit(f"Weights not found: {weights}")
    try:
        from ultralytics import YOLO
    except ImportError as exc:  # pragma: no cover
        raise SystemExit("Install training requirements first: pip install -r training/requirements.txt") from exc

    data_yaml = Path(args.data).resolve()
    data = yaml.safe_load(data_yaml.read_text())
    names = class_names(data["names"])
    images = image_paths(data, args.split)
    if not images:
        raise SystemExit(f"No images for split {args.split}")

    model = YOLO(str(weights))
    records: list[dict] = []  # {conf, cls, tp}
    gt_counts = {i: 0 for i in range(len(names))}
    for image_path in images:
        gt = load_gt(label_path(image_path))
        for cls, _ in gt:
            if cls in gt_counts:
                gt_counts[cls] += 1
        result = model.predict(
            source=str(image_path), imgsz=args.imgsz, conf=args.min_score, iou=0.45, verbose=False
        )[0]
        height, width = result.orig_shape[:2]
        if result.boxes is None or len(result.boxes) == 0:
            continue
        boxes = result.boxes.xyxy.cpu().numpy().astype(np.float32)
        boxes[:, [0, 2]] /= width
        boxes[:, [1, 3]] /= height
        scores = result.boxes.conf.cpu().numpy().astype(np.float32)
        classes = result.boxes.cls.cpu().numpy().astype(int)
        for cls in range(len(names)):
            # A body-only image does not annotate the canister. Do not count its
            # canister predictions as false positives; still count predictions on
            # empty hard-negative images as false positives for every class.
            image_has_cls = any(c == cls for c, _ in gt)
            if gt and not image_has_cls:
                continue
            pred_idx = np.where(classes == cls)[0]
            gt_boxes = np.stack([box for c, box in gt if c == cls], axis=0) if any(c == cls for c, _ in gt) else np.zeros((0, 4), dtype=np.float32)
            order = pred_idx[np.argsort(-scores[pred_idx])]
            matched_gt: set[int] = set()
            for pi in order:
                best_iou = 0.0
                best_gt = -1
                if len(gt_boxes):
                    ious = iou_matrix(boxes[pi : pi + 1], gt_boxes)[0]
                    for gi, value in enumerate(ious):
                        if gi not in matched_gt and value > best_iou:
                            best_iou = float(value)
                            best_gt = gi
                is_tp = best_gt >= 0 and best_iou >= args.iou
                if is_tp:
                    matched_gt.add(best_gt)
                records.append({"conf": float(scores[pi]), "cls": cls, "tp": is_tp})

    thresholds = np.round(np.arange(args.min_score, args.max_score + 1e-9, args.step), 2)
    sweep = []
    best: dict[str, float] = {}
    fallback: dict[str, float] = {}
    for cls in range(len(names)):
        cls_records = [r for r in records if r["cls"] == cls]
        gt_count = gt_counts[cls]
        rows = []
        for threshold in thresholds:
            subset = [r for r in cls_records if r["conf"] >= threshold]
            tp = sum(1 for r in subset if r["tp"])
            fp = len(subset) - tp
            fn = max(0, gt_count - tp)
            precision = tp / (tp + fp) if tp + fp > 0 else 0.0
            recall = tp / gt_count if gt_count > 0 else 0.0
            f1 = 2 * precision * recall / (precision + recall) if precision + recall > 0 else 0.0
            rows.append(
                {
                    "threshold": float(threshold),
                    "tp": tp,
                    "fp": fp,
                    "fn": fn,
                    "precision": round(precision, 4),
                    "recall": round(recall, 4),
                    "f1": round(f1, 4),
                }
            )
        # Robust pick: stay within the near-best F1 band, prefer higher recall,
        # then take the median of the tied best-F1 plateau so a one-sample spike
        # at the edge of the curve does not set the production threshold.
        chosen = None
        if rows:
            best_f1 = max(row["f1"] for row in rows)
            near = [row for row in rows if row["f1"] >= best_f1 - args.f1_tolerance - 1e-9]
            max_recall = max(row["recall"] for row in near)
            at_recall = [row for row in near if abs(row["recall"] - max_recall) < 1e-9]
            best_near_f1 = max(row["f1"] for row in at_recall)
            plateau = [row for row in at_recall if abs(row["f1"] - best_near_f1) < 1e-9]
            thresholds_in_plateau = sorted(row["threshold"] for row in plateau)
            midpoint = (thresholds_in_plateau[0] + thresholds_in_plateau[-1]) / 2
            chosen = min(plateau, key=lambda row: (abs(row["threshold"] - midpoint), -row["threshold"]))
        reliable = bool(chosen is not None and gt_count > 0 and chosen["tp"] > 0 and chosen["f1"] > 0)
        sweep.append(
            {
                "class": names[cls],
                "support": gt_count,
                "rows": rows,
                "chosen": chosen if reliable else None,
                "fallback": None if reliable else args.fallback_threshold,
            }
        )
        if reliable:
            best[names[cls]] = chosen["threshold"]
        else:
            fallback[names[cls]] = args.fallback_threshold
        print(f"\n{names[cls]} (support={gt_count})")
        for row in rows:
            if row["threshold"] in {0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5} or (reliable and row["threshold"] == chosen["threshold"]):
                print(
                    f"  conf={row['threshold']:.2f} P={row['precision']:.3f} R={row['recall']:.3f} "
                    f"F1={row['f1']:.3f} TP={row['tp']} FP={row['fp']} FN={row['fn']}"
                )
        if reliable:
            print(
                f"  chosen threshold: {chosen['threshold']:.2f} "
                f"(P={chosen['precision']:.3f} R={chosen['recall']:.3f} F1={chosen['f1']:.3f})"
            )
        else:
            print(f"  no true positive on this split; keeping fallback threshold {args.fallback_threshold:.2f}")

    report = {
        "weights": str(weights),
        "split": args.split,
        "imgsz": args.imgsz,
        "iou": args.iou,
        # Thresholds chosen by this validation-oriented rule. On a --split test
        # report run these are diagnostic only and are never applied.
        "chosenThresholds": {**best, **fallback},
        "fallbackThresholds": fallback,
        "appliedToManifest": bool(args.apply_manifest and args.manifest and args.split == "val"),
        "sweep": sweep,
    }
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2) + "\n")
    print(f"\nWrote {out}")
    if args.apply_manifest and args.manifest:
        if args.split != "val":
            raise SystemExit("Refusing to apply thresholds tuned on a non-validation split")
        # Replaces any thresholds cleared by a model export.
        manifest_path = Path(args.manifest)
        manifest = json.loads(manifest_path.read_text()) if manifest_path.is_file() else {}
        thresholds = {**best, **fallback}
        manifest["classThresholds"] = thresholds
        if thresholds:
            manifest["confidenceThreshold"] = round(sum(thresholds.values()) / len(thresholds), 2)
        note = (
            "Per-class confidence thresholds chosen on the validation split at IoU 0.5 "
            "(training/calibrate_thresholds.py): within 0.01 F1 of the best validation F1, "
            "prefer the highest-recall group, then take the median threshold of its best-F1 plateau."
        )
        if fallback:
            note += f" No true positive on validation for {', '.join(sorted(fallback))}; fallback threshold {args.fallback_threshold:.2f} kept."
        manifest["thresholdNote"] = note
        manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
        print(f"Applied thresholds to {manifest_path}: {thresholds} (fallback: {fallback})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
