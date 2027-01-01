#!/usr/bin/env python3
"""Measure whether the detector + PressTracker find a hand-labeled press in a real video clip.

The clip is the CDC boy "inhalador de boca" video (public domain), 35.0-37.5 s at
10 FPS, the same rate as the app's detector schedule. Frames are run through the
exported ONNX model with the worker's letterboxing, thresholds, and NMS, then
replayed through the app's real TypeScript geometry/trackers
(``training/replay_press_clip.ts``) with no hand or face landmarks.

Manual labels come from reviewing the 30 FPS zoomed frames:
- 35.8-36.2 s: index finger pushes the canister top down (press gesture).
- 36.1 s: finger fully down (press moment).
- 36.3-36.5 s: finger lifts off the canister.
- The canister itself does not visibly travel in this demo: tracking the metal
  top against the actuator stays within about 2 px through the press gesture.
- Breath onset is not labeled separately. The clip audio is music/voice with
  digital gaps, not a usable breath sound, so this script measures press timing
  only. The app's breath sync needs audio and is not evaluated here.

The CDC girl "1-2 inches" clip was also reviewed: the canister stays static
(within about 2 px of the actuator) from 35.0 to 41.3 s and the video repeats
frames from 37.5 to 39.4 s, so there is no visible press to label in that clip.

Example:
  python training/evaluate_press_timing.py \\
    --video /path/to/cdc_mouth.webm \\
    --onnx public/models/inhaler-detector.onnx \\
    --manifest public/models/manifest.json \\
    --out training/artifacts/press_timing.json
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np

CLIP_TITLE = "Cómo usar un inhalador de dosis fija (inhalador de boca).webm"
CLIP_URL = (
    "https://commons.wikimedia.org/wiki/File:"
    "C%C3%B3mo_usar_un_inhalador_de_dosis_fija_(inhalador_de_boca).webm"
)
CDC_BOY_SHA256 = "5a97ade9a2a8226b7ca3e588ce7642cc7c1d06e9ec4cf452a36559baa6092ec9"
DEFAULT_GIRL_CLIP_CHECK = {
    "title": "Cómo usar un inhalador de dosis fija (a aproximadamente una o dos pulgadas de la boca).webm",
    "localFile": "cdc_inches.webm",
    "visiblePress": False,
    "note": (
        "Reviewed 33.0-41.9 s at 10 and 30 FPS: the girl keeps the inhaler at her open mouth, the canister "
        "stays within about 2 px of the actuator, and the video repeats frames from 37.5 to 39.4 s. "
        "No press event exists to label in this clip."
    ),
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--video", required=True, help="CDC boy video file (cdc_mouth.webm)")
    parser.add_argument("--onnx", default="public/models/inhaler-detector.onnx")
    parser.add_argument("--manifest", default="public/models/manifest.json")
    parser.add_argument("--out", default="training/artifacts/press_timing.json")
    parser.add_argument("--start", type=float, default=35.0)
    parser.add_argument("--end", type=float, default=37.5)
    parser.add_argument("--fps", type=float, default=10.0)
    parser.add_argument("--label-press-at", type=float, default=36.1)
    parser.add_argument("--ffmpeg", default="ffmpeg", help="ffmpeg binary")
    parser.add_argument("--engine", default="", help="Optional command prefix for the TS replay (default: npx tsx)")
    parser.add_argument("--thresholds", default="", help="Optional body,canister threshold override")
    parser.add_argument(
        "--labels-json",
        default="",
        help="Optional JSON with clip/manualLabels/manualVisualCheck/girlClipCheck notes; required for a video other than the reviewed CDC boy clip",
    )
    return parser.parse_args()


def iou(a: dict, b: dict) -> float:
    x1 = max(a["x"], b["x"])
    y1 = max(a["y"], b["y"])
    x2 = min(a["x"] + a["w"], b["x"] + b["w"])
    y2 = min(a["y"] + a["h"], b["y"] + b["h"])
    inter = max(0.0, x2 - x1) * max(0.0, y2 - y1)
    union = a["w"] * a["h"] + b["w"] * b["h"] - inter
    return inter / union if union > 0 else 0.0


def detect_frames(files: list[Path], start: float, fps: float, onnx: str, manifest_path: str, thresholds: str) -> dict:
    import onnxruntime as ort
    from PIL import Image

    manifest = json.loads(Path(manifest_path).read_text())
    size = int(manifest.get("inputSize", 640))
    classes = manifest["classes"]
    per_class = manifest.get("classThresholds") or {}
    thresholds_list = [float(per_class.get(name, manifest.get("confidenceThreshold", 0.35))) for name in classes]
    if thresholds:
        body_thr, canister_thr = (float(value) for value in thresholds.split(","))
        thresholds_list = [body_thr, canister_thr]
    iou_threshold = float(manifest.get("iouThreshold", 0.45))
    max_detections = int(manifest.get("maxDetections", 12))
    min_box_area = float(manifest.get("minBoxArea", 0.0002))

    session = ort.InferenceSession(onnx, providers=["CPUExecutionProvider"])
    input_name = session.get_inputs()[0].name
    frames = []
    for index, path in enumerate(files):
        image = Image.open(path).convert("RGB")
        width, height = image.size
        scale = min(size / width, size / height)
        new_w, new_h = max(1, round(width * scale)), max(1, round(height * scale))
        left = int((size - new_w) // 2)
        top = int((size - new_h) // 2)
        canvas = Image.new("RGB", (size, size), (114, 114, 114))
        canvas.paste(image.resize((new_w, new_h), Image.Resampling.BILINEAR), (left, top))
        array = np.asarray(canvas, dtype=np.float32) / 255.0
        tensor = np.transpose(array, (2, 0, 1))[None, ...]
        output = session.run(None, {input_name: tensor})[0][0]
        rows = output.T if output.shape[0] == 4 + len(classes) else output
        candidates = []
        for row in rows:
            cx, cy, box_w, box_h = (float(value) for value in row[:4])
            best_class, best_score = -1, 0.0
            for class_index in range(len(classes)):
                score = float(row[4 + class_index])
                if score >= thresholds_list[class_index] and score > best_score:
                    best_class, best_score = class_index, score
            if best_class < 0 or box_w <= 0 or box_h <= 0:
                continue
            x1 = min(1.0, max(0.0, (cx - box_w / 2 - left) / new_w))
            y1 = min(1.0, max(0.0, (cy - box_h / 2 - top) / new_h))
            x2 = min(1.0, max(0.0, (cx + box_w / 2 - left) / new_w))
            y2 = min(1.0, max(0.0, (cy + box_h / 2 - top) / new_h))
            w, h = x2 - x1, y2 - y1
            if w <= 0 or h <= 0 or w * h < min_box_area:
                continue
            candidates.append(
                {
                    "cls": best_class,
                    "label": classes[best_class],
                    "score": best_score,
                    "x": x1,
                    "y": y1,
                    "w": w,
                    "h": h,
                }
            )
        candidates.sort(key=lambda box: -box["score"])
        kept_raw: list[dict] = []
        for candidate in candidates:
            if any(other["cls"] == candidate["cls"] and iou(other, candidate) > iou_threshold for other in kept_raw):
                continue
            kept_raw.append(candidate)
            if len(kept_raw) >= max_detections:
                break
        # Round only for the JSON output; NMS runs on raw values like the worker.
        kept = [
            {
                "cls": box["cls"],
                "label": box["label"],
                "score": round(box["score"], 4),
                "x": round(box["x"], 5),
                "y": round(box["y"], 5),
                "w": round(box["w"], 5),
                "h": round(box["h"], 5),
            }
            for box in kept_raw
        ]
        frames.append({"i": index, "t": round(start + index / fps, 4), "boxes": kept})
    return {
        "modelVersion": manifest.get("modelVersion"),
        "inputSize": size,
        "thresholds": dict(zip(classes, thresholds_list)),
        "frames": frames,
    }


def main() -> int:
    args = parse_args()
    video = Path(args.video)
    if not video.is_file():
        raise SystemExit(f"Video not found: {video}")
    if not Path(args.onnx).is_file():
        raise SystemExit(f"Model not found: {args.onnx}")
    ffmpeg = shutil.which(args.ffmpeg) or args.ffmpeg
    repo = Path(__file__).resolve().parent.parent
    video_sha256 = hashlib.sha256(video.read_bytes()).hexdigest()
    overrides: dict = {}
    if args.labels_json:
        overrides = json.loads(Path(args.labels_json).read_text())
    elif video_sha256 != CDC_BOY_SHA256:
        raise SystemExit(
            "This video is not the reviewed CDC boy clip. Pass --labels-json with clip notes, "
            "manualLabels (including pressFullDownS), and manualVisualCheck so the CDC labels are not reused."
        )
    manual_labels = {
        "pressGestureStartS": 35.8,
        "pressFullDownS": args.label_press_at,
        "pressReleaseS": 36.3,
        "pressReleaseCompleteS": 36.5,
        "breath": (
            "Not labeled independently. The clip audio is music/voice with digital gaps and gives no usable "
            "breath onset; breath sync is not measured by this script."
        ),
        "confidence": "one reviewer, 30 FPS zoomed frames; press is a finger gesture, not canister travel",
    }
    manual_labels.update(overrides.get("manualLabels", {}))
    label_press_at = float(manual_labels["pressFullDownS"])

    with tempfile.TemporaryDirectory(prefix="press_timing_") as tmp:
        tmp_path = Path(tmp)
        frames_dir = tmp_path / "frames"
        frames_dir.mkdir()
        duration = args.end - args.start
        subprocess.run(
            [
                ffmpeg,
                "-hide_banner",
                "-loglevel",
                "error",
                "-ss",
                str(args.start),
                "-t",
                str(duration),
                "-i",
                str(video),
                "-vf",
                f"fps={args.fps}",
                "-q:v",
                "2",
                str(frames_dir / "f_%04d.jpg"),
            ],
            check=True,
        )
        files = sorted(frames_dir.glob("f_*.jpg"))
        if not files:
            raise SystemExit("No frames were extracted from the video clip.")
        detections = detect_frames(files, args.start, args.fps, args.onnx, args.manifest, args.thresholds)
        det_path = tmp_path / "detections.json"
        replay_path = tmp_path / "replay.json"
        det_path.write_text(json.dumps(detections))
        engine = args.engine.split() if args.engine else ["npx", "tsx"]
        subprocess.run(
            [*engine, str(repo / "training" / "replay_press_clip.ts"), str(det_path), str(label_press_at), str(replay_path)],
            cwd=repo,
            check=True,
        )
        replay = json.loads(replay_path.read_text())

    clip_meta = {
        "title": CLIP_TITLE,
        "author": "Centers for Disease Control and Prevention",
        "license": "Public domain",
        "sourcePage": CLIP_URL,
    }
    clip_meta.update(overrides.get("clip", {}))
    manual_visual = {
        "canisterTravelRelativeToActuator": "2 px or less through the press gesture (template tracking, 30 FPS)",
        "note": (
            "The demo shows the finger pressing down and lifting off, while the canister top stays almost "
            "static relative to the actuator. PressTracker needs canister travel of at least 6% of body height."
        ),
    }
    manual_visual.update(overrides.get("manualVisualCheck", {}))
    artifact = {
        "description": (
            "Press timing check on a real inhaler-use clip. Hand-labeled press moment compared with the exported "
            "ONNX detector and the app's real geometry/DeviceTracker/PressTracker replay at the evaluator's FPS. "
            "Offline replay has no hand/face landmarks and no audio."
        ),
        "clip": {
            **clip_meta,
            "videoFile": video.name,
            "videoSha256": video_sha256,
            "windowStartS": args.start,
            "windowEndS": args.end,
            "fps": args.fps,
            "frames": replay["frames"],
        },
        "manualLabels": manual_labels,
        "manualVisualCheck": manual_visual,
    }
    girl_clip = overrides.get("girlClipCheck", DEFAULT_GIRL_CLIP_CHECK)
    if girl_clip is not None:
        artifact["girlClipCheck"] = girl_clip
    artifact["trackerReplay"] = replay
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(artifact, indent=2) + "\n")
    summary = {
        "outcome": replay["outcome"],
        "framesWithBody": replay["framesWithBody"],
        "framesWithCanister": replay["framesWithCanister"],
        "labelPressAtMs": replay["labelPressAtMs"],
        "firstDetectedAtMs": replay["firstDetectedAtMs"],
        "timingErrorMs": replay["timingErrorMs"],
        "maxTravelRatio": replay["maxTravelRatio"],
        "maxTravelAtS": replay["maxTravelAtS"],
    }
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
