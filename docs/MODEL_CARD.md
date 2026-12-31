# Inhaler Coach — Model Card

**Model:** `inhaler-detector` (YOLO-style ONNX object detector, two classes)
**Model version:** `0.0.0-placeholder` (see `public/models/manifest.json`)
**Last updated:** 2026-12-31

## Status: placeholder weights, no fine-tuned metrics yet

This build does **not** include fine-tuned detector weights. The file
`public/models/inhaler-detector.onnx` is a small placeholder graph that always
returns scores of zero. It exists so the ONNX worker, manifest, and live loop
are wired and testable, and so the app keeps working when the file is replaced.

Because no labeled inhaler clips were available in this build, no held-out
evaluation was run. **Precision, recall, mAP@50, mAP@50-95, ONNX latency, FPS,
and the ablation results are not measured yet.** No numbers for these are
written in this card or in the manifest. The training and evaluation scripts
are provided so the team can produce them from real data.

### What the live loop does today

1. The MediaPipe Pose, Face, and Hand landmarkers run at up to 25 fps.
2. The ONNX worker loads the placeholder every time the camera starts and runs
   it at up to 10 fps. It returns an empty box list.
3. With no detector boxes, `VisionAnalyzer` uses a hand-landmark guide to place
   a body-and-mouthpiece box. The device is marked `source: "landmarks"` and the
   canister top is treated as hidden.
4. Shake, Position, and Hold can still be checked from landmarks and audio.
5. The press check uses `PressTracker`. With no visible canister top, it returns
   `unsure`, so the press part of Press & breathe is marked **Not checked**. A
   breath under 3 seconds still gets the **Breathe in longer** correction.
   A camera try can therefore pass at most 3 of 4 camera checks until trained
   weights are installed.

The UI states this honestly: the status chip says "Hand guide", and
Press & breathe shows "Not checked" for the hidden press.

## Intended use

- Practice and teach-back for a standard press-and-breathe pMDI without a spacer.
- Locate two regions in a mirrored selfie video: the plastic body and mouthpiece
  (`inhaler_body`) and the metal canister and top cap (`canister_top`).
- Feed normalized boxes to the pure rules engine, alongside pose, face, and hand
  landmarks and microphone breath events.

### Not intended for

- Diagnosis, dose confirmation, or deciding whether medicine reached the lungs.
- Clinical validation, emergency use, or replacing an inhaler label, asthma
  action plan, or clinician advice.
- Spacers, breath-actuated inhalers, soft-mist inhalers, or multiple puffs.
- Identifying people, reading speech, or any use outside the browser tab.

## Model details

| Item | Value |
| --- | --- |
| Starting checkpoint | Ultralytics nano detector (`yolo11n.pt` by default in `training/train_yolo.py`) |
| Classes | `inhaler_body` (index 0), `canister_top` (index 1) |
| Input | 640 × 640 RGB, letterboxed to a square |
| Output expected by the worker | YOLOv8/11 layout `[1, 4 + nc, N]`; YOLOv5-style `[1, N, 4 + 1 + nc]` is also parsed when `hasObjectness` is true |
| Export | ONNX opset 12, static input, simplified |
| Runtime | `onnxruntime-web` WASM, one thread, in a Web Worker |
| Thresholds | Confidence 0.35, class-aware NMS IoU 0.45 (starting values in the manifest) |
| Current file | 205-byte placeholder graph, zero detections, version `0.0.0-placeholder` |
| Training code | `training/train_yolo.py` |
| Latency script | `training/evaluate_onnx.py` |

## Data coverage

No training data is included in this repository. A usable dataset needs:

- **Consent and privacy.** Record clips only from people who agreed to take part.
  Keep raw clips out of git and out of the deployed app.
- **People, not frames, as the split unit.** Put each participant in exactly one
  of train, validation, or test. Frame-level splitting leaks identity and
  inflates scores.
- **Coverage.** Different skin tones, hand sizes, sleeves, seating distances,
  camera heights and aspect ratios, room lighting (including backlight and
  glare), backgrounds, and inhaler colors and shapes. Include both hands,
  because people hold inhalers in either hand.
- **Hard negatives and occlusions.** Fingers over the canister top, the inhaler
  partly out of frame, near-mouth hand positions, and non-inhaler objects that
  look similar.
- **Labels.** Tight boxes for the plastic body and mouthpiece and for the metal
  canister and top cap. If the top is hidden, label only the body.
- **Suggested volume.** At least 2,000–5,000 labeled frames from 20+ participants,
  with a held-out test set of at least 5 participants. This is a starting point
  to tune, not a guarantee.

`training/dataset.example.yaml` shows the expected Ultralytics layout. The
training script refuses to run unless the dataset YAML defines a separate
`test` split.

## Metrics

These fields are filled only by the scripts, from a real run.

| Metric | Target | Measured value |
| --- | --- | --- |
| Precision on held-out test set | Report | Not measured — no fine-tuned weights |
| Recall on held-out test set | ≥ 0.85 at IoU 0.5 | Not measured — no fine-tuned weights |
| mAP@50 | Report | Not measured — no fine-tuned weights |
| mAP@50-95 | Report | Not measured — no fine-tuned weights |
| ONNX latency (CPU, 640 px) | Report | Not measured for trained weights |
| On-device FPS / frame latency | Report | Not measured |
| Ablation: fine-tuned detector vs landmarks-only | Report both | Not run — requires the above |

### How to produce the numbers

```bash
pip install -r training/requirements.txt

# 1. Train, select best.pt on val, test once, export ONNX, update manifest.
python training/train_yolo.py \
  --data training/datasets/inhaler/data.yaml \
  --model yolo11n.pt --epochs 80 --imgsz 640 --batch 16 --patience 15

# 2. Measure ONNX CPU latency and single-stream FPS.
python training/evaluate_onnx.py \
  --model public/models/inhaler-detector.onnx \
  --images training/datasets/inhaler/images/test \
  --imgsz 640 --warmup 5 --runs 30 \
  --out training/artifacts/onnx_metrics.json
```

`train_yolo.py` copies the exported model to `public/models/inhaler-detector.onnx`
and writes the measured test precision, recall, mAP@50, mAP@50-95, test split,
version, and date into `public/models/manifest.json`. `evaluate_onnx.py` writes
only latency values it measured. Browser frame latency depends on the client
and the 10 fps detector schedule, so measure it in the browser DevTools
Performance panel on the demo machine and record that separately.

### Ablation protocol (not yet run)

Goal: show whether the fine-tuned detector adds value over landmarks alone.

1. Use the same held-out clips from participants not seen in training.
2. Run every clip twice through `/dev/replay`: once with the trained ONNX file
   and manifest, once with the placeholder/landmark fallback (or a manifest that
   disables the model).
3. For each clip, record the step-level decision for Shake, Position, and
   Press & breathe against a human label made from the clip. Count clip-level
   passes, false passes, and false failures for both arms.
4. For Press & breathe, report press-event recall and the timing error
   (press time minus breath onset) for clips where a press is visible.
5. Report both arms with counts and confidence intervals. Keep the clips and
   label sheet out of the public repository.

## Failure cases and limits

- **Occlusion.** Fingers wrapped around the canister top hide the motion. The
  rules mark the press as Not checked rather than failing the user.
- **Small or motion-blurred boxes.** Shaking creates blur; a nano detector may
  drop boxes between frames. The tracker holds boxes for up to 220 ms, and the
  press rule needs the canister back within 1 second.
- **Box geometry.** The detector returns axis-aligned boxes. When the canister
  is missing, the upright angle falls back to the box aspect ratio, which cannot
  measure small tilts. With both boxes, the body-to-canister vector gives the
  axis.
- **Hand fallback.** The landmark box is a rough guide. It is not a validated
  inhaler detector, can jump when the hand rotates, and never sees the canister
  top. It must not be used to fail a press.
- **Lighting and skin tone.** Performance may vary with underexposure, strong
  backlight, and darker skin tones if the training data is not balanced. Check
  subgroup results before any pilot.
- **Inhaler variety.** Different brands differ in shape, color, and contrast.
  The model only knows what it was trained on.
- **Audio is not a dose measurement.** The microphone estimates breath start
  and length from loudness. It cannot hear a silent breath through the nose,
  measure lung volume, or confirm a dose. Speech and coughs can look like
  breaths.
- **Not a medical device.** See the safety notice in the app.

## Privacy and safety

- All inference and audio analysis happen in the browser tab. No frames, audio,
  landmarks, or detector results are uploaded, and no analytics are included.
- Local history stores only step labels and short text details for the last
  five tries. It never stores video or audio.
- No speech recognition is used. Audio is sampled for loudness only.
- The app avoids health scores, percentages, red failure screens, and claims
  such as "dose delivered" or "your technique is fixed".

## Version history

| Version | Date | Weights | Test metrics | Notes |
| --- | --- | --- | --- | --- |
| `0.0.0-placeholder` | 2026-12-31 | None (zero-output ONNX graph) | Not measured | Worker, manifest, and fallback wired. Replace with trained weights from `training/train_yolo.py`. |
