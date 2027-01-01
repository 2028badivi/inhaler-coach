"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COACH_CONFIG } from "../config/coach";
import { LABEL_NOTE, STEPS } from "../content/steps";
import type { LiveEngineApi } from "../hooks/useLiveEngine";
import {
  evaluateHold,
  evaluatePosition,
  evaluatePressAndBreathe,
  evaluateShake,
  seconds,
} from "../lib/rules/engine";
import { PositionTracker, PressTracker, ShakeTracker } from "../lib/rules/trackers";
import type {
  Mode,
  StepEvaluation,
  StepId,
  StepResult,
  StepResults,
} from "../lib/types";
import { statusForOutcome } from "../lib/types";
import { Button } from "./Button";
import { CameraStage, type OverlayMode } from "./CameraStage";
import { Chip } from "./Chip";
import { EyeIcon, HandIcon, SoundIcon } from "./glyphs";
import {
  PositionStrip,
  PressBreatheStrip,
  ShakeStrip,
} from "./MeasurementStrip";
import { StepDemo } from "./StepDemo";
import { StepRail } from "./StepRail";
import { TimelineStrip } from "./TimelineStrip";
import { TimerRing } from "./TimerRing";
import { VerdictBlock, type VerdictTone } from "./VerdictBlock";
import { ViewfinderCorners } from "./Viewfinder";

type UiPhase = "watching" | "passed" | "failed" | "unchecked" | "self";
type TimerStatus = "idle" | "running" | "done";
type HintTone = "neutral" | "good" | "warn";
type PressState = "detected" | "unsure" | "none";

interface TimerRuntime {
  startedAt: number;
  durationMs: number;
}

interface TimerUi {
  status: TimerStatus;
  elapsedMs: number;
}

const HOLD_GOAL_MS = COACH_CONFIG.hold.goalMs;
const POSITION_REQUIRED_MS = COACH_CONFIG.position.holdMs + COACH_CONFIG.position.successHoldMs;

function timerDurationFor(stepId: StepId): number {
  if (stepId === 0) return COACH_CONFIG.guided.shakeMs;
  if (stepId === 2) return COACH_CONFIG.guided.positionMs;
  if (stepId === 3) return COACH_CONFIG.guided.pressMs;
  return HOLD_GOAL_MS;
}

function selfDetailFor(stepId: StepId, mode: Mode): string {
  const guidedNote = mode === "guided" ? " Guided timer; not camera-checked." : "";
  switch (stepId) {
    case 0:
      return "You checked: shook upright for 5 seconds." + guidedNote;
    case 1:
      return "You checked: breathed out gently, away from the inhaler.";
    case 2:
      return "You checked: mouthpiece at your lips and upright." + guidedNote;
    case 3:
      return mode === "guided"
        ? "You checked: pressed as the breath started and breathed in for 3 seconds or more. Guided timer."
        : "You checked: pressed as the breath started and breathed in for 3 seconds or more. Mic off; timing not checked.";
    case 5:
      return "You checked: breathed out, then rinsed and spat for a preventer.";
    default:
      return "You checked this step.";
  }
}

/** Guided and timer-only holds are self-checked when the timer passes. */
function wrapHoldAsSelf(evaluation: StepEvaluation, mode: Mode): StepEvaluation {
  if (evaluation.outcome !== "pass") return evaluation;
  const note =
    mode === "guided"
      ? "Guided timer; not camera-checked."
      : "Mic off; breathing sounds not checked.";
  return {
    ...evaluation,
    outcome: "self",
    detail: `${evaluation.detail} ${note}`,
  };
}

function overlayForStep(stepId: StepId): OverlayMode {
  if (stepId === 0) return "shake";
  if (stepId === 2) return "position";
  if (stepId === 3) return "press";
  if (stepId === 4) return "hold";
  return "none";
}

function ChipGlyph({ kind }: { kind: "eye" | "sound" | "hand" | null }) {
  if (kind === "eye") return <EyeIcon className="h-4 w-4 shrink-0" />;
  if (kind === "sound") return <SoundIcon className="h-4 w-4 shrink-0" />;
  if (kind === "hand") return <HandIcon className="h-4 w-4 shrink-0" />;
  return null;
}

export function PracticeScreen({
  mode,
  live,
  initialStep = 0,
  initialResults = {},
  onFinish,
  onExit,
}: {
  mode: Mode;
  live: LiveEngineApi;
  initialStep?: StepId;
  initialResults?: Partial<StepResults>;
  onFinish: (results: StepResults, micUsed: boolean) => void;
  onExit: () => void;
}) {
  const { subscribe, now, resetAudioTracking, getSnapshot, snapshot, audio } = live;

  const [stepIndex, setStepIndex] = useState<StepId>(initialStep);
  const [results, setResults] = useState<Partial<StepResults>>(initialResults);
  const [phase, setPhase] = useState<UiPhase>("watching");
  const [feedback, setFeedback] = useState<StepResult | null>(null);
  const [liveHint, setLiveHint] = useState("");
  const [hintTone, setHintTone] = useState<HintTone>("neutral");
  const [progress, setProgress] = useState(0);
  const [timerUi, setTimerUi] = useState<TimerUi>({ status: "idle", elapsedMs: 0 });
  const [shakeChanges, setShakeChanges] = useState(0);
  const [pressState, setPressState] = useState<PressState>("none");
  const [pressAt, setPressAt] = useState<number | undefined>(undefined);

  const phaseRef = useRef<UiPhase>("watching");
  const resultsRef = useRef<Partial<StepResults>>(initialResults);
  const attemptsRef = useRef(1);
  const stepStartRef = useRef<number>(now());
  const shakeRef = useRef(new ShakeTracker());
  const positionRef = useRef(new PositionTracker());
  const pressRef = useRef(new PressTracker());
  const guidedTimerRef = useRef<TimerRuntime | null>(null);
  const lastHintAtRef = useRef(-Infinity);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const retryRef = useRef<HTMLButtonElement | null>(null);
  const startTimerRef = useRef<HTMLButtonElement | null>(null);
  const refocusStartRef = useRef(false);
  const advancingRef = useRef(false);

  const step = STEPS[stepIndex];
  const micUsable =
    mode === "camera" && audio.enabled && audio.calibrated && audio.quiet === true;
  const timerStep =
    (mode === "guided" && [0, 2, 3, 4].includes(stepIndex)) ||
    (mode === "camera" && !micUsable && [3, 4].includes(stepIndex));
  const timerKind: "none" | "countdown" | "hold" = !timerStep
    ? "none"
    : stepIndex === 4
      ? "hold"
      : "countdown";
  const cameraCheck = mode === "camera" && ![1, 5].includes(stepIndex) && !timerStep;

  // -------------------------------------------------------------------------
  // Step lifecycle
  // -------------------------------------------------------------------------

  const finishStep = useCallback((stepId: StepId, evaluation: StepEvaluation) => {
    if (phaseRef.current !== "watching") return;
    const nextPhase: UiPhase =
      evaluation.outcome === "pass"
        ? "passed"
        : evaluation.outcome === "fail"
          ? "failed"
          : evaluation.outcome === "self"
            ? "self"
            : "unchecked";

    const result: StepResult = {
      ...evaluation,
      stepId,
      status: statusForOutcome(evaluation.outcome),
      attempts: attemptsRef.current,
    };
    resultsRef.current = { ...resultsRef.current, [stepId]: result };
    setResults(resultsRef.current);
    setFeedback(result);
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
    if (nextPhase !== "failed") setLiveHint("");
  }, []);

  const beginStep = useCallback(
    (nextStep: StepId, keepAttempts = false) => {
      if (!keepAttempts) attemptsRef.current = 1;
      guidedTimerRef.current = null;
      stepStartRef.current = now();
      shakeRef.current.reset();
      positionRef.current.reset();
      pressRef.current.reset();
      lastHintAtRef.current = -Infinity;
      advancingRef.current = false;
      resetAudioTracking();
      phaseRef.current = "watching";
      setPhase("watching");
      setFeedback(null);
      setLiveHint("");
      setHintTone("neutral");
      setProgress(0);
      setTimerUi({ status: "idle", elapsedMs: 0 });
      setShakeChanges(0);
      setPressState("none");
      setPressAt(undefined);
    },
    [now, resetAudioTracking],
  );

  const onFinishRef = useRef(onFinish);
  const modeRef = useRef(mode);
  const micUsableRef = useRef(micUsable);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    micUsableRef.current = micUsable;
  }, [micUsable]);

  const advanceStep = useCallback(() => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    if (stepIndex >= 5) {
      const complete = resultsRef.current as StepResults;
      if (Object.keys(complete).length === 6) {
        onFinishRef.current(complete, modeRef.current === "camera" && micUsableRef.current);
      } else {
        advancingRef.current = false;
      }
      return;
    }
    const next = (stepIndex + 1) as StepId;
    setStepIndex(next);
    beginStep(next);
  }, [beginStep, stepIndex]);

  // A pass, self-check, or unchecked step turns green for a beat, then advances.
  // Failed steps wait for the Try again button. The Next button can advance at once.
  useEffect(() => {
    if (phase === "watching" || phase === "failed") return;
    const timer = window.setTimeout(() => {
      advanceStep();
    }, COACH_CONFIG.ui.autoAdvanceMs);
    return () => window.clearTimeout(timer);
  }, [advanceStep, phase, stepIndex]);

  // Fresh trackers already exist on mount. Clear any audio state from setup.
  useEffect(() => {
    resetAudioTracking();
    return () => {
      guidedTimerRef.current = null;
    };
  }, [resetAudioTracking]);

  // Move keyboard and screen-reader focus to the new step heading.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [stepIndex]);

  // After a failed try, put focus on the one action that repeats the step.
  useEffect(() => {
    if (phase === "failed") retryRef.current?.focus({ preventScroll: true });
  }, [phase]);

  // After Restart timer, the focused button unmounts. Put focus on the start button.
  useEffect(() => {
    if (!refocusStartRef.current || timerUi.status !== "idle" || phase !== "watching") return;
    refocusStartRef.current = false;
    startTimerRef.current?.focus({ preventScroll: true });
  }, [phase, timerUi.status]);

  const pushHint = useCallback((text: string, tone: HintTone) => {
    setLiveHint(text);
    setHintTone(tone);
  }, []);

  // -------------------------------------------------------------------------
  // Camera-driven step checks (rules engine, fed by live snapshots)
  // -------------------------------------------------------------------------

  useEffect(() => {
    if (mode !== "camera" || phase !== "watching" || timerStep) return;
    if (stepIndex === 1 || stepIndex === 5) return;

    const unsubscribe = subscribe((snap) => {
      if (phaseRef.current !== "watching") return;
      const t = snap.t;
      const stepStart = stepStartRef.current;
      const device = snap.device;
      const hintDue = t - lastHintAtRef.current > 150;

      if (stepIndex === 0) {
        const tracker = shakeRef.current;
        tracker.push(t, device, snap.frame.shoulderWidth);
        const elapsed = t - stepStart;
        const changes = tracker.changesInWindow(t);
        const uprightFor = tracker.uprightForMs(t);
        const uprightNow = tracker.uprightNow(device);
        setShakeChanges((prev) => (prev === changes ? prev : changes));

        if (elapsed + 1 >= COACH_CONFIG.shake.windowMs + COACH_CONFIG.shake.evaluateGraceMs) {
          const evaluation = evaluateShake({
            elapsedMs: elapsed,
            changes,
            uprightForMs: uprightFor,
            uprightNow,
            deviceVisible: !!device,
            axisAngleDeg: tracker.axisDeg(),
          });
          if (evaluation) finishStep(0, evaluation);
          return;
        }

        if (hintDue) {
          lastHintAtRef.current = t;
          const left = Math.max(0, Math.ceil((COACH_CONFIG.shake.windowMs - elapsed) / 1000));
          setProgress(Math.min(1, elapsed / COACH_CONFIG.shake.windowMs));
          if (!device) {
            pushHint("Hold the inhaler upright where the camera can see it.", "warn");
          } else if (!uprightNow) {
            pushHint("Turn it upright.", "warn");
          } else {
            pushHint(`Keep shaking up and down. ${left} s left · ${changes} of 4 direction changes.`, "good");
          }
        }
        return;
      }

      if (stepIndex === 2) {
        const snapshotPos = positionRef.current.push(t, device, snap.frame.face);
        const evaluation = evaluatePosition(snapshotPos);
        if (evaluation) {
          finishStep(2, evaluation);
          return;
        }
        if (hintDue) {
          lastHintAtRef.current = t;
          setProgress(Math.min(1, snapshotPos.validForMs / POSITION_REQUIRED_MS));
          if (!device) {
            pushHint("Hold the inhaler where the camera can see it.", "warn");
          } else if (!snap.frame.face) {
            pushHint("Keep your face in the camera view.", "warn");
          } else if (!snapshotPos.upright) {
            pushHint("Turn it upright.", "warn");
          } else if (!snapshotPos.atMouth) {
            pushHint("Bring the mouthpiece to your lips.", "warn");
          } else {
            pushHint(
              `Hold it there. ${seconds(snapshotPos.validForMs)} of ${seconds(POSITION_REQUIRED_MS)}.`,
              "good",
            );
          }
        }
        return;
      }

      if (stepIndex === 3) {
        pressRef.current.push(t, device);
        const pressOutcome = pressRef.current.getOutcome();
        setPressState((prev) => (prev === pressOutcome.state ? prev : pressOutcome.state));
        setPressAt((prev) => (prev === pressOutcome.pressAt ? prev : pressOutcome.pressAt));
        const evaluation = evaluatePressAndBreathe({
          micAvailable: micUsable,
          press: pressOutcome,
          breaths: snap.audio.breaths,
          breathInProgress: snap.audio.currentStartAt !== null,
          now: t,
          stepStartedAt: stepStart,
        });
        if (evaluation) {
          finishStep(3, evaluation);
          return;
        }
        if (hintDue) {
          lastHintAtRef.current = t;
          const inBreath = snap.audio.starts.some(
            (startAt) => startAt >= stepStart - 1 && startAt + COACH_CONFIG.audio.endMs <= t,
          );
          const currentBreathStart = snap.audio.currentStartAt;
          if (currentBreathStart !== null && currentBreathStart >= stepStart - 1) {
            pushHint(
              `Breathing in… ${seconds(t - currentBreathStart)}. Keep going.`,
              "good",
            );
          } else if (inBreath) {
            pushHint("Breath finished. Checking the press timing…", "neutral");
          } else if (pressOutcome.state === "detected") {
            pushHint("Press seen. Now breathe in slowly.", "good");
          } else {
            pushHint("Press once as you start a slow, deep breath in.", "neutral");
          }
        }
        return;
      }

      if (stepIndex === 4) {
        const heldMs = Math.max(0, t - stepStart);
        const nextBreath = snap.audio.starts.find(
          (startAt) => startAt > stepStart + COACH_CONFIG.hold.breathGraceMs,
        );
        if (heldMs >= COACH_CONFIG.hold.goalMs) {
          finishStep(4, evaluateHold({ heldMs: COACH_CONFIG.hold.goalMs, endedBy: "goal" }));
          return;
        }
        if (nextBreath !== undefined) {
          finishStep(4, evaluateHold({ heldMs: nextBreath - stepStart, endedBy: "breath" }));
          return;
        }
        if (hintDue) {
          lastHintAtRef.current = t;
          setProgress(Math.min(1, heldMs / COACH_CONFIG.hold.goalMs));
          if (snap.motionRatio > COACH_CONFIG.hold.motionThreshold) {
            pushHint("Keep still. Let the timer finish.", "warn");
          } else if (heldMs >= COACH_CONFIG.hold.passMs) {
            pushHint("Keep holding. You can stop now for a pass, or go to 10 seconds.", "good");
          } else {
            pushHint("Hold your breath. Keep still.", "neutral");
          }
        }
      }
    });

    return unsubscribe;
  }, [finishStep, micUsable, mode, phase, pushHint, stepIndex, subscribe, timerStep]);

  // -------------------------------------------------------------------------
  // Timer-based steps (guided mode, and camera steps without a usable mic)
  // -------------------------------------------------------------------------

  useEffect(() => {
    if (!timerStep || timerKind !== "countdown" || timerUi.status !== "running") return;
    const interval = window.setInterval(() => {
      const timer = guidedTimerRef.current;
      if (!timer) return;
      const elapsed = performance.now() - timer.startedAt;
      if (elapsed >= timer.durationMs) {
        guidedTimerRef.current = null;
        setTimerUi({ status: "done", elapsedMs: timer.durationMs });
      } else {
        setTimerUi({ status: "running", elapsedMs: elapsed });
      }
    }, 50);
    return () => window.clearInterval(interval);
  }, [timerKind, timerStep, timerUi.status]);

  useEffect(() => {
    if (!timerStep || timerKind !== "hold" || timerUi.status !== "running") return;
    const interval = window.setInterval(() => {
      const timer = guidedTimerRef.current;
      if (!timer) return;
      const elapsed = performance.now() - timer.startedAt;
      if (elapsed >= HOLD_GOAL_MS) {
        guidedTimerRef.current = null;
        setTimerUi({ status: "done", elapsedMs: HOLD_GOAL_MS });
        const evaluation = evaluateHold({ heldMs: HOLD_GOAL_MS, endedBy: "goal" });
        finishStep(4, wrapHoldAsSelf(evaluation, mode));
      } else {
        setTimerUi({ status: "running", elapsedMs: elapsed });
      }
    }, 50);
    return () => window.clearInterval(interval);
  }, [finishStep, mode, timerKind, timerStep, timerUi.status]);

  const startTimer = () => {
    if (phaseRef.current !== "watching" || !timerStep) return;
    const durationMs = timerStep ? timerDurationFor(stepIndex) : 0;
    guidedTimerRef.current = {
      startedAt: performance.now(),
      durationMs,
    };
    setTimerUi({ status: "running", elapsedMs: 0 });
  };

  const restartTimer = () => {
    guidedTimerRef.current = null;
    refocusStartRef.current = true;
    setTimerUi({ status: "idle", elapsedMs: 0 });
  };

  const stopHold = () => {
    if (phaseRef.current !== "watching") return;
    let heldMs: number;
    if (timerStep) {
      const timer = guidedTimerRef.current;
      const elapsed = timer ? performance.now() - timer.startedAt : timerUi.elapsedMs;
      heldMs = Math.max(0, Math.min(elapsed, HOLD_GOAL_MS));
      guidedTimerRef.current = null;
      setTimerUi({ status: "done", elapsedMs: heldMs });
    } else {
      const t = getSnapshot()?.t ?? now();
      heldMs = Math.max(0, Math.min(t - stepStartRef.current, HOLD_GOAL_MS));
    }
    const evaluation = evaluateHold({ heldMs, endedBy: "user" });
    finishStep(4, timerStep ? wrapHoldAsSelf(evaluation, mode) : evaluation);
  };

  const markSelfDone = () => {
    if (phaseRef.current !== "watching") return;
    if (timerStep && timerUi.status !== "done") return;
    finishStep(stepIndex, {
      outcome: "self",
      detail: selfDetailFor(stepIndex, mode),
    });
  };

  const skipShake = () => {
    if (phaseRef.current !== "watching") return;
    finishStep(0, {
      outcome: "unchecked",
      detail: "Skipped: your inhaler label says not to shake. Follow your label.",
    });
  };

  const retryStep = () => {
    if (phaseRef.current !== "failed") return;
    attemptsRef.current += 1;
    beginStep(stepIndex, true);
  };

  // -------------------------------------------------------------------------
  // Display values
  // -------------------------------------------------------------------------

  const autoHoldElapsed =
    mode === "camera" && stepIndex === 4 && !timerStep && phase === "watching"
      ? Math.min(HOLD_GOAL_MS, progress * HOLD_GOAL_MS)
      : 0;

  const ringTimer = timerStep || (mode === "camera" && stepIndex === 4);
  let ringValue = "";
  let ringLabel = "";
  let ringProgress = 0;
  let ringTone: "good" | "amber" = "amber";
  let ringNote = "";
  if (timerStep) {
    const duration = timerDurationFor(stepIndex);
    if (timerKind === "countdown") {
      ringProgress = Math.min(1, timerUi.elapsedMs / duration);
      ringLabel = "step timer";
      ringTone = "good";
      if (timerUi.status === "idle") {
        ringValue = `${(duration / 1000).toFixed(0)} s`;
      } else if (timerUi.status === "running") {
        ringValue = `${Math.max(0, (duration - timerUi.elapsedMs) / 1000).toFixed(1)} s`;
      } else {
        ringValue = "Done";
        ringProgress = 1;
      }
    } else {
      const elapsed = Math.min(timerUi.elapsedMs, HOLD_GOAL_MS);
      ringProgress = elapsed / HOLD_GOAL_MS;
      ringValue = `${(elapsed / 1000).toFixed(1)} s`;
      ringLabel = "of 10 s";
      ringTone = elapsed >= COACH_CONFIG.hold.passMs ? "good" : "amber";
      ringNote = timerUi.status === "idle" ? "5 s passes. 10 s is the goal." : "You can stop from 5 s.";
    }
  } else if (mode === "camera" && stepIndex === 4) {
    ringProgress = autoHoldElapsed / HOLD_GOAL_MS;
    ringValue = `${(autoHoldElapsed / 1000).toFixed(1)} s`;
    ringLabel = "of 10 s";
    ringTone = autoHoldElapsed >= COACH_CONFIG.hold.passMs ? "good" : "amber";
    ringNote = "5 s passes. 10 s is the goal.";
  }

  const ringAria = !ringTimer
    ? undefined
    : timerKind === "hold" || stepIndex === 4
      ? `Hold timer: ${ringValue} of 10 seconds.`
      : ringValue === "Done"
        ? "Step timer done."
        : `Step timer: ${ringValue} left.`;

  const liveOverlay = overlayForStep(stepIndex);

  const device = snapshot?.device;
  const deviceUpright = device ? device.deviationDeg <= COACH_CONFIG.shake.uprightToleranceDeg : false;
  const micOn = mode === "camera" && audio.enabled && audio.calibrated && audio.quiet === true;

  // Live press/breath values for the Press & breathe strip come from the engine.
  const audioState = snapshot?.audio;
  let breathStartAt: number | undefined;
  let breathEndAt: number | undefined;
  if (audioState) {
    if (audioState.currentStartAt !== null) {
      breathStartAt = audioState.currentStartAt;
      breathEndAt = snapshot?.t ?? audioState.currentStartAt;
    } else if (audioState.breaths.length > 0) {
      const last = audioState.breaths[audioState.breaths.length - 1];
      breathStartAt = last.startAt;
      breathEndAt = last.endAt;
    }
  }

  // One status chip per step: who checks it.
  let chipLabel: string;
  let chipGlyph: "eye" | "sound" | "hand" | null;
  if (phase !== "watching" && feedback?.outcome === "unchecked") {
    chipLabel = "Not checked";
    chipGlyph = null;
  } else if (stepIndex === 0 || stepIndex === 2) {
    chipLabel = cameraCheck ? "Camera checks this" : "You check this";
    chipGlyph = cameraCheck ? "eye" : "hand";
  } else if (stepIndex === 3) {
    chipLabel = cameraCheck ? "Camera and mic check this" : "You check this";
    chipGlyph = cameraCheck ? "sound" : "hand";
  } else if (stepIndex === 4) {
    chipLabel = cameraCheck ? "Timer and mic check this" : "You check this";
    chipGlyph = cameraCheck ? "sound" : "hand";
  } else {
    chipLabel = "You check this";
    chipGlyph = "hand";
  }

  // Waiting line before a result. Static per state so the live region does not chatter.
  let waitingLine = "";
  if (timerStep) {
    if (timerKind === "hold") {
      waitingLine =
        timerUi.status === "idle"
          ? "Start the hold timer when you are ready."
          : "Hold your breath and keep still.";
    } else {
      waitingLine =
        timerUi.status === "idle"
          ? "Start the timer when you are ready."
          : timerUi.status === "running"
            ? "Timer running."
            : "Timer done. Tap I did it.";
    }
  } else if (mode === "guided" || stepIndex === 1 || stepIndex === 5) {
    waitingLine = "Do the step, then tap I did it.";
  } else if (stepIndex === 0 || stepIndex === 2) {
    waitingLine = "Waiting for the camera.";
  } else if (stepIndex === 3) {
    waitingLine = "Waiting for the check.";
  } else {
    waitingLine = "Hold your breath and keep still.";
  }

  let verdictWord: string | null = null;
  let verdictTone: VerdictTone = "idle";
  let verdictFix: string | null = null;
  let verdictDetail: string | null = null;
  if (phase === "passed") {
    verdictWord = "Pass";
    verdictTone = "pass";
    verdictDetail = feedback?.detail ?? null;
  } else if (phase === "failed") {
    verdictWord = "Retry";
    verdictTone = "retry";
    verdictFix = feedback?.correction ?? null;
    verdictDetail = feedback?.detail ?? null;
  } else if (phase === "unchecked") {
    verdictWord = "Not checked";
    verdictTone = "unchecked";
    verdictDetail = feedback?.detail ?? null;
  } else if (phase === "self") {
    verdictWord = "You check this";
    verdictTone = "you-checked";
    verdictDetail = feedback?.detail ?? null;
  }

  const handleExit = () => {
    onExit();
  };

  return (
    <div className="min-h-dvh pb-16">
      <div className="mx-auto w-full max-w-[560px] px-5 pt-4">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={handleExit} className="btn btn-quiet">
            Exit
          </button>
          <span className="font-mono text-[12px] uppercase leading-[1.4] tracking-[0.08em] text-mute">
            Step {stepIndex + 1} of {STEPS.length}
          </span>
        </div>

        <StepRail currentStep={stepIndex} results={results} />

        <main className="mt-6">
          {/* Instruction */}
          <div key={stepIndex} className="step-enter">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-[clamp(32px,4.4vw,44px)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink focus:outline-none"
          >
            {step.instruction}
          </h1>
          <p className="mt-2 text-[13px] leading-[1.45] text-mute">
            Read the step aloud. Your child does it, then taps I did it.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Chip>
              <ChipGlyph kind={chipGlyph} />
              {chipLabel}
            </Chip>
            {mode === "camera" && (stepIndex === 0 || stepIndex === 2) && (
              <span
                className={`font-mono text-[12px] leading-[1.3] tabular-nums ${
                  device ? (deviceUpright ? "text-teal" : "text-amber-text") : "text-mute"
                }`}
              >
                {device
                  ? `${deviceUpright ? "Upright" : "Tilted"} · ${Math.round(device.deviationDeg)}°`
                  : "Inhaler not in view"}
              </span>
            )}
          </div>
          </div>

          {/* Stage or slim guided bar */}
          <section aria-label="Camera preview" className="mt-5">
            {mode === "camera" ? (
              <div className="viewfinder w-full">
                <CameraStage
                  live={live}
                  overlayMode={liveOverlay}
                  className="viewfinder-inner relative aspect-[4/5] w-full"
                >
                  <ViewfinderCorners />
                  <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2 whitespace-nowrap rounded-[6px] border border-teal-line bg-[rgba(5,8,8,0.7)] px-2.5 py-1 font-mono text-[11px] uppercase leading-[1.4] tracking-[0.06em] text-teal">
                    Preview stays on this device
                  </div>
                  {live.status === "streaming" ? (
                    <div className="absolute right-4 top-4 z-20 rounded-[6px] border border-line2 bg-[rgba(5,8,8,0.7)] px-2.5 py-1 font-mono text-[11px] uppercase leading-[1.4] tracking-[0.06em] text-body">
                      {micOn ? "Mic on" : "Mic off"}
                    </div>
                  ) : (
                    <div className="absolute inset-0 z-20 flex items-center justify-center px-6 text-center">
                      <p className="text-[18px] font-semibold leading-[1.3] text-ink">
                        Camera off. You will check this step yourself.
                      </p>
                    </div>
                  )}
                </CameraStage>
              </div>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[12px] border border-line bg-surface px-4 py-3">
                <p className="font-mono text-[12px] uppercase leading-[1.4] tracking-[0.08em] text-teal">
                  Guided mode. No camera.
                </p>
                <span className="font-mono text-[11px] uppercase leading-[1.4] tracking-[0.06em] text-mute">
                  Preview stays on this device
                </span>
              </div>
            )}
            {cameraCheck && step.cannotCheck && (stepIndex === 0 || stepIndex === 2) && (
              <p className="mt-2 text-[13px] leading-[1.5] text-mute">
                The camera cannot check: {step.cannotCheck}
              </p>
            )}
          </section>

          {/* Demo */}
          <figure className="mt-5 rounded-[18px] border border-line bg-surface p-4 sm:p-5">
            <figcaption className="mono-label mono-label-quiet">Demonstration</figcaption>
            <StepDemo stepId={stepIndex} className="mx-auto mt-2 h-auto w-full max-w-[400px]" />
          </figure>

          <div key={`body-${stepIndex}`} className="step-enter">
          {/* Measurement strip, ring, or self-check line */}
          <section aria-label="Measurement" className="mt-5">
            {cameraCheck && stepIndex === 0 && (
              <ShakeStrip changes={shakeChanges} waiting={!snapshot || !device} />
            )}
            {cameraCheck && stepIndex === 2 && (
              <PositionStrip
                valueSec={(progress * POSITION_REQUIRED_MS) / 1000}
                waiting={!snapshot || !device || !snapshot.frame.face}
              />
            )}
            {cameraCheck && stepIndex === 3 && (
              <PressBreatheStrip
                breathStartAt={breathStartAt}
                breathEndAt={breathEndAt}
                pressAt={pressState === "detected" ? pressAt : undefined}
                pressNotChecked={pressState === "unsure"}
                waiting={!snapshot || breathStartAt === undefined}
              />
            )}
            {ringTimer && (
              <div className="flex flex-col items-center py-2">
                <TimerRing
                  progress={ringProgress}
                  value={ringValue}
                  label={ringLabel}
                  tone={ringTone}
                  ariaLabel={ringAria}
                  size={240}
                />
                {ringNote && (
                  <p className="mt-3 text-[13px] leading-[1.5] text-mute">{ringNote}</p>
                )}
              </div>
            )}
            {(stepIndex === 1 || stepIndex === 5) && (
              <p className="text-[13px] leading-[1.5] text-mute">
                You check this step yourself.
              </p>
            )}
            {phase === "watching" && hintTone === "warn" && liveHint ? (
              <p className="mt-3 text-[15px] font-semibold leading-[1.5] text-amber-text">{liveHint}</p>
            ) : null}
          </section>

          {/* Verdict block */}
          <VerdictBlock
            className="mt-5"
            word={verdictWord}
            fix={verdictFix}
            detail={verdictDetail}
            waiting={waitingLine}
            tone={verdictTone}
          />

          {/* Shared press/breath timing strip after a miss */}
          {phase !== "watching" &&
            feedback &&
            (phase === "failed" || phase === "unchecked") &&
            stepIndex === 3 &&
            feedback.metrics?.breathStartAt !== undefined &&
            feedback.metrics?.breathEndAt !== undefined && (
              <TimelineStrip
                className="mt-3"
                pressAt={feedback.metrics.pressAt}
                breathStartAt={feedback.metrics.breathStartAt}
                breathEndAt={feedback.metrics.breathEndAt}
                syncDeltaMs={feedback.metrics.syncDeltaMs}
                pressNotChecked={feedback.outcome === "unchecked"}
              />
            )}

          {/* Actions */}
          {phase === "watching" && (
            <div className="mt-4 flex flex-col gap-3">
              {stepIndex === 0 && (
                <button type="button" onClick={skipShake} className="btn btn-quiet">
                  My label says not to shake
                </button>
              )}

              {timerStep && timerKind === "countdown" && (
                <>
                  {timerUi.status === "idle" && (
                    <Button
                      ref={startTimerRef}
                      variant="primary"
                      size="lg"
                      className="w-full"
                      onClick={startTimer}
                    >
                      Start timer
                    </Button>
                  )}
                  {timerUi.status === "running" && (
                    <Button variant="primary" size="lg" className="w-full" disabled>
                      Timer running…
                    </Button>
                  )}
                  {timerUi.status === "done" && (
                    <Button variant="primary" size="lg" className="w-full" onClick={markSelfDone}>
                      I did it
                    </Button>
                  )}
                  {timerUi.status !== "idle" && (
                    <Button variant="quiet" onClick={restartTimer}>
                      Restart timer
                    </Button>
                  )}
                </>
              )}

              {timerStep && timerKind === "hold" && (
                <>
                  {timerUi.status === "idle" ? (
                    <Button
                      ref={startTimerRef}
                      variant="primary"
                      size="lg"
                      className="w-full"
                      onClick={startTimer}
                    >
                      Start hold timer
                    </Button>
                  ) : (
                    <Button variant="primary" size="lg" className="w-full" onClick={stopHold}>
                      {timerUi.elapsedMs >= COACH_CONFIG.hold.passMs ? "Finish hold" : "Stop hold"}
                    </Button>
                  )}
                  {timerUi.status === "running" && (
                    <Button variant="quiet" onClick={restartTimer}>
                      Restart timer
                    </Button>
                  )}
                  {timerUi.status === "running" && (
                    <p className="text-center text-[13px] leading-[1.5] text-mute">
                      Stop before 5 s to retry. At 10 s the timer stops by itself.
                    </p>
                  )}
                </>
              )}

              {!timerStep && (stepIndex === 1 || stepIndex === 5) && (
                <Button variant="secondary" size="lg" className="w-full" onClick={markSelfDone}>
                  I did it
                </Button>
              )}

              {!timerStep && mode === "camera" && stepIndex === 4 && (
                <>
                  <Button variant="primary" size="lg" className="w-full" onClick={stopHold}>
                    {autoHoldElapsed >= COACH_CONFIG.hold.passMs ? "Finish hold" : "Stop hold"}
                  </Button>
                  <p className="text-center text-[13px] leading-[1.5] text-mute">
                    The timer runs by itself. Stop early only if you need to.
                  </p>
                </>
              )}
            </div>
          )}

          {phase !== "watching" && (
            <div className="mt-4 flex flex-col gap-2">
              {phase === "failed" ? (
                <>
                  <Button
                    ref={retryRef}
                    variant="primary"
                    size="lg"
                    className="w-full"
                    onClick={retryStep}
                  >
                    Try again
                  </Button>
                  <p className="text-center text-[13px] leading-[1.5] text-mute">
                    Only this step repeats.
                  </p>
                </>
              ) : (
                <>
                  <Button variant="primary" size="lg" className="w-full" onClick={advanceStep}>
                    Next
                  </Button>
                  <p className="text-center text-[13px] leading-[1.5] text-mute">
                    {stepIndex >= 5
                      ? "Opening your review…"
                      : `Next up: ${STEPS[stepIndex + 1].name}`}
                  </p>
                </>
              )}
            </div>
          )}

          <p className="mt-8 border-t border-line pt-5 font-mono text-[12px] leading-[1.6] text-mute">
            {LABEL_NOTE}
          </p>
          </div>
        </main>
      </div>
    </div>
  );
}
