#!/usr/bin/env python3
"""Measure ONNX latency and throughput for the exported inhaler detector.

This measures the model on CPU with ONNX Runtime. Browser FPS also depends on
the device, the Web Worker, and the 10 FPS detector schedule in src/config/coach.ts.
Only measured values are written to the output JSON.

Example:
  python training/evaluate_onnx.py \
    --model public/models/inhaler-detector.onnx \
    --images training/datasets/inhaler/images/test \
    --imgsz 640 --warmup 5 --runs 30 \
    --out training/artifacts/onnx_metrics.json
"""
from __future__ import annotations

import argparse
import json
import platform
import statistics
import time
from pathlib import Path

import numpy as np


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--model", default="public/models/inhaler-detector.onnx")
    parser.add_argument("--images", required=True, help="Directory of test images (jpg/png/webp)")
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--warmup", type=int, default=5)
    parser.add_argument("--runs", type=int, default=30)
    parser.add_argument("--threads", type=int, default=0, help="ONNX Runtime intra-op threads (0 = runtime default)")
    parser.add_argument("--out", default="training/artifacts/onnx_metrics.json")
    parser.add_argument("--manifest", default=None, help="Optional manifest.json to merge measured latency into")
    return parser.parse_args()


def letterbox(image, size: int) -> np.ndarray:
    from PIL import Image

    width, height = image.size
    scale = min(size / width, size / height)
    new_w, new_h = max(1, round(width * scale)), max(1, round(height * scale))
    resized = image.convert("RGB").resize((new_w, new_h), Image.Resampling.BILINEAR)
    canvas = Image.new("RGB", (size, size), (114, 114, 114))
    left = (size - new_w) // 2
    top = (size - new_h) // 2
    canvas.paste(resized, (left, top))
    array = np.asarray(canvas, dtype=np.float32) / 255.0
    return np.transpose(array, (2, 0, 1))[None, ...]


def main() -> int:
    args = parse_args()
    model_path = Path(args.model)
    image_dir = Path(args.images)
    if not model_path.is_file():
        raise SystemExit(f"Model not found: {model_path}")
    if not image_dir.is_dir():
        raise SystemExit(f"Image directory not found: {image_dir}")
    files = sorted(
        path for path in image_dir.iterdir() if path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
    )
    if not files:
        raise SystemExit(f"No test images found in {image_dir}")

    try:
        import onnxruntime as ort
        from PIL import Image
    except ImportError as exc:  # pragma: no cover
        raise SystemExit("Install requirements first: pip install -r training/requirements.txt") from exc

    session_options = ort.SessionOptions()
    if args.threads > 0:
        session_options.intra_op_num_threads = args.threads
    session = ort.InferenceSession(
        str(model_path), sess_options=session_options, providers=["CPUExecutionProvider"]
    )
    input_name = session.get_inputs()[0].name
    input_tensor = letterbox(Image.open(files[0]), args.imgsz)

    for _ in range(args.warmup):
        session.run(None, {input_name: input_tensor})

    latencies_ms: list[float] = []
    for index in range(args.runs):
        if index > 0 and index % len(files) == 0:
            input_tensor = letterbox(Image.open(files[index % len(files)]), args.imgsz)
        started = time.perf_counter()
        session.run(None, {input_name: input_tensor})
        latencies_ms.append((time.perf_counter() - started) * 1000.0)

    sorted_latencies = sorted(latencies_ms)
    p95_index = min(len(sorted_latencies) - 1, int(round(0.95 * (len(sorted_latencies) - 1))))
    mean_ms = statistics.fmean(latencies_ms)
    report = {
        "model": str(model_path),
        "provider": "CPUExecutionProvider",
        "device": platform.processor() or platform.machine(),
        "platform": platform.platform(),
        "inputSize": args.imgsz,
        "warmupRuns": args.warmup,
        "measuredRuns": args.runs,
        "imageCount": len(files),
        "latencyMeanMs": round(mean_ms, 3),
        "latencyMedianMs": round(statistics.median(latencies_ms), 3),
        "latencyP95Ms": round(sorted_latencies[p95_index], 3),
        "fpsSingleStream": round(1000.0 / mean_ms, 2) if mean_ms > 0 else None,
        "note": "CPU ONNX Runtime numbers. Browser FPS also depends on the client and the worker schedule.",
    }
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    if args.manifest:
        manifest_path = Path(args.manifest)
        manifest = json.loads(manifest_path.read_text()) if manifest_path.is_file() else {}
        manifest["onnxLatency"] = {
            "measuredAt": report.get("platform"),
            "provider": report["provider"],
            "inputSize": report["inputSize"],
            "warmupRuns": report["warmupRuns"],
            "measuredRuns": report["measuredRuns"],
            "latencyMeanMs": report["latencyMeanMs"],
            "latencyMedianMs": report["latencyMedianMs"],
            "latencyP95Ms": report["latencyP95Ms"],
            "fpsSingleStream": report["fpsSingleStream"],
            "note": report["note"],
        }
        manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
        print(f"Merged ONNX latency into {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
