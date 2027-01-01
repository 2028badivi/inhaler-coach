/**
 * Starting values for every check. These are product defaults, not clinical
 * limits. Tune them with recorded test clips and update docs/MODEL_CARD.md.
 */
import { withBasePath } from "../lib/basePath";

export const COACH_CONFIG = {
  shake: {
    uprightToleranceDeg: 25,
    windowMs: 5000,
    minDirectionChanges: 4,
    /** Up/down travel needed per direction change, as a share of shoulder width. */
    directionDeadband: 0.055,
    /** Extra time the success condition must hold before the step advances. */
    successHoldMs: 400,
    evaluateGraceMs: 120,
  },
  position: {
    uprightToleranceDeg: 25,
    /** Mouthpiece near the lips for this long. */
    holdMs: 500,
    /** Confirmation time after the hold. */
    successHoldMs: 400,
    /** Mouth-to-device distance, as a share of face width. */
    maxMouthDistanceFaceWidths: 0.58,
  },
  press: {
    /** Canister travel toward the body, as a share of inhaler body box height. */
    travelRatio: 0.06,
    /** The canister must return within this time for the motion to count as a press. */
    returnWithinMs: 1000,
    syncToleranceMs: 500,
    minBreathMs: 3000,
    /** Extra wait after a breath so a late press can still be seen. */
    lateWaitMs: 150,
    evaluateDelayMs: 80,
    maxWaitMs: 9000,
  },
  hold: {
    goalMs: 10000,
    passMs: 5000,
    /** Ignore a breath-like sound in the first moments of the hold. */
    breathGraceMs: 300,
    motionWindowMs: 600,
    /** Face movement inside the window, as a share of shoulder width. */
    motionThreshold: 0.1,
  },
  audio: {
    calibrationMs: 1500,
    breathThresholdDb: 10,
    onsetMs: 150,
    endMs: 250,
    /** A room is quiet enough when its noise floor is at or below this level. */
    quietCeilingDb: -38,
    sampleMs: 20,
  },
  quality: {
    goodLightMin: 55,
    goodLightMax: 210,
    /** Conditions must hold this long before "Start practice" unlocks. */
    minStableMs: 650,
  },
  guided: {
    shakeMs: 5000,
    positionMs: 3000,
    pressMs: 4000,
  },
  ui: {
    autoAdvanceMs: 1100,
    uiUpdateMs: 110,
  },
  detector: {
    manifestUrl: withBasePath("/models/manifest.json"),
    inputSizeFallback: 640,
    targetFps: 10,
    boxMaxAgeMs: 500,
  },
} as const;

export const CAMERA_CHECKED_STEPS = [0, 2, 3, 4] as const;
