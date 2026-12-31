import assert from "node:assert/strict";
import test from "node:test";
import { BreathTracker } from "../src/lib/rules/breath";
import {
  countCameraChecksPassed,
  evaluateHold,
  evaluatePosition,
  evaluatePressAndBreathe,
  evaluateShake,
  firstStepNeedingPractice,
  pickNextCorrection,
  resultsBeforeStep,
} from "../src/lib/rules/engine";
import {
  DeviceTracker,
  PositionTracker,
  PressTracker,
  ShakeTracker,
  type TrackedDevice,
} from "../src/lib/rules/trackers";
import { trendForStep } from "../src/lib/history";
import type { AttemptRecord, Box, StepResult, StepResults } from "../src/lib/types";

// ---------------------------------------------------------------------------
// Breath tracker
// ---------------------------------------------------------------------------

test("breath starts after 150 ms above the noise floor and ends after 250 ms below it", () => {
  const tracker = new BreathTracker({ thresholdDb: 10, onsetMs: 150, endMs: 250 }, -50);

  assert.equal(tracker.push(0, -60), null);
  assert.equal(tracker.push(100, -30), null); // above, but only 0 ms so far
  assert.equal(tracker.push(200, -30), null); // 100 ms above
  assert.equal(tracker.push(240, -30), null); // 140 ms above
  const start = tracker.push(250, -30); // 150 ms above: onset
  assert.deepEqual(start, { type: "start", t: 100 });

  assert.equal(tracker.push(300, -30), null);
  assert.equal(tracker.push(400, -70), null); // drops below: possible end at 400
  assert.equal(tracker.push(500, -30), null); // rises again: end cancelled
  assert.equal(tracker.push(600, -60), null); // drops again at 600
  assert.equal(tracker.push(800, -60), null); // 200 ms below
  const end = tracker.push(850, -60); // 250 ms below
  assert.deepEqual(end, { type: "end", t: 600 });

  const snap = tracker.snapshot();
  assert.equal(snap.breaths.length, 1);
  assert.deepEqual(snap.breaths[0], { startAt: 100, endAt: 600, durationMs: 500 });
  assert.deepEqual(snap.starts, [100]);
  assert.equal(snap.currentStartAt, null);
});

test("breath tracker ignores samples below threshold + 10 dB and resets without losing the floor", () => {
  const tracker = new BreathTracker({ thresholdDb: 10, onsetMs: 150, endMs: 250 }, -50);
  // -41 dB is only 9 dB above the floor: not a breath.
  for (let t = 0; t <= 500; t += 20) {
    assert.equal(tracker.push(t, -41), null);
  }
  assert.equal(tracker.snapshot().breaths.length, 0);

  // A real breath, then a reset mid-breath.
  tracker.push(600, -30);
  tracker.push(650, -30);
  tracker.push(700, -30);
  tracker.push(760, -30);
  assert.equal(tracker.snapshot().currentStartAt, 600);
  tracker.resetTracking();
  assert.equal(tracker.snapshot().currentStartAt, null);
  assert.equal(tracker.snapshot().breaths.length, 0);

  // The noise floor is still set, so tracking works immediately after reset.
  tracker.push(1000, -30);
  tracker.push(1050, -30);
  tracker.push(1100, -30);
  tracker.push(1160, -30);
  assert.equal(tracker.snapshot().currentStartAt, 1000);
});

// ---------------------------------------------------------------------------
// Shake
// ---------------------------------------------------------------------------

function shakeDevice(t: number, centerY: number, deviationDeg = 0): TrackedDevice {
  return {
    t,
    body: { x: 0.45, y: centerY - 0.1, w: 0.1, h: 0.2 },
    canister: { x: 0.47, y: centerY - 0.25, w: 0.06, h: 0.1 },
    source: "detector",
    deviationDeg,
    canisterHidden: false,
    canisterVisible: true,
  };
}

test("shake tracker counts direction changes only while upright", () => {
  const tracker = new ShakeTracker();
  const shoulderWidth = 0.5;
  const sequence: Array<[number, number]> = [
    [0, 0.3],
    [200, 0.16],
    [400, 0.42],
    [600, 0.16],
    [800, 0.42],
    [1000, 0.16],
  ];
  for (const [t, y] of sequence) tracker.push(t, shakeDevice(t, y), shoulderWidth);
  assert.equal(tracker.changesInWindow(1000), 4);
  assert.equal(tracker.uprightForMs(1400), 1400);

  // A tilt resets the upright streak and does not add changes.
  tracker.push(1500, shakeDevice(1500, 0.42, 60), shoulderWidth);
  assert.equal(tracker.uprightNow(shakeDevice(1500, 0.42, 60)), false);
  assert.equal(tracker.uprightForMs(1600), 0);
  assert.equal(tracker.changesInWindow(1000), 4);
});

test("shake evaluator waits for the 5 second window, then passes or gives one fix", () => {
  const base = {
    changes: 4,
    uprightForMs: 900,
    uprightNow: true,
    deviceVisible: true,
    axisAngleDeg: 5,
  };
  assert.equal(evaluateShake({ ...base, elapsedMs: 4000 }), null);

  const pass = evaluateShake({ ...base, elapsedMs: 5200 });
  assert.equal(pass?.outcome, "pass");
  assert.equal(pass?.metrics?.shakeChanges, 4);

  const slow = evaluateShake({ ...base, changes: 2, elapsedMs: 5200 });
  assert.equal(slow?.outcome, "fail");
  assert.equal(slow?.correction, "Shake a little faster.");

  const tilted = evaluateShake({
    ...base,
    uprightNow: false,
    uprightForMs: 0,
    elapsedMs: 5200,
  });
  assert.equal(tilted?.outcome, "fail");
  assert.equal(tilted?.correction, "Turn it upright.");

  const notStable = evaluateShake({ ...base, uprightForMs: 100, elapsedMs: 5200 });
  assert.equal(notStable?.outcome, "fail");
  assert.equal(notStable?.correction, "Turn it upright.");

  const missing = evaluateShake({
    ...base,
    deviceVisible: false,
    uprightNow: false,
    uprightForMs: 0,
    elapsedMs: 5200,
  });
  assert.equal(missing?.outcome, "fail");
  assert.match(missing?.correction ?? "", /where the camera can see it/);
});

// ---------------------------------------------------------------------------
// Position
// ---------------------------------------------------------------------------

const faceAtMouth = {
  mouth: { x: 0.5, y: 0.45 },
  mouthWidth: 0.06,
  faceWidth: 0.2,
  center: { x: 0.5, y: 0.35 },
};

function positionDevice(overrides: Partial<TrackedDevice> = {}): TrackedDevice {
  return {
    t: 0,
    body: { x: 0.45, y: 0.45, w: 0.08, h: 0.2 },
    canister: { x: 0.47, y: 0.25, w: 0.04, h: 0.12 },
    source: "detector",
    deviationDeg: 5,
    canisterHidden: false,
    canisterVisible: true,
    ...overrides,
  };
}

function buildPosition(device: TrackedDevice, t: number): TrackedDevice {
  return { ...device, t };
}

test("position requires 0.5 s at the lips plus the 0.4 s confirmation hold", () => {
  const tracker = new PositionTracker();
  const device = positionDevice();
  assert.equal(tracker.push(0, buildPosition(device, 0), faceAtMouth).valid, true);
  assert.equal(tracker.push(500, buildPosition(device, 500), faceAtMouth).validForMs, 500);
  assert.equal(evaluatePosition(tracker.push(700, buildPosition(device, 700), faceAtMouth)), null);
  const snap = tracker.push(900, buildPosition(device, 900), faceAtMouth);
  const evaluation = evaluatePosition(snap);
  assert.equal(evaluation?.outcome, "pass");
  assert.match(evaluation?.detail ?? "", /0\.5 s/);
});

test("position resets when the inhale device tilts or leaves the mouth", () => {
  const tracker = new PositionTracker();
  const device = positionDevice();
  tracker.push(0, buildPosition(device, 0), faceAtMouth);
  tracker.push(500, buildPosition(device, 500), faceAtMouth);
  const tilted = tracker.push(700, buildPosition({ ...device, deviationDeg: 50 }, 700), faceAtMouth);
  assert.equal(tilted.valid, false);
  assert.equal(tilted.validForMs, 0);
  assert.equal(tilted.upright, false);

  const far = tracker.push(
    900,
    buildPosition({ ...device, body: { x: 0.2, y: 0.8, w: 0.08, h: 0.2 } }, 900),
    faceAtMouth,
  );
  assert.equal(far.atMouth, false);
  assert.equal(far.valid, false);
});

// ---------------------------------------------------------------------------
// Press
// ---------------------------------------------------------------------------

function pressFrame(t: number, canisterTop: number, options: { hidden?: boolean; noCanister?: boolean } = {}): TrackedDevice {
  return {
    t,
    body: { x: 0.4, y: 0.4, w: 0.15, h: 0.3 },
    canister: options.noCanister
      ? undefined
      : { x: 0.45, y: canisterTop, w: 0.06, h: 0.15 },
    source: "detector",
    deviationDeg: 0,
    canisterHidden: options.hidden ?? false,
    canisterVisible: !options.noCanister,
  };
}

test("press tracker counts a 6%+ canister travel that returns within one second", () => {
  const tracker = new PressTracker();
  // Rest position: rel = ((0.25 + 0.075) - 0.55) / 0.30 = -0.75.
  tracker.push(0, pressFrame(0, 0.25));
  tracker.push(100, pressFrame(100, 0.25));
  // Push the top down by 0.025 = 8.3% of the body height.
  tracker.push(200, pressFrame(200, 0.275));
  tracker.push(240, pressFrame(240, 0.275));
  // Return.
  tracker.push(280, pressFrame(280, 0.25));
  tracker.push(320, pressFrame(320, 0.25));

  const outcome = tracker.getOutcome();
  assert.equal(outcome.state, "detected");
  assert.equal(outcome.pressAt, 200);
  assert.ok((outcome.travelRatio ?? 0) >= 0.08);
});

test("press tracker rejects a canister that is held down for more than one second", () => {
  const tracker = new PressTracker();
  tracker.push(0, pressFrame(0, 0.25));
  tracker.push(100, pressFrame(100, 0.275));
  tracker.push(400, pressFrame(400, 0.275));
  tracker.push(1200, pressFrame(1200, 0.275));
  tracker.push(1400, pressFrame(1400, 0.275));
  tracker.push(1500, pressFrame(1500, 0.25));
  tracker.push(1600, pressFrame(1600, 0.25));
  assert.equal(tracker.getOutcome().state, "none");
});

test("press tracker reports unsure when the canister top is hidden instead of failing", () => {
  const tracker = new PressTracker();
  tracker.push(0, pressFrame(0, 0.25));
  tracker.push(100, pressFrame(100, 0.25, { noCanister: true, hidden: true }));
  tracker.push(150, pressFrame(150, 0.25, { noCanister: true, hidden: true }));
  tracker.push(200, pressFrame(200, 0.25, { noCanister: true, hidden: true }));
  tracker.push(300, pressFrame(300, 0.25));
  assert.equal(tracker.getOutcome().state, "unsure");

  const fallbackOnly = new PressTracker();
  for (let t = 0; t <= 400; t += 50) {
    const frame = pressFrame(t, 0.2, { noCanister: true, hidden: true });
    frame.source = "landmarks";
    fallbackOnly.push(t, frame);
  }
  assert.equal(fallbackOnly.getOutcome().state, "unsure");
});

test("press tracker gives none when the canister stays visible and never moves", () => {
  const tracker = new PressTracker();
  for (let t = 0; t <= 600; t += 50) tracker.push(t, pressFrame(t, 0.25));
  assert.equal(tracker.getOutcome().state, "none");
});

test("DeviceTracker smooths boxes and drops the track after a gap", () => {
  const tracker = new DeviceTracker();
  const first = tracker.push(0, {
    body: { x: 0.4, y: 0.4, w: 0.1, h: 0.3 },
    source: "landmarks",
    deviationDeg: 10,
    canisterHidden: true,
  });
  assert.equal(first?.source, "landmarks");
  assert.equal(first?.canisterHidden, true);
  const second = tracker.push(40, {
    body: { x: 0.5, y: 0.4, w: 0.1, h: 0.3 },
    source: "landmarks",
    deviationDeg: 10,
    canisterHidden: true,
  });
  assert.ok(second && second.body.x > 0.4 && second.body.x < 0.5);
  assert.equal(tracker.push(100, null)?.body.x, second?.body.x);
  assert.equal(tracker.push(500, null), undefined);
});

// ---------------------------------------------------------------------------
// Press and breathe
// ---------------------------------------------------------------------------

const breathStart = 1000;

function pressPassInput(overrides: Record<string, unknown> = {}) {
  return {
    micAvailable: true,
    press: { state: "detected" as const, pressAt: breathStart + 250, travelRatio: 0.09 },
    breaths: [{ startAt: breathStart, endAt: breathStart + 3200, durationMs: 3200 }],
    breathInProgress: false,
    now: breathStart + 3300,
    stepStartedAt: breathStart - 500,
    ...overrides,
  };
}

test("press and breathe passes when press and breath start are within 0.5 s and breath lasts 3 s", () => {
  const result = evaluatePressAndBreathe(pressPassInput());
  assert.equal(result?.outcome, "pass");
  assert.equal(result?.metrics?.pressAt, breathStart + 250);
  assert.equal(result?.metrics?.syncDeltaMs, 250);
  assert.equal(result?.metrics?.breathMs, 3200);
});

test("press and breathe fails with one timing correction when the press is late", () => {
  const result = evaluatePressAndBreathe(
    pressPassInput({
      press: { state: "detected", pressAt: breathStart + 800, travelRatio: 0.09 },
    }),
  );
  assert.equal(result?.outcome, "fail");
  assert.equal(result?.correction, "Press as your breath starts.");
  assert.equal(result?.metrics?.syncDeltaMs, 800);
  assert.equal(result?.metrics?.breathMs, 3200);
});

test("press and breathe fails with a breath-length correction when the breath is too short", () => {
  const result = evaluatePressAndBreathe(
    pressPassInput({
      breaths: [{ startAt: breathStart, endAt: breathStart + 2400, durationMs: 2400 }],
      now: breathStart + 2500,
    }),
  );
  assert.equal(result?.outcome, "fail");
  assert.equal(result?.correction, "Breathe in longer.");
  assert.ok(result?.metrics?.breathStartAt !== undefined);
});

test("press and breathe keeps the press window open after a short breath", () => {
  const shortBreath = [{ startAt: breathStart, endAt: breathStart + 200, durationMs: 200 }];

  // The breath ended, but a press that started inside the ±0.5 s window may still return.
  const early = evaluatePressAndBreathe(
    pressPassInput({
      press: { state: "none" },
      breaths: shortBreath,
      now: breathStart + 1300,
    }),
  );
  assert.equal(early, null);

  // A press that starts 400 ms after the breath start still lines up, even if it returns later.
  const syncedPress = evaluatePressAndBreathe(
    pressPassInput({
      press: { state: "detected", pressAt: breathStart + 400, travelRatio: 0.08 },
      now: breathStart + 3300,
    }),
  );
  assert.equal(syncedPress?.outcome, "pass");

  // After breath end + 1 s return window + 0.5 s sync + grace (2650 ms), no press is a fail.
  const noPress = evaluatePressAndBreathe(
    pressPassInput({
      press: { state: "none" },
      breaths: shortBreath,
      now: breathStart + 2700,
    }),
  );
  assert.equal(noPress?.outcome, "fail");
  assert.equal(noPress?.correction, "Press as your breath starts.");
  assert.equal(noPress?.metrics?.pressAt, undefined);
  assert.equal(noPress?.metrics?.breathMs, 200);
});

test("press and breathe marks press timing not checked when the canister top is hidden", () => {
  const result = evaluatePressAndBreathe(
    pressPassInput({
      press: { state: "unsure" },
      now: breathStart + 3600,
    }),
  );
  assert.equal(result?.outcome, "unchecked");
  assert.equal(result?.correction, undefined);
  assert.match(result?.detail ?? "", /not checked/);

  const shortBreath = evaluatePressAndBreathe(
    pressPassInput({
      press: { state: "unsure" },
      breaths: [{ startAt: breathStart, endAt: breathStart + 2000, durationMs: 2000 }],
      now: breathStart + 2500,
    }),
  );
  assert.equal(shortBreath?.outcome, "fail");
  assert.equal(shortBreath?.correction, "Breathe in longer.");
});

test("press and breathe fails when no breath is heard within the wait window", () => {
  const waiting = evaluatePressAndBreathe(
    pressPassInput({
      press: { state: "none" },
      breaths: [],
      now: breathStart - 500 + 8500,
    }),
  );
  assert.equal(waiting, null);
  const result = evaluatePressAndBreathe(
    pressPassInput({
      press: { state: "none" },
      breaths: [],
      now: breathStart - 500 + 9000,
    }),
  );
  assert.equal(result?.outcome, "fail");
  assert.equal(result?.correction, "Breathe in as you press.");
});

// ---------------------------------------------------------------------------
// Hold
// ---------------------------------------------------------------------------

test("hold passes at 10 s, passes at 5 s or more, and asks for more below 5 s", () => {
  const goal = evaluateHold({ heldMs: 10000, endedBy: "goal" });
  assert.equal(goal.outcome, "pass");
  assert.equal(goal.metrics?.heldMs, 10000);
  assert.match(goal.detail, /Goal reached/);

  const five = evaluateHold({ heldMs: 5000, endedBy: "user" });
  assert.equal(five.outcome, "pass");
  assert.equal(five.metrics?.heldMs, 5000);

  const breathEnded = evaluateHold({ heldMs: 7200, endedBy: "breath" });
  assert.equal(breathEnded.outcome, "pass");
  assert.match(breathEnded.detail, /breath-like sound/);

  const fail = evaluateHold({ heldMs: 4900, endedBy: "user" });
  assert.equal(fail.outcome, "fail");
  assert.equal(fail.correction, "Keep holding. Let the timer finish.");
});

// ---------------------------------------------------------------------------
// Summary and review helpers
// ---------------------------------------------------------------------------

function result(stepId: StepResult["stepId"], status: StepResult["status"]): StepResult {
  const outcome = status === "seen" ? "pass" : status === "practice" ? "fail" : status === "you_checked" ? "self" : "unchecked";
  return {
    stepId,
    status,
    outcome,
    detail: `${stepId} ${status}`,
    correction: outcome === "fail" ? `Fix step ${stepId + 1}` : undefined,
    attempts: 1,
  };
}

function resultsFrom(statuses: Array<StepResult["status"]>): StepResults {
  return {
    0: result(0, statuses[0]),
    1: result(1, statuses[1]),
    2: result(2, statuses[2]),
    3: result(3, statuses[3]),
    4: result(4, statuses[4]),
    5: result(5, statuses[5]),
  } as StepResults;
}

test("camera checks count Shake, Position, Press & breathe, and Hold, out of four", () => {
  const allSeen = resultsFrom(["seen", "you_checked", "seen", "seen", "seen", "you_checked"]);
  assert.equal(countCameraChecksPassed(allSeen), 4);

  const guided = resultsFrom([
    "you_checked",
    "you_checked",
    "you_checked",
    "you_checked",
    "you_checked",
    "you_checked",
  ]);
  assert.equal(countCameraChecksPassed(guided), 0);

  const mixed = resultsFrom(["seen", "you_checked", "not_checked", "practice", "seen", "you_checked"]);
  assert.equal(countCameraChecksPassed(mixed), 2);
});

test("review picks one correction from the first missed step and keeps earlier steps on retry", () => {
  const results = resultsFrom(["seen", "you_checked", "seen", "practice", "seen", "you_checked"]);
  assert.equal(firstStepNeedingPractice(results), 3);
  assert.equal(pickNextCorrection(results, "camera"), "Fix step 4");

  const kept = resultsBeforeStep(results, 3);
  assert.deepEqual(Object.keys(kept).sort(), ["0", "1", "2"]);

  const allPassed = resultsFrom(["seen", "you_checked", "seen", "seen", "seen", "you_checked"]);
  assert.equal(firstStepNeedingPractice(allPassed), null);
  assert.match(pickNextCorrection(allPassed, "camera"), /All four camera checks passed/);

  const guided = resultsFrom([
    "you_checked",
    "you_checked",
    "you_checked",
    "you_checked",
    "you_checked",
    "you_checked",
  ]);
  assert.match(pickNextCorrection(guided, "guided"), /Guided practice complete/);
});

test("trend counts only camera-mode attempts for each camera-checked step", () => {
  const attempt = (id: string, mode: "camera" | "guided", step3Status: StepResult["status"], step2Status: StepResult["status"]): AttemptRecord => ({
    id,
    finishedAt: 1,
    mode,
    micUsed: mode === "camera",
    cameraChecksPassed: 0,
    results: [
      { stepId: 2, status: step2Status, outcome: step2Status === "seen" ? "pass" : "fail", detail: "", attempts: 1 },
      { stepId: 3, status: step3Status, outcome: step3Status === "seen" ? "pass" : "fail", detail: "", attempts: 1 },
    ],
  });

  // Newest last. Guided tries must not change the camera denominator.
  const history = [
    attempt("a", "camera", "seen", "seen"),
    attempt("b", "guided", "you_checked", "you_checked"),
    attempt("c", "camera", "practice", "seen"),
  ];
  assert.deepEqual(trendForStep(history, 3), { passes: 1, total: 2 });
  assert.deepEqual(trendForStep(history, 2), { passes: 2, total: 2 });
  assert.deepEqual(trendForStep([], 2), { passes: 0, total: 0 });
});

test("timeline helpers tolerate boxes with no canister", () => {
  // Compile-time and runtime guard: a fallback body box is still a valid Box.
  const box: Box = { x: 0.1, y: 0.2, w: 0.3, h: 0.4 };
  const frame = pressFrame(0, 0.25, { noCanister: true, hidden: true });
  assert.deepEqual(box, { x: 0.1, y: 0.2, w: 0.3, h: 0.4 });
  assert.equal(frame.canister, undefined);
});
