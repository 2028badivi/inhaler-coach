#!/usr/bin/env python3
"""Measure held-out detector metrics per public-data domain and canister subset.

The combined dataset uses file-name prefixes for source domains:
  - YYYYMMDD-HHMMSS.jpg -> 5IPP tabletop frames (body labels only)
  - commons_*.jpg      -> Wikimedia Commons photos (curated body, some canister)
  - cdc_ci_*.jpg       -> CDC girl video frames (held-out test; body and canister labels)
  - cdc_cm_*.jpg       -> CDC boy video frames (train and val; body and canister labels where visible)
  - common_neg_*.jpg   -> hard negatives (train only)
  - synth_*.jpg        -> synthetic composites (train only)

5IPP frames do not annotate the canister; CDC girl frames and most Commons test
images do. This script reports body metrics for every domain and reports canister
metrics only when the domain labels include canister boxes; it never treats
unlabeled canisters as a fair canister score. Every number comes from Ultralytics
validation on this run.

Example:
  python training/evaluate_domains.py \
    --weights training/runs/inhaler_yolo_public/weights/best.pt \
    --dataset /path/to/dataset_final \
    --imgsz 640 --out training/artifacts/domain_metrics.json \
    --manifest public/models/manifest.json
"""
from __future__ import annotations

import argparse
import json
import re
import tempfile
from pathlib import Path

import yaml

IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--weights", required=True, help="Trained checkpoint, for example weights/best.pt")
    parser.add_argument("--dataset", required=True, help="Dataset folder with data.yaml, images/test, labels/test")
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=8)
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--project", default="training/runs")
    parser.add_argument("--name", default="domain_eval")
    parser.add_argument("--out", default="training/artifacts/domain_metrics.json")
    parser.add_argument("--manifest", default=None, help="Optional manifest.json to merge per-domain metrics into")
    parser.add_argument("--split", default="test")
    return parser.parse_args()


def class_names(names: object) -> list[str]:
    if isinstance(names, dict):
        return [str(names[key]) for key in sorted(names, key=lambda k: int(k))]
    if isinstance(names, (list, tuple)):
        return [str(item) for item in names]
    raise TypeError("Could not read class names from data.yaml")


def label_counts(label_path: Path) -> tuple[int, int]:
    body = canister = 0
    if not label_path.is_file():
        return 0, 0
    for line in label_path.read_text().splitlines():
        parts = line.split()
        if not parts:
            continue
        if parts[0] == "0":
            body += 1
        elif parts[0] == "1":
            canister += 1
    return body, canister


def domain_for(name: str) -> str:
    if name.startswith("commons_"):
        return "commons"
    if name.startswith("cdc_cm_"):
        return "cdc_boy"
    if name.startswith("cdc_ci_"):
        return "cdc_girl"
    if name.startswith("common_neg_"):
        return "commons_negative"
    if name.startswith("synth_"):
        return "synthetic"
    if re.match(r"^\d{8}-\d{6}", name):
        return "5ipp"
    return "other"


def compute_counts(images: list[Path], labels_dir: Path) -> dict:
    body = canister = 0
    for image in images:
        b, c = label_counts(labels_dir / f"{image.stem}.txt")
        body += b
        canister += c
    return {"images": len(images), "bodyBoxes": body, "canisterBoxes": canister}


def main() -> int:
    args = parse_args()
    weights = Path(args.weights)
    dataset = Path(args.dataset).resolve()
    if not weights.is_file():
        raise SystemExit(f"Weights not found: {weights}")
    data_yaml = dataset / "data.yaml"
    if not data_yaml.is_file():
        raise SystemExit(f"data.yaml not found in {dataset}")
    try:
        from ultralytics import YOLO
    except ImportError as exc:  # pragma: no cover
        raise SystemExit("Install training requirements first: pip install -r training/requirements.txt") from exc

    data = yaml.safe_load(data_yaml.read_text())
    names = class_names(data["names"])
    if names != ["inhaler_body", "canister_top"]:
        raise SystemExit(f"Expected ['inhaler_body', 'canister_top'], got {names}")

    images_dir = dataset / "images" / args.split
    labels_dir = dataset / "labels" / args.split
    images = sorted(p for p in images_dir.iterdir() if p.suffix.lower() in IMAGE_SUFFIXES)
    if not images:
        raise SystemExit(f"No images in {images_dir}")

    buckets: dict[str, list[Path]] = {
        "all_test": images,
        "5ipp_test": [p for p in images if domain_for(p.name) == "5ipp"],
        "commons_test": [p for p in images if domain_for(p.name) == "commons"],
        "cdc_girl_test": [p for p in images if domain_for(p.name) == "cdc_girl"],
        "canister_labeled_test": [
            p for p in images if label_counts(labels_dir / f"{p.stem}.txt")[1] > 0
        ],
    }
    buckets = {name: files for name, files in buckets.items() if files}

    model = YOLO(str(weights))
    report: dict = {
        "weights": str(weights),
        "split": args.split,
        "inputSize": args.imgsz,
        "domains": {},
    }
    with tempfile.TemporaryDirectory(prefix="inhaler_domains_") as tmp:
        tmp_dir = Path(tmp)
        for domain_name, files in buckets.items():
            list_path = tmp_dir / f"{domain_name}.txt"
            # Keep the dataset path (do not resolve symlinks) so Ultralytics can
            # derive labels/<split>/<stem>.txt from images/<split>/<stem>.jpg.
            list_path.write_text("\n".join(str(p) for p in files) + "\n")
            subset_yaml = tmp_dir / f"{domain_name}.yaml"
            subset_yaml.write_text(
                yaml.safe_dump(
                    {
                        "path": str(dataset),
                        "train": str(list_path),
                        "val": str(list_path),
                        "test": str(list_path),
                        "names": {i: name for i, name in enumerate(names)},
                    },
                    sort_keys=False,
                )
            )
            metrics = model.val(
                data=str(subset_yaml),
                split=args.split,
                imgsz=args.imgsz,
                batch=args.batch,
                workers=args.workers,
                project=str(Path(args.project).resolve()),
                name=f"{args.name}_{domain_name}",
                exist_ok=True,
                plots=False,
                save_json=False,
                verbose=False,
            )
            box = metrics.box
            counts = compute_counts(files, labels_dir)
            per_class: dict = {}
            for index, name in enumerate(names):
                # Ultralytics returns arrays only for classes present in the subset.
                if index < len(box.p):
                    per_class[name] = {
                        "precision": round(float(box.p[index]), 4),
                        "recall": round(float(box.r[index]), 4),
                        "map50": round(float(box.ap50[index]), 4),
                        "map50_95": round(float(box.ap[index]), 4),
                    }
                else:
                    per_class[name] = None
            entry: dict = {
                **counts,
                "precision": round(float(box.mp), 4),
                "recall": round(float(box.mr), 4),
                "map50": round(float(box.map50), 4),
                "map50_95": round(float(box.map), 4),
                "perClass": per_class,
            }
            entry["body"] = per_class.get("inhaler_body")
            entry["canister"] = per_class.get("canister_top") if counts["canisterBoxes"] > 0 else None
            if counts["canisterBoxes"] == 0:
                entry["canisterNote"] = "No canister boxes in this domain; canister scores are not valid here."
            report["domains"][domain_name] = entry
            print(f"{domain_name}: {json.dumps(entry)}", flush=True)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2) + "\n")
    print(f"Wrote {out}")

    if args.manifest:
        manifest_path = Path(args.manifest)
        manifest = json.loads(manifest_path.read_text()) if manifest_path.is_file() else {}
        manifest.setdefault("metrics", {})["perDomain"] = report["domains"]
        manifest["metrics"]["perDomainNote"] = (
            "Measured by training/evaluate_domains.py on the held-out test split. "
            "5IPP test labels annotate only inhaler_body, so canister metrics are meaningful "
            "only where test labels include canister boxes: cdc_girl_test and canister_labeled_test "
            "(Commons plus CDC canister-labelled test images)."
        )
        manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
        print(f"Merged per-domain metrics into {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
