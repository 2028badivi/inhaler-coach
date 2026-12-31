"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { COACH_CONFIG } from "../config/coach";
import type { LiveEngineApi, LiveQuality } from "../hooks/useLiveEngine";
import { Brand } from "./Brand";
import { CameraStage } from "./CameraStage";
import {
  Alert,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Inhaler,
  Lock,
  Mic,
  MicOff,
  Sound,
  Sun,
  UserFrame,
} from "./Icons";
import { CameraGuide } from "./CameraGuide";
import { SafetyNotice } from "./SafetyNotice";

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
    { key: "face", label: "Face and shoulders", state: faceState },
    { key: "inhaler", label: "Inhaler in view", state: inhalerState },
    { key: "light", label: "Enough light", state: lightState },
    { key: "quiet", label: micOn ? "Quiet room" : "Microphone off", state: quietState },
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
  pass: "Ready",
  attention: "Needs a change",
  pending: "Waiting",
  off: "Off",
};

function CheckGlyph({ kind }: { kind: CheckItem["key"] }) {
  if (kind === "face") return <UserFrame className="h-5 w-5" />;
  if (kind === "inhaler") return <Inhaler className="h-5 w-5" />;
  if (kind === "light") return <Sun className="h-5 w-5" />;
  return <Sound className="h-5 w-5" />;
}

function CheckIcon({ state }: { state: CheckState }) {
  if (state === "pass") {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-good-soft text-good">
        <Check className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (state === "attention") {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-soft text-amber">
        <Alert className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (state === "off") {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-ink-soft">
        <MicOff className="h-3.5 w-3.5" />
      </span>
    );
  }
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong bg-card" />
  );
}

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
  const readyStable = useStableTrue(live.status === "streaming" && !!live.quality?.ready, COACH_CONFIG.quality.minStableMs);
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

  const handleGuided = () => {
    live.stop();
    onGuided();
  };

  const handleBack = () => {
    live.stop();
    onBack();
  };

  const fixTone =
    fix.tone === "good"
      ? "border-good/20 bg-good-soft/70 text-good"
      : fix.tone === "amber"
        ? "border-amber/25 bg-amber-soft/80 text-amber"
        : "border-line bg-paper/70 text-ink-soft";

  return (
    <div className="min-h-dvh pb-16">
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-3 px-5 py-6 sm:px-8">
        <button
          type="button"
          onClick={handleBack}
          className="rounded-[16px]"
          aria-label="Back to the Inhaler Coach home screen"
        >
          <Brand />
        </button>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 text-[1rem] font-medium text-ink-soft sm:inline-flex">
            <Lock className="h-4 w-4" />
            Video stays in your browser
          </span>
          {process.env.NODE_ENV === "development" && (
            <Link
              href="/dev/replay"
              className="hidden text-[1rem] font-medium text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink lg:inline-block"
            >
              Dev: replay a clip
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] px-5 sm:px-8">
        <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[clamp(2.2rem,4.4vw,3.4rem)] font-normal leading-[1.04] tracking-[-0.045em]">
              Let&apos;s get the camera ready.
            </h1>
            <p className="mt-4 max-w-[40rem] text-[1.12rem] leading-relaxed text-ink-soft">
              We check four things first, then show one fix at a time.
            </p>
            {retryNote && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-[16px] border border-line bg-surface px-4 py-2 text-[1rem] font-medium text-ink">
                Next try starts at {retryNote.stepName}. The camera is starting again.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex w-max items-center gap-2 text-[1rem] font-medium text-ink-soft underline decoration-line-strong underline-offset-[6px] hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          {/* Camera preview */}
          <div className="min-w-0 space-y-4">
          <section aria-label="Camera setup preview" className="card overflow-hidden rounded-[24px] p-2.5 sm:p-3">
            <CameraStage
              live={live}
              overlayMode="setup"
              className="aspect-[4/3] min-h-[268px] w-full rounded-[24px] sm:aspect-[16/10]"
            >
              {status === "idle" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-4 pb-2 text-center">
                  <CameraGuide className="h-auto w-full max-w-[200px] shrink-0 sm:max-w-[280px]" />
                  <h2 className="mt-2 text-[1.55rem] font-medium tracking-[-0.03em] text-ink sm:text-[1.8rem]">
                    Camera is off
                  </h2>
                  <p className="mt-1 max-w-[24rem] text-[1.02rem] leading-snug text-ink-soft sm:text-[1.08rem]">
                    Start the camera to check your framing, light, inhaler, and room noise.
                  </p>
                </div>
              )}

              {status === "loading" && (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
                >
                  <p className="text-[1rem] font-medium text-ink-soft">Getting ready</p>
                  <h2 className="mt-1 text-[1.7rem] font-medium tracking-[-0.03em] text-ink">
                    {live.loadingLabel}
                  </h2>
                  <p className="mt-2 max-w-[24rem] text-[1.05rem] leading-snug text-ink-soft">
                    Models load once into this tab. Allow camera access if your browser asks.
                  </p>
                </div>
              )}

              {status === "error" && (
                <div
                  role="alert"
                  className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
                >
                  <h2 className="text-[1.7rem] font-medium tracking-[-0.03em] text-ink">
                    Camera not available
                  </h2>
                  <p className="mt-2 max-w-[26rem] text-[1.08rem] leading-relaxed text-ink-soft">
                    {live.error}
                  </p>
                </div>
              )}

              {status === "streaming" && (
                <>
                  <div className="absolute left-4 top-4 rounded-full border border-white/10 bg-paper/85 px-3.5 py-2 text-[1rem] font-medium text-ink">
                    Live setup check
                  </div>
                  <div className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-paper/85 px-3.5 py-2 text-[1rem] font-medium text-ink">
                    {live.micWanted ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                    {live.micWanted ? "Mic on" : "Mic off"}
                  </div>
                </>
              )}

            </CameraStage>

            <div className="flex items-center gap-2.5 px-3 pb-2 pt-3.5 sm:px-4">
              <Lock className="h-4 w-4 shrink-0 text-ink-soft" />
              <p className="text-[1.02rem] leading-snug text-ink-soft">
                Video stays in this tab. Nothing is uploaded or saved.
              </p>
            </div>
          </section>
            <SafetyNotice />
          </div>

          {/* Setup controls */}
          <aside aria-label="Setup controls" className="card min-w-0 rounded-[24px] p-6 sm:p-7">
            <fieldset>
              <legend className="text-[1.12rem] font-semibold tracking-[-0.015em]">
                What are you practicing with?
              </legend>
              <div role="radiogroup" aria-label="Practice device" className="mt-3 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
                <button
                  type="button"
                  role="radio"
                  aria-checked="true"
                  className="flex flex-col rounded-[16px] border-2 border-ink bg-surface p-4 text-left"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[1.05rem] font-semibold">Inhaler only</span>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  </span>
                  <span className="mt-1 text-[1rem] leading-snug text-ink-soft">
                    Press-and-breathe inhaler
                  </span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked="false"
                  disabled
                  className="flex flex-col rounded-[16px] border border-line-strong bg-card p-4 text-left opacity-80"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[1.05rem] font-semibold text-ink-soft">With a spacer</span>
                  </span>
                  <span className="mt-1 text-[1rem] leading-snug text-ink-soft">
                    Not in this version
                  </span>
                </button>
              </div>
            </fieldset>

            <div className="mt-5 flex items-center justify-between gap-4 rounded-[16px] border border-line bg-paper/60 p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-ink">
                  {live.micWanted ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                </span>
                <div>
                  <p id="mic-label" className="text-[1.05rem] font-semibold">
                    Microphone
                  </p>
                  <p id="mic-help" className="mt-0.5 text-[1rem] leading-snug text-ink-soft">
                    Times your breath. Audio is never recorded.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={live.micWanted}
                aria-labelledby="mic-label"
                aria-describedby="mic-help"
                disabled={status === "loading"}
                onClick={() => void live.toggleMic(!live.micWanted)}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                  live.micWanted ? "bg-brand" : "bg-line-strong"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-1 h-6 w-6 rounded-full bg-white transition-transform ${
                    live.micWanted ? "translate-x-7" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            {micNote && (
              <p className="mt-2 px-1 text-[1rem] leading-snug text-ink-soft" role="status">
                {micNote}
              </p>
            )}

            {/* One fix at a time */}
            <div
              role="status"
              aria-live="polite"
              className={`mt-5 rounded-[16px] border p-4 ${fixTone}`}
            >
              <p className="inline-flex items-center gap-2 text-[1rem] font-medium">
                {fix.tone === "good" ? (
                  <Check className="h-4 w-4" />
                ) : fix.tone === "amber" ? (
                  <Alert className="h-4 w-4" />
                ) : null}
                {fix.tag}
              </p>
              <p className="mt-1.5 text-[1.2rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
                {fix.title}
              </p>
              <p className="mt-1 text-[1.125rem] leading-snug text-ink-soft">{fix.detail}</p>
            </div>

            <div className="mt-5">
              <p className="text-[1rem] font-medium text-ink-soft">Setup checks</p>
              <ul className="mt-2 grid grid-cols-2 gap-2.5">
                {checks.map((item) => (
                  <li
                    key={item.key}
                    className={`flex min-h-[104px] min-w-0 flex-col justify-between gap-2 rounded-[16px] border p-3 ${
                      item.state === "attention"
                        ? "border-amber/30 bg-amber-soft/70"
                        : "border-line bg-paper/50"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-ink-soft"
                        aria-hidden="true"
                      >
                        <CheckGlyph kind={item.key} />
                      </span>
                      <CheckIcon state={item.state} />
                    </span>
                    <span className="min-w-0 text-[1rem] font-semibold leading-tight text-ink">
                      {item.label}
                    </span>
                    <span className="sr-only">{CHECK_STATE_TEXT[item.state]}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              {status === "idle" && (
                <button type="button" className="btn btn-primary w-full" onClick={() => void live.start()}>
                  <Camera className="h-5 w-5" />
                  Start camera
                </button>
              )}
              {status === "error" && (
                <button type="button" className="btn btn-primary w-full" onClick={() => void live.start()}>
                  <Camera className="h-5 w-5" />
                  Try camera again
                </button>
              )}
              {status === "loading" && (
                <button type="button" className="btn btn-primary w-full" disabled>
                  Getting ready…
                </button>
              )}
              {status === "streaming" && (
                <button
                  type="button"
                  className="btn btn-primary w-full"
                  disabled={!readyStable}
                  onClick={onStart}
                >
                  Start practice
                  <ArrowRight className="h-5 w-5" />
                </button>
              )}

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <button type="button" className="btn-quiet text-[1.02rem] font-semibold" onClick={handleGuided}>
                  Use guided mode instead
                </button>
                {status === "streaming" && (
                  <button
                    type="button"
                    className="text-[1rem] font-medium text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink"
                    onClick={() => live.stop()}
                  >
                    Stop camera
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
