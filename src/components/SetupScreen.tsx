"use client";

import { useEffect, useRef, useState } from "react";
import { COACH_CONFIG } from "../config/coach";
import type { LiveEngineApi, LiveQuality } from "../hooks/useLiveEngine";
import { CameraStage } from "./CameraStage";
import { Button } from "./Button";
import { Chip, type ChipTone } from "./Chip";
import { AppFooter } from "./Footer";
import { AppHeader } from "./Header";
import { SafetyNotice } from "./SafetyNotice";
import { CameraOffGuide, ViewfinderCorners } from "./Viewfinder";

function useStableTrue(value: boolean, ms: number): boolean {
  const [stable, setStable] = useState(false);
  useEffect(() => {
    if (!value) {
      // Reset immediately so a dropped check never unlocks the button.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStable(false);
      return;
    }
    const timer = window.setTimeout(() => setStable(true), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return stable;
}

type CheckState = "pass" | "attention" | "pending" | "off";

interface CheckItem {
  key: "face" | "inhaler" | "light" | "quiet";
  label: string;
  detail: string;
  state: CheckState;
}

function buildChecks(live: LiveEngineApi, quality: LiveQuality | null): CheckItem[] {
  const started = live.status === "streaming" && quality !== null;
  const micOn = live.micWanted;

  const faceState: CheckState = !started ? "pending" : quality.faceAndShoulders ? "pass" : "attention";
  const inhalerState: CheckState = !started ? "pending" : quality.inhaler ? "pass" : "attention";
  const lightState: CheckState = !started ? "pending" : quality.lightOk ? "pass" : "attention";

  let quietState: CheckState = "pending";
  if (!micOn) {
    quietState = "off";
  } else if (started) {
    if (live.audio.enabled === false || quality.quiet === false) {
      quietState = "attention";
    } else if (quality.quiet === true) {
      quietState = "pass";
    } else if (!quality.calibrating && live.audio.calibrated) {
      quietState = "attention";
    }
  }

  return [
    {
      key: "face",
      label: "Face and shoulders",
      detail: "One face and both shoulders in view.",
      state: faceState,
    },
    {
      key: "inhaler",
      label: "Inhaler in view",
      detail: "Hold it near your face, in one hand.",
      state: inhalerState,
    },
    {
      key: "light",
      label: "Enough light",
      detail: "Face a window or a room light.",
      state: lightState,
    },
    {
      key: "quiet",
      label: micOn ? "Quiet room" : "Microphone off",
      detail: micOn ? "Low room noise." : "Timing uses a timer and your own check.",
      state: quietState,
    },
  ];
}

function getFix(
  live: LiveEngineApi,
  quality: LiveQuality | null,
): { tone: "neutral" | "amber" | "good"; tag: string; title: string; detail: string } {
  if (live.status === "idle") {
    return {
      tone: "neutral",
      tag: "One fix at a time",
      title: "Start the camera when you are ready.",
      detail: "We check framing, inhaler, light, and room noise.",
    };
  }
  if (live.status === "loading") {
    return {
      tone: "neutral",
      tag: "Getting ready",
      title: "Checking your setup…",
      detail: "Keep your face and inhaler in the camera view.",
    };
  }
  if (live.status === "error") {
    return {
      tone: "amber",
      tag: "Camera not available",
      title: "Use guided mode, or try the camera again.",
      detail: "Guided mode uses demos, timers, and self-checks.",
    };
  }
  if (!quality) {
    return {
      tone: "neutral",
      tag: "Getting ready",
      title: "Checking your setup…",
      detail: "This takes a moment.",
    };
  }
  if (!quality.face) {
    return {
      tone: "amber",
      tag: "One fix at a time",
      title: "Move into the frame.",
      detail: "Center your face and both shoulders.",
    };
  }
  if (!quality.shoulders) {
    return {
      tone: "amber",
      tag: "One fix at a time",
      title: "Move back a little.",
      detail: "Show both shoulders in the camera view.",
    };
  }
  if (!quality.inhaler) {
    return {
      tone: "amber",
      tag: "One fix at a time",
      title: "Hold the inhaler where the camera can see it.",
      detail: "Hold it beside or below your face, in one hand.",
    };
  }
  if (!quality.lightOk) {
    const dark = quality.lightLevel < COACH_CONFIG.quality.goodLightMin;
    return {
      tone: "amber",
      tag: "One fix at a time",
      title: dark ? "Move to a brighter spot." : "Turn away from the bright light.",
      detail: dark
        ? "Face a window or turn on a room light."
        : "A bright light behind you hides your face.",
    };
  }
  if (quality.micOn && !quality.micUsable) {
    if (live.audio.enabled === false) {
      return {
        tone: "amber",
        tag: "Microphone",
        title: "Microphone is not available.",
        detail: "Turn the mic off to use timers only.",
      };
    }
    if (quality.calibrating || quality.quiet === null) {
      return {
        tone: "neutral",
        tag: "One moment",
        title: "Stay quiet while we check the room.",
        detail: "Listening for room noise only. Audio is never recorded.",
      };
    }
    return {
      tone: "amber",
      tag: "One fix at a time",
      title: "Find a quieter room.",
      detail: "Or turn the mic off to use timers only.",
    };
  }
  return {
    tone: "good",
    tag: "Ready",
    title: "You're set.",
    detail: quality.micOn
      ? "The camera sees you and the inhaler. Room noise is low."
      : "The camera sees you and the inhaler. Timing is not checked.",
  };
}

const CHECK_STATE_TEXT: Record<CheckState, string> = {
  pass: "OK",
  attention: "Fix",
  pending: "Waiting",
  off: "Off",
};

const CHECK_STATE_COLOR: Record<CheckState, string> = {
  pass: "text-teal",
  attention: "text-amber-text",
  pending: "text-mute",
  off: "text-faint",
};

const CHECK_DOT_COLOR: Record<CheckState, string> = {
  pass: "bg-teal",
  attention: "bg-amber",
  pending: "bg-line2",
  off: "bg-faint",
};

export function SetupScreen({
  live,
  onStart,
  onGuided,
  onBack,
  autoStartPractice = false,
  retryNote = null,
}: {
  live: LiveEngineApi;
  onStart: () => void;
  onGuided: () => void;
  onBack: () => void;
  autoStartPractice?: boolean;
  retryNote?: { stepName: string } | null;
}) {
  const readyStable = useStableTrue(
    live.status === "streaming" && !!live.quality?.ready,
    COACH_CONFIG.quality.minStableMs,
  );
  const { status } = live;
  const autoStartedRef = useRef(false);

  useEffect(() => {
    if (autoStartPractice && readyStable && !autoStartedRef.current) {
      autoStartedRef.current = true;
      onStart();
    }
  }, [autoStartPractice, onStart, readyStable]);

  const checks = buildChecks(live, live.quality);
  const fix = getFix(live, live.quality);
  const micNote = !live.micWanted && live.audio.error ? live.audio.error : null;
  const micOn = live.micWanted;

  const handleGuided = () => {
    live.stop();
    onGuided();
  };

  const handleBack = () => {
    live.stop();
    onBack();
  };

  const cameraChip: { label: string; tone: ChipTone } =
    status === "streaming"
      ? live.quality?.ready
        ? { label: "Ready", tone: "teal" }
        : { label: "Not started", tone: "neutral" }
      : status === "error"
        ? { label: "Blocked", tone: "red" }
        : { label: "Not started", tone: "neutral" };

  const micChip: { label: string; tone: ChipTone } = !micOn
    ? { label: "Off", tone: "neutral" }
    : status === "streaming" && (live.audio.error || live.audio.enabled === false)
      ? { label: "Blocked", tone: "red" }
      : status === "streaming" && live.quality?.micUsable
        ? { label: "Ready", tone: "teal" }
        : { label: "Not started", tone: "neutral" };

  const fixBlock =
    fix.tone === "good"
      ? "border-teal-line bg-teal-bg"
      : fix.tone === "amber"
        ? "border-amber bg-amber-bg"
        : "border-line bg-box";

  const fixTagColor =
    fix.tone === "good" ? "text-teal" : fix.tone === "amber" ? "text-amber-text" : "text-mute";

  const startDisabled = !(status === "streaming" && readyStable);
  const startReason =
    status === "streaming" ? "Waiting for the camera checks." : "Start the camera first.";

  return (
    <div className="min-h-dvh pb-16">
      <AppHeader onBrandClick={handleBack} />

      <main className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 md:px-10">
        <div className="pt-6">
          <p className="mono-label">Setup</p>
          <h1 className="mt-2 text-[clamp(30px,4.4vw,48px)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">
            Setup check
          </h1>
          <p className="mt-3 text-[16px] leading-[1.55] text-body sm:text-[17px]">
            Two permissions. The camera is optional.
          </p>
          <p className="mt-2 text-[15px] leading-[1.55] text-mute">
            Sit beside your child. Keep the inhaler upright and the face in view.
          </p>
          {retryNote ? (
            <p className="mt-3 text-[15px] leading-[1.55] text-body">
              Next try starts at {retryNote.stepName}. The camera is starting again.
            </p>
          ) : null}
          <button
            type="button"
            onClick={handleBack}
            className="btn btn-quiet mt-2"
          >
            Back
          </button>
        </div>

        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_480px] lg:items-start">
          {/* Camera preview */}
          <section aria-label="Camera setup preview" className="min-w-0">
            <div className="viewfinder w-full max-w-[420px] sm:mx-auto lg:mx-0">
              <CameraStage
                live={live}
                overlayMode="setup"
                className="viewfinder-inner relative aspect-[4/5] w-full"
              >
                <ViewfinderCorners />

                {status === "idle" && (
                  <>
                    <CameraOffGuide />
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-8 pb-4 text-center">
                      <p className="mono-label">Camera off</p>
                      <p className="mt-2 text-[22px] font-semibold leading-[1.2] tracking-[-0.01em] text-ink">
                        Start the camera
                      </p>
                      <p className="mt-2 max-w-[22rem] text-[15px] leading-[1.55] text-body">
                        Start the camera to check your framing, light, inhaler, and room noise.
                      </p>
                    </div>
                  </>
                )}

                {status === "loading" && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center"
                  >
                    <p className="font-mono text-[12px] uppercase leading-[1.4] tracking-[0.08em] text-teal">
                      Loading the camera checks…
                    </p>
                    <div aria-hidden="true" className="mt-4 h-[2px] w-48 overflow-hidden bg-line">
                      <div className="scan-bar h-full w-1/3 bg-teal" />
                    </div>
                  </div>
                )}

                {status === "error" && (
                  <div
                    role="alert"
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center"
                  >
                    <p className="text-[20px] font-semibold leading-[1.3] text-red-text">
                      Camera not available
                    </p>
                    <p className="mt-2 max-w-[22rem] text-[15px] leading-[1.55] text-body">
                      {live.error}
                    </p>
                  </div>
                )}

                {status === "streaming" && (
                  <div className="absolute right-4 top-4 z-20 rounded-[6px] border border-line2 bg-[rgba(5,8,8,0.7)] px-2.5 py-1 font-mono text-[11px] uppercase leading-[1.4] tracking-[0.06em] text-body">
                    {micOn ? "Mic on" : "Mic off"}
                  </div>
                )}

                <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2 whitespace-nowrap rounded-[6px] border border-teal-line bg-[rgba(5,8,8,0.7)] px-2.5 py-1 font-mono text-[11px] uppercase leading-[1.4] tracking-[0.06em] text-teal">
                  Preview stays on this device
                </div>
              </CameraStage>
            </div>
            <p className="mt-3 text-[13px] leading-[1.5] text-mute">
              Video stays in this tab. Nothing is uploaded or saved.
            </p>
            <SafetyNotice className="mt-6" />
          </section>

          {/* Controls */}
          <div className="min-w-0">
            <aside
              aria-label="Setup controls"
              className="rounded-[18px] border border-line bg-surface p-5 sm:p-6"
            >
              <fieldset>
                <legend className="text-[17px] font-semibold leading-[1.3] text-ink">
                  What are you practicing with?
                </legend>
                <div
                  role="radiogroup"
                  aria-label="Practice device"
                  className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked="true"
                    className="flex flex-col rounded-[12px] border border-teal bg-teal-bg p-4 text-left"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-semibold leading-[1.3] text-ink">
                        Inhaler only
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-teal">
                        Chosen
                      </span>
                    </span>
                    <span className="mt-1 text-[13px] leading-[1.4] text-body">
                      Press-and-breathe inhaler
                    </span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked="false"
                    disabled
                    className="flex flex-col rounded-[12px] border border-line bg-box p-4 text-left"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-semibold leading-[1.3] text-mute">
                        With a spacer
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-faint">
                        Later
                      </span>
                    </span>
                    <span className="mt-1 text-[13px] leading-[1.4] text-mute">
                      Spacer mode is not in this version.
                    </span>
                  </button>
                </div>
              </fieldset>

              {/* Permission rows */}
              <ul className="mt-5 border-t border-line">
                <li className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[16px] font-semibold leading-[1.3] text-ink">Camera</p>
                      <Chip tone={cameraChip.tone}>{cameraChip.label}</Chip>
                    </div>
                    <p className="mt-1 text-[14px] leading-[1.5] text-body">
                      Checks your hand position and the inhaler.
                    </p>
                  </div>
                  <div className="sm:justify-self-end">
                    {status === "idle" && (
                      <Button variant="secondary" onClick={() => void live.start()}>
                        Start camera
                      </Button>
                    )}
                    {status === "loading" && (
                      <Button variant="secondary" disabled>
                        Starting camera…
                      </Button>
                    )}
                    {status === "error" && (
                      <Button variant="secondary" onClick={() => void live.start()}>
                        Try the camera again
                      </Button>
                    )}
                    {status === "streaming" && (
                      <Button variant="secondary" disabled>
                        Camera ready
                      </Button>
                    )}
                  </div>
                </li>

                <li className="grid gap-3 border-t border-line py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p id="mic-label" className="text-[16px] font-semibold leading-[1.3] text-ink">
                        Microphone
                      </p>
                      <Chip tone={micChip.tone}>{micChip.label}</Chip>
                    </div>
                    <p id="mic-help" className="mt-1 text-[14px] leading-[1.5] text-body">
                      Times your breath. Audio is never recorded.
                    </p>
                    {!micOn ? (
                      <p className="mt-1 text-[14px] leading-[1.5] text-mute">
                        Timing steps will use a timer and your own check.
                      </p>
                    ) : null}
                    {micNote ? (
                      <p role="status" className="mt-1 text-[14px] leading-[1.5] text-red-text">
                        {micNote}
                      </p>
                    ) : null}
                  </div>
                  <div className="sm:justify-self-end">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={micOn}
                      aria-labelledby="mic-label"
                      aria-describedby="mic-help"
                      disabled={status === "loading"}
                      onClick={() => void live.toggleMic(!micOn)}
                      className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[8px] px-1 disabled:opacity-50"
                    >
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-8 w-14 items-center rounded-full border transition-colors ${
                          micOn ? "border-teal bg-teal" : "border-line2 bg-box"
                        }`}
                      >
                        <span
                          className={`absolute left-1 top-1 h-6 w-6 rounded-full transition-transform ${
                            micOn ? "translate-x-6 bg-bg" : "translate-x-0 bg-mute"
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                </li>
              </ul>

              {/* Setup checks */}
              <div className="mt-2">
                <h2 className="text-[16px] font-semibold leading-[1.3] text-ink">Setup checks</h2>
                <ul className="mt-2 divide-y divide-line border-t border-line">
                  {checks.map((item) => (
                    <li key={item.key} className="flex items-start justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold leading-[1.3] text-ink">{item.label}</p>
                        <p className="mt-0.5 text-[13px] leading-[1.4] text-mute">{item.detail}</p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-2 font-mono text-[12px] uppercase leading-[1.3] tracking-[0.06em] ${CHECK_STATE_COLOR[item.state]}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${CHECK_DOT_COLOR[item.state]}`}
                        />
                        {CHECK_STATE_TEXT[item.state]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* One fix at a time */}
              <div role="status" aria-live="polite" className={`mt-4 rounded-[14px] border p-4 ${fixBlock}`}>
                <p className={`font-mono text-[11px] uppercase leading-[1.3] tracking-[0.08em] ${fixTagColor}`}>
                  {fix.tag}
                </p>
                <p className="mt-1.5 text-[16px] font-semibold leading-[1.4] text-ink">{fix.title}</p>
                <p className="mt-1 text-[14px] leading-[1.5] text-body">{fix.detail}</p>
              </div>

              {status === "error" && (
                <div className="mt-4 rounded-[14px] border border-red bg-red-bg p-4">
                  <p className="text-[15px] font-semibold leading-[1.4] text-red-text">
                    {live.error ?? "The camera did not start."}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Button variant="secondary" onClick={() => void live.start()}>
                      Try the camera again
                    </Button>
                    <Button variant="quiet" onClick={handleGuided}>
                      Practice without the camera
                    </Button>
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2">
                <Button variant="primary" size="lg" className="w-full" disabled={startDisabled} onClick={onStart}>
                  Start practice
                </Button>
                {startDisabled ? (
                  <p className="text-[13px] leading-[1.4] text-mute">{startReason}</p>
                ) : null}

                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <Button variant="quiet" onClick={handleGuided}>
                    Use guided mode instead
                  </Button>
                  {status === "streaming" && (
                    <button
                      type="button"
                      onClick={() => live.stop()}
                      className="inline-flex min-h-[48px] items-center font-mono text-[12px] uppercase tracking-[0.06em] text-mute underline decoration-line2 underline-offset-4 hover:text-ink"
                    >
                      Stop camera
                    </button>
                  )}
                </div>
                <p className="text-[13px] leading-[1.5] text-mute">
                  Guided mode uses demos, timers, and your own checks. No camera or microphone.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
