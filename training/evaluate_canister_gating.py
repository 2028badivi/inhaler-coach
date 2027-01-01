#!/usr/bin/env python3
"""Measure held-out CDC canister detection and the effect of association gating.

This is a supplemental, frame-level check for one CDC video domain (default: the
21 held-out CDC girl test frames, prefix ``cdc_ci``). It counts every canister
prediction as a true or false positive at IoU 0.5, then repeats the count after
applying the same canister-to-body gating rules as
``canisterBelongsToBody`` in ``src/lib/vision/geometry.ts``. The standard
Ultralytics metrics in ``training/evaluate_domains.py`` remain the primary
numbers; use this script to see what the app-side gating removes and how many
frames have a matching canister box at a working threshold.

Example:
  python training/evaluate_canister_gating.py \\
    --weights training/runs/<run>/weights/best.pt \\
    --dataset /path/to/dataset_final --split test --prefix cdc_ci \\
    --body-thr 0.45 --out training/artifacts/cdc_canister_gating.json
"""
import argparse
import json
from pathlib import Path

import numpy as np
from ultralytics import YOLO


def iou_matrix(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    if len(a) == 0 or len(b) == 0:
        return np.zeros((len(a), len(b)), dtype=np.float32)
    x1 = np.maximum(a[:, None, 0], b[None, :, 0])
    y1 = np.maximum(a[:, None, 1], b[None, :, 1])
    x2 = np.minimum(a[:, None, 2], b[None, :, 2])
    y2 = np.minimum(a[:, None, 3], b[None, :, 3])
    inter = np.maximum(0, x2 - x1) * np.maximum(0, y2 - y1)
    aa = np.maximum(0, a[:, 2] - a[:, 0]) * np.maximum(0, a[:, 3] - a[:, 1])
    bb = np.maximum(0, b[:, 2] - b[:, 0]) * np.maximum(0, b[:, 3] - b[:, 1])
    union = aa[:, None] + bb[None, :] - inter
    return np.where(union > 0, inter / np.maximum(union, 1e-9), 0)


def gating(c: list[float], b: list[float] | None) -> bool:
    """Mirror of canisterBelongsToBody (normalized xywh boxes)."""
    if b is None:
        return False
    ba = b[2] * b[3]
    ca = c[2] * c[3]
    if ba <= 0 or ca <= 0 or ca > ba * 0.6:
        return False
    if c[3] > b[3] * 0.85 or c[2] > b[2] * 1.15:
        return False
    cx = c[0] + c[2] / 2
    cy = c[1] + c[3] / 2
    if b[0] - b[2] * 0.3 <= cx <= b[0] + b[2] * 1.3 and b[1] - b[3] * 0.35 <= cy <= b[1] + b[3] * 1.35:
        return True
    ix = max(0, min(c[0] + c[2], b[0] + b[2]) - max(c[0], b[0]))
    iy = max(0, min(c[1] + c[3], b[1] + b[3]) - max(c[1], b[1]))
    if ix * iy / max(ca, 1e-9) >= 0.2:
        return True
    inter = ix * iy
    return inter / max(ba + ca - inter, 1e-9) >= 0.03


def average_precision_50(preds: list[tuple[float, bool]], gt_count: int) -> float:
    if not preds:
        return 0.0
    preds = sorted(preds, key=lambda t: -t[0])
    tp = np.array([1 if p[1] else 0 for p in preds])
    fp = 1 - tp
    ctp = np.cumsum(tp)
    cfp = np.cumsum(fp)
    rec = ctp / max(gt_count, 1)
    prec = ctp / np.maximum(ctp + cfp, 1e-9)
    mrec = np.concatenate(([0.0], rec, [1.0]))
    mpre = np.concatenate(([0.0], prec, [0.0]))
    for i in range(len(mpre) - 2, -1, -1):
        mpre[i] = max(mpre[i], mpre[i + 1])
    idx = np.where(mrec[1:] != mrec[:-1])[0]
    return float(np.sum((mrec[idx + 1] - mrec[idx]) * mpre[idx + 1]))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--weights", required=True)
    ap.add_argument("--dataset", default="dataset_final", help="YOLO dataset root with images/ and labels/")
    ap.add_argument("--split", default="test")
    ap.add_argument("--prefix", default="cdc_ci", help="Filename prefix of the video frames to score")
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--body-thr", type=float, default=0.45, help="Body confidence needed to count a frame with body")
    ap.add_argument("--out", default=None)
    a = ap.parse_args()
    root = Path(a.dataset)
    model = YOLO(a.weights)
    images = sorted((root / "images" / a.split).glob(a.prefix + "_*.jpg"))
    if not images:
        raise SystemExit(f"No images matching {a.prefix}_*.jpg in {root / 'images' / a.split}")
    all_preds: list[tuple[float, bool]] = []
    gated_preds: list[tuple[float, bool]] = []
    gt_count = 0
    body_present = 0
    for ip in images:
        rows = [line.split() for line in (root / "labels" / a.split / (ip.stem + ".txt")).read_text().splitlines() if line.strip()]

        def xyxy(parts: list[str]) -> list[float]:
            cx, cy, w, h = map(float, parts[1:5])
            return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]

        gt_cans = [xyxy(r) for r in rows if r[0] == "1"]
        gt_count += len(gt_cans)
        result = model.predict(source=str(ip), imgsz=a.imgsz, conf=0.01, iou=0.45, verbose=False)[0]
        bodies: list[tuple[float, list[float]]] = []
        cans: list[tuple[float, list[float]]] = []
        if result.boxes is not None:
            height, width = result.orig_shape[:2]
            for box in result.boxes:
                label = result.names[int(box.cls.item())]
                score = float(box.conf.item())
                x1, y1, x2, y2 = [float(v) for v in box.xyxy[0].tolist()]
                nb = [x1 / width, y1 / height, (x2 - x1) / width, (y2 - y1) / height]
                if label == "inhaler_body":
                    bodies.append((score, nb))
                elif label == "canister_top":
                    cans.append((score, nb))
        bodies.sort(key=lambda t: -t[0])
        cans.sort(key=lambda t: -t[0])
        best_body = bodies[0] if bodies else None
        accepted_body = best_body[1] if (best_body is not None and best_body[0] >= a.body_thr) else None
        if accepted_body is not None:
            body_present += 1
        matched: set[int] = set()
        gt_arr = np.array(gt_cans, dtype=np.float32).reshape(-1, 4)
        for score, can in cans:
            arr = np.array([[can[0], can[1], can[0] + can[2], can[1] + can[3]]], dtype=np.float32)
            ious = iou_matrix(arr, gt_arr)[0]
            is_tp = False
            for gi in np.argsort(-ious):
                if gi not in matched and ious[gi] >= 0.5:
                    matched.add(int(gi))
                    is_tp = True
                    break
            all_preds.append((score, is_tp))
            if gating(can, accepted_body):
                gated_preds.append((score, is_tp))
    result_doc = {
        "weights": a.weights,
        "datasetSplit": f"{a.split}/{a.prefix}_*",
        "images": len(images),
        "gtCanisterBoxes": gt_count,
        "bodyThreshold": a.body_thr,
        "framesWithBodyAtThreshold": body_present,
        "canisterAP50": round(average_precision_50(all_preds, gt_count), 4),
        "gatedCanisterAP50": round(average_precision_50(gated_preds, gt_count), 4),
        "operatingPoints": {},
        "note": (
            "Supplemental frame-level check using a simple all-point AP50 at IoU 0.5. "
            "Primary mAP numbers come from training/evaluate_domains.py. Gating mirrors "
            "canisterBelongsToBody in src/lib/vision/geometry.ts and runs only when a body "
            "box meets --body-thr."
        ),
    }
    for thr in [0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50]:
        def stats(preds: list[tuple[float, bool]], t: float = thr) -> dict:
            sel = [p for p in preds if p[0] >= t]
            tp = sum(1 for p in sel if p[1])
            fp = len(sel) - tp
            fn = max(0, gt_count - tp)
            precision = tp / (tp + fp) if tp + fp else 0.0
            recall = tp / gt_count if gt_count else 0.0
            f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
            return {"TP": tp, "FP": fp, "FN": fn, "precision": round(precision, 3), "recall": round(recall, 3), "f1": round(f1, 3)}

        result_doc["operatingPoints"][str(thr)] = {"ungated": stats(all_preds), "gated": stats(gated_preds)}
    print(json.dumps(result_doc, indent=1))
    if a.out:
        out = Path(a.out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(result_doc, indent=2) + "\n")


if __name__ == "__main__":
    main()
