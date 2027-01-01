import assert from "node:assert/strict";
import test from "node:test";
import { DeviceTracker, PressTracker, type TrackedDevice } from "../src/lib/rules/trackers";
import type { DetectorBox, FaceInfo, Point } from "../src/lib/types";
import {
  associateDetectorBoxes,
  boxContainment,
  boxIou,
  canisterDeviationDeg,
  scoreBodyBox,
} from "../src/lib/vision/geometry";

function box(partial: Partial<DetectorBox> & Pick<DetectorBox, "label" | "x" | "y" | "w" | "h">): DetectorBox {
  return { score: 0.5, ...partial };
}

test("associateDetectorBoxes picks the highest scoring body and keeps its canister", () => {
  const result = associateDetectorBoxes([
    box({ label: "inhaler_body", x: 0.4, y: 0.4, w: 0.18, h: 0.25, score: 0.8 }),
    box({ label: "inhaler_body", x: 0.05, y: 0.05, w: 0.12, h: 0.18, score: 0.4 }),
    box({ label: "canister_top", x: 0.455, y: 0.355, w: 0.07, h: 0.09, score: 0.7 }),
  ]);
  assert.equal(result.body?.score, 0.8);
  assert.equal(result.canister?.score, 0.7);
});

test("canister association rejects a canister box from another object", () => {
  const body = box({ label: "inhaler_body", x: 0.4, y: 0.4, w: 0.18, h: 0.25, score: 0.8 });
  const nearby = box({ label: "canister_top", x: 0.455, y: 0.35, w: 0.07, h: 0.1, score: 0.6 });
  const far = box({ label: "canister_top", x: 0.05, y: 0.1, w: 0.08, h: 0.1, score: 0.9 });

  const paired = associateDetectorBoxes([body, nearby, far]);
  assert.equal(paired.canister?.score, 0.6);

  const onlyFar = associateDetectorBoxes([body, far]);
  assert.equal(onlyFar.body?.score, 0.8);
  assert.equal(onlyFar.canister, null);
});

test("canister association rejects an oversized canister box that covers the arm", () => {
  const body = box({ label: "inhaler_body", x: 0.4, y: 0.4, w: 0.18, h: 0.25, score: 0.8 });
  const armBox = box({ label: "canister_top", x: 0.42, y: 0.36, w: 0.12, h: 0.4, score: 0.6 });
  const result = associateDetectorBoxes([body, armBox]);
  assert.equal(result.body?.score, 0.8);
  assert.equal(result.canister, null);
});

test("hand and face context breaks close calls between body boxes", () => {
  const farBody = box({ label: "inhaler_body", x: 0.05, y: 0.08, w: 0.16, h: 0.2, score: 0.62 });
  const heldBody = box({ label: "inhaler_body", x: 0.58, y: 0.42, w: 0.16, h: 0.22, score: 0.58 });
  const hand: Point[] = Array.from({ length: 21 }, (_, index) => ({
    x: index === 0 ? 0.64 : 0.66,
    y: 0.5,
  }));
  const face: FaceInfo = {
    mouth: { x: 0.52, y: 0.42 },
    mouthWidth: 0.06,
    faceWidth: 0.2,
    center: { x: 0.52, y: 0.34 },
  };

  assert.ok(scoreBodyBox(heldBody, { hands: [hand], face }) > scoreBodyBox(farBody, { hands: [hand], face }));
  const result = associateDetectorBoxes([farBody, heldBody], { hands: [hand], face });
  assert.equal(result.body, heldBody);
});

test("implausible tiny, giant, or invalid boxes are ignored", () => {
  const tiny = box({ label: "inhaler_body", x: 0.5, y: 0.5, w: 0.005, h: 0.005, score: 0.99 });
  const giant = box({ label: "inhaler_body", x: 0, y: 0, w: 0.95, h: 0.95, score: 0.98 });
  const nan = box({ label: "inhaler_body", x: Number.NaN, y: 0.4, w: 0.2, h: 0.2, score: 0.97 });
  const good = box({ label: "inhaler_body", x: 0.4, y: 0.4, w: 0.18, h: 0.25, score: 0.5 });

  assert.equal(associateDetectorBoxes([tiny, giant, nan]).body, null);
  assert.equal(associateDetectorBoxes([tiny, giant, nan, good]).body, good);
  assert.equal(associateDetectorBoxes(null).body, null);
});

test("box overlap helpers are bounded and symmetric for IoU", () => {
  const a = { x: 0.1, y: 0.1, w: 0.2, h: 0.2 };
  const b = { x: 0.2, y: 0.2, w: 0.2, h: 0.2 };
  assert.ok(Math.abs(boxIou(a, b) - 1 / 7) < 1e-9);
  assert.equal(boxIou(a, b), boxIou(b, a));
  assert.equal(boxContainment({ x: 0.15, y: 0.15, w: 0.05, h: 0.05 }, a), 1);
  assert.ok(Math.abs(boxContainment(a, b) - 0.25) < 1e-9);
});

test("canister axis stays upright when a side-view canister sits off-center", () => {
  const body = { x: 0.4, y: 0.3, w: 0.07, h: 0.2 };
  // Side-view box: the canister is high and slightly left of the body center.
  const canister = { x: 0.385, y: 0.245, w: 0.04, h: 0.07 };
  assert.ok(canisterDeviationDeg(body, canister) < 25);
});

test("canister axis keeps a sideways floor for a wide body box", () => {
  const body = { x: 0.3, y: 0.4, w: 0.2, h: 0.1 };
  const canister = { x: 0.33, y: 0.39, w: 0.07, h: 0.07 };
  assert.ok(canisterDeviationDeg(body, canister) >= 55);
});

test("canister axis reports an inverted canister as tilted", () => {
  const body = { x: 0.4, y: 0.3, w: 0.08, h: 0.2 };
  const canister = { x: 0.41, y: 0.53, w: 0.04, h: 0.05 };
  assert.ok(canisterDeviationDeg(body, canister) > 90);
});

test("DeviceTracker snaps when the box source changes instead of blending old geometry", () => {
  const tracker = new DeviceTracker();
  tracker.push(0, {
    body: { x: 0.1, y: 0.1, w: 0.1, h: 0.2 },
    source: "landmarks",
    deviationDeg: 10,
    canisterHidden: true,
  });
  const detector = tracker.push(40, {
    body: { x: 0.6, y: 0.3, w: 0.15, h: 0.25 },
    canister: { x: 0.65, y: 0.25, w: 0.05, h: 0.1 },
    source: "detector",
    deviationDeg: 4,
    canisterHidden: false,
  });
  assert.equal(detector?.source, "detector");
  assert.deepEqual(detector?.body, { x: 0.6, y: 0.3, w: 0.15, h: 0.25 });
  assert.equal(detector?.canisterVisible, true);
});

test("PressTracker uses body bottom so whole-device boxes still detect a press", () => {
  const tracker = new PressTracker();
  const frame = (t: number, bodyY: number, bodyH: number, canisterY: number): TrackedDevice => ({
    t,
    // The model may box the whole device, so the body top moves down with the canister.
    body: { x: 0.4, y: bodyY, w: 0.14, h: bodyH },
    canister: { x: 0.45, y: canisterY, w: 0.06, h: 0.12 },
    source: "detector",
    deviationDeg: 0,
    canisterHidden: false,
    canisterVisible: true,
  });

  // Rest: body bottom = 0.7, height = 0.6, canister center = 0.16.
  tracker.push(0, frame(0, 0.1, 0.6, 0.1));
  tracker.push(100, frame(100, 0.1, 0.6, 0.1));
  // Press moves the canister and the body's top edge down by 0.04 (6.7% of body height).
  tracker.push(200, frame(200, 0.14, 0.56, 0.14));
  tracker.push(230, frame(230, 0.14, 0.56, 0.14));
  tracker.push(280, frame(280, 0.1, 0.6, 0.1));
  tracker.push(320, frame(320, 0.1, 0.6, 0.1));

  const outcome = tracker.getOutcome();
  assert.equal(outcome.state, "detected");
  assert.equal(outcome.pressAt, 200);
  assert.ok((outcome.travelRatio ?? 0) >= 0.06);
});

function pressDevice(t: number, canisterY: number, withCanister = true): TrackedDevice {
  return {
    t,
    body: { x: 0.4, y: 0.1, w: 0.14, h: 0.6 },
    canister: withCanister ? { x: 0.45, y: canisterY, w: 0.06, h: 0.12 } : undefined,
    source: "detector",
    deviationDeg: 0,
    canisterHidden: !withCanister,
    canisterVisible: withCanister,
  };
}

test("PressTracker reports unsure when canister detection drops after being seen", () => {
  const tracker = new PressTracker();
  tracker.push(0, pressDevice(0, 0.1));
  tracker.push(100, pressDevice(100, 0.1));
  tracker.push(200, pressDevice(200, 0.1, false));
  tracker.push(300, pressDevice(300, 0.1));
  assert.equal(tracker.getOutcome().state, "unsure");
});

test("PressTracker reports unsure when a press is interrupted by a missing canister", () => {
  const tracker = new PressTracker();
  tracker.push(0, pressDevice(0, 0.1));
  tracker.push(100, pressDevice(100, 0.1));
  tracker.push(200, pressDevice(200, 0.14));
  tracker.push(230, pressDevice(230, 0.14, false));
  tracker.push(300, pressDevice(300, 0.1));
  assert.equal(tracker.getOutcome().state, "unsure");
});

test("PressTracker reports none only when the canister stays visible and never travels", () => {
  const tracker = new PressTracker();
  tracker.push(0, pressDevice(0, 0.1));
  tracker.push(100, pressDevice(100, 0.1));
  tracker.push(200, pressDevice(200, 0.1));
  tracker.push(300, pressDevice(300, 0.1));
  assert.equal(tracker.getOutcome().state, "none");
});
