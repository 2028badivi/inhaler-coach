export type StepId = 0 | 1 | 2 | 3 | 4 | 5;

export const STEP_IDS: StepId[] = [0, 1, 2, 3, 4, 5];

export type Mode = "camera" | "guided";

export type StepOutcome = "pass" | "fail" | "unchecked" | "self";

/** The four labels shown on the review screen. */
export type ReviewStatus = "seen" | "practice" | "not_checked" | "you_checked";

export type Confidence = "seen" | "unsure";

export interface Point {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DetectorBox extends Box {
  label: "inhaler_body" | "canister_top";
  score: number;
}

export interface FaceInfo {
  mouth: Point;
  mouthWidth: number;
  faceWidth: number;
  center: Point;
}

/** Raw device guess from one frame. Angles are degrees away from upright. */
export interface DeviceObservation {
  body: Box;
  canister?: Box | null;
  source: "detector" | "landmarks";
  deviationDeg: number;
  canisterHidden?: boolean;
}

export interface MotionSample {
  point: Point;
  scale: number;
}

export interface VisionFrame {
  /** Monotonic timestamp in milliseconds. Live: performance.now(). Replay: clip time. */
  t: number;
  face: FaceInfo | null;
  shouldersVisible: boolean;
  faceVisible: boolean;
  lightLevel: number;
  shoulderWidth: number;
  device: DeviceObservation | null;
  handsVisible: boolean;
  motion: MotionSample | null;
  detector: {
    status: "idle" | "loading" | "ready" | "error";
    usingModelBoxes: boolean;
    fps: number;
    modelVersion: string | null;
    message: string | null;
  };
}

export interface BreathEvent {
  startAt: number;
  endAt: number;
  durationMs: number;
}

export interface PressEvent {
  /** When the canister first crossed the press threshold. */
  pressAt: number;
  returnAt?: number;
  travelRatio: number;
  confidence: Confidence;
}

export interface TimingMetrics {
  pressAt?: number;
  breathStartAt?: number;
  breathEndAt?: number;
  breathMs?: number;
  syncDeltaMs?: number;
  heldMs?: number;
  shakeChanges?: number;
  axisAngleDeg?: number;
  travelRatio?: number;
}

export interface StepEvaluation {
  outcome: StepOutcome;
  correction?: string;
  detail: string;
  metrics?: TimingMetrics;
}

export interface StepResult extends StepEvaluation {
  stepId: StepId;
  status: ReviewStatus;
  attempts: number;
}

export type StepResults = Record<StepId, StepResult>;

export interface AttemptRecord {
  id: string;
  finishedAt: number;
  mode: Mode;
  micUsed: boolean;
  cameraChecksPassed: number;
  results: Array<{
    stepId: StepId;
    status: ReviewStatus;
    outcome: StepOutcome;
    detail: string;
    attempts: number;
  }>;
}

export function statusForOutcome(outcome: StepOutcome): ReviewStatus {
  switch (outcome) {
    case "pass":
      return "seen";
    case "fail":
      return "practice";
    case "self":
      return "you_checked";
    default:
      return "not_checked";
  }
}
