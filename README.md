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
- **Fine-tuned detector weights are not trained yet.** The shipped
  `public/models/inhaler-detector.onnx` is a zero-detection placeholder. The
  ONNX worker loads and runs it, then the live loop falls back to a hand-landmark
  guide. Because the canister top is not seen in fallback mode, the press part
  of Press & breathe is reported as **Not checked**. Shake, Position, breath
  length, and Hold are still checked. Read [docs/MODEL_CARD.md](docs/MODEL_CARD.md)
  for the exact status and the training/evaluation plan.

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
  → hand-landmark box fallback when no detector box is fresh
  → DeviceTracker smoothing → step trackers → pure rules engine → UI state
  ↗ fine-tuned YOLO ONNX in Web Worker (up to 10 fps, 640 px, boxes normalized)
  ↗ Web Audio loudness → BreathTracker (150 ms onset, 250 ms end)
```

- **Vision:** `@mediapipe/tasks-vision` for pose, face, and hand landmarks.
  GPU delegate is tried first, then CPU. `src/lib/vision/analyzer.ts` turns
  landmarks and boxes into normalized observations.
- **Detector:** `public/workers/detector.worker.mjs` loads the manifest and ONNX
  model with `onnxruntime-web` (WASM, one thread) and decodes YOLO boxes. The
  main thread sends at most one inference at a time, so the page stays smooth.
  Box labels come from the manifest, so a retrained model with the same two
  class names can be dropped in.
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

## Replacing the placeholder with a trained detector

1. Label clips with `inhaler_body` and `canister_top`; split by participant.
2. Run `python training/train_yolo.py --data <data.yaml>`. It picks the best
   checkpoint on validation, tests once on the held-out split, exports ONNX to
   `public/models/inhaler-detector.onnx`, and writes the measured metrics,
   version, and date to `public/models/manifest.json`.
3. Run `python training/evaluate_onnx.py ...` for ONNX latency/FPS.
4. Reload the page. No app code changes are needed if the model expects a
   640 px square input and returns YOLO-style output for the same two classes.
   For a different input size, update `inputSize` in the manifest.
5. Run the ablation described in the model card and update
   `docs/MODEL_CARD.md` with the real numbers.

The app still builds and runs if the ONNX file is missing or fails to load:
the worker reports an error, and the analyzer continues with the hand guide.

## Dev replay (development only)

`/dev/replay` exists only when `NODE_ENV !== "production"`. Pick a recorded
video file, choose the step it shows (Shake, Position, Press & breathe, or Hold),
and run it through the same `VisionAnalyzer`, detector worker, trackers, audio
breath analysis, and rules engine. It is meant for evaluation and debugging.
Never publish user recordings. The route returns 404 in a production build.

## Project map

```text
src/app/                 Next.js App Router pages and global styles
src/config/coach.ts      All thresholds and timing values
src/content/steps.ts     Step names, instructions, rule summaries, honest limits
src/lib/types.ts         Shared types and label mapping
src/lib/rules/           Pure breath tracker, device/shake/position/press/motion trackers, evaluators
src/lib/audio/engine.ts  Microphone loudness sampling and calibration
src/lib/vision/          MediaPipe analyzer and DetectorClient
src/lib/history.ts       Last-five localStorage history and trend helper
src/hooks/useLiveEngine  Camera + audio + analyzer loop + setup quality
src/components/          Landing, Setup, Practice, Review, CameraStage, demos, timeline strip
public/workers/          ONNX detector worker
public/models/           MediaPipe tasks, manifest, placeholder ONNX
public/wasm, public/ort  Runtime WASM files
tests/rules.test.ts      Node tests for pure logic
training/                YOLO fine-tuning, ONNX latency script, dataset example
docs/MODEL_CARD.md       Intended use, data, metrics status, failure cases, limits
```

## Known gaps before a real pilot

- Fine-tuned weights, held-out metrics, and the ablation are still to be done.
- Live camera behavior on real phones and laptops (lighting, tiny detector boxes,
  audio noise floors, mirrored drawing alignment) needs a device test pass. So
  far the camera flow has only been exercised with a synthetic fixture, and the
  ONNX worker has only run the placeholder model.
- The hand-guide fallback is not a validated inhaler detector and cannot check
  a press. Do not present it as one.
- Spacer mode, multiple puffs, other inhaler types, and non-English copy are out
  of scope for this version.
- Thresholds are product starting values, not clinical limits.
