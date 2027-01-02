import type { StepId } from "../lib/types";

export interface StepContent {
  id: StepId;
  /** Short name used in the progress rail. */
  name: string;
  railName: string;
  /** The single instruction shown in the coach card. */
  instruction: string;
  /** One-line description used on the landing page and "The correct steps". */
  summary: string;
  /** What the starting rules try to check. */
  checkSummary: string;
  demoLabel: string;
  /** What a pass means, shown near the demo. */
  passRule: string;
}

export const LABEL_NOTE = "Follow your inhaler label. Steps differ by brand.";

/** The four things no camera can check. Shown on Home, Notes and Review. */
export const LIMITS = [
  "Lip seal around the mouthpiece",
  "Breath through the nose",
  "Breath depth or dose",
  "How hard you shook",
] as const;

export const STEPS: StepContent[] = [
  {
    id: 0,
    name: "Shake",
    railName: "Shake",
    instruction: "Hold the inhaler upright. Shake it up and down for 5 seconds.",
    summary: "Hold it upright. Shake up and down for 5 seconds.",
    checkSummary: "Upright within ±25°. 4 up-and-down changes in 5 seconds.",
    demoLabel: "Demonstration: hold the inhaler upright and shake it up and down.",
    passRule: "Upright, with 4 up-and-down changes in 5 seconds.",
  },
  {
    id: 1,
    name: "Breathe out",
    railName: "Breathe out",
    instruction: "Breathe out gently, away from the inhaler.",
    summary: "Breathe out gently, away from the inhaler.",
    checkSummary: "You check this step.",
    demoLabel: "Demonstration: breathe out gently, away from the inhaler, then bring it to your lips.",
    passRule: "You check this step yourself.",
  },
  {
    id: 2,
    name: "Position",
    railName: "Position",
    instruction: "Put the mouthpiece between your lips. Seal your lips around it.",
    summary: "Mouthpiece between the lips. Seal your lips around it.",
    checkSummary: "Upright, mouthpiece at the lips for 0.5 seconds.",
    demoLabel: "Demonstration: bring the mouthpiece to your lips and hold it there.",
    passRule: "Upright and at your lips for 0.5 seconds.",
  },
  {
    id: 3,
    name: "Press & breathe",
    railName: "Press",
    instruction: "Press once as you start a slow, deep breath. Breathe in for at least 3 seconds.",
    summary: "Press once at the start of a slow breath. Breathe in for 3 seconds or more.",
    checkSummary: "Press within 0.5 seconds of the breath. Breath lasts 3 seconds or more.",
    demoLabel: "Demonstration: press once as the breath starts, then keep breathing in for at least three seconds.",
    passRule: "Press within 0.5 seconds of the breath. Breath lasts 3 seconds or more.",
  },
  {
    id: 4,
    name: "Hold",
    railName: "Hold",
    instruction: "Hold your breath for 10 seconds, or as long as you can. Keep still.",
    summary: "Hold for 10 seconds, or as long as you can. Keep still.",
    checkSummary: "5 seconds or more passes. A new breath ends the hold.",
    demoLabel: "Demonstration: hold your breath while a ring fills to ten seconds.",
    passRule: "Goal 10 seconds. 5 seconds or more passes.",
  },
  {
    id: 5,
    name: "After-care",
    railName: "After-care",
    instruction: "Breathe out gently. If it is a preventer inhaler, rinse your mouth and spit.",
    summary: "Breathe out gently. Rinse and spit after a preventer.",
    checkSummary: "You check this step.",
    demoLabel: "Demonstration: rinse your mouth with water and spit if you use a preventer inhaler.",
    passRule: "You check this step yourself.",
  },
];

export const STEP_COUNT = STEPS.length;
