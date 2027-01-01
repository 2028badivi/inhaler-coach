"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { COACH_CONFIG } from "../config/coach";
import { BreathTracker, medianNoiseFloorDb } from "../lib/rules/breath";
import {
  evaluateHold,
  evaluatePosition,
  evaluatePressAndBreathe,
  evaluateShake,
  seconds,
} from "../lib/rules/engine";
import {
  DeviceTracker,
  PositionTracker,
  PressTracker,
  ShakeTracker,
  type PositionSnapshot,
  type TrackedDevice,
} from "../lib/rules/trackers";
import type { BreathEvent, StepEvaluation } from "../lib/types";
import { VisionAnalyzer } from "../lib/vision/analyzer";

type ReplayStep = "shake" | "position" | "press" | "hold";

const STEP_CHOICES: Array<{ id: ReplayStep; label: string; hint: string }> = [
  { id: "shake", label: "Shake", hint: "Clip should cover the 5-second shake." },
  { id: "position", label: "Position", hint: "Clip should show the mouthpiece at the lips." },
  { id: "press", label: "Press & breathe", hint: "Clip should include the press, breath, and audio." },
  { id: "hold", label: "Hold", hint: "Clip starts with the breath that ends a Press & breathe step, then the hold." },
];

interface AudioAnalysis {
  available: boolean;
  message: string;
  breaths: BreathEvent[];
  starts: number[];
  noiseFloorDb: number | null;
}

interface ReplayReport {
  step: ReplayStep;
  decision: StepEvaluation | null;
  framesAnalyzed: number;
  clipDurationMs: number;
  audio: {
    available: boolean;
    message: string;
    noiseFloorDb: number | null;
    breathCount: number;
  };
  detector: {
    status: string;
    modelVersion: string | null;
    framesWithModelBoxes: number;
    fps: number;
  };
  notes: string[];
}

const UNAVAILABLE_AUDIO: AudioAnalysis = {
  available: false,
  message: "Audio could not be decoded from this clip.",
  breaths: [],
  starts: [],
  noiseFloorDb: null,
};

async function analyzeClipAudio(file: File): Promise<AudioAnalysis> {
  const AudioCtor = window.AudioContext;
  if (!AudioCtor) return { ...UNAVAILABLE_AUDIO, message: "Web Audio is not available in this browser." };
  const ctx = new AudioCtor();
  try {
    const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    const samples = buffer.getChannelData(0);
    const sampleRate = buffer.sampleRate;
    const windowSize = Math.max(1, Math.round((sampleRate * COACH_CONFIG.audio.sampleMs) / 1000));
    const levels: Array<{ t: number; db: number }> = [];
    for (let start = 0; start + windowSize <= samples.length; start += windowSize) {
      let sum = 0;
      for (let i = 0; i < windowSize; i += 1) {
        const value = samples[start + i];
        sum += value * value;
      }
      const rms = Math.sqrt(sum / windowSize);
      levels.push({
        t: (start / sampleRate) * 1000,
        db: 20 * Math.log10(rms + 1e-9),
      });
    }
    const calibration = levels
      .filter((item) => item.t <= COACH_CONFIG.audio.calibrationMs + COACH_CONFIG.audio.sampleMs)
      .map((item) => item.db);
    const noiseFloorDb = medianNoiseFloorDb(calibration);
    if (noiseFloorDb === null || levels.length === 0) {
      return { ...UNAVAILABLE_AUDIO, message: "The clip did not contain enough audio to calibrate." };
    }
    const tracker = new BreathTracker(
      {
        thresholdDb: COACH_CONFIG.audio.breathThresholdDb,
        onsetMs: COACH_CONFIG.audio.onsetMs,
        endMs: COACH_CONFIG.audio.endMs,
      },
      noiseFloorDb,
    );
    for (const item of levels) tracker.push(item.t, item.db);
    // Feed silence after the clip so an in-progress breath gets a clean end.
    let t = (levels[levels.length - 1]?.t ?? 0) + COACH_CONFIG.audio.sampleMs;
    for (let i = 0; i < 20; i += 1) {
      t += COACH_CONFIG.audio.sampleMs;
      tracker.push(t, -120);
    }
    const snapshot = tracker.snapshot();
    return {
      available: true,
      message: `Room noise floor: ${noiseFloorDb.toFixed(1)} dBFS (median of the first ${(COACH_CONFIG.audio.calibrationMs / 1000).toFixed(1)} s).`,
      breaths: snapshot.breaths,
      starts: snapshot.starts,
      noiseFloorDb,
    };
  } catch {
    return UNAVAILABLE_AUDIO;
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

function stepLabel(step: ReplayStep): string {
  return STEP_CHOICES.find((choice) => choice.id === step)?.label ?? step;
}

export function DevReplay() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<ReplayStep>("press");
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("Choose a clip and a step.");
  const [runError, setRunError] = useState<string | null>(null);
  const [report, setReport] = useState<ReplayReport | null>(null);

  const run = async () => {
    const video = videoRef.current;
    if (!file || !video || running) return;
    setRunning(true);
    setReport(null);
    setRunError(null);
    setStatus("Loading vision models…");

    const url = URL.createObjectURL(file);
    const analyzer = new VisionAnalyzer();
    try {
      await analyzer.init((label) => setStatus(label));
      setStatus("Analyzing the clip audio…");
      const audio = await analyzeClipAudio(file);

      setStatus("Replaying the clip through the vision pipeline at 1× speed…");
      video.src = url;
      video.muted = true;
      video.playbackRate = 1;
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error("The video file could not be loaded."));
        video.load();
      });

      const deviceTracker = new DeviceTracker();
      const shakeTracker = new ShakeTracker();
      const positionTracker = new PositionTracker();
      const pressTracker = new PressTracker();

      let framesAnalyzed = 0;
      let firstT: number | null = null;
      let lastT = 0;
      let lastAnalyzedAt = -1;
      let framesWithModelBoxes = 0;
      let lastDevice: TrackedDevice | undefined;
      const bestPosition: { snapshot: PositionSnapshot | null } = { snapshot: null };
      let playError: string | null = null;

      await new Promise<void>((resolve) => {
        let done = false;
        let raf = 0;
        const finish = () => {
          if (done) return;
          done = true;
          cancelAnimationFrame(raf);
          resolve();
        };
        video.onended = finish;
        const loop = () => {
          if (done) return;
          const clipMs = video.currentTime * 1000;
          if (video.readyState >= 2 && clipMs - lastAnalyzedAt >= 32) {
            lastAnalyzedAt = clipMs;
            if (firstT === null) firstT = clipMs;
            lastT = clipMs;
            const frame = analyzer.analyze(video, clipMs);
            framesAnalyzed += 1;
            if (frame.detector.usingModelBoxes) framesWithModelBoxes += 1;
            const tracked = deviceTracker.push(clipMs, frame.device);
            lastDevice = tracked;
            if (step === "shake") {
              shakeTracker.push(clipMs, tracked, frame.shoulderWidth);
            } else if (step === "position") {
              const snapshot = positionTracker.push(clipMs, tracked, frame.face);
              if (
                !bestPosition.snapshot ||
                snapshot.validForMs > bestPosition.snapshot.validForMs
              ) {
                bestPosition.snapshot = snapshot;
              }
            } else if (step === "press") {
              pressTracker.push(clipMs, tracked);
            }
          }
          if (video.ended) {
            finish();
            return;
          }
          raf = requestAnimationFrame(loop);
        };
        void video
          .play()
          .then(() => {
            raf = requestAnimationFrame(loop);
          })
          .catch((error: unknown) => {
            playError = error instanceof Error ? error.message : "The clip could not play.";
            finish();
          });
      });

      if (playError) throw new Error(playError);

      const durationMs = Number.isFinite(video.duration) ? video.duration * 1000 : lastT;
      const notes: string[] = [];
      let decision: StepEvaluation | null = null;

      if (framesAnalyzed === 0) {
        notes.push("No video frames were analyzed. Check that the file is a browser-playable video.");
      } else if (step === "shake") {
        const elapsedMs = lastT - (firstT ?? 0);
        decision = evaluateShake({
          elapsedMs,
          changes: shakeTracker.changesInWindow(lastT),
          uprightForMs: shakeTracker.uprightForMs(lastT),
          uprightNow: shakeTracker.uprightNow(lastDevice),
          deviceVisible: !!lastDevice,
          axisAngleDeg: shakeTracker.axisDeg(),
        });
        if (!decision) {
          notes.push(`Clip is ${seconds(elapsedMs)} long; the shake rule needs 5 seconds plus the 0.12 s grace.`);
        }
      } else if (step === "position") {
        const required = COACH_CONFIG.position.holdMs + COACH_CONFIG.position.successHoldMs;
        const best = bestPosition.snapshot;
        if (best && best.validForMs + 1 >= required) {
          decision = evaluatePosition({ ...best, valid: true });
        } else {
          notes.push(
            `Best continuous valid position: ${seconds(best?.validForMs ?? 0)}. Needs ${seconds(required)}.`,
          );
        }
      } else if (step === "press") {
        if (!audio.available) {
          notes.push("No audio was decoded, so press and breath timing could not be checked.");
          notes.push(`Press tracker outcome without audio: ${pressTracker.getOutcome().state}.`);
        } else {
          decision = evaluatePressAndBreathe({
            micAvailable: true,
            press: pressTracker.getOutcome(),
            breaths: audio.breaths,
            breathInProgress: false,
            now: Math.max(durationMs, lastT),
            stepStartedAt: 0,
          });
          if (!decision) {
            notes.push("The clip ended before a complete breath or the press window produced a decision.");
          }
        }
      } else if (step === "hold") {
        const holdStart = audio.available && audio.breaths.length > 0 ? audio.breaths[0].endAt : 0;
        notes.push(
          audio.available && audio.breaths.length > 0
            ? `Hold timer starts at the end of the first detected breath (${seconds(holdStart)} in the clip).`
            : "No audio breath was found, so the hold timer starts at the beginning of the clip.",
        );
        const endMs = Math.max(durationMs, lastT);
        const nextStart = audio.starts.find(
          (startAt) => startAt > holdStart + COACH_CONFIG.hold.breathGraceMs,
        );
        if (nextStart !== undefined) {
          decision = evaluateHold({ heldMs: nextStart - holdStart, endedBy: "breath" });
          notes.push(`A breath-like sound at ${seconds(nextStart)} ended the hold timer.`);
        } else {
          const heldMs = Math.max(0, endMs - holdStart);
          decision = evaluateHold({
            heldMs,
            endedBy: heldMs >= COACH_CONFIG.hold.goalMs ? "goal" : "user",
          });
        }
      }

      setReport({
        step,
        decision,
        framesAnalyzed,
        clipDurationMs: Math.round(durationMs),
        audio: {
          available: audio.available,
          message: audio.message,
          noiseFloorDb: audio.noiseFloorDb,
          breathCount: audio.breaths.length,
        },
        detector: {
          status: analyzer.detectorInfo.status,
          modelVersion: analyzer.detectorInfo.modelVersion,
          framesWithModelBoxes,
          fps: Math.round(analyzer.detectorInfo.fps * 10) / 10,
        },
        notes,
      });
      setStatus(`Replay finished for ${stepLabel(step)}.`);
    } catch (error) {
      setRunError(error instanceof Error ? error.message : "Replay failed.");
      setStatus("Replay stopped.");
    } finally {
      analyzer.dispose();
      video.onended = null;
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      setRunning(false);
    }
  };

  return (
    <div className="min-h-dvh px-5 py-8 sm:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline hover:text-teal-bright"
        >
          ← Inhaler Coach
        </Link>
        <p className="mt-5 font-mono text-[12px] uppercase leading-[1.4] tracking-[0.08em] text-amber-text">
          Development only
        </p>
        <h1 className="mt-2 text-[clamp(32px,4.4vw,52px)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">
          Dev replay
        </h1>
        <p className="mt-3 max-w-[42rem] text-[16px] leading-[1.55] text-body">
          Run a recorded clip through the same analyzer, detector worker, trackers, audio breath
          analysis, and rules engine as the live app. This route returns 404 in production. Never
          publish user recordings.
        </p>

        <section className="card mt-6 rounded-[18px] p-5 sm:p-6">
          <label className="block">
            <span className="text-[15px] font-semibold text-ink">Recorded video file</span>
            <input
              type="file"
              accept="video/*"
              disabled={running}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setReport(null);
                setRunError(null);
                setStatus("Choose a step and run the replay.");
              }}
              className="mt-2 block w-full cursor-pointer rounded-[8px] border border-line bg-box p-3 text-[14px] text-body file:mr-4 file:rounded-[6px] file:border-0 file:bg-teal file:px-3.5 file:py-2 file:font-sans file:text-[13px] file:font-semibold file:text-teal-ink"
            />
          </label>

          <fieldset className="mt-5">
            <legend className="text-[15px] font-semibold text-ink">Step shown in the clip</legend>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              {STEP_CHOICES.map((choice) => (
                <label
                  key={choice.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-[12px] border p-3.5 ${
                    step === choice.id
                      ? "border-teal bg-teal-bg"
                      : "border-line bg-box"
                  }`}
                >
                  <input
                    type="radio"
                    name="replay-step"
                    value={choice.id}
                    checked={step === choice.id}
                    disabled={running}
                    onChange={() => setStep(choice.id)}
                    className="mt-1 h-4 w-4 accent-[var(--teal)]"
                  />
                  <span>
                    <span className="block text-[14px] font-semibold text-ink">{choice.label}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-mute">
                      {choice.hint}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void run()}
              disabled={!file || running}
              className="btn btn-primary min-w-[11rem]"
            >
              {running ? "Running replay…" : "Run replay"}
            </button>
            <p role="status" aria-live="polite" className="text-[14px] text-body">
              {status}
            </p>
          </div>
          {runError && (
            <p
              role="alert"
              className="mt-3 rounded-[14px] border border-red bg-red-bg p-3.5 text-[14px] font-semibold text-red-text"
            >
              {runError}
            </p>
          )}
        </section>

        <section className="mt-5 overflow-hidden rounded-[14px] border border-line bg-bg">
          <video
            ref={videoRef}
            playsInline
            muted
            className="aspect-video w-full bg-bg object-contain"
            aria-label="Replay preview"
          />
        </section>

        {report && (
          <section className="card mt-5 rounded-[18px] p-5 sm:p-6">
            <p className="mono-label mono-label-quiet">Replay report</p>
            <h2 className="mt-2 text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
              {report.decision
                ? report.decision.outcome === "pass"
                  ? "Pass"
                  : report.decision.outcome === "unchecked"
                    ? "Not checked"
                    : "Needs practice"
                : "No decision"}
            </h2>
            {report.decision ? (
              <p className="mt-2 text-[15px] leading-[1.55] text-ink">
                {report.decision.correction ? `${report.decision.correction} ` : ""}
                {report.decision.detail}
              </p>
            ) : (
              <p className="mt-2 text-[15px] leading-[1.55] text-body">
                This clip did not produce a step decision.
              </p>
            )}
            <pre className="mt-4 overflow-x-auto rounded-[12px] border border-line bg-box p-4 font-mono text-[12px] leading-relaxed text-body">
              {JSON.stringify(report, null, 2)}
            </pre>
          </section>
        )}
      </div>
    </div>
  );
}
