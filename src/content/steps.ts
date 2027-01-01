import type { StepId } from "../lib/types";

export interface StepContent {
  id: StepId;
  /** Short name used in the progress rail. */
  name: string;
  railName: string;
  /** The single instruction shown in the coach card. */
  instruction: string;
  /** One-line description used on the landing page and "See the correct steps". */
  summary: string;
  /** What the starting rules try to check. */
  checkSummary: string;
  /** Honest limits for this step. */
  cannotCheck?: string;
  demoLabel: string;
  /** What a pass means, shown near the demo. */
  passRule: string;
}

export const LABEL_NOTE = "Follow your inhaler label. Steps differ by brand.";

export const STEPS: StepContent[] = [
  {
    id: 0,
    name: "Shake",
    railName: "Shake",
    instruction: "Hold the inhaler upright. Shake it up and down for 5 seconds.",
    summary: "Your child holds it upright and shakes up and down for 5 seconds.",
    checkSummary: "Tilt within ±25°. 4 up-and-down changes in 5 seconds.",
    cannotCheck: "Whether you shook hard enough for your inhaler.",
    demoLabel: "Demonstration: hold the inhaler upright and shake it up and down.",
    passRule: "Upright, with 4 up-and-down changes in 5 seconds.",
  },
  {
    id: 1,
    name: "Breathe out",
    railName: "Breathe out",
    instruction: "Breathe out gently, away from the inhaler.",
    summary: "Your child breathes out gently, away from the inhaler.",
    checkSummary: "You check this step yourself.",
    demoLabel: "Demonstration: breathe out gently, away from the inhaler, then bring it to your lips.",
    passRule: "You check this step yourself.",
  },
  {
    id: 2,
    name: "Position",
    railName: "Position",
    instruction: "Put the mouthpiece between your lips. Seal your lips around it.",
    summary: "Your child puts the mouthpiece between their lips and seals their lips around it.",
    checkSummary: "Upright, mouthpiece at your lips for 0.5 seconds.",
    cannotCheck: "Lip seal. The camera sees position, not your lips.",
    demoLabel: "Demonstration: bring the mouthpiece to your lips and hold it there.",
    passRule: "Upright and at your lips for 0.5 seconds.",
  },
  {
    id: 3,
    name: "Press & breathe",
    railName: "Press & breathe",
    instruction: "Press once as you start a slow, deep breath. Breathe in for at least 3 seconds.",
    summary: "Your child presses once as they start a slow, deep breath, and breathes in for at least 3 seconds.",
    checkSummary: "Press within 0.5 seconds of the breath. Breath lasts 3 seconds or more.",
    cannotCheck: "Breath depth, whether it reaches your lungs, or the dose.",
    demoLabel: "Demonstration: press once as the breath starts, then keep breathing in for at least three seconds.",
    passRule: "Press within 0.5 seconds of the breath. Breath lasts 3 seconds or more.",
  },
  {
    id: 4,
    name: "Hold",
    railName: "Hold",
    instruction: "Hold your breath for 10 seconds, or as long as you can. Keep still.",
    summary: "Your child holds their breath for 10 seconds, or as long as they can, and keeps still.",
    checkSummary: "5 seconds or more passes. A new breath sound ends the hold.",
    cannotCheck: "A silent breath through your nose.",
    demoLabel: "Demonstration: hold your breath while a ring fills to ten seconds.",
    passRule: "Goal 10 seconds. 5 seconds or more passes.",
  },
  {
    id: 5,
    name: "After-care",
    railName: "After-care",
    instruction: "Breathe out gently. If it is a preventer inhaler, rinse your mouth and spit.",
    summary: "Your child breathes out gently, then rinses their mouth and spits if they use a preventer inhaler.",
    checkSummary: "You check this step yourself.",
    demoLabel: "Demonstration: rinse your mouth with water and spit if you use a preventer inhaler.",
    passRule: "You check this step yourself.",
  },
];

export const STEP_COUNT = STEPS.length;
