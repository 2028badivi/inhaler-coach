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
      detail: "One face, both shoulders.",
      state: faceState,
    },
    {
      key: "inhaler",
      label: "Inhaler in view",
      detail: "Near your face, in one hand.",
      state: inhalerState,
    },
    {
      key: "light",
      label: "Enough light",
      detail: "Face a window or light.",
      state: lightState,
    },
    {
      key: "quiet",
      label: micOn ? "Quiet room" : "Microphone off",
      detail: micOn ? "Low room noise." : "Timing not checked.",
      state: quietState,
    },
  ];
}

function getFix(
  live: LiveEngineApi,
  quality: LiveQuality | null,
): { tone: "neutral" | "amber" | "good"; title: string } {
  if (live.status === "idle") {
    return { tone: "neutral", title: "Start the camera when you are ready." };
  }
  if (live.status === "loading") {
    return { tone: "neutral", title: "Checking your setup…" };
  }
  if (live.status === "error") {
    return { tone: "amber", title: "Camera not available." };
  }
  if (!quality) {
    return { tone: "neutral", title: "Checking your setup…" };
  }
  if (!quality.face) {
    return { tone: "amber", title: "Move into the frame." };
  }
  if (!quality.shoulders) {
    return { tone: "amber", title: "Move back a little." };
  }
  if (!quality.inhaler) {
    return { tone: "amber", title: "Hold the inhaler in view." };
  }
  if (!quality.lightOk) {
    const dark = quality.lightLevel < COACH_CONFIG.quality.goodLightMin;
    return {
      tone: "amber",
      title: dark ? "Move to a brighter spot." : "Turn away from the bright light.",
    };
  }
  if (quality.micOn && !quality.micUsable) {
    if (live.audio.enabled === false) {
      return { tone: "amber", title: "Microphone is not available." };
    }
    if (quality.calibrating || quality.quiet === null) {
      return { tone: "neutral", title: "Stay quiet for a moment." };
    }
    return { tone: "amber", title: "Find a quieter room, or turn the mic off." };
  }
  return { tone: "good", title: "You're set." };
}

const CHECK_STATE_TEXT: Record<CheckState, string> = {
  pass: "OK",
  attention: "Fix",
  pending: "Waiting",
  off: "Off",
};

const CHECK_STATE_COLOR: Record<CheckState, string> = {
  pass: "text-accent",
  attention: "text-warn-text",
  pending: "text-mute",
  off: "text-faint",
};

const CHECK_DOT_COLOR: Record<CheckState, string> = {
  pass: "bg-accent",
  attention: "bg-warn",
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
        ? { label: "Ready", tone: "accent" }
        : { label: "Not started", tone: "neutral" }
      : status === "error"
        ? { label: "Blocked", tone: "danger" }
        : { label: "Not started", tone: "neutral" };

  const micChip: { label: string; tone: ChipTone } = !micOn
    ? { label: "Off", tone: "neutral" }
    : status === "streaming" && (live.audio.error || live.audio.enabled === false)
      ? { label: "Blocked", tone: "danger" }
      : status === "streaming" && live.quality?.micUsable
        ? { label: "Ready", tone: "accent" }
        : { label: "Not started", tone: "neutral" };

  const fixBlock =
    fix.tone === "good"
      ? "border-accent-line bg-accent-soft"
      : fix.tone === "amber"
        ? "border-warn-line bg-warn-soft"
        : "border-line bg-surface-2";

  const fixTitleColor =
    fix.tone === "good" ? "text-accent" : fix.tone === "amber" ? "text-warn-text" : "text-ink";

  const startDisabled = !(status === "streaming" && readyStable);
  const startReason =
    status === "streaming" ? "Waiting for the camera checks." : "Start the camera first.";

  return (
    <div className="min-h-dvh bg-bg pb-16">
      <div className="bg-arena text-ink">
        <AppHeader
          onBrandClick={handleBack}
          right={
            <Button variant="secondary" onClick={handleBack} className="min-h-[44px] px-5">
              Back
            </Button>
          }
        />

        <div className="mx-auto w-full max-w-[1200px] px-5 pb-8 pt-2 sm:px-8 md:px-10">
          <h1 className="text-[clamp(36px,4.6vw,54px)] leading-[1.0] tracking-[-0.025em] text-ink">
            Setup check
          </h1>
          <p className="mt-3 max-w-[52ch] text-[18px] leading-[1.45] text-body">
            Two permissions. The camera is optional.
          </p>
          {retryNote ? (
            <p className="mt-3 text-[15px] leading-[1.5] text-body">
              Next try starts at {retryNote.stepName}. The camera is starting again.
            </p>
          ) : null}
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 md:px-10">
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_480px] lg:items-start">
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
                      <p className="text-[14px] font-bold text-body">Camera off</p>
                      <p className="mt-2 font-display text-[30px] font-extrabold leading-[1.05] tracking-[-0.02em] text-ink [font-stretch:118%]">
                        Start the camera
                      </p>
                      <p className="mt-2 max-w-[20rem] text-[15px] leading-[1.5] text-body">
                        To check your framing, light, inhaler, and room noise.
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
                    <p className="text-[15px] font-bold leading-[1.4] text-ink">
                      Loading the camera checks…
                    </p>
                    <div aria-hidden="true" className="mt-4 h-[3px] w-48 overflow-hidden rounded-full bg-white/25">
                      <div className="scan-bar h-full w-1/3 bg-ink" />
                    </div>
                  </div>
                )}

                {status === "error" && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
                    <CameraOffGuide />
                  </div>
                )}

                {status === "streaming" && (
                  <div className="absolute right-4 top-4 z-20 rounded-full border border-white/25 bg-bg/80 px-3 py-1 text-[12px] font-semibold leading-[1.4] text-ink backdrop-blur-sm">
                    {micOn ? "Mic on" : "Mic off"}
                  </div>
                )}

                <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/25 bg-bg/85 px-3 py-1 text-[12px] font-semibold leading-[1.4] text-ink backdrop-blur-sm">
                  Preview stays on this device
                </div>
              </CameraStage>
            </div>
            <SafetyNotice className="mt-6" />
          </section>

          {/* Controls */}
          <div className="min-w-0">
            <aside
              aria-label="Setup controls"
              className="rounded-[16px] border border-line border-t-4 border-t-ink bg-surface p-5 sm:p-6"
            >
              {/* Permission rows */}
              <ul>
                <li className="grid gap-3 pb-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[16px] font-semibold leading-[1.3] text-ink">Camera</p>
                      <Chip tone={cameraChip.tone}>{cameraChip.label}</Chip>
                    </div>
                    <p className="mt-1 text-[14px] leading-[1.5] text-body">
                      Checks your hands and the inhaler.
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
                        Try again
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
                      Times your breath. Never recorded.
                    </p>
                    {!micOn ? (
                      <p className="mt-1 text-[14px] leading-[1.5] text-mute">
                        Timing will not be checked.
                      </p>
                    ) : null}
                    {micNote ? (
                      <p role="status" className="mt-1 text-[14px] leading-[1.5] text-danger-text">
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
                      className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-sm px-1 disabled:opacity-50"
                    >
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-8 w-14 items-center rounded-full border transition-colors ${
                          micOn ? "border-accent bg-accent" : "border-line2 bg-surface-2"
                        }`}
                      >
                        <span
                          className={`absolute left-1 top-1 h-6 w-6 rounded-full transition-transform ${
                            micOn ? "translate-x-6 bg-accent-ink" : "translate-x-0 bg-mute"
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
                        <p className="text-[15px] font-bold leading-[1.3] text-ink">{item.label}</p>
                        <p className="mt-0.5 text-[13px] leading-[1.4] text-mute">{item.detail}</p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-2 text-[13px] font-medium leading-[1.3] ${CHECK_STATE_COLOR[item.state]}`}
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
              <div
                role={status === "error" ? "alert" : "status"}
                aria-live="polite"
                className={`mt-4 rounded-md border p-4 ${fixBlock}`}
              >
                <p className={`text-[16px] font-semibold leading-[1.4] ${fixTitleColor}`}>
                  {fix.title}
                </p>
                {status === "error" && live.error ? (
                  <p className="mt-1 text-[14px] leading-[1.5] text-body">{live.error}</p>
                ) : null}
                {status === "error" && (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Button variant="secondary" onClick={() => void live.start()}>
                      Try the camera again
                    </Button>
                    <Button variant="quiet" onClick={handleGuided}>
                      Use guided mode
                    </Button>
                  </div>
                )}
              </div>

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
                      className="inline-flex min-h-[48px] items-center text-[13px] text-mute underline decoration-line2 underline-offset-4 transition-colors duration-150 hover:text-ink"
                    >
                      Stop camera
                    </button>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
