#!/usr/bin/env python3
"""Evaluate a saved checkpoint once on the held-out test split, export ONNX, and update the manifest.

Use this when fine-tuning is stopped early (for example when validation fitness
stops improving) and you want to ship the saved best checkpoint. It mirrors the
post-training steps of training/train_yolo.py: test once, export ONNX, copy it
to public/models/inhaler-detector.onnx, and write measured metrics and the
training record into the manifest. It does not train.

Confidence thresholds are cleared from the manifest because they were
calibrated for the previous weights. After this script, run
training/calibrate_thresholds.py --split val --apply-manifest, then
training/evaluate_domains.py and training/evaluate_onnx.py.

Example:
  python training/finalize_checkpoint.py \
    --weights training/runs/<run>/weights/best.pt \
    --data /path/to/dataset_final/data.yaml --imgsz 640 \
    --model-version inhaler-yolo11n-cdc-20270101 --run-name <run> \
    --epochs-completed 6 --total-epochs 12 \
    --starting-checkpoint training/runs/<previous-run>/weights/best.pt \
    --run-note "with hand-labeled CDC canister boxes"
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
from train_yolo import build_dataset_summary, class_names, count_images  # noqa: E402


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--weights", required=True, help="Saved best checkpoint from an interrupted run")
    parser.add_argument("--data", required=True, help="Dataset YAML with a held-out test split")
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--project", default="training/runs")
    parser.add_argument("--copy-to", default="public/models/inhaler-detector.onnx")
    parser.add_argument("--manifest-out", default="public/models/manifest.json")
    parser.add_argument("--model-version", required=True)
    parser.add_argument("--run-name", required=True)
    parser.add_argument("--epochs-completed", type=int, required=True)
    parser.add_argument("--total-epochs", type=int, required=True)
    parser.add_argument("--starting-checkpoint", required=True)
    parser.add_argument("--run-note", default="", help="Optional extra clause for the fine-tune run record")
    parser.add_argument("--test-split", default="test")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    weights = Path(args.weights).resolve()
    if not weights.is_file():
        raise SystemExit(f"Checkpoint not found: {weights}")
    data_yaml = Path(args.data).resolve()
    if not data_yaml.is_file():
        raise SystemExit(f"Dataset YAML not found: {data_yaml}")
    try:
        from ultralytics import YOLO
    except ImportError as exc:  # pragma: no cover - depends on local environment
        raise SystemExit("Install training requirements first: pip install -r training/requirements.txt") from exc

    run_root = Path(args.project).resolve()
    best = YOLO(str(weights))
    names = class_names(best.names)
    if names != ["inhaler_body", "canister_top"]:
        raise SystemExit(f"Expected class order ['inhaler_body', 'canister_top'], got {names}.")

    # Validation chose the checkpoint. The test split is touched once, here.
    test_metrics = best.val(
        data=str(data_yaml),
        split=args.test_split,
        imgsz=args.imgsz,
        project=str(run_root),
        name=f"{args.run_name}_test",
        plots=True,
    )
    box = test_metrics.box
    per_class = {}
    for index, name in enumerate(names):
        per_class[name] = {
            "precision": round(float(box.p[index]), 4),
            "recall": round(float(box.r[index]), 4),
            "map50": round(float(box.ap50[index]), 4),
            "map50_95": round(float(box.ap[index]), 4),
        }
    data_cfg = yaml.safe_load(data_yaml.read_text())
    dataset_root = Path(data_cfg.get("path", data_yaml.parent))
    if not dataset_root.is_absolute():
        dataset_root = (data_yaml.parent / dataset_root).resolve()
    measured = {
        "precision": round(float(box.mp), 4),
        "recall": round(float(box.mr), 4),
        "map50": round(float(box.map50), 4),
        "map50_95": round(float(box.map), 4),
        "testSplit": args.test_split,
        "testImages": count_images(dataset_root / "images", args.test_split),
        "perClass": per_class,
    }

    onnx_path = Path(
        best.export(format="onnx", imgsz=args.imgsz, opset=12, simplify=True, dynamic=False)
    )
    if not onnx_path.is_file():
        raise SystemExit("ONNX export did not produce a file")
    copy_to = Path(args.copy_to).resolve()
    copy_to.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(onnx_path, copy_to)
    model_sha256 = hashlib.sha256(copy_to.read_bytes()).hexdigest()

    manifest_path = Path(args.manifest_out).resolve()
    manifest = json.loads(manifest_path.read_text()) if manifest_path.is_file() else {}
    dataset = build_dataset_summary(dataset_root)
    previous_dataset = manifest.get("dataset")
    if isinstance(previous_dataset, dict) and previous_dataset.get("publicSources"):
        dataset["publicSources"] = previous_dataset["publicSources"]
    previous_training = manifest.get("training") if isinstance(manifest.get("training"), dict) else {}
    run_record = (
        f"{args.run_name}: {args.epochs_completed} of {args.total_epochs} planned epochs "
        f"on {dataset['trainImages']} images"
    )
    if args.run_note:
        run_record += f", {args.run_note.strip().rstrip('.')}"
    manifest.pop("classThresholds", None)
    manifest.pop("thresholdNote", None)
    manifest.update(
        {
            "name": "inhaler-detector",
            "modelVersion": args.model_version,
            "status": "trained",
            "trainedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "modelFile": "/models/inhaler-detector.onnx",
            "inputSize": args.imgsz,
            "classes": names,
            "confidenceThreshold": manifest.get("confidenceThreshold", 0.35),
            "iouThreshold": manifest.get("iouThreshold", 0.45),
            "hasObjectness": False,
            "modelSizeBytes": copy_to.stat().st_size,
            "metrics": measured,
            "modelSha256": model_sha256,
            "dataset": dataset,
            "notes": (
                "Metrics were measured once on the held-out test split. 5IPP test labels annotate only "
                "inhaler_body, so canister_top scores on those body-only images count unlabeled canisters as "
                "false positives and are not a fair canister measure. Use perDomain.cdc_girl_test (CDC girl "
                "video frames with canister labels) and perDomain.canister_labeled_test (Commons plus CDC "
                "canister-labelled test images) after training/evaluate_domains.py. ONNX latency is measured "
                "separately by training/evaluate_onnx.py."
            ),
            "training": {
                "startingCheckpoint": args.starting_checkpoint,
                "initialRun": previous_training.get("initialRun", "inhaler_yolo_public: 17 completed epochs on 986 images"),
                "fineTuneRuns": list(previous_training.get("fineTuneRuns", [])) + [run_record],
                "selection": "best validation fitness; test split evaluated once at export",
            },
        }
    )
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")

    print("\nCheckpoint finalized")
    print(f"  checkpoint      : {weights}")
    print(f"  ONNX copied to  : {copy_to}")
    print(f"  model SHA-256   : {model_sha256}")
    print(f"  manifest        : {manifest_path}")
    for key, value in measured.items():
        print(f"  {key}: {value}")
    print("  Next: run training/calibrate_thresholds.py --split val --apply-manifest, training/evaluate_domains.py, and training/evaluate_onnx.py; then update docs/MODEL_CARD.md.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
