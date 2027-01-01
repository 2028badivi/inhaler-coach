"use client";

import { useEffect, useRef, useState } from "react";
import { LABEL_NOTE, STEPS } from "../content/steps";
import {
  clearHistory,
  makeAttemptRecord,
  saveAttempt,
} from "../lib/history";
import {
  cameraCheckTotal,
  countCameraChecksPassed,
  firstStepNeedingPractice,
  pickNextCorrection,
  resultsBeforeStep,
} from "../lib/rules/engine";
import type {
  AttemptRecord,
  Mode,
  ReviewStatus,
  StepId,
  StepResults,
} from "../lib/types";
import { Button } from "./Button";
import { Chip, type ChipTone } from "./Chip";
import { AppFooter } from "./Footer";
import { AppHeader } from "./Header";
import { SafetyNotice } from "./SafetyNotice";
import { StepDemo } from "./StepDemo";
import { TimelineStrip } from "./TimelineStrip";

const STATUS_META: Record<ReviewStatus, { label: string; tone: ChipTone }> = {
  seen: { label: "Seen", tone: "teal" },
  practice: { label: "Needs practice", tone: "amber" },
  not_checked: { label: "Not checked", tone: "neutral" },
  you_checked: { label: "You checked", tone: "you-checked" },
};

const LIMITS = [
  "Lip seal around the mouthpiece",
  "A silent breath through the nose",
  "Lung volume, breath depth, or dose",
  "Whether you shook hard enough",
];

const WHEN_FORMAT = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function ReviewScreen({
  mode,
  micUsed,
  results,
  attemptId,
  onTryAgain,
  onHome,
}: {
  mode: Mode;
  micUsed: boolean;
  results: StepResults;
  attemptId: string;
  onTryAgain: (startStep: StepId, initialResults: Partial<StepResults>) => void;
  onHome: () => void;
}) {
  const [history, setHistory] = useState<AttemptRecord[]>([]);
  const [cleared, setCleared] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const savedRef = useRef<string | null>(null);
  const clearBtnRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (savedRef.current === attemptId) return;
    savedRef.current = attemptId;
    const record = makeAttemptRecord(attemptId, results, mode, micUsed);
    setHistory(saveAttempt(record));
  }, [attemptId, micUsed, mode, results]);

  useEffect(() => {
    if (!confirmClear) return;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmClear(false);
        window.setTimeout(() => clearBtnRef.current?.focus(), 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmClear]);

  const passed = countCameraChecksPassed(results);
  const totalChecks = cameraCheckTotal();
  const failedId = firstStepNeedingPractice(results);
  const failedStep = failedId !== null ? STEPS[failedId] : null;
  const hasFail = failedId !== null;
  const correction = pickNextCorrection(results, mode);
  const isGuided = mode === "guided";
  const retryStart = failedId ?? 0;

  const cameraTries = history.filter((attempt) => attempt.mode === "camera");

  const handleTryAgain = () => {
    const kept = failedId !== null ? resultsBeforeStep(results, failedId) : {};
    onTryAgain(retryStart, kept);
  };

  const handleConfirmClear = () => {
    clearHistory();
    setHistory([]);
    setCleared(true);
    setConfirmClear(false);
  };

  return (
    <div className="min-h-dvh">
      <AppHeader onBrandClick={onHome} />

      <main className="mx-auto w-full max-w-[720px] px-5 pb-12 pt-8 sm:px-8">
        <h1 className="text-[clamp(32px,4.4vw,52px)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">
          Your practice run
        </h1>
        <p className="mt-3 text-[16px] leading-[1.55] text-mute">
          Read the one fix together before the next try.
        </p>

        {isGuided ? (
          <p className="mt-4 text-[16px] leading-[1.55] text-body">
            Guided mode: you checked each step.
          </p>
        ) : (
          <div className="mt-5">
            <p className="sr-only">Camera checks passed: {passed} of {totalChecks}</p>
            <div aria-hidden="true" className="inline-flex flex-col">
              <span className="font-mono text-[clamp(34px,4vw,54px)] font-medium leading-none tracking-[-0.03em] tabular-nums text-teal">
                {passed} <span className="text-[0.55em] text-mute">of {totalChecks}</span>
              </span>
              <span className="mono-label mono-label-quiet mt-3">Camera checks passed</span>
            </div>
          </div>
        )}

        {/* The six steps */}
        <section aria-labelledby="steps-heading" className="mt-10">
          <h2
            id="steps-heading"
            className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink"
          >
            Your six steps
          </h2>
          <ol className="mt-4 overflow-hidden rounded-[14px] border border-line">
            {STEPS.map((step) => {
              const result = results[step.id];
              const meta = STATUS_META[result.status];
              const timeline =
                result.metrics?.breathStartAt !== undefined &&
                result.metrics?.breathEndAt !== undefined &&
                (result.outcome === "fail" || result.outcome === "unchecked");
              return (
                <li
                  key={step.id}
                  className="border-b border-line bg-surface p-4 last:border-b-0 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <h3 className="flex items-baseline gap-2 text-[17px] font-semibold leading-[1.3] text-ink">
                      <span className="font-mono text-[12px] tabular-nums text-teal">
                        {String(step.id + 1).padStart(2, "0")}
                      </span>
                      {step.name}
                    </h3>
                    <Chip tone={meta.tone}>{meta.label}</Chip>
                  </div>
                  <p className="mt-1.5 text-[15px] leading-[1.55] text-body">{result.detail}</p>
                  {result.attempts > 1 ? (
                    <p className="mt-1 font-mono text-[12px] leading-[1.4] text-mute">
                      Tried {result.attempts} times
                    </p>
                  ) : null}
                  {timeline ? (
                    <TimelineStrip
                      className="mt-3"
                      pressAt={result.metrics?.pressAt}
                      breathStartAt={result.metrics?.breathStartAt}
                      breathEndAt={result.metrics?.breathEndAt}
                      syncDeltaMs={result.metrics?.syncDeltaMs}
                      pressNotChecked={result.outcome === "unchecked"}
                    />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </section>

        {/* Next actions */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button variant="primary" size="lg" onClick={handleTryAgain}>
            {hasFail ? "Try again" : "Practice again from the start"}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            aria-expanded={showSteps}
            aria-controls="correct-steps"
            onClick={() => setShowSteps((value) => !value)}
          >
            See the correct steps
          </Button>
        </div>
        {hasFail ? (
          <p className="mt-3 text-[13px] leading-[1.5] text-mute">
            Starts at {STEPS[retryStart].name}. Earlier steps stay done.
            {mode === "camera" ? " The camera restarts first." : ""}
          </p>
        ) : mode === "camera" ? (
          <p className="mt-3 text-[13px] leading-[1.5] text-mute">
            Every checked step passed. Start again from the first step.
          </p>
        ) : null}

        {/* Correct steps reference */}
        {showSteps ? (
          <section
            id="correct-steps"
            aria-label="The correct steps"
            className="mt-10 border-t border-line pt-8"
          >
            <h2 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
              The correct steps
            </h2>
            <p className="mt-2 text-[15px] leading-[1.55] text-body">{LABEL_NOTE}</p>
            <ol className="mt-4 overflow-hidden rounded-[14px] border border-line">
              {STEPS.map((step) => (
                <li
                  key={step.id}
                  className="border-b border-line bg-surface p-4 last:border-b-0 sm:p-5"
                >
                  <h3 className="flex items-baseline gap-2 text-[17px] font-semibold leading-[1.3] text-ink">
                    <span className="font-mono text-[12px] tabular-nums text-teal">
                      {String(step.id + 1).padStart(2, "0")}
                    </span>
                    {step.name}
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-[1.55] text-body">{step.summary}</p>
                  <figure className="mt-3 rounded-[12px] border border-line bg-box p-3">
                    <figcaption className="mono-label mono-label-quiet">Demonstration</figcaption>
                    <StepDemo
                      stepId={step.id}
                      className="mx-auto mt-1 h-auto max-h-[160px] w-full"
                    />
                  </figure>
                  <p className="mt-2 text-[13px] leading-[1.5] text-mute">
                    The app checks: {step.checkSummary}
                  </p>
                  {step.cannotCheck ? (
                    <p className="text-[13px] leading-[1.5] text-mute">
                      Not checked: {step.cannotCheck}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {/* One correction for the next try */}
        <section aria-label="One correction for the next try" className="mt-10">
          {hasFail && correction ? (
            <div className="rounded-[14px] border border-amber bg-amber-bg p-5">
              <h2 className="font-mono text-[12px] uppercase leading-[1.4] tracking-[0.08em] text-amber-text">
                One correction for the next try
              </h2>
              <p className="mt-2 text-[18px] font-semibold leading-[1.4] text-amber-text">
                {correction}
              </p>
              <p className="mt-1.5 font-mono text-[12px] leading-[1.4] text-amber-text">
                Step {retryStart + 1} · {failedStep?.name}
              </p>
            </div>
          ) : (
            <p className="text-[16px] leading-[1.55] text-body">No corrections this time.</p>
          )}
        </section>

        {/* History */}
        <section
          aria-labelledby="trend-heading"
          className="mt-10 border-t border-line pt-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2
              id="trend-heading"
              className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink"
            >
              Your last five camera tries
            </h2>
            {!confirmClear ? (
              <Button
                ref={clearBtnRef}
                variant="secondary"
                onClick={() => setConfirmClear(true)}
                disabled={history.length === 0}
              >
                Clear history
              </Button>
            ) : null}
          </div>
          <p className="mt-2 text-[13px] leading-[1.5] text-mute">
            Stored in this browser only. Guided tries do not count.
          </p>

          {cameraTries.length > 0 ? (
            <ol className="mt-4 overflow-hidden rounded-[14px] border border-line">
              {cameraTries.map((attempt) => (
                <li
                  key={attempt.id}
                  className="flex items-baseline justify-between gap-3 border-b border-line bg-surface px-3.5 py-3 font-mono text-[13px] leading-[1.4] last:border-b-0"
                >
                  <span className="tabular-nums text-body">
                    {WHEN_FORMAT.format(attempt.finishedAt)}
                  </span>
                  <span className="tabular-nums text-ink">
                    {attempt.cameraChecksPassed} of {totalChecks}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-[15px] leading-[1.55] text-mute">
              {cleared ? "History cleared from this browser." : "No camera tries saved yet."}
            </p>
          )}

          {confirmClear ? (
            <div
              role="group"
              aria-label="Confirm clear history"
              className="mt-4 rounded-[14px] border border-line bg-surface p-4"
            >
              <p className="text-[15px] leading-[1.5] text-ink">
                Clear the last five tries from this browser?
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Button variant="danger" onClick={handleConfirmClear}>
                  Clear history
                </Button>
                <Button
                  ref={cancelRef}
                  variant="quiet"
                  onClick={() => {
                    setConfirmClear(false);
                    window.setTimeout(() => clearBtnRef.current?.focus(), 0);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}
          <p role="status" aria-live="polite" className="sr-only">
            {cleared ? "History cleared." : ""}
          </p>
        </section>

        {/* What we could not check */}
        <section
          aria-labelledby="limits-heading"
          className="mt-10 border-t border-line pt-8"
        >
          <h2
            id="limits-heading"
            className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink"
          >
            What we could not check
          </h2>
          <ul className="mt-4 overflow-hidden rounded-[14px] border border-line">
            {LIMITS.map((limit) => (
              <li
                key={limit}
                className="border-b border-line bg-surface px-3.5 py-3 text-[16px] leading-[1.5] text-body last:border-b-0"
              >
                {limit}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <SafetyNotice />
        </section>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <Button variant="quiet" onClick={onHome}>
            Back to home
          </Button>
          <p className="font-mono text-[12px] leading-[1.5] text-mute">
            No account. No uploads. Video stays in your browser.
          </p>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
