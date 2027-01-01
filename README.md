# Inhaler Coach

**See the step. Fix the step.**

A browser practice coach for press-and-breathe (pMDI) inhalers. It shows a short
demo of each step, watches the user practice at the camera, and gives one clear
correction at a time. Video and audio stay in the browser. It is a practice aid,
not a medical device.

## Status at a glance

- **Guided mode, landing, setup, review, and local history work end to end.**
  The guided six-step flow was exercised in a browser through review, including
  Try again, See the correct steps, and Clear history.
- **The live camera pipeline was exercised in a real browser with a synthetic
  fake camera/microphone fixture** (a still photo drawn to a canvas plus
  generated room noise), not a physical camera. With that fixture: all four
  setup checks passed (MediaPipe pose/face/hand and the ONNX worker loaded, room
  noise calibrated); Shake failed with the amber "Try again" correction when it
  saw 2 of 4 direction changes; skipping Shake advanced after the confirmation
  beat; Position passed through the hand-guide path; and Press & breathe
  reported "No breath was heard" when the synthetic breath did not register as
  speech-free audio. The camera-denied path falls back to guided mode with a
  clear message. A physical camera, a real inhaler, audible breath detection
  end to end, and the Hold and Review paths in camera mode are still unverified.
- **A clean-retrained public-data detector now ships**
  (`inhaler-yolo11n-cdc-clean-20270101`, 10.6 MB ONNX, trained from `yolo11n.pt`
  on 5IPP, the CDC boy video (the CDC girl video is held-out test only),
  Wikimedia Commons photos, and 210 synthetic composites). The dataset adds 28 hand-checked CDC boy half-second frames (23
  train, 5 validation) and extra copies of 8 hard-negative images. On the
  held-out test set the body detector gets precision 0.764, recall 0.901,
  mAP@50 0.935, mAP@50-95 0.742 (91 body boxes): mAP@50 1.000 on 5IPP tabletop
  frames, 0.950 on CDC girl frames (recall 1.000), and 0.218 on unseen Wikimedia
  product photos. **The canister top is still not reliable enough for press
  timing:** on the 21 held-out CDC girl frames it gets mAP@50 0.190, precision
  0.293 and recall 0.381 (previous model: 0.321, 0.564, 0.370); at the deployed
  0.15 threshold 9 of 21 frames have a matching canister box but 20 false
  canister boxes appear. On the 29-frame canister-labeled test subset mAP@50 is
  0.153, and the 8 Commons canister boxes fell to mAP@50 0.033. A 3-epoch
  800 px fine-tune was tried and rejected (validation worse; slower). A press
  timing check on a real CDC boy clip found the demo canister barely moves: the
  tracker returned `none` with a peak travel signal of 0.043 at 35.3 s. With no credible
  canister box, the press part of Press & breathe is reported as **Not checked**;
  Shake, Position, breath length, and Hold still work from body boxes,
  landmarks, and audio. Read [docs/MODEL_CARD.md](docs/MODEL_CARD.md) for all
  measured numbers, data licenses, and limits. No ablation has been run, and
  live camera behavior on a real device is still unverified.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Camera and microphone access work on `localhost`
or HTTPS. Use a placebo, trainer, or empty inhaler. Do not spray medicine at
the camera.

Checks:

```bash
npm test          # pure rules engine and trackers (no browser needed)
npm run typecheck
npm run lint
npm run build
```

The browser loads large local runtime files from `public/`:

- `public/models/mediapipe/` — pose, face, and hand landmarker tasks (copied into the repo)
- `public/wasm/mediapipe/` — MediaPipe WASM runtime
- `public/ort/` — ONNX Runtime Web WASM bundle
- `public/models/inhaler-detector.onnx` + `public/models/manifest.json` — detector and its metadata
- `public/workers/detector.worker.mjs` — detector inference in a Web Worker

## What the user sees

1. **Landing** — name, tagline, one-line pitch, safety notice, "Start practice",
   the placebo/trainer line, and "No account. No uploads. Video stays in your browser."
2. **Setup check** — choose "Inhaler only" (spacer is marked Later), microphone
   toggle, then "Start camera". Four live checks run: one face and both shoulders
   in view, inhaler in view, enough light, quiet room. One fix is shown at a time.
   "Use guided mode instead" is always available.
3. **Practice** — step rail: Shake → Breathe out → Position → Press & breathe →
   Hold → After-care. Each step has a looping SVG demo, one instruction, and live
   feedback. A missed step shows one amber correction and repeats only that step.
   Press & breathe adds a shared press/breath timing strip after a miss.
4. **Review** — four labels only: Seen, Needs practice, Not checked, You checked.
   "Camera checks passed: X of 4" replaces any score. One correction for the next
   try, "Try again" (resumes at the first missed step), "See the correct steps",
   a five-try local trend, "Clear history", and the full safety notice.
5. **Guided mode** — no camera or microphone checks. Demos, timers, and self-checks
   follow the same six steps. A camera-mode step whose microphone is off also
   falls back to timer plus self-check and is marked "You checked".

## Step rules (starting values, not clinical limits)

All numbers live in [`src/config/coach.ts`](src/config/coach.ts). Tune them with
recorded clips.

| # | Step | Rule used in this prototype | Honest limit |
| --- | --- | --- | --- |
| 1 | Shake | Device axis within ±25° of vertical. At least 4 up/down direction changes in the 5 s window (deadband 5.5% of shoulder width). Upright for the last 0.4 s. | Cannot tell whether the shake was strong enough for a particular inhaler. |
| 2 | Breathe out | Self-check. Camera does not score it. | — |
| 3 | Position | Upright within ±25°. Nearest point of the body box within 0.58 face widths of the mouth for 0.5 s, held a further 0.4 s to confirm. | Does not check lip seal. |
| 4 | Press & breathe | Canister top moves toward the body by at least 6% of the inhaler body box height and returns within 1 s. Breath starts after 150 ms at least 10 dB above the room noise floor and ends after 250 ms below it. Press within ±0.5 s of breath start; breath lasts at least 3 s. | No dose, depth, or lung volume. If the canister top is hidden, press timing is Not checked. |
| 5 | Hold | Timer starts when the breath ends. A new breath-like sound ends the hold. 10 s goal; 5 s or more passes. Movement shows a "Keep still" cue. | Cannot tell a true breath hold from silent nasal breathing. |
| 6 | After-care | Self-check. | — |

Other behavior:

- "Follow your inhaler label. Steps differ by brand." is shown in practice.
- Step 1 has "My label says not to shake", which marks the step Not checked and
  moves on.
- Amber is used for retry and green for "Got it". There are no red failure
  screens, scores, percentages, or shaming language.
- The app never says "You inhaled correctly", "Dose delivered", or "Your
  technique is fixed".
- If the microphone is off, denied, or the room is too noisy, timing is not
  checked and the affected steps use a timer and self-check.

## Live pipeline

```text
Camera (up to 30 fps)
  → one frame loop, landmarks at up to 25 fps
  → quality gate (face, shoulders, light, inhaler, quiet room)
  → MediaPipe Pose + Face + Hand landmarks
  → detector body/canister association with hand and face context
  → hand-landmark box fallback when no detector box is fresh
  → DeviceTracker (source snap, canister smoothing) → step trackers → rules engine → UI state
  ↗ clean-retrained YOLO11n ONNX in Web Worker (up to 10 fps, 640 px, per-class thresholds)
  ↗ Web Audio loudness → BreathTracker (150 ms onset, 250 ms end)
```

- **Vision:** `@mediapipe/tasks-vision` for pose, face, and hand landmarks.
  GPU delegate is tried first, then CPU. `src/lib/vision/analyzer.ts` turns
  landmarks and boxes into normalized observations. `src/lib/vision/geometry.ts`
  ranks body boxes with weak hand/face context, pairs one canister box with that
  body, and rejects implausibly large canister boxes (for example, a box covering
  the arm).
- **Detector:** `public/workers/detector.worker.mjs` loads the manifest and ONNX
  model with `onnxruntime-web` (WASM, one thread). It warms up once, reuses its
  input buffer, reads the input size and per-class thresholds from the manifest
  (body 0.40, canister 0.15, NMS IoU 0.45), and decodes YOLO boxes. The main
  thread sends at most one inference at a time, so the page stays smooth. A
  single failed inference does not stop the detector; three in a row mark it
  failed and the hand guide takes over.
- **Trackers:** `DeviceTracker` snaps when the box source changes between
  landmarks and the detector, and follows the canister more quickly than the
  body. `PressTracker` anchors to the body bottom and uses the largest recent
  body height, so a whole-device box that shrinks during a press still shows
  canister travel.
- **Scale:** angles and distances are ratios of face width, shoulder width, or
  the inhaler body box height. No raw-pixel thresholds are used for rules.
- **Timing:** live frames and audio samples use `performance.now()`. Audio onset
  is reported at the first sample above threshold, and breath end at the sample
  where the level dropped, so the ±0.5 s sync rule is not biased by the 150 ms /
  250 ms confirmation windows.
- **Audio:** `src/lib/audio/engine.ts` uses an `AnalyserNode` and a 20 ms timer.
  It calibrates room noise for 1.5 s (median dBFS over the window) and keeps
  only loudness, breath timestamps, and a noise floor. It does not record audio
  and does not use speech recognition.
- **Rules engine:** `src/lib/rules/breath.ts`, `trackers.ts`, and `engine.ts` are
  pure TypeScript with no camera or DOM code. Tests feed synthetic events and
  timestamps to them.
- **Feedback:** the rules wait 0.3–0.5 s of a stable success condition before a
  step can pass, then the UI holds the green state for 1.1 s before advancing.

### Camera overlays

Drawn on a canvas over the mirrored video: a rounded box around the inhaler
body, an amber ring and dot on the canister top (when the model sees it), an
upright guide line (mint when upright, amber when tilted), shake arrows on step
1, and a dashed mouth target ring on Position that turns solid mint when the
device is at the lips. No skeleton is drawn.

## Privacy and safety

- No backend, database, login, analytics, or uploads. All processing is in the tab.
- The last five attempts are saved in `localStorage` under
  `inhaler-coach.history.v1`. They contain step labels and short text only.
  "Clear history" removes them.
- The safety notice is on the landing page, the setup screen before camera
  access, and the review screen.

## Retraining and evaluating the detector

The shipped model was trained on public data only. The dataset stays outside the
repository; [training/DATA_ATTRIBUTION.md](training/DATA_ATTRIBUTION.md) lists
every source, license, split, and weak-label rule.

1. Prepare a YOLO dataset with `inhaler_body` and `canister_top`. If some
training positives have body labels only, list their filenames in
`<data dir>/canister_ignore.txt`; `training/train_yolo.py` finds that file
automatically and masks canister loss on those images. Keep held-out images
out of the synthetic cutout sources. CDC canister pixel boxes, the labeling
rule, and the skip list live in `training/annotations/cdc_canister_boxes.json`.
2. Run `python training/train_yolo.py --data <data.yaml>`. It selects the best
checkpoint on validation, tests once on the held-out split, exports ONNX to
`public/models/inhaler-detector.onnx`, and writes the measured metrics, version,
date, model size, and dataset counts to `public/models/manifest.json`. If a run
is stopped early, `python training/finalize_checkpoint.py ...` runs the same
test, export, and manifest steps for the saved best checkpoint. Both scripts
clear old class thresholds on export, so run threshold calibration after
export.
3. Run `python training/evaluate_onnx.py ... --manifest public/models/manifest.json`
to measure CPU ONNX latency and single-stream FPS.
4. Run `python training/evaluate_domains.py ... --manifest public/models/manifest.json`
to measure held-out metrics per domain and on the canister-labeled subset.
`python training/evaluate_canister_gating.py ...` reports CDC frame-level
canister hits and the effect of association gating.
5. Run `python training/calibrate_thresholds.py ... --split val --apply-manifest`
to pick per-class confidence thresholds on validation only. The script keeps
thresholds within 0.01 F1 of the best validation F1, prefers the highest-recall
group, then takes the median of its best-F1 plateau.
6. Run `python training/evaluate_press_timing.py --video <cdc_mouth.webm> ...`
to replay a real CDC clip through the exported model and the app's real
`DeviceTracker` and `PressTracker`. The current artifact is
`training/artifacts/press_timing.json`. For any other video, pass `--labels-json`
with clip notes and manual labels; the script refuses to reuse the CDC labels.
7. Reload the page. No app code changes are needed if the model expects a
640 px square input and returns YOLO-style output for the same two classes.
For a different input size, update `inputSize` in the manifest.
8. Run the ablation described in the model card and update
`docs/MODEL_CARD.md` with the real numbers.
9. Run `python training/check_regression.py` to compare the new model and
artifacts with `training/artifacts/regression_baseline.json`. It fails when a
held-out domain metric drops by more than 0.02, the press-timing artifact is
from another model version, or the press check result or box counts change. Use
`--update-baseline` only after an intentional, reviewed change.

The app still builds and runs if the ONNX file is missing or fails to load:
the worker reports an error, and the analyzer continues with the hand guide.

## Dev replay (development only)

`/dev/replay` exists only when `NODE_ENV !== "production"`. Pick a recorded
video file, choose the step it shows (Shake, Position, Press & breathe, or Hold),
and run it through the same `VisionAnalyzer`, detector worker, trackers, audio
breath analysis, and rules engine. It is meant for evaluation and debugging.
Never publish user recordings. The route returns 404 in a production build.

The shipped model was exercised in the browser: the worker loaded the manifest
and model (`ready`, version `inhaler-yolo11n-cdc-clean-20270101`, input size
640, thresholds 0.40 / 0.15) and returned boxes in 0.26–0.28 s per
bitmap-to-result round trip on the test VM for two held-out CDC girl frames
(`cdc_ci_027.jpg`, `cdc_ci_030.jpg`) and `commons_090.jpg`. Body boxes matched
the hand labels at IoU 0.74 and 0.88 on the CDC frames; the top canister box
matched on `cdc_ci_030.jpg` (IoU 0.60) and missed on `cdc_ci_027.jpg` (IoU
0.45), and both CDC frames also returned a second canister box above threshold.
On `commons_090.jpg` no body box passed 0.40 and only a low-score canister box
(0.197) appeared. Details are in `training/artifacts/browser_checks.json`. An
earlier model version ran a 20 s CDC girl clip end to end through `/dev/replay`
with the detector ready and 15 frames analyzed; on that slow headless VM no
detector result was fresh inside the 500 ms tracker window, so the replay
report showed `framesWithModelBoxes: 0`. That replay was not repeated for the
new version. This does not prove live-camera FPS on a real device.

## Project map

```text
src/app/                 Next.js App Router pages and global styles
src/config/coach.ts      All thresholds and timing values
src/content/steps.ts     Step names, instructions, rule summaries, honest limits
src/lib/types.ts         Shared types and label mapping
src/lib/rules/           Pure breath tracker, device/shake/position/press/motion trackers, evaluators
src/lib/audio/engine.ts  Microphone loudness sampling and calibration
src/lib/vision/          MediaPipe analyzer, detector client, box association geometry
src/lib/history.ts       Last-five localStorage history and trend helper
src/hooks/useLiveEngine  Camera + audio + analyzer loop + setup quality
src/components/          Landing, Setup, Practice, Review, CameraStage, demos, timeline strip
public/workers/          ONNX detector worker
public/models/           MediaPipe tasks, trained ONNX detector, manifest
public/wasm, public/ort  Runtime WASM files
tests/rules.test.ts      Node tests for pure rules logic
tests/vision.test.ts     Tests for box association, gating, tracker snap, press geometry
training/                YOLO fine-tuning, ONNX/domain/threshold/press-timing evaluation, data attribution
training/artifacts/      Measured metrics JSON and threshold sweep (no images)
docs/MODEL_CARD.md       Intended use, public data, measured metrics, failure cases, limits
```

## Known gaps before a real pilot

- **Canister top and press timing still need real press data.** Adding
  hand-labeled canister boxes on CDC frames raised held-out CDC girl canister
  mAP@50 from 0.061 to 0.321 in the previous model, but the clean retrain fell
  back to 0.190 (recall 0.381, precision 0.293) and Commons canister fell to
  0.033. At the deployed 0.15 threshold 9 of 21 CDC girl frames have a matching
  canister box but 20 false canister boxes appear. Training also includes weak
  labels on 28 Commons photos and 210 synthetic composites. A press timing check
  on the CDC boy clip found the demo canister barely moves: the tracker
  returned `none` (peak travel signal 0.043 at 35.3 s vs the 0.06 rule). With no
  credible canister box the app keeps the press check **Not checked**. Do not
  claim reliable press timing until real selfie press clips are labeled and
  evaluated.
- **Domain coverage is narrow.** Public data has 5IPP tabletop frames, two CDC
  children in one studio, and Wikimedia product photos. Skin tones, ages, home
  lighting, phones, and most brands are unmeasured.
- **Live camera behavior needs a device pass.** Behaviour on real phones and
  laptops (lighting, small boxes, audio noise floors, mirrored drawing
  alignment, real frame latency) is unverified. So far the camera flow was
  exercised with a synthetic fixture, and the trained worker was exercised in a
  headless browser worker and `/dev/replay`; the headless replay did not keep
  detector boxes fresh inside the 500 ms window.
- **Ablation is not run.** Landmark-only versus detector step decisions need
  held-out clips with human step labels.
- The hand-guide fallback is not a validated inhaler detector and cannot check
  a press. Do not present it as one.
- Spacer mode, multiple puffs, other inhaler types, and non-English copy are out
  of scope for this version.
- Step thresholds are product starting values, not clinical limits.
