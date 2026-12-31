import { STEPS } from "../content/steps";
import type { AttemptRecord, StepId, StepResults } from "./types";
import { countCameraChecksPassed } from "./rules/engine";

export const HISTORY_KEY = "inhaler-coach.history.v1";
export const HISTORY_LIMIT = 5;

export function loadHistory(): AttemptRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isAttemptRecord).slice(-HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function saveAttempt(attempt: AttemptRecord): AttemptRecord[] {
  const next = [...loadHistory(), attempt].slice(-HISTORY_LIMIT);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Storage can be blocked or full. The review still works without history.
    }
  }
  return next;
}

export function clearHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore blocked storage.
  }
}

export function makeAttemptRecord(
  id: string,
  results: StepResults,
  mode: "camera" | "guided",
  micUsed: boolean,
): AttemptRecord {
  return {
    id,
    finishedAt: Date.now(),
    mode,
    micUsed,
    cameraChecksPassed: countCameraChecksPassed(results),
    results: STEPS.map((step) => {
      const result = results[step.id];
      return {
        stepId: step.id,
        status: result.status,
        outcome: result.outcome,
        detail: result.detail,
        attempts: result.attempts,
      };
    }),
  };
}

/**
 * Trend for a camera-checked step across camera-mode attempts only.
 * Guided tries do not count because they do not check the step.
 */
export function trendForStep(
  history: AttemptRecord[],
  stepId: StepId,
): { passes: number; total: number } {
  const cameraTries = history.filter((attempt) => attempt.mode === "camera");
  const passes = cameraTries.filter((attempt) => {
    const item = attempt.results.find((result) => result.stepId === stepId);
    return item?.outcome === "pass";
  }).length;
  return { passes, total: cameraTries.length };
}

export type TrendOutcome = "pass" | "practice" | "other";

/**
 * Outcome of each camera try for a step, oldest first. Guided tries are left
 * out because they run no camera checks.
 */
export function trendOutcomesForStep(history: AttemptRecord[], stepId: StepId): TrendOutcome[] {
  return history
    .filter((attempt) => attempt.mode === "camera")
    .map((attempt) => {
      const item = attempt.results.find((result) => result.stepId === stepId);
      if (item?.outcome === "pass") return "pass";
      if (item?.outcome === "fail") return "practice";
      return "other";
    });
}

export function isAttemptRecord(value: unknown): value is AttemptRecord {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<AttemptRecord>;
  return (
    typeof item.id === "string" &&
    typeof item.finishedAt === "number" &&
    (item.mode === "camera" || item.mode === "guided") &&
    Array.isArray(item.results)
  );
}
