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
  seen: { label: "Seen", tone: "pass" },
  practice: { label: "Needs practice", tone: "retry" },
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

      <main className="mx-auto w-full max-w-[680px] px-5 pb-10 pt-4 sm:px-8">
        <h1 className="text-[clamp(32px,5vw,44px)] font-bold leading-[1.1] text-ink">
          Your practice run
        </h1>
        <p className="mt-2 text-[20px] font-bold leading-[1.5] text-ink">
          {isGuided
            ? "Guided mode: you checked each step."
            : `Camera checks passed: ${passed} of ${totalChecks}`}
        </p>

        {/* The six steps */}
        <section aria-labelledby="steps-heading" className="mt-8">
          <h2 id="steps-heading" className="text-[28px] font-bold leading-[1.2] text-ink">
            Your six steps
          </h2>
          <ol className="mt-4 border-t border-line">
            {STEPS.map((step) => {
              const result = results[step.id];
              const meta = STATUS_META[result.status];
              const timeline =
                result.metrics?.breathStartAt !== undefined &&
                result.metrics?.breathEndAt !== undefined &&
                (result.outcome === "fail" || result.outcome === "unchecked");
              return (
                <li key={step.id} className="border-b border-line py-4">
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <h3 className="text-[20px] font-bold leading-[1.3] text-ink">
                      <span className="mr-2 tabular-nums text-muted">{step.id + 1}</span>
                      {step.name}
                    </h3>
                    <Chip tone={meta.tone}>{meta.label}</Chip>
                  </div>
                  <p className="mt-1 text-[18px] leading-[1.5] text-body">{result.detail}</p>
                  {result.attempts > 1 ? (
                    <p className="mt-1 text-[16px] leading-[1.4] text-muted">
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
        {!hasFail ? (
          <p className="mt-2 text-[16px] leading-[1.5] text-muted">
            {isGuided
              ? "Start again from the first step."
              : "Every checked step passed. Start again from the first step."}
          </p>
        ) : (
          <p className="mt-2 text-[16px] leading-[1.5] text-muted">
            Starts at {STEPS[retryStart].name}. Earlier steps stay done.
            {mode === "camera" ? " The camera restarts first." : ""}
          </p>
        )}

        {/* Correct steps reference */}
        {showSteps ? (
          <section id="correct-steps" aria-label="The correct steps" className="mt-6">
            <h2 className="text-[28px] font-bold leading-[1.2] text-ink">The correct steps</h2>
            <p className="mt-2 text-[18px] leading-[1.5] text-body">{LABEL_NOTE}</p>
            <ol className="mt-4 border-t border-line">
              {STEPS.map((step) => (
                <li key={step.id} className="border-b border-line py-4">
                  <h3 className="text-[20px] font-bold leading-[1.3] text-ink">
                    {step.id + 1}. {step.name}
                  </h3>
                  <p className="mt-1 text-[18px] leading-[1.5] text-body">{step.summary}</p>
                  <figure className="mt-2 rounded-2xl border border-line bg-card p-3">
                    <figcaption className="text-[16px] leading-[1.4] text-muted">
                      Demonstration
                    </figcaption>
                    <StepDemo
                      stepId={step.id}
                      className="mx-auto mt-1 h-auto max-h-[160px] w-full"
                    />
                  </figure>
                  <p className="mt-2 text-[16px] leading-[1.5] text-muted">
                    The app checks: {step.checkSummary}
                  </p>
                  {step.cannotCheck ? (
                    <p className="text-[16px] leading-[1.5] text-muted">
                      Not checked: {step.cannotCheck}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {/* One correction for the next try */}
        <section aria-label="One correction for the next try" className="mt-8">
          {hasFail && correction ? (
            <div className="rounded-2xl border border-retry-soft bg-retry-soft p-5">
              <h2 className="text-[18px] font-bold leading-[1.4] text-retry-ink">
                One correction for the next try
              </h2>
              <p className="mt-2 text-[20px] font-bold leading-[1.4] text-retry-ink">
                {correction}
              </p>
              <p className="mt-1 text-[16px] leading-[1.4] text-retry-ink">
                Step {retryStart + 1} · {failedStep?.name}
              </p>
            </div>
          ) : (
            <p className="text-[20px] leading-[1.5] text-body">No corrections this time.</p>
          )}
        </section>

        {/* History */}
        <section aria-labelledby="trend-heading" className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h2 id="trend-heading" className="text-[28px] font-bold leading-[1.2] text-ink">
              Your last five camera tries
            </h2>
            {!confirmClear ? (
              <button
                ref={clearBtnRef}
                type="button"
                onClick={() => setConfirmClear(true)}
                disabled={history.length === 0}
                className="inline-flex min-h-[48px] items-center text-[16px] text-ink underline decoration-line-strong decoration-[1.5px] underline-offset-4 hover:decoration-ink disabled:text-muted disabled:decoration-line"
              >
                Clear history
              </button>
            ) : null}
          </div>
          <p className="mt-1 text-[16px] leading-[1.5] text-muted">
            Stored in this browser only. Guided tries do not count.
          </p>

          {cameraTries.length > 0 ? (
            <ol className="mt-3 border-t border-line">
              {cameraTries.map((attempt) => (
                <li
                  key={attempt.id}
                  className="flex items-baseline justify-between gap-3 border-b border-line py-2 text-[18px] leading-[1.5]"
                >
                  <span className="tabular-nums text-body">{WHEN_FORMAT.format(attempt.finishedAt)}</span>
                  <span className="font-bold tabular-nums text-ink">
                    {attempt.cameraChecksPassed} of {totalChecks}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-[18px] leading-[1.5] text-muted">
              {cleared ? "History cleared from this browser." : "No camera tries saved yet."}
            </p>
          )}

          {confirmClear ? (
            <div
              role="group"
              aria-label="Confirm clear history"
              className="mt-3 rounded-2xl border border-line bg-card p-4"
            >
              <p className="text-[18px] leading-[1.5] text-ink">
                Clear the last five tries from this browser?
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Button variant="secondary" onClick={handleConfirmClear}>
                  Clear history
                </Button>
                <Button
                  ref={cancelRef}
                  variant="text"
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
        <section aria-labelledby="limits-heading" className="mt-8">
          <h2 id="limits-heading" className="text-[28px] font-bold leading-[1.2] text-ink">
            What we could not check
          </h2>
          <ul className="mt-3 border-t border-line">
            {LIMITS.map((limit) => (
              <li key={limit} className="border-b border-line py-2 text-[20px] leading-[1.5] text-body">
                {limit}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8">
          <SafetyNotice />
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <button
            type="button"
            onClick={onHome}
            className="inline-flex min-h-[48px] items-center text-[16px] text-ink underline decoration-line-strong decoration-[1.5px] underline-offset-4 hover:decoration-ink"
          >
            Back to home
          </button>
          <p className="text-[16px] leading-[1.5] text-muted">
            No account. No uploads. Video stays in your browser.
          </p>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
