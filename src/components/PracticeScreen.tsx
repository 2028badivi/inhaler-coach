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
import { Brand } from "./Brand";
import { CameraStage, type OverlayMode } from "./CameraStage";
import {
  Alert,
  ArrowRight,
  Check,
  Clock,
  EyeOff,
  Info,
  Mic,
  MicOff,
  RotateCcw,
} from "./Icons";
import { StepDemo } from "./StepDemo";
import { StepRail } from "./StepRail";
import { TimelineStrip } from "./TimelineStrip";
import { TimerRing } from "./TimerRing";

type UiPhase = "watching" | "passed" | "failed" | "unchecked" | "self";
type TimerStatus = "idle" | "running" | "done";
type HintTone = "neutral" | "good" | "warn";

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

function defaultHint(
  stepId: StepId,
  mode: Mode,
  timerStep: boolean,
  timerStatus: TimerStatus,
): string {
  if (timerStep) {
    if (timerStatus === "done") return "Timer done. Tap I did it.";
    if (stepId === 4) {
      return timerStatus === "running"
        ? "Hold your breath. Keep still."
        : "Hold your breath and keep still. Start the hold timer.";
    }
    if (timerStatus === "running") return "Follow the demo. Keep going.";
    if (mode === "guided") return "Follow the demo. Start the timer when you are ready.";
    return "Press as the breath starts. Timing is not checked.";
  }
  if (mode === "guided") {
    if (stepId === 1) return "Breathe out gently, away from the inhaler. Then tap I did it.";
    if (stepId === 5) return "Breathe out. Rinse and spit for a preventer. Then tap I did it.";
    return "Watch the demo, then tap I did it.";
  }
  if (stepId === 3) return "Press once as you start a slow, deep breath.";
  if (stepId === 4) return "The timer starts now. Hold your breath and keep still.";
  return "Watching…";
}

function Chip({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "good" | "warn";
}) {
  const classes =
    tone === "good"
      ? "border-line bg-card text-ink"
      : tone === "warn"
        ? "border-amber/30 bg-amber-soft/80 text-amber"
        : "border-line bg-card text-ink-soft";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.95rem] font-medium ${classes}`}
    >
      {children}
    </span>
  );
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
      resetAudioTracking();
      phaseRef.current = "watching";
      setPhase("watching");
      setFeedback(null);
      setLiveHint("");
      setHintTone("neutral");
      setProgress(0);
      setTimerUi({ status: "idle", elapsedMs: 0 });
    },
    [now, resetAudioTracking],
  );

  // A pass, self-check, or unchecked step turns green for a beat, then advances.
  // Failed steps wait for the Try again button.
  // Keep the latest values in refs: live camera updates re-render the parent and
  // hand down a new onFinish, which must not restart this timer.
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

  useEffect(() => {
    if (phase === "watching" || phase === "failed") return;
    const timer = window.setTimeout(() => {
      if (stepIndex >= 5) {
        const complete = resultsRef.current as StepResults;
        if (Object.keys(complete).length === 6) {
          onFinishRef.current(complete, modeRef.current === "camera" && micUsableRef.current);
        }
        return;
      }
      const next = (stepIndex + 1) as StepId;
      setStepIndex(next);
      beginStep(next);
    }, COACH_CONFIG.ui.autoAdvanceMs);
    return () => window.clearTimeout(timer);
  }, [beginStep, phase, stepIndex]);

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

  // The live handler updates progress from the same hold timer that drives the rules.
  // Deriving the displayed seconds from it keeps render free of ref reads.
  const autoHoldElapsed =
    mode === "camera" && stepIndex === 4 && !timerStep && phase === "watching"
      ? Math.min(HOLD_GOAL_MS, progress * HOLD_GOAL_MS)
      : 0;

  const ringTimer = timerStep || (mode === "camera" && stepIndex === 4);
  let ringValue = "";
  let ringLabel = "";
  let ringProgress = 0;
  let ringTone: "good" | "amber" = "good";
  let ringNote = "";
  if (timerStep) {
    const duration = timerDurationFor(stepIndex);
    if (timerKind === "countdown") {
      ringProgress = Math.min(1, timerUi.elapsedMs / duration);
      ringLabel = "step timer";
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

  const showBar = phase === "watching" && !ringTimer && (stepIndex === 0 || stepIndex === 2);
  const currentHint = liveHint || defaultHint(stepIndex, mode, timerStep, timerUi.status);
  const liveOverlay = overlayForStep(stepIndex);

  const device = snapshot?.device;
  const deviceUpright = device ? device.deviationDeg <= COACH_CONFIG.shake.uprightToleranceDeg : false;
  const micOn = mode === "camera" && audio.enabled && audio.calibrated && audio.quiet === true;

  const handleExit = () => {
    onExit();
  };

  return (
    <div className="min-h-dvh pb-10 lg:pb-16">
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-3 px-5 py-6 sm:px-8">
        <button
          type="button"
          onClick={handleExit}
          className="rounded-[16px]"
          aria-label="Exit practice and return to the home screen"
        >
          <Brand />
        </button>
        <div className="flex items-center gap-3 sm:gap-4">
          <span className="hidden text-[1rem] font-medium text-ink-soft md:inline">
            {mode === "guided" ? "Guided mode" : "Camera and microphone checks"}
          </span>
          <button
            type="button"
            onClick={handleExit}
            className="text-[1rem] font-medium text-ink-soft underline decoration-line-strong underline-offset-[6px] hover:text-ink"
          >
            Exit
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] px-5 sm:px-8">
        <div className="rounded-[24px] border border-line bg-card px-4 py-4 sm:px-5">
          <StepRail currentStep={stepIndex} results={results} />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-stretch">
          {/* Left: live camera or guided stage */}
          {mode === "camera" ? (
            <section aria-label="Live camera and overlays" className="min-w-0">
              <div className="overflow-hidden rounded-[24px] border border-line bg-card">
                <CameraStage
                  live={live}
                  overlayMode={liveOverlay}
                  className="aspect-[4/5] w-full sm:aspect-[4/3]"
                >
                  <div className="absolute left-4 top-4 rounded-full border border-white/10 bg-paper/85 px-3.5 py-2 text-[1rem] font-medium text-ink">
                    Live check
                  </div>
                  <div className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-paper/85 px-3.5 py-2 text-[1rem] font-medium text-ink">
                    {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                    {micOn ? "Mic listening" : "Mic off · timers only"}
                  </div>
                </CameraStage>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 px-1">
                {device ? (
                  <Chip tone={deviceUpright ? "good" : "warn"}>
                    {deviceUpright ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Alert className="h-4 w-4" />
                    )}
                    {deviceUpright ? "Upright" : "Tilted"} · {Math.round(device.deviationDeg)}°
                  </Chip>
                ) : (
                  <Chip tone="warn">
                    <Alert className="h-4 w-4" />
                    Inhaler not in view
                  </Chip>
                )}
                <Chip tone={device ? "good" : "neutral"}>
                  <Check className="h-4 w-4" />
                  {device?.source === "detector"
                    ? "Inhaler box from model"
                    : device
                      ? "Hand guide"
                      : "Looking for the inhaler"}
                </Chip>
                <Chip tone={micOn ? "good" : "neutral"}>
                  {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                  {micOn ? "Breath timing on" : "Timing not checked"}
                </Chip>
              </div>
              <p className="mt-2 px-1 text-[1rem] leading-snug text-ink-soft">
                {LABEL_NOTE}
              </p>
            </section>
          ) : (
            <section aria-label="Guided demonstration" className="flex min-w-0 flex-col">
              <div className="flex flex-1 flex-col overflow-hidden rounded-[24px] border border-line bg-card p-4 sm:p-5">
                <p className="text-[1rem] font-medium text-ink-soft">Guided mode · No camera checks</p>
                <div className="mt-3 flex flex-1 items-center justify-center rounded-[20px] border border-line bg-paper px-4 py-6 sm:px-8 sm:py-8">
                  <StepDemo stepId={stepIndex} className="mx-auto h-auto w-full max-w-[560px]" />
                </div>
                <p className="mt-3 text-center text-[1rem] leading-snug text-ink-soft">{LABEL_NOTE}</p>
              </div>
            </section>
          )}

          {/* Right: coach card / mobile bottom sheet */}
          <aside
            aria-label={`Step ${stepIndex + 1}: ${step.name}`}
            className="card relative z-10 -mt-5 rounded-b-none rounded-t-[24px] border-x-0 border-b-0 px-5 pb-8 pt-6 sm:mt-0 sm:rounded-[24px] sm:border sm:p-6 lg:p-7"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[1rem] font-medium text-ink-soft">
                  Step {stepIndex + 1} of {STEPS.length}
                </p>
                <h1
                  ref={headingRef}
                  tabIndex={-1}
                  className="mt-1 text-[2.2rem] font-medium leading-[1.05] tracking-[-0.04em] text-ink focus:outline-none"
                >
                  {step.name}
                </h1>
              </div>
            </div>

            {mode === "camera" && (
              <figure className="mt-4 rounded-[20px] border border-line bg-paper px-4 py-4">
                <StepDemo stepId={stepIndex} className="mx-auto h-auto max-h-[190px] w-full" />
              </figure>
            )}

            <p className="mt-4 text-[1.25rem] font-semibold leading-[1.45] tracking-[-0.015em] text-ink">
              {step.instruction}
            </p>

            {stepIndex === 0 && phase === "watching" && (
              <button
                type="button"
                onClick={skipShake}
                className="btn btn-ghost mt-3 w-full text-[1rem]"
              >
                My label says not to shake
              </button>
            )}

            {/* Live feedback while watching */}
            {phase === "watching" && (
              <div className="mt-4 rounded-[20px] border border-line bg-paper/70 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[1rem] font-medium text-ink-soft">
                    {mode === "guided" || timerStep ? "Your turn" : "Live feedback"}
                  </p>
                  {mode === "camera" && !timerStep && (
                    <span className="text-[1rem] font-medium text-ink-soft">
                      {micOn ? "Mic listening" : "Camera only"}
                    </span>
                  )}
                </div>

                <div
                  className={
                    ringTimer
                      ? "mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
                      : "mt-1.5"
                  }
                >
                  {ringTimer && (
                    <TimerRing
                      progress={ringProgress}
                      value={ringValue}
                      label={ringLabel}
                      tone={ringTone}
                      ariaLabel={ringAria}
                      size={116}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[1.12rem] font-semibold leading-snug ${
                        hintTone === "warn"
                          ? "text-amber"
                          : hintTone === "good"
                            ? "text-good"
                            : "text-ink"
                      }`}
                    >
                      {currentHint}
                    </p>
                    {ringNote && (
                      <p className="mt-1.5 text-[1rem] leading-snug text-ink-soft">{ringNote}</p>
                    )}
                  </div>
                </div>

                {showBar && (
                  <div
                    className="mt-3 h-2 overflow-hidden rounded-full bg-line/70"
                    role="progressbar"
                    aria-label={stepIndex === 0 ? "Shake timer progress" : "Position hold progress"}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress * 100)}
                  >
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${Math.max(2, progress * 100)}%` }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Final feedback for this try */}
            {phase !== "watching" && feedback && (
              <div
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className={`mt-4 rounded-[20px] border p-5 ${
                  phase === "failed"
                    ? "border-amber/30 bg-amber-soft/85"
                    : phase === "unchecked"
                      ? "border-line bg-surface"
                      : "border-good/25 bg-good-soft/80"
                }`}
              >
                <p
                  className={`inline-flex items-center gap-2 text-[1rem] font-medium ${
                    phase === "failed"
                      ? "text-amber"
                      : phase === "unchecked"
                        ? "text-ink-soft"
                        : "text-good"
                  }`}
                >
                  {phase === "failed" ? (
                    <Alert className="h-4 w-4" />
                  ) : phase === "unchecked" ? (
                    <Info className="h-4 w-4" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  {phase === "failed"
                    ? "Try again"
                    : phase === "unchecked"
                      ? "Not checked"
                      : phase === "self"
                        ? "You checked"
                        : "Got it"}
                </p>

                {phase === "failed" && feedback.correction ? (
                  <p className="mt-1.5 text-[1.24rem] font-semibold leading-snug tracking-[-0.02em] text-ink">
                    {feedback.correction}
                  </p>
                ) : (
                  <p className="mt-1.5 text-[1.08rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
                    {phase === "unchecked"
                      ? "This part was not checked."
                      : phase === "self"
                        ? "Done. Moving on."
                        : "Nice. That is the step."}
                  </p>
                )}

                <p className="mt-1.5 text-[1.04rem] leading-relaxed text-ink">{feedback.detail}</p>

                {(phase === "failed" || phase === "unchecked") &&
                  feedback.metrics?.breathStartAt !== undefined &&
                  feedback.metrics?.breathEndAt !== undefined && (
                    <TimelineStrip
                      className="mt-3 bg-card/85"
                      pressAt={feedback.metrics.pressAt}
                      breathStartAt={feedback.metrics.breathStartAt}
                      breathEndAt={feedback.metrics.breathEndAt}
                      syncDeltaMs={feedback.metrics.syncDeltaMs}
                    />
                  )}

                {phase === "failed" ? (
                  <>
                    <button
                      ref={retryRef}
                      type="button"
                      onClick={retryStep}
                      className="btn btn-amber mt-4 w-full"
                    >
                      <RotateCcw className="h-5 w-5" />
                      Try again
                    </button>
                    <p className="mt-2 text-center text-[1rem] text-ink-soft">
                      Only this step repeats. {step.passRule}
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-[1rem] font-medium text-ink-soft">
                    {stepIndex >= 5 ? "Opening your review…" : `Next up: ${STEPS[stepIndex + 1].name}`}
                  </p>
                )}
              </div>
            )}

            {/* Actions while watching a step */}
            {phase === "watching" && (
              <div className="mt-4 flex flex-col gap-3">
                {timerStep && timerKind === "countdown" && (
                  <>
                    {timerUi.status === "idle" && (
                      <button
                        ref={startTimerRef}
                        type="button"
                        onClick={startTimer}
                        className="btn btn-primary w-full"
                      >
                        <Clock className="h-5 w-5" />
                        Start timer
                      </button>
                    )}
                    {timerUi.status === "running" && (
                      <button type="button" className="btn btn-primary w-full" disabled>
                        Timer running…
                      </button>
                    )}
                    {timerUi.status === "done" && (
                      <button type="button" onClick={markSelfDone} className="btn btn-primary w-full">
                        <Check className="h-5 w-5" />
                        I did it
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    )}
                    {timerUi.status !== "idle" && (
                      <button
                        type="button"
                        onClick={restartTimer}
                        className="btn btn-ghost w-full"
                      >
                        <RotateCcw className="h-5 w-5" />
                        Restart timer
                      </button>
                    )}
                  </>
                )}

                {timerStep && timerKind === "hold" && (
                  <>
                    {timerUi.status === "idle" ? (
                      <button
                        ref={startTimerRef}
                        type="button"
                        onClick={startTimer}
                        className="btn btn-primary w-full"
                      >
                        <Clock className="h-5 w-5" />
                        Start hold timer
                      </button>
                    ) : (
                      <button type="button" onClick={stopHold} className="btn btn-primary w-full">
                        <Check className="h-5 w-5" />
                        {timerUi.elapsedMs >= COACH_CONFIG.hold.passMs
                          ? "Finish hold"
                          : "Stop hold"}
                      </button>
                    )}
                    {timerUi.status === "running" && (
                      <button
                        type="button"
                        onClick={restartTimer}
                        className="btn btn-ghost w-full"
                      >
                        <RotateCcw className="h-5 w-5" />
                        Restart timer
                      </button>
                    )}
                  </>
                )}

                {timerStep && timerKind === "hold" && timerUi.status === "running" && (
                  <p className="text-center text-[1rem] leading-snug text-ink-soft">
                    Stop before 5 s to retry. At 10 s the timer stops by itself.
                  </p>
                )}

                {!timerStep && (stepIndex === 1 || stepIndex === 5) && (
                  <button type="button" onClick={markSelfDone} className="btn btn-primary w-full">
                    <Check className="h-5 w-5" />
                    I did it
                    <ArrowRight className="h-5 w-5" />
                  </button>
                )}

                {!timerStep && mode === "camera" && stepIndex === 4 && (
                  <button type="button" onClick={stopHold} className="btn btn-primary w-full">
                    <Check className="h-5 w-5" />
                    {autoHoldElapsed >= COACH_CONFIG.hold.passMs ? "Finish hold" : "Stop hold"}
                  </button>
                )}

                {cameraCheck && (
                  <p className="text-[1rem] leading-snug text-ink-soft">
                    {stepIndex === 4
                      ? "The timer runs by itself. Stop early only if you need to."
                      : "Keep the inhaler clear of your face."}
                  </p>
                )}
              </div>
            )}

            {/* Honest limits */}
            <div className="mt-5 space-y-2 border-t border-line pt-4 text-[1rem] leading-snug text-ink-soft">
              <p className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>
                  <span className="font-semibold text-ink">The app checks: </span>
                  {step.checkSummary}
                </span>
              </p>
              {step.cannotCheck && (
                <p className="flex items-start gap-2">
                  <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
                  <span>
                    <span className="font-semibold text-ink">Not checked: </span>
                    {step.cannotCheck}
                  </span>
                </p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
