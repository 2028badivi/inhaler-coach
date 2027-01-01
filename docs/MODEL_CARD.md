# Inhaler Coach — Model Card

**Model:** `inhaler-detector` (YOLO11n detector, two classes, exported to ONNX)
**Model version:** `inhaler-yolo11n-cdc-clean-20270101`
**Last updated:** 2027-01-01

## Status: retrained from scratch on expanded public data; body detector stronger, held-out canister still limited

`public/models/inhaler-detector.onnx` is a YOLO11n model trained from
`yolo11n.pt` (COCO-pretrained) on public data only. It is a practice-aid
component, not a medical device and not a clinical validator.

- **Inhaler body (`inhaler_body`):** strong on the public held-out test set:
  precision 0.764, recall 0.901, mAP@50 0.935, mAP@50-95 0.742 (91 body boxes,
  export validation). It is close to perfect on 5IPP tabletop frames (mAP@50
  1.000, mAP@50-95 0.874), works well on the CDC girl video (mAP@50 0.950,
  recall 1.000, precision 0.627), and is weak on unseen Wikimedia product
  photos (mAP@50 0.218). Compared with the previous model
  (`inhaler-yolo11n-cdc-20270101`), CDC girl body recall rose from 0.619 to
  1.000 and mAP@50 from 0.699 to 0.950, but body precision dropped on hand-held
  and product photos (CDC girl 0.636 to 0.627; Commons 0.361 to 0.295) and
  Commons body mAP@50 fell (0.373 to 0.218).
- **Canister top (`canister_top`):** the dataset now has 65 unique hand-labeled
  canister frames from the CDC boy video (54 train, 11 validation, including 28
  new half-second frames) and 21 girl frames held out for test. Validation
  canister detection improved (F1 0.552 at threshold 0.15 on 18 boxes, previous
  0.400 at 0.25 on 13 boxes), but held-out test did not: on the 21 CDC girl
  frames, canister precision is 0.293, recall 0.381, mAP@50 0.190, mAP@50-95
  0.046 (previous 0.564, 0.370, 0.321, 0.046). On the 29-frame
  canister-labeled test subset (8 Commons + 21 CDC), mAP@50 is 0.153 and recall
  0.276 (previous 0.252 and 0.276); the 8 Commons canister boxes fell to
  mAP@50 0.033 (previous 0.071). Canister top is **still not reliable enough
  for press timing**.
- **Press timing check:** on a real CDC boy clip, a hand-labeled press gesture
  at 36.1 s produced no measured press. The demo canister stays within about
  2 px of the actuator, and the detector + tracker returned `none` with canister
  boxes on all 25 frames and a peak `PressTracker` travel signal of 0.043 at
  35.3 s (rule: 0.06). The
  CDC girl "1-2 inches" clip shows no visible press. Press timing on a real
  selfie is still unverified.
- **Press check in the app:** when no credible canister box is present, the press
  part of Press & breathe stays **Not checked**. Shake, Position, breath length,
  and Hold do not need the canister class.
- **Hard-negative pass:** 16 extra copies of 8 empty-label train images (5
  Commons hard negatives, 3 5IPP backgrounds) were added after the previous
  model gave body false positives on them at confidence 0.25. Held-out canister
  precision fell after this change; it is not a free gain.
- **No clinical data and no ablation.** No participant-recorded clips were used.
  The landmark-only versus detector ablation has not been run (protocol below).

### What the live loop does today

1. MediaPipe Pose, Face, and Hand landmarkers run at up to 25 fps.
2. The ONNX worker loads the model and manifest, warms up once, and reuses its
   input buffer. It runs at up to 10 fps and returns normalized boxes above
   per-class thresholds (`inhaler_body` 0.40, `canister_top` 0.15, NMS IoU 0.45).
   Up to two transient inference errors are tolerated before the detector is
   marked failed.
3. `VisionAnalyzer` picks the inhaler body with detector score plus weak hand and
   face context. It pairs one canister box with that body, and rejects canister
   boxes that are implausibly large (for example, a box covering the hand or arm).
4. `DeviceTracker` snaps when the box source changes between landmarks and the
   detector, and follows the canister more quickly than the body. `PressTracker`
   anchors to the body bottom and normalizes by the largest recent body height,
   so whole-device boxes can still show canister travel.
5. If the canister box is missing on any body frame (hidden by a hand, dropped
   by the detector, or landmark-only fallback), `PressTracker` returns `unsure`,
   even if the canister was seen earlier. Press & breathe then marks the press as
   **Not checked** and still checks breath length. `PressTracker` returns `none`
   only when the canister stayed visible throughout and never moved enough.

## Intended use

- Practice and teach-back for a standard press-and-breathe pMDI without a spacer.
- Locate two regions in a mirrored selfie video: the plastic body and mouthpiece
  (`inhaler_body`) and the metal canister and top cap (`canister_top`).
- Feed normalized boxes to the pure rules engine with pose, face, and hand
  landmarks and microphone breath events.

### Not intended for

- Diagnosis, dose confirmation, or deciding whether medicine reached the lungs.
- Clinical validation, emergency use, or replacing an inhaler label, asthma
  action plan, or clinician advice.
- Spacers, breath-actuated inhalers, soft-mist inhalers, or multiple puffs.
- Relying on the canister class to time a press on an unseen inhaler or selfie.
- Identifying people, reading speech, or any use outside the browser tab.

## Model details

| Item | Value |
| --- | --- |
| Starting checkpoint | Ultralytics `yolo11n.pt` (COCO-pretrained). The current clean retrain does not start from any earlier project checkpoint. |
| Training stages | Earlier fine-tunes: run 1 (17 completed epochs on 986 images), run 2 (12 epochs on 1,109 images), run 3 (20 epochs on 1,109 images), run 4 (6 of 12 planned epochs on 1,128 images). Current run 5 (`inhaler_yolo_public_clean`): 16 of 22 planned epochs on 1,190 images from `yolo11n.pt`; best validation fitness at epoch 8, early stop after 8 epochs without improvement. |
| Training settings | 640 px, batch 16, seed 0, CPU, AdamW automatic settings, mosaic off when the canister ignore list is active |
| Classes | `inhaler_body` (index 0), `canister_top` (index 1) |
| Input | 640 × 640 RGB, letterboxed with grey padding (114, 114, 114) |
| Output | YOLOv8/11 layout `[1, 6, N]`; YOLOv5-style `[1, N, 4 + 1 + nc]` is also parsed when `hasObjectness` is true |
| Export | ONNX opset 12, static input, simplified |
| Runtime | `onnxruntime-web` WASM, one thread, in a Web Worker |
| Thresholds | Body 0.40, canister 0.15, class-aware NMS IoU 0.45 (validation-calibrated; see below) |
| Model file | 10,575,949 bytes (~10.1 MiB), SHA-256 `4500cb052a1f00a311010b57f425b79cfea51887611d847c979ec58a8649c493` |
| Manifest | `public/models/manifest.json` |
| Training code | `training/train_yolo.py` |
| Early-stop export | `training/finalize_checkpoint.py` (test once, export ONNX, update manifest, clear old thresholds) |
| Evaluation scripts | `training/evaluate_onnx.py`, `training/evaluate_domains.py`, `training/calibrate_thresholds.py`, `training/evaluate_canister_gating.py`, `training/evaluate_press_timing.py` (with `training/replay_press_clip.ts`), `training/check_regression.py` (frozen baseline check) |
| CDC canister annotations | `training/annotations/cdc_canister_boxes.json` |

## Data coverage

### Public sources used

Raw images and videos stay outside the repository. `training/DATA_ATTRIBUTION.md`
lists every source URL, author, and license.

| Source | License | Images / frames | Labels | Split use |
| --- | --- | --- | --- | --- |
| 5IPP tabletop dataset (Zocco et al., arXiv:2405.06821) | MIT | 1,000 tabletop frames (734 / 132 / 134) | `inhaler_body` only; `Handi`, `Respi`, `Zonda` are hard negatives | Train / val / test, fixed split |
| CDC inhaler-use videos (Wikimedia Commons, two videos) | Public domain | Boy video: 65 unique canister-labeled frames (54 train, 11 validation, including 28 new half-second frames) + 5 skipped body-only; girl video: 21 frames | `inhaler_body` + hand-marked `canister_top` on labeled frames | Boy train + val only; girl held-out test only |
| Wikimedia Commons photos and hard negatives | CC BY / CC BY-SA / CC0 / public domain / copyrighted free use (table in attribution file) | 38 pMDI positive photos (18 / 10 / 10); 32 hard negatives (train only) | Curated `inhaler_body`; hand-marked weak `canister_top` boxes on 28 photos (13 train, 7 val, 8 test) | Fixed split by title family |
| Synthetic training composites | Derived from Commons train photos + 5IPP negative backgrounds | 210 images | Body + canister from the source cutout | Train only |

Dataset after expansion:

- **Train: 1,190 images, 749 body boxes, 391 canister boxes.** 5IPP 734;
  Commons positives 49 (18 unique product photos plus 31 training-only copies);
  Commons hard negatives 32; CDC boy 149 (54 canister-labeled frames: 31
  original frames ×3 copies = 93 plus 23 new half-second frames ×2 copies = 46;
  plus 5 skipped body-only frames ×2 copies = 10); synthetic 210. In addition,
  8 empty-label train images (5 `common_neg_*` Commons hard negatives and 3 5IPP
  backgrounds) each have two extra copies (`hn1_`, `hn2_`) from the hard-negative
  pass (16 images). The `*_rep*` and `hn*` copies are extra exposure for existing
  images, not new data.
- **Validation: 153 images, 111 body boxes, 18 canister boxes.** 5IPP 132 +
  Commons 10 (7 with canister labels) + CDC boy 11 canister-labeled frames
  (6 original + 5 new half-second frames, one copy each).
- **Test: 165 images, 91 body boxes, 29 canister boxes.** 5IPP 134 + Commons 10
  (8 with canister labels) + CDC girl 21 (all canister-labeled).
- **Ignore list.** `canister_ignore.txt` has 352 entries (332 5IPP, 10 CDC boy
  skipped copies, 10 Commons body-only copies).

### Label limits

- **Body-only sources.** 5IPP frames and the 5 skipped CDC boy frames annotate
  only `inhaler_body`. Their training positives are listed in
  `canister_ignore.txt`; the custom `IgnoreCanisterLoss` masks class-1 BCE on
  those images instead of treating the unlabeled canister as a negative. 5IPP
  hard-negative backgrounds keep the canister loss active.
- **Weak canister labels.** Commons canister boxes are hand-curated axis-aligned
  boxes on product photos. CDC canister boxes are hand-labeled visible
  canister/top-cap regions on 640x480 frames by one labeler and checked on zoomed
  grids. The box covers the metal canister and top cap protruding above the
  actuator; frames where a hand hides the canister or blur makes it unclear were
  skipped and stay body-only. The 28 added CDC boy frames sit at half-second
  midpoints between existing hand-labeled frames; their boxes start from linear
  interpolation of the two neighbors and were checked on zoomed grids, with two
  canister boxes adjusted by hand (`cdc_cm_t0294.jpg`, `cdc_cm_t0304.jpg`) and
  four high-motion candidates rejected. The 5 added validation frames come from
  the same boy video and sit 0.5 s from training copies, so validation is not
  video-independent. The pixel boxes, new-frame records, skip list, source URLs,
  and rule are in `training/annotations/cdc_canister_boxes.json`. These are weak
  labels, not clinical ground truth.
- **Synthetic canisters.** 210 composites paste cutouts from six train-split
  Commons photos (indices 13, 15, 45, 46, 47, 60) onto 5IPP negative tabletop
  backgrounds with rotation, flipping, scaling, and mild hue/brightness changes.
  They add canister labels but are not real selfies; the model overfits their
  appearance.
- **No selfie canister/press labels.** No public frame has a labeled canister
  press trajectory. The CDC boy clip shows a press gesture, but the demo
  canister barely moves (see the press timing check below), so real selfie press
  motion is still unmeasured.

### What the data does not cover

- Balanced skin tones, ages, hand sizes, sleeves, home lighting, backlight, and
  glare. CDC provides only two children in one studio setting; 5IPP provides
  tabletop white trainer devices; Commons provides product photos.
- Real phone cameras, selfie framing, and motion blur from shaking.
- Multiple brands and shapes beyond the 38 positive Commons photos, 5IPP pMDI
  trainers, and the CDC device.
- Participant-level splits for real users: no real user data exists here.

## Metrics

All numbers below were measured on the held-out test split of the final
checkpoint. Validation chose the weights and thresholds; the test split was not
used to fit the model. The threshold selection rule was fixed after an earlier
run (see below) and applied unchanged to the new validation split. The held-out
test curve is reported as a check.

### Combined test split (165 images: 91 body boxes, 29 canister boxes)

From the export evaluation (`training/train_yolo.py`):

| Class | Precision | Recall | mAP@50 | mAP@50-95 |
| --- | --- | --- | --- | --- |
| `inhaler_body` | 0.7641 | 0.9011 | 0.9349 | 0.7419 |
| `canister_top` | 0.2898 | 0.2759 | 0.1462 | 0.0350 |
| All classes | 0.5269 | 0.5885 | 0.5405 | 0.3884 |

The combined `canister_top` row is depressed because 134 of the 165 test images
(5IPP) have no canister annotations, so any canister prediction there counts as
a false positive. Use the per-domain rows for canister quality.

### Per-domain test results (`training/evaluate_domains.py`)

| Domain (test images) | Boxes | Body P / R / mAP@50 / mAP@50-95 | Canister P / R / mAP@50 / mAP@50-95 |
| --- | --- | --- | --- |
| All test (165) | 91 body, 29 canister | 0.768 / 0.901 / 0.935 / 0.737 | 0.290 / 0.276 / 0.146 / 0.035 |
| 5IPP tabletop (134) | 60 body | 0.998 / 1.000 / 1.000 / 0.874 | Not annotated |
| Wikimedia Commons (10) | 10 body, 8 canister | 0.295 / 0.546 / 0.218 / 0.088 | 1.000 / 0.000 / 0.033 / 0.009 |
| CDC girl video (21) | 21 body, 21 canister | 0.627 / 1.000 / 0.950 / 0.573 | 0.293 / 0.381 / 0.190 / 0.046 |
| Canister-labeled test (29: 8 Commons + 21 CDC) | 29 body, 29 canister | 0.564 / 0.724 / 0.767 / 0.443 | 0.293 / 0.276 / 0.153 / 0.037 |

The per-domain pass is a separate run from the export validation; small
differences on the all-test row (for example body precision 0.7678 vs 0.7641)
come from the subset evaluation setup, not from a different checkpoint. The
Commons canister precision of 1.000 comes from zero true positives (recall
0.000); it is not a useful canister result.

### Before and after the clean retrain

Both columns use the same test split and `training/evaluate_domains.py`. The
previous model (`inhaler-yolo11n-cdc-20270101`) weights did not change.

| Held-out slice | Previous `inhaler-yolo11n-cdc-20270101` | Current `inhaler-yolo11n-cdc-clean-20270101` |
| --- | --- | --- |
| CDC girl canister (21 boxes): AP@50 / mAP@50-95 / P / R | 0.321 / 0.046 / 0.564 / 0.370 | 0.190 / 0.046 / 0.293 / 0.381 |
| Canister-labeled test (29 boxes): AP@50 / P / R | 0.252 / 0.511 / 0.276 | 0.153 / 0.293 / 0.276 |
| Commons canister (8 boxes): AP@50 / R | 0.071 / 0.125 | 0.033 / 0.000 (**regression**) |
| CDC girl body: mAP@50 / mAP@50-95 / P / R | 0.699 / 0.407 / 0.636 / 0.619 | 0.950 / 0.573 / 0.627 / 1.000 |
| Commons body: mAP@50 / mAP@50-95 / P | 0.373 / 0.216 / 0.361 | 0.218 / 0.088 / 0.295 (**regression**) |
| 5IPP body: mAP@50 / mAP@50-95 | 1.000 / 0.925 | 1.000 / 0.874 |
| All test, all classes: mAP@50 / recall | 0.576 / 0.584 | 0.541 / 0.589 |

Summary: the clean retrain with 28 new CDC boy frames, 2 extra copies of 8
hard-negative images, and no starting point from the earlier project checkpoint
raised held-out CDC girl body recall from 0.619 to 1.000 and body mAP@50 from
0.699 to 0.950, and raised combined body recall from 0.857 to 0.901. The cost is
lower held-out canister detection (CDC girl mAP@50 0.321 to 0.190; Commons 0.071
to 0.033), lower body precision on CDC girl and Commons photos, lower 5IPP body
mAP@50-95, and lower all-class mAP@50. Validation canister F1 rose while
held-out canister mAP@50 fell: the model fits the boy video better than it
transfers to the girl video.

### CDC girl canister working point (`training/evaluate_canister_gating.py`)

Supplemental frame-level check on the 21 held-out CDC girl test frames (21
canister boxes, all-point AP@50 at IoU 0.5, body threshold 0.40):

- With body threshold 0.40, **21 of 21** frames have a body box.
- Canister all-point AP@50 is 0.240 before association gating and 0.240 after it
  (the primary Ultralytics AP@50 in the table above is 0.190; the two methods
  differ in interpolation and matching details). Gating removes nothing at any
  tested threshold from 0.05 to 0.50.
- At the applied canister threshold 0.15: **9 TP, 20 FP, 12 FN** (precision
  0.310, recall 0.429, F1 0.360). At 0.25: 8 TP, 15 FP, 13 FN (P 0.348, R
  0.381, F1 0.364). At 0.05: 11 TP, 25 FP, 10 FN (R 0.524).
- A matching canister box is found on 9 of 21 held-out CDC frames at 0.15, with
  20 false canister boxes. PressTracker needs the canister box on every body
  frame for a press decision; missed frames yield `unsure` and **Not checked**.
  A canister box that stays visible without enough travel yields `none`. Press
  timing on real video remains unvalidated.

### Validation threshold calibration (`training/calibrate_thresholds.py`)

Tuned on validation only (153 images: 111 body boxes, 18 canister boxes, of
which 11 are CDC boy frames), matching predictions to ground truth at IoU 0.5.
The 11 CDC validation frames come from the same boy video as the training
frames and sit 0.5-0.9 s from neighboring training frames, so validation is not
video-independent. The test split uses the separate girl video and no child
appears in both.

The rule keeps thresholds within 0.01 F1 of the best validation F1, prefers the
highest-recall group, and picks the median threshold of its best-F1 plateau.
This avoids a one-sample spike at the edge of the curve. The rule was fixed
after an earlier run: on the old 148-image split, a naive best-F1 pick chose body
0.70 (validation F1 0.956, TP 98 / FP 1), which had two fewer false positives and
one fewer true positive than 0.45 (TP 99 / FP 3) and lowered held-out body recall
from 0.835 at 0.40 to 0.747 at 0.70. The robust rule was adopted after seeing
that held-out drop, then applied unchanged to the new validation split.

| Class | Threshold | Precision | Recall | F1 | TP / FP / FN |
| --- | --- | --- | --- | --- | --- |
| `inhaler_body` | 0.40 | 0.971 | 0.910 | 0.940 | 101 / 3 / 10 |
| `canister_top` | 0.15 | 0.727 | 0.444 | 0.552 | 8 / 3 / 10 |

Canister support is only 18 boxes, so the 0.15 threshold is fragile.
Association gating in `src/lib/vision/geometry.ts` rejects implausibly large
canister boxes (covered by `tests/vision.test.ts`).

### Held-out operating point at the applied thresholds

From `training/artifacts/threshold_sweep_test.json` (not used to choose
thresholds), at the deployed thresholds:

| Class | Threshold | Precision | Recall | F1 | TP / FP / FN |
| --- | --- | --- | --- | --- | --- |
| `inhaler_body` | 0.40 | 0.932 | 0.901 | 0.916 | 82 / 6 / 9 |
| `canister_top` | 0.15 | 0.300 | 0.310 | 0.305 | 9 / 21 / 20 |

### ONNX latency and browser worker check

- **CPU ONNX Runtime** (`training/evaluate_onnx.py`, 2 intra-op threads, 5 warmup
  runs, 30 measured runs, 640 px, Linux x86_64, shared test VM): mean **34.0 ms**,
  median **33.8 ms**, p95 **34.9 ms**, **29.4 FPS** single-stream. The model
  file size is unchanged from the previous version (10,575,949 bytes); the
  previous run on the same VM measured 50.2 ms mean under heavier VM load, so
  treat the difference as VM load, not a model speedup. These are desktop CPU
  numbers, not phone numbers.
- **Browser worker check** (headless Chromium via the preview browser against
  the dev server): the shipped worker loaded the manifest and model (`ready`,
  version `inhaler-yolo11n-cdc-clean-20270101`, input size 640, thresholds 0.40
  / 0.15) and returned boxes on three runs per image in **256–281 ms** per
  bitmap-to-result round trip.
  - `cdc_ci_027.jpg` (640x480, held-out CDC test frame): body score 0.696
    (IoU 0.738 with hand label), top canister score 0.443 (IoU 0.453, below
    the 0.5 match rule), plus a second canister box at 0.296.
  - `cdc_ci_030.jpg` (640x480, held-out CDC test frame): body score 0.691
    (IoU 0.878), top canister score 0.396 (IoU 0.603), plus a second canister
    box at 0.301.
  - `commons_090.jpg` (1280x1707, Commons test photo): no body box above 0.40
    and one canister box at 0.197 (IoU 0), consistent with the weaker Commons
    body score on held-out test.
  Details are in `training/artifacts/browser_checks.json`.
- **Dev replay**: a 20 s CDC girl clip was run end to end in `/dev/replay` with
  the earliest model version: detector `ready`, 15 frames analyzed, and on the
  slow headless VM no detector result was fresh inside the 500 ms tracker
  window, so `framesWithModelBoxes` was 0. That replay was not repeated for
  `inhaler-yolo11n-cdc-clean-20270101`. It is not a measured live-camera FPS.
  Live camera behavior on a real phone or laptop is still unverified.

### Higher input-size experiment at 800 px (`training/artifacts/exp_800px.json`)

A 3-epoch fine-tune of the clean 640 px checkpoint at 800 px (batch 12, seed 0,
same expanded dataset) was trained and tested once at export. Validation
fitness (0.1 × mAP@50 + 0.9 × mAP@50-95) peaked at 0.466 (epoch 3), below the
640 px clean model (0.494 at epoch 8), so the 800 px candidate was not selected. On the held-out test split
the 800 px candidate got body mAP@50 0.906 / mAP@50-95 0.742 / recall 0.824,
canister mAP@50 0.106 / mAP@50-95 0.021 / recall 0.207, all-class mAP@50 0.506;
CPU ONNX latency at 800 px was mean 71.4 ms, median 69.9 ms, p95 83.1 ms,
14.0 FPS single-stream (same VM, lighter load than the earlier 640 run; not a
direct speedup comparison). Bigger input did not fix the canister class in this
budget: the 800 px model is slower and weaker than the shipped 640 px model on
both validation and test.

### Press timing check on a real CDC clip (`training/evaluate_press_timing.py`)

Artifact: `training/artifacts/press_timing.json`.

- **Clip:** CDC boy video, 35.0–37.5 s at 10 FPS (25 frames), the app's detector
  schedule. Frames run through the exported ONNX model with the manifest
  thresholds, then through the app's real box association, `DeviceTracker`, and
  `PressTracker` (`training/replay_press_clip.ts`) with no hand or face
  landmarks.
- **Manual label** (30 FPS zoomed review): the index finger pushes the canister
  top down from about 35.8 s, is fully down at **36.1 s**, and lifts off at
  about 36.3–36.5 s. Template tracking shows the demo canister itself stays
  within about 2 px of the actuator through the gesture, so there is almost no
  canister travel to measure.
- **Result:** body boxes on 25/25 frames, canister boxes on 25/25 frames, and
  no missing canister samples. `PressTracker`'s own travel signal peaked at
  **0.0429** (at 35.3 s, in the clip lead-in before the labeled press), below
  the 0.06 rule. `PressTracker` returned **`none`**: no press event and no press
  timestamp, so no timing error can be reported.
- **Breath timing:** not labeled separately. The clip audio is music/voice with
  digital gaps and no usable breath onset, so breath sync is not measured here.
- **CDC girl "1–2 inches" clip** (33.0–41.9 s at 10 and 30 FPS): the canister
  stays within about 2 px of the actuator and the video repeats frames from
  37.5 to 39.4 s; there is no visible press to label in that clip.
- **Meaning:** the press rule works on visible canister travel in unit tests,
  but these CDC demos cannot validate press timing. A real selfie clip with a
  spring-loaded canister is still needed. Missing canister boxes give `unsure`
  and **Not checked**; a visible, static canister gives `none`.

### Ablation (not run)

The landmark-only versus fine-tuned-detector ablation has **not** been run.
Public frames do not have clip-level human step labels, and a headless replay
cannot stand in for a real camera. Protocol:

1. Use held-out clips from participants not seen in training.
2. Run each clip twice through `/dev/replay`: once with the trained ONNX file
   and manifest, once with the model disabled (landmark fallback).
3. Compare step-level decisions for Shake, Position, and Press & breathe against
   a human clip label. Count passes, false passes, and false failures per arm.
4. For Press & breathe, report press-event recall and press-to-breath timing
   error for clips where a press is visible.
5. Report both arms with counts and confidence intervals; keep clips and labels
   out of the public repository.

When that ablation is run, report it as unrun here until it exists.

## Failure cases and limits

- **Canister top is still not dependable.** Held-out CDC girl canister mAP@50 is
  0.190 and recall 0.381; at the applied 0.15 threshold 9 of 21 frames have a
  matching canister box but 20 false canister boxes appear. Commons canister
  fell to mAP@50 0.033. Fingers hide the canister, small boxes need precise
  localization (mAP@50-95 is 0.046), the added labels come from one boy video,
  and validation canister F1 rose while held-out canister mAP@50 fell. If no
  credible canister box is present on a body frame, the press check stays Not
  checked.
- **No press-motion validation.** The CDC boy demo shows a press gesture with
  almost no canister movement, and no public clip has a labeled canister press
  trajectory. In the press timing check the tracker returned `none` (peak
  `PressTracker` travel signal 0.043 at 35.3 s vs the 0.06 rule). PressTracker
  is covered by pure unit tests and this one clip, not by measured real-selfie
  press recall.
- **Body precision trade-off.** The clean retrain raised body recall (CDC girl
  0.619 to 1.000; combined 0.857 to 0.901) but lowered body precision on CDC
  girl frames (0.636 to 0.627) and Commons photos (0.361 to 0.295), and lowered
  Commons body mAP@50 (0.373 to 0.218) and 5IPP body mAP@50-95 (0.925 to 0.874).
  Hand/face context ranking filters some false body boxes, but this trade-off
  is real. Product photos remain out of distribution; 5IPP mAP@50 1.000 is
  tabletop white-trainer data and is not selfie accuracy.
- **Occlusion and blur.** Fingers can hide the canister top. The tracker holds
  boxes for up to 220 ms and PressTracker needs the canister back within 1 s.
  Shaking creates motion blur that can drop boxes.
- **Box geometry.** Boxes are axis-aligned. When only the body is visible, the
  upright angle falls back to the box aspect ratio and cannot measure small
  tilts. With both boxes, the body bottom-center to canister vector gives the
  axis; wide-body sideways frames use a 60° sideways floor so upright CDC
  frames are not misread as tilted.
- **Hand fallback.** The landmark box is a rough guide, not a validated inhaler
  detector. It can jump when the hand rotates and never sees the canister top.
- **Lighting and skin tone.** Public data covers only two children in one CDC
  studio and product/tabletop photos. Performance across skin tones, lighting,
  and home backgrounds is unmeasured. Check subgroup results before any pilot.
- **Inhaler variety.** Brands and shapes differ. The model only knows the
  training distributions above.
- **Audio is not a dose measurement.** The microphone estimates breath start
  and length from loudness. It cannot hear a silent nasal breath, measure lung
  volume, or confirm a dose. Speech and coughs can look like breaths.
- **Not a medical device.** See the safety notice in the app.

## Privacy and safety

- All inference and audio analysis happen in the browser tab. No frames, audio,
  landmarks, or detector results are uploaded, and no analytics are included.
- Local history stores only step labels and short text details for the last
  five tries. It never stores video or audio.
- No speech recognition is used. Audio is sampled for loudness only.
- The app avoids health scores, percentages, red failure screens, and claims
  such as "dose delivered" or "your technique is fixed".

## Reproducing the numbers

```bash
pip install -r training/requirements.txt

# 0. Prepare the YOLO dataset outside the repository (5IPP, CDC frames, Commons
#    photos, synthetic composites). CDC canister pixel boxes, the skip list, and
#    the labeling rule are in training/annotations/cdc_canister_boxes.json.
#    Body-only training positives go in <data dir>/canister_ignore.txt.

# 1. Clean retrain from yolo11n.pt, choose the best checkpoint on validation
#    (fitness = 0.1 * mAP@50 + 0.9 * mAP@50-95), test once, export ONNX,
#    and write test metrics into the manifest. The ignore list is picked up from
#    <data dir>/canister_ignore.txt automatically when present.
python training/train_yolo.py \
  --data /path/to/dataset_final/data.yaml \
  --model yolo11n.pt \
  --epochs 22 --imgsz 640 --batch 16 --patience 8 --workers 2 \
  --name inhaler_yolo_public_clean \
  --model-version inhaler-yolo11n-cdc-clean-20270101
# This run stopped at epoch 16 (patience 8); best.pt is from epoch 8. The script
# above ran the test-once, ONNX export, and manifest steps at completion. If a
# run is stopped early, use finalize_checkpoint.py on the saved best checkpoint.

# 1b. Higher input-size experiment (not selected; validation fitness below the
#     640 model). Export to /tmp so the shipped model and manifest stay unchanged.
python training/train_yolo.py \
  --data /path/to/dataset_final/data.yaml \
  --model training/runs/inhaler_yolo_public_clean/weights/best.pt \
  --epochs 3 --imgsz 800 --batch 12 --patience 2 --workers 2 \
  --name inhaler_yolo_public_clean_800 \
  --model-version inhaler-yolo11n-cdc-clean-800-20270101 \
  --copy-to /tmp/inhaler-data/clean800/inhaler-detector-800.onnx \
  --manifest-out /tmp/inhaler-data/clean800/manifest-800.json
python training/evaluate_onnx.py \
  --model /tmp/inhaler-data/clean800/inhaler-detector-800.onnx \
  --images /path/to/dataset_final/images/test --imgsz 800 --warmup 5 --runs 30 --threads 2 \
  --out /tmp/inhaler-data/clean800/onnx_800.json
# Both train_yolo.py and finalize_checkpoint.py clear classThresholds and
# thresholdNote on export, so always run the threshold calibration below.

# 2. Measure CPU ONNX latency and merge onnxLatency into the manifest.
python training/evaluate_onnx.py \
  --model public/models/inhaler-detector.onnx \
  --images /path/to/dataset_final/images/test \
  --imgsz 640 --warmup 5 --runs 30 --threads 2 \
  --out training/artifacts/onnx_metrics.json \
  --manifest public/models/manifest.json

# 3. Measure per-domain test metrics and merge perDomain into the manifest.
python training/evaluate_domains.py \
  --weights training/runs/<run>/weights/best.pt \
  --dataset /path/to/dataset_final --imgsz 640 \
  --out training/artifacts/domain_metrics.json \
  --manifest public/models/manifest.json

# 4. Calibrate thresholds on validation only and merge classThresholds.
python training/calibrate_thresholds.py \
  --weights training/runs/<run>/weights/best.pt \
  --data /path/to/dataset_final/data.yaml --split val --imgsz 640 \
  --out training/artifacts/threshold_sweep.json \
  --manifest public/models/manifest.json --apply-manifest

# 5. Report the held-out operating point without changing the manifest.
python training/calibrate_thresholds.py \
  --weights training/runs/<run>/weights/best.pt \
  --data /path/to/dataset_final/data.yaml --split test --imgsz 640 \
  --out training/artifacts/threshold_sweep_test.json

# 6. Supplemental CDC canister and gating check.
python training/evaluate_canister_gating.py \
  --weights training/runs/<run>/weights/best.pt \
  --dataset /path/to/dataset_final --split test --prefix cdc_ci \
  --body-thr 0.40 --out training/artifacts/cdc_canister_gating.json

# 7. Press timing check on the CDC boy clip (35.0-37.5 s at 10 FPS; needs ffmpeg and tsx).
python training/evaluate_press_timing.py \
  --video /path/to/cdc_mouth.webm \
  --onnx public/models/inhaler-detector.onnx \
  --manifest public/models/manifest.json \
  --out training/artifacts/press_timing.json

# 8. Check the exported model and artifacts against the frozen baseline
#    (fails on a held-out drop > 0.02 or a false press on the CDC boy clip).
python training/check_regression.py
```

## Version history

| Version | Date | Weights | Test metrics | Notes |
| --- | --- | --- | --- | --- |
| `inhaler-yolo11n-cdc-clean-20270101` | 2027-01-01 | YOLO11n clean retrain from `yolo11n.pt`, 10,575,949 bytes ONNX, SHA-256 `4500cb05…` | Body mAP@50 0.935 / mAP@50-95 0.742, recall 0.901; CDC girl canister mAP@50 0.190 / mAP@50-95 0.046; canister-labeled test mAP@50 0.153; all-class mAP@50 0.541 | Retrained from `yolo11n.pt` on 1,190 train / 153 val images with 28 new CDC boy half-second frames, 8 hard-negative images repeated ×2 more, 16/22 epochs (best epoch 8). CDC girl body recall 0.619→1.000 and mAP@50 0.699→0.950; canister regressed on held-out girl/Commons. 800 px fine-tune tried and rejected (val fitness 0.466 vs 0.494). Press-timing check on CDC boy clip: tracker returned none (peak travel 0.043 at 35.3 s, below 0.06). |
| `inhaler-yolo11n-cdc-20270101` | 2027-01-01 | YOLO11n fine-tune, 10,575,949 bytes ONNX, SHA-256 `40dd5be6…` | Body mAP@50 0.903 / mAP@50-95 0.753; CDC girl canister mAP@50 0.321 / mAP@50-95 0.046; canister-labeled test mAP@50 0.252; overall all-class mAP@50 0.576 | Fine-tuned from `inhaler-yolo11n-public-20270101` with hand-labeled canister boxes on 58 CDC frames (37 boy train/val, 21 girl test). CDC canister AP@50 0.061 to 0.321; body precision dropped on CDC/Commons; press timing still unverified. |
| `inhaler-yolo11n-public-20270101` | 2027-01-01 | YOLO11n fine-tune, 10,575,949 bytes ONNX | Body mAP@50 0.899 / mAP@50-95 0.763; canister subset mAP@50 0.175; overall all-class mAP@50 0.482 | Trained on public data only (5IPP, CDC videos, Wikimedia Commons, synthetic composites). Body detector useful; canister top weak on unseen photos; press unverified. |
| `0.0.0-placeholder` | 2026-12-31 | None (zero-output ONNX graph) | Not measured | Worker, manifest, and landmark fallback wired. |
