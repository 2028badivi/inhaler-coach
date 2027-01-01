/**
 * Replays detector boxes from a clip through the app's real box association,
 * device smoother, and press detector. Used by training/evaluate_press_timing.py.
 *
 * Usage:
 *   npx tsx training/replay_press_clip.ts <detections.json> <labelPressAtS> <out.json>
 *
 * The offline replay has no MediaPipe hand/face landmarks, so it mirrors the
 * detector-only path of VisionAnalyzer.analyze before the trackers see a frame.
 */
import fs from "node:fs";
import { associateDetectorBoxes, canisterDeviationDeg } from "../src/lib/vision/geometry";
import { DeviceTracker, PressTracker } from "../src/lib/rules/trackers";
import type { DeviceObservation, DetectorBox } from "../src/lib/types";

interface DetectionFrame {
  t: number;
  boxes: DetectorBox[];
}

interface Detections {
  modelVersion: string | null;
  inputSize: number;
  thresholds: Record<string, number>;
  frames: DetectionFrame[];
}

const [detPath, labelArg, outPath] = process.argv.slice(2);
if (!detPath || !outPath) {
  console.error("Usage: npx tsx training/replay_press_clip.ts <detections.json> <labelPressAtS> <out.json>");
  process.exit(2);
}
const labelPressAt = labelArg && labelArg !== "-" ? Number(labelArg) : NaN;
const det = JSON.parse(fs.readFileSync(detPath, "utf8")) as Detections;

const device = new DeviceTracker();
const press = new PressTracker();
const trace: Array<Record<string, unknown>> = [];
let firstDetectedAtMs: number | null = null;

for (const fr of det.frames) {
  const t = Math.round(fr.t * 1000);
  const { body: bodyBox, canister: canisterBox } = associateDetectorBoxes(fr.boxes, { hands: [], face: null });
  let observation: DeviceObservation | null = null;
  if (bodyBox) {
    const body = { x: bodyBox.x, y: bodyBox.y, w: bodyBox.w, h: bodyBox.h };
    if (canisterBox) {
      const canister = { x: canisterBox.x, y: canisterBox.y, w: canisterBox.w, h: canisterBox.h };
      observation = {
        body,
        canister,
        source: "detector",
        deviationDeg: canisterDeviationDeg(body, canister),
        canisterHidden: false,
      };
    } else {
      observation = {
        body,
        canister: null,
        source: "detector",
        deviationDeg: body.h >= body.w * 1.1 ? 0 : 90,
        canisterHidden: false,
      };
    }
  }

  const tracked = device.push(t, observation);
  press.push(t, tracked);
  const outcome = press.getOutcome();
  // Read the tracker's own travel signal instead of recomputing it here.
  const signal = press.getTravelSignal();
  const rel =
    tracked?.canister !== undefined
      ? Number(
          (
            (tracked.canister.y + tracked.canister.h / 2 - (tracked.body.y + tracked.body.h)) /
            tracked.body.h
          ).toFixed(4),
        )
      : null;
  trace.push({
    t: fr.t,
    body: !!bodyBox,
    canister: !!canisterBox,
    bodyH: tracked ? Number(tracked.body.h.toFixed(5)) : null,
    rel,
    state: outcome.state,
    pressAt: outcome.pressAt ?? null,
    travelRatio: signal.lastTravel !== null ? Number(signal.lastTravel.toFixed(4)) : null,
  });
  if (outcome.state === "detected" && outcome.pressAt != null && firstDetectedAtMs === null) {
    firstDetectedAtMs = outcome.pressAt;
  }
}

const outcome = press.getOutcome();
const signal = press.getTravelSignal();
const result = {
  modelVersion: det.modelVersion,
  inputSize: det.inputSize,
  thresholds: det.thresholds,
  frames: det.frames.length,
  framesWithBody: trace.filter((row) => row.body).length,
  framesWithCanister: trace.filter((row) => row.canister).length,
  framesWithBodyAndCanister: trace.filter((row) => row.body && row.canister).length,
  outcome,
  firstDetectedAtMs,
  labelPressAtMs: Number.isFinite(labelPressAt) ? Math.round(labelPressAt * 1000) : null,
  timingErrorMs:
    firstDetectedAtMs !== null && Number.isFinite(labelPressAt)
      ? firstDetectedAtMs - Math.round(labelPressAt * 1000)
      : null,
  maxTravelRatio: Number(signal.maxTravel.toFixed(4)),
  maxTravelAtS: signal.maxTravelAt !== null ? signal.maxTravelAt / 1000 : null,
  travelSignal: "PressTracker.getTravelSignal()",
  trace,
};
fs.writeFileSync(outPath, JSON.stringify(result, null, 1));
console.log(
  JSON.stringify({
    outcome: result.outcome,
    framesWithBody: result.framesWithBody,
    framesWithCanister: result.framesWithCanister,
    firstDetectedAtMs: result.firstDetectedAtMs,
    timingErrorMs: result.timingErrorMs,
    maxTravelRatio: result.maxTravelRatio,
    maxTravelAtS: result.maxTravelAtS,
  }),
);
