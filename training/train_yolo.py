#!/usr/bin/env python3
"""Fine-tune an Ultralytics nano detector for inhaler_body and canister_top.

Run this only on a labeled dataset that you have consent to use. The script:
  1. trains from a pretrained nano checkpoint at 640 px with early stopping,
  2. picks best.pt on validation data,
  3. evaluates that checkpoint once on the held-out test split,
  4. exports ONNX and writes measured numbers into the model manifest.

No number is written unless Ultralytics produced it for this run.

Optional canister ignore list: if the dataset folder has a
`canister_ignore.txt` file (one image filename per line), canister
classification loss is masked for those training images. Use it for
body-positive images that have no canister annotation (for example 5IPP,
which labels only the whole device) so missing labels do not train the
canister class as a negative. Keep mosaic off when this option is active
because a mosaic has only one source filename.

Example:
  python training/train_yolo.py \
    --data training/datasets/inhaler/data.yaml \
    --model yolo11n.pt --epochs 80 --imgsz 640 --batch 16 --patience 15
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
    parser.add_argument("--canister-ignore-list",
        default=None,
        help="Text file of training image filenames where canister loss is ignored (default: <data dir>/canister_ignore.txt)",
    )
    parser.add_argument("--mosaic", type=float, default=None, help="Mosaic probability (default 0 with ignore list, else 1)")
    return parser.parse_args()


def require_test_split(data_yaml: Path) -> None:
    """Refuse to run unless the test split and class order are valid."""
    data = yaml.safe_load(data_yaml.read_text())
    if "test" not in data or not data["test"]:
        raise SystemExit(
            "Dataset YAML has no 'test' split. Add a held-out test split before training. "
            "Ultralytics would otherwise fall back to validation data for testing."
        )
    names = class_names(data.get("names", []))
    if names != ["inhaler_body", "canister_top"]:
        raise SystemExit(
            f"Expected class order ['inhaler_body', 'canister_top'], got {names}. "
            "Fix the dataset YAML before training; the ignore-canister mask uses class index 1."
        )


def class_names(names: object) -> list[str]:
    if isinstance(names, dict):
        return [str(names[key]) for key in sorted(names, key=lambda k: int(k))]
    if isinstance(names, (list, tuple)):
        return [str(item) for item in names]
    raise TypeError("Could not read class names from the trained model")


def load_ignore_names(data_yaml: Path, explicit: str | None) -> set[str]:
    path = Path(explicit).resolve() if explicit else data_yaml.parent / "canister_ignore.txt"
    if not path.is_file():
        return set()
    return {line.strip() for line in path.read_text().splitlines() if line.strip()}


def install_canister_ignore(ignore_names: set[str]) -> None:
    """Mask class-1 BCE on images with body-only labels (missing canister annotation)."""
    if not ignore_names:
        return
    import torch.nn as nn
    from ultralytics.nn.tasks import DetectionModel
    from ultralytics.utils.loss import v8DetectionLoss

    class MaskedBCE(nn.Module):
        def __init__(self, base: nn.Module, criterion: "IgnoreCanisterLoss") -> None:
            super().__init__()
            self.base = base
            self.criterion = criterion

        def forward(self, pred_scores, target_scores):
            loss = self.base(pred_scores, target_scores)
            files = getattr(self.criterion, "_current_im_files", None) or ()
            ignored = [i for i, name in enumerate(files) if Path(str(name)).name in ignore_names]
            if ignored:
                loss = loss.clone()
                loss[ignored, :, 1] = 0.0
            return loss

    class IgnoreCanisterLoss(v8DetectionLoss):
        def __init__(self, model) -> None:
            super().__init__(model)
            self._current_im_files = None
            self.bce = MaskedBCE(self.bce, self)

        def loss(self, preds, batch):
            self._current_im_files = batch.get("im_file")
            return super().loss(preds, batch)

    original = DetectionModel.init_criterion

    def init_criterion(self):
        detect_head = self.model[-1]
        if getattr(detect_head, "nc", None) == 2 and getattr(detect_head, "one2one_cv2", None) is None:
            return IgnoreCanisterLoss(self)
        return original(self)

    DetectionModel.init_criterion = init_criterion


def count_images(images_root: Path, split: str) -> int:
    folder = images_root / split
    if not folder.is_dir():
        return 0
    return sum(1 for path in folder.iterdir() if path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".bmp"})


def count_label_boxes(labels_root: Path, split: str) -> tuple[int, int]:
    folder = labels_root / split
    if not folder.is_dir():
        return 0, 0
    body = 0
    canister = 0
    for path in folder.glob("*.txt"):
        for line in path.read_text().splitlines():
            parts = line.split()
            if not parts:
                continue
            if parts[0] == "0":
                body += 1
            elif parts[0] == "1":
                canister += 1
    return body, canister


def build_dataset_summary(root: Path) -> dict:
    images_root = root / "images"
    labels_root = root / "labels"
    summary: dict = {}
    for split in ("train", "val", "test"):
        summary[f"{split}Images"] = count_images(images_root, split)
        body, canister = count_label_boxes(labels_root, split)
        summary[f"{split}BodyBoxes"] = body
        summary[f"{split}CanisterBoxes"] = canister
    train_dir = images_root / "train"
    summary["syntheticTrainImages"] = (
        sum(1 for path in train_dir.iterdir() if path.is_file() and path.name.lower().startswith("synth"))
        if train_dir.is_dir()
        else 0
    )
    return summary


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

    ignore_names = load_ignore_names(data_yaml, args.canister_ignore_list)
    if ignore_names:
        install_canister_ignore(ignore_names)
        print(f"Canister loss ignore list: {len(ignore_names)} training images")
    mosaic = args.mosaic if args.mosaic is not None else (0.0 if ignore_names else 1.0)

    run_root = Path(args.project).resolve()
    run_name = args.name
    model = YOLO(args.model)
    train_kwargs = dict(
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
        mosaic=mosaic,
    )
    model.train(**train_kwargs)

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
    names = class_names(best.names)
    if names != ["inhaler_body", "canister_top"]:
        raise SystemExit(
            f"Expected class order ['inhaler_body', 'canister_top'], got {names}. "
            "Fix the dataset YAML or the detector manifest class mapping before exporting."
        )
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
    dataset = build_dataset_summary(dataset_root)
    previous_dataset = manifest.get("dataset")
    if isinstance(previous_dataset, dict) and previous_dataset.get("publicSources"):
        dataset["publicSources"] = previous_dataset["publicSources"]
    model_sha256 = hashlib.sha256(copy_to.read_bytes()).hexdigest()
    # Thresholds were calibrated for the previous weights; rerun
    # training/calibrate_thresholds.py --split val --apply-manifest after export.
    manifest.pop("classThresholds", None)
    manifest.pop("thresholdNote", None)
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
            "modelSizeBytes": copy_to.stat().st_size,
            "metrics": measured,
            "modelSha256": model_sha256,
            "dataset": dataset,
            "notes": (
                "Metrics were measured once on the held-out test split by training/train_yolo.py. "
                "5IPP test labels annotate only inhaler_body, so canister_top scores on those body-only "
                "images count unlabeled canisters as false positives and are not a fair canister measure. "
                "Use perDomain.cdc_girl_test (CDC girl video frames with canister labels) and "
                "perDomain.canister_labeled_test (Commons plus CDC canister-labelled test images) after "
                "training/evaluate_domains.py. ONNX latency is measured separately by training/evaluate_onnx.py."
            ),
        }
    )
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")

    print("\nTraining complete")
    print(f"  best checkpoint : {best_path}")
    print(f"  ONNX copied to  : {copy_to}")
    print(f"  model SHA-256   : {model_sha256}")
    print(f"  manifest        : {manifest_path}")
    for key, value in measured.items():
        print(f"  {key}: {value}")
    print("  Next: run training/calibrate_thresholds.py --apply-manifest, training/evaluate_domains.py, and training/evaluate_onnx.py; then update docs/MODEL_CARD.md.")
    print("  For an early-stopped run, use training/finalize_checkpoint.py on the saved best checkpoint instead of this post-training path.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
