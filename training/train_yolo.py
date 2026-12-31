#!/usr/bin/env python3
"""Fine-tune an Ultralytics nano detector for inhaler_body and canister_top.

Run this only on a labeled dataset that you have consent to use. The script:
  1. trains from a pretrained nano checkpoint at 640 px with early stopping,
  2. picks best.pt on validation data,
  3. evaluates that checkpoint once on the held-out test split,
  4. exports ONNX and writes measured numbers into the model manifest.

No number is written unless Ultralytics produced it for this run.

Example:
  python training/train_yolo.py \
    --data training/datasets/inhaler/data.yaml \
    --model yolo11n.pt --epochs 80 --imgsz 640 --batch 16 --patience 15
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

import yaml


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--data", required=True, help="Dataset YAML with train, val, and test splits")
    parser.add_argument("--model", default="yolo11n.pt", help="Pretrained Ultralytics nano checkpoint")
    parser.add_argument("--epochs", type=int, default=80)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=16)
    parser.add_argument("--patience", type=int, default=15, help="Early-stopping patience in epochs")
    parser.add_argument("--project", default="training/runs")
    parser.add_argument("--name", default="inhaler_yolo")
    parser.add_argument("--seed", type=int, default=0)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--test-split", default="test")
    parser.add_argument("--copy-to", default="public/models/inhaler-detector.onnx")
    parser.add_argument("--manifest-out", default="public/models/manifest.json")
    parser.add_argument("--model-version", default=None)
    return parser.parse_args()


def require_test_split(data_yaml: Path) -> None:
    """Refuse to run unless a separate test split exists in the dataset YAML."""
    data = yaml.safe_load(data_yaml.read_text())
    if "test" not in data or not data["test"]:
        raise SystemExit(
            "Dataset YAML has no 'test' split. Add a held-out test split before training. "
            "Ultralytics would otherwise fall back to validation data for testing."
        )


def class_names(names: object) -> list[str]:
    if isinstance(names, dict):
        return [str(names[key]) for key in sorted(names, key=lambda k: int(k))]
    if isinstance(names, (list, tuple)):
        return [str(item) for item in names]
    raise TypeError("Could not read class names from the trained model")


def main() -> int:
    args = parse_args()
    data_yaml = Path(args.data).resolve()
    if not data_yaml.is_file():
        raise SystemExit(f"Dataset YAML not found: {data_yaml}")
    require_test_split(data_yaml)

    try:
        from ultralytics import YOLO
    except ImportError as exc:  # pragma: no cover - depends on local environment
        raise SystemExit("Install training requirements first: pip install -r training/requirements.txt") from exc

    run_root = Path(args.project).resolve()
    run_name = args.name
    model = YOLO(args.model)
    model.train(
        data=str(data_yaml),
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        patience=args.patience,
        project=str(run_root),
        name=run_name,
        seed=args.seed,
        workers=args.workers,
        pretrained=True,
        val=True,
        plots=True,
    )

    save_dir = Path(model.trainer.save_dir)
    best_path = save_dir / "weights" / "best.pt"
    if not best_path.is_file():
        raise SystemExit(f"Training finished without best.pt at {best_path}")

    # Validation chooses the checkpoint. The test split is touched once, here.
    best = YOLO(str(best_path))
    test_metrics = best.val(
        data=str(data_yaml),
        split=args.test_split,
        imgsz=args.imgsz,
        project=str(run_root),
        name=f"{run_name}_test",
        plots=True,
    )
    box = test_metrics.box
    measured = {
        "precision": float(box.mp),
        "recall": float(box.mr),
        "map50": float(box.map50),
        "map50_95": float(box.map),
        "testSplit": args.test_split,
    }
    names = class_names(best.names)
    if names != ["inhaler_body", "canister_top"]:
        raise SystemExit(
            f"Expected class order ['inhaler_body', 'canister_top'], got {names}. "
            "Fix the dataset YAML or the detector manifest class mapping before exporting."
        )

    onnx_path = Path(
        best.export(
            format="onnx",
            imgsz=args.imgsz,
            opset=12,
            simplify=True,
            dynamic=False,
        )
    )
    if not onnx_path.is_file():
        raise SystemExit("ONNX export did not produce a file")

    copy_to = Path(args.copy_to).resolve()
    copy_to.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(onnx_path, copy_to)

    version = args.model_version or f"inhaler-{Path(args.model).stem}-{datetime.now(timezone.utc).strftime('%Y%m%d')}"
    manifest_path = Path(args.manifest_out).resolve()
    manifest = {}
    if manifest_path.is_file():
        manifest = json.loads(manifest_path.read_text())
    manifest.update(
        {
            "name": "inhaler-detector",
            "modelVersion": version,
            "status": "trained",
            "trainedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "modelFile": "/models/inhaler-detector.onnx",
            "inputSize": args.imgsz,
            "classes": names,
            "confidenceThreshold": manifest.get("confidenceThreshold", 0.35),
            "iouThreshold": manifest.get("iouThreshold", 0.45),
            "hasObjectness": False,
            "metrics": measured,
            "notes": (
                "Metrics were measured once on the held-out test split by training/train_yolo.py. "
                "ONNX latency and FPS are measured separately by training/evaluate_onnx.py."
            ),
        }
    )
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")

    print("\nTraining complete")
    print(f"  best checkpoint : {best_path}")
    print(f"  ONNX copied to  : {copy_to}")
    print(f"  manifest        : {manifest_path}")
    for key, value in measured.items():
        print(f"  {key}: {value}")
    print("  Next: run training/evaluate_onnx.py, then run the ablation and update docs/MODEL_CARD.md.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
