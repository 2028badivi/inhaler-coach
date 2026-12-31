import { CAMERA_CHECKED_STEPS, COACH_CONFIG } from "../../config/coach";
import { STEPS } from "../../content/steps";
import type {
  BreathEvent,
  Mode,
  StepEvaluation,
  StepId,
  StepResult,
  StepResults,
  TimingMetrics,
} from "../types";
import type { PressOutcome, PositionSnapshot } from "./trackers";

export function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

export function formatSyncDelta(ms: number): string {
  const abs = Math.abs(ms);
  if (abs < 50) return "at the same time";
  return `${(abs / 1000).toFixed(1)} s ${ms < 0 ? "before" : "after"}`;
}

// ---------------------------------------------------------------------------
// Step 1: Shake
// ---------------------------------------------------------------------------

export interface ShakeInput {
  elapsedMs: number;
  changes: number;
  uprightForMs: number;
  uprightNow: boolean;
  deviceVisible: boolean;
  axisAngleDeg: number;
}

export function evaluateShake(input: ShakeInput): StepEvaluation | null {
  const cfg = COACH_CONFIG.shake;
  if (input.elapsedMs + 1 < cfg.windowMs + cfg.evaluateGraceMs) return null;

  const metrics: TimingMetrics = {
    shakeChanges: input.changes,
    axisAngleDeg: Math.round(input.axisAngleDeg),
  };

  if (input.changes >= cfg.minDirectionChanges && input.uprightForMs >= cfg.successHoldMs) {
    return {
      outcome: "pass",
      detail: `${input.changes} up/down direction changes in 5 seconds. Upright within ±${cfg.uprightToleranceDeg}°.`,
      metrics,
    };
  }

  if (!input.deviceVisible) {
    return {
      outcome: "fail",
      correction: "Hold the inhaler upright where the camera can see it.",
      detail: "The camera lost the inhaler during the 5 seconds.",
      metrics,
    };
  }

  if (!input.uprightNow) {
    return {
      outcome: "fail",
      correction: "Turn it upright.",
      detail: `Keep the inhaler within ±${cfg.uprightToleranceDeg}° of upright while you shake.`,
      metrics,
    };
  }

  if (input.changes < cfg.minDirectionChanges) {
    return {
      outcome: "fail",
      correction: "Shake a little faster.",
      detail: `Saw ${input.changes} of ${cfg.minDirectionChanges} up/down direction changes in 5 seconds.`,
      metrics,
    };
  }

  return {
    outcome: "fail",
    correction: "Turn it upright.",
    detail: `Keep the inhaler upright for the last ${seconds(cfg.successHoldMs)} of the check.`,
    metrics,
  };
}

// ---------------------------------------------------------------------------
// Step 3: Position
// ---------------------------------------------------------------------------

export function evaluatePosition(snapshot: PositionSnapshot): StepEvaluation | null {
  const cfg = COACH_CONFIG.position;
  const required = cfg.holdMs + cfg.successHoldMs;
  if (!snapshot.valid || snapshot.validForMs + 1 < required) return null;

  return {
    outcome: "pass",
    detail: `Mouthpiece at your lips for ${seconds(cfg.holdMs)}, then held steady, upright within ±${cfg.uprightToleranceDeg}°.`,
    metrics: { axisAngleDeg: Math.round(snapshot.axisAngleDeg) },
  };
}

// ---------------------------------------------------------------------------
// Step 4: Press and breathe
// ---------------------------------------------------------------------------

export interface PressBreathInput {
  micAvailable: boolean;
  press: PressOutcome;
  breaths: BreathEvent[];
  breathInProgress: boolean;
  now: number;
  stepStartedAt: number;
}

export function evaluatePressAndBreathe(input: PressBreathInput): StepEvaluation | null {
  const cfg = COACH_CONFIG.press;
  if (!input.micAvailable) return null;

  const breath = input.breaths.find(
    (item) => item.startAt >= input.stepStartedAt - 1 && item.endAt <= input.now,
  );
  const press = input.press;

  if (!breath) {
    const waited = input.now - input.stepStartedAt;
    if (waited < cfg.maxWaitMs) return null;
    if (input.breathInProgress && waited < cfg.maxWaitMs + 3000) return null;
    return {
      outcome: "fail",
      correction: "Breathe in as you press.",
      detail: "No breath was heard. Press once at the start of a slow breath in.",
    };
  }

  const durationMs = breath.endAt - breath.startAt;
  const pressAt = press.state === "detected" ? press.pressAt : undefined;
  const delta = pressAt !== undefined ? pressAt - breath.startAt : undefined;

  // Wait until a valid press has had time to finish and return.
  const baseDecisionAt = breath.endAt + cfg.evaluateDelayMs;
  let decisionAt = baseDecisionAt;
  if (press.state === "none") {
    decisionAt = Math.max(
      baseDecisionAt,
      breath.startAt + cfg.syncToleranceMs + cfg.returnWithinMs + cfg.lateWaitMs,
    );
  } else if (press.state === "unsure") {
    decisionAt = Math.max(baseDecisionAt, breath.endAt + 250);
  }
  if (input.now < decisionAt) return null;

  const baseMetrics: TimingMetrics = {
    breathStartAt: breath.startAt,
    breathEndAt: breath.endAt,
    breathMs: durationMs,
  };

  if (press.state === "detected" && pressAt !== undefined && delta !== undefined) {
    const metrics: TimingMetrics = {
      ...baseMetrics,
      pressAt,
      syncDeltaMs: delta,
      travelRatio: press.travelRatio,
    };

    if (Math.abs(delta) > cfg.syncToleranceMs) {
      return {
        outcome: "fail",
        correction: "Press as your breath starts.",
        detail: `The press came ${formatSyncDelta(delta)} the breath started. Aim for within ${(cfg.syncToleranceMs / 1000).toFixed(1)} s.`,
        metrics,
      };
    }

    if (durationMs < cfg.minBreathMs) {
      return {
        outcome: "fail",
        correction: "Breathe in longer.",
        detail: `The press lined up, but the breath lasted ${seconds(durationMs)}. Aim for at least ${seconds(cfg.minBreathMs)}.`,
        metrics,
      };
    }

    return {
      outcome: "pass",
      detail: `Press and breath start were ${Math.abs(delta)} ms apart. Breath lasted ${seconds(durationMs)}.`,
      metrics,
    };
  }

  if (press.state === "unsure") {
    const metrics: TimingMetrics = { ...baseMetrics };
    if (durationMs < cfg.minBreathMs) {
      return {
        outcome: "fail",
        correction: "Breathe in longer.",
        detail: `The breath lasted ${seconds(durationMs)}. Aim for at least ${seconds(cfg.minBreathMs)}. Press timing was not checked.`,
        metrics,
      };
    }
    return {
      outcome: "unchecked",
      detail: `The canister top was hidden, so press timing was not checked. Breath lasted ${seconds(durationMs)}.`,
      metrics,
    };
  }

  return {
    outcome: "fail",
    correction: "Press as your breath starts.",
    detail: `No canister press was seen. The breath lasted ${seconds(durationMs)}.`,
    metrics: { ...baseMetrics },
  };
}

// ---------------------------------------------------------------------------
// Step 5: Hold
// ---------------------------------------------------------------------------

export interface HoldInput {
  heldMs: number;
  endedBy: "goal" | "breath" | "user";
}

export function evaluateHold(input: HoldInput): StepEvaluation {
  const cfg = COACH_CONFIG.hold;
  const held = Math.max(0, input.heldMs);
  const metrics: TimingMetrics = { heldMs: Math.min(held, cfg.goalMs) };

  if (input.endedBy === "goal" || held >= cfg.goalMs) {
    return {
      outcome: "pass",
      detail: `Held for ${seconds(cfg.goalMs)}. Goal reached.`,
      metrics: { heldMs: cfg.goalMs },
    };
  }

  if (held >= cfg.passMs) {
    const how =
      input.endedBy === "breath"
        ? `A breath-like sound ended the hold at ${seconds(held)}.`
        : `Held for ${seconds(held)}.`;
    return {
      outcome: "pass",
      detail: `${how} That is ${seconds(cfg.passMs)} or more. Goal: ${seconds(cfg.goalMs)}.`,
      metrics,
    };
  }

  return {
    outcome: "fail",
    correction: "Keep holding. Let the timer finish.",
    detail: `The hold ended at ${seconds(held)}. Aim for ${seconds(cfg.goalMs)}; ${seconds(cfg.passMs)} or more counts as a pass.`,
    metrics,
  };
}

// ---------------------------------------------------------------------------
// Review helpers
// ---------------------------------------------------------------------------

export function countCameraChecksPassed(results: Partial<StepResults>): number {
  return CAMERA_CHECKED_STEPS.reduce<number>((total, stepId) => {
    return total + (results[stepId]?.outcome === "pass" ? 1 : 0);
  }, 0);
}

export function cameraCheckTotal(): number {
  return CAMERA_CHECKED_STEPS.length;
}

export function pickNextCorrection(results: Partial<StepResults>, mode: Mode): string {
  for (const step of STEPS) {
    const result = results[step.id];
    if (result?.outcome === "fail" && result.correction) return result.correction;
  }
  const passed = countCameraChecksPassed(results);
  if (mode === "guided") {
    return "Guided practice complete. Use a camera try when you are ready for checks.";
  }
  if (passed === cameraCheckTotal()) {
    return "All four camera checks passed. Keep practicing to stay steady.";
  }
  return "No step needs practice right now. Some steps could not be checked.";
}

export function firstStepNeedingPractice(results: Partial<StepResults>): StepId | null {
  for (const step of STEPS) {
    if (results[step.id]?.outcome === "fail") return step.id;
  }
  return null;
}

export function resultsBeforeStep(
  results: Partial<StepResults>,
  stepId: StepId,
): Partial<StepResults> {
  const kept: Partial<StepResults> = {};
  for (const step of STEPS) {
    if (step.id < stepId && results[step.id]) kept[step.id] = results[step.id];
  }
  return kept;
}

export function sortResults(results: StepResults): StepResult[] {
  return STEPS.map((step) => results[step.id]);
}
