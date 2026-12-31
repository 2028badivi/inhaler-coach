"use client";

import { useEffect, useRef, useState } from "react";
import { CAMERA_CHECKED_STEPS } from "../config/coach";
import { LABEL_NOTE, STEPS } from "../content/steps";
import {
  clearHistory,
  makeAttemptRecord,
  saveAttempt,
  trendOutcomesForStep,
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
import { Brand } from "./Brand";
import {
  Alert,
  ArrowRight,
  Check,
  Info,
  Lock,
  RotateCcw,
} from "./Icons";
import { SafetyNotice } from "./SafetyNotice";
import { StepDemo } from "./StepDemo";
import { TimelineStrip } from "./TimelineStrip";
import { TimerRing } from "./TimerRing";

const STATUS_META: Record<
  ReviewStatus,
  { label: string; className: string; description: string }
> = {
  seen: {
    label: "Seen",
    className: "border-good/25 bg-good-soft text-good",
    description: "The camera saw the step done well.",
  },
  practice: {
    label: "Needs practice",
    className: "border-amber/30 bg-amber-soft text-amber",
    description: "The camera saw a specific mistake.",
  },
  not_checked: {
    label: "Not checked",
    className: "border-line-strong bg-paper text-ink-soft",
    description: "The camera or microphone could not tell.",
  },
  you_checked: {
    label: "You checked",
    className: "border-brand/25 bg-brand-mist text-brand-deep",
    description: "A self-check step.",
  },
};

function StatusBadge({ status }: { status: ReviewStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      title={meta.description}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[1rem] font-semibold leading-none ${meta.className}`}
    >
      {status === "seen" ? (
        <Check className="h-3.5 w-3.5" />
      ) : status === "practice" ? (
        <Alert className="h-3.5 w-3.5" />
      ) : status === "not_checked" ? (
        <Info className="h-3.5 w-3.5" />
      ) : (
        <Check className="h-3.5 w-3.5" />
      )}
      {meta.label}
    </span>
  );
}

function TrendRow({
  stepId,
  label,
  history,
}: {
  stepId: StepId;
  label: string;
  history: AttemptRecord[];
}) {
  const outcomes = trendOutcomesForStep(history, stepId);
  const total = outcomes.length;
  const passes = outcomes.filter((outcome) => outcome === "pass").length;
  const slots = [0, 1, 2, 3, 4];
  const summary = total === 0 ? "No tries yet" : `${passes} of ${total} passed`;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 py-3">
      <span className="text-[1.05rem] font-medium text-ink">{label}</span>
      <span className="flex shrink-0 items-center gap-3">
        <span className="flex items-center gap-1.5" aria-hidden="true">
          {slots.map((slot) => {
            const outcome = outcomes[slot];
            const dot =
              outcome === "pass"
                ? "bg-brand"
                : outcome === "practice"
                  ? "bg-amber"
                  : outcome === "other"
                    ? "bg-line-strong"
                    : "border border-line-strong";
            return <span key={slot} className={`h-2.5 w-2.5 rounded-full ${dot}`} />;
          })}
        </span>
        <span className="whitespace-nowrap text-[1rem] text-ink-soft">{summary}</span>
      </span>
    </li>
  );
}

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
  const savedRef = useRef<string | null>(null);

  useEffect(() => {
    if (savedRef.current === attemptId) return;
    savedRef.current = attemptId;
    const record = makeAttemptRecord(attemptId, results, mode, micUsed);
    setHistory(saveAttempt(record));
  }, [attemptId, micUsed, mode, results]);

  const passed = countCameraChecksPassed(results);
  const totalChecks = cameraCheckTotal();
  const failedId = firstStepNeedingPractice(results);
  const failedStep = failedId !== null ? STEPS[failedId] : null;
  const failedResult = failedId !== null ? results[failedId] : null;
  const hasFail = failedId !== null;
  const correction = pickNextCorrection(results, mode);

  const correctionHeadline = hasFail
    ? correction
    : mode === "guided"
      ? "Guided practice complete."
      : "No step needs practice right now.";
  const correctionDetail = hasFail
    ? `Step ${(failedId as StepId) + 1} · ${failedStep?.name}: ${failedResult?.detail ?? ""}`
    : mode === "guided"
      ? "Use a camera try when you are ready for checks."
      : correction;

  const retryStart = failedId ?? 0;
  const retryStepName = STEPS[retryStart].name;
  const retryNote =
    failedId !== null
      ? `Starts at ${retryStepName}. Earlier steps stay done.${
          mode === "camera" ? " The camera restarts first." : ""
        }`
      : `Starts a new six-step try.${mode === "camera" ? " The camera restarts first." : ""}`;

  const handleTryAgain = () => {
    const kept = failedId !== null ? resultsBeforeStep(results, failedId) : {};
    onTryAgain(retryStart, kept);
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
    setCleared(true);
  };

  const tryAgainTone = hasFail ? "btn-amber" : "btn-primary";

  const isGuided = mode === "guided";
  const summaryValue = isGuided ? `${STEPS.length}/${STEPS.length}` : `${passed}/${totalChecks}`;
  const summaryLabel = isGuided ? "steps" : "passed";
  const summaryProgress = isGuided ? 1 : totalChecks > 0 ? passed / totalChecks : 0;
  const summaryAria = isGuided
    ? `Guided run: ${STEPS.length} of ${STEPS.length} steps complete. Self-checked steps only.`
    : `Camera checks passed: ${passed} of ${totalChecks}. Camera checks only, not a health score.`;

  return (
    <div className="min-h-dvh pb-14">
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-3 px-5 py-6 sm:px-8">
        <button
          type="button"
          onClick={onHome}
          className="rounded-[16px]"
          aria-label="Back to the Inhaler Coach home screen"
        >
          <Brand />
        </button>
        <span className="hidden items-center gap-2 text-[1rem] font-medium text-ink-soft sm:inline-flex">
          <Lock className="h-4 w-4" /> Video stays in your browser
        </span>
      </header>

      <main className="mx-auto w-full max-w-[1120px] px-5 sm:px-8">
        {/* Heading and count */}
        <div className="flex flex-col gap-5 pt-4 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="max-w-[46rem] text-[clamp(2.2rem,4.3vw,3.4rem)] font-normal leading-[1.04] tracking-[-0.045em]">
            {isGuided ? "Here's your guided run." : "Here's what the camera saw."}
            <br />
            <span className="text-ink-faint">Here&apos;s what to do next.</span>
          </h1>

          <div
            className="card flex w-full shrink-0 flex-wrap items-center gap-4 rounded-[24px] px-5 py-5 lg:w-auto lg:min-w-[300px]"
            role="img"
            aria-label={summaryAria}
          >
            <TimerRing
              value={summaryValue}
              label={summaryLabel}
              progress={summaryProgress}
              size={118}
              silent
            />
            <div className="min-w-[7.5rem] flex-1">
              <p className="text-[1.05rem] font-semibold leading-snug text-ink">
                {isGuided ? "Guided run" : "Camera checks passed"}
              </p>
              <p className="mt-1 text-[1rem] leading-snug text-ink-soft">
                {isGuided
                  ? "Self-checked steps only. No camera checks."
                  : "Camera checks only. Not a health score."}
              </p>
            </div>
          </div>
        </div>

        {/* One correction for the next try */}
        <section
          aria-labelledby="next-try-heading"
          className={`mt-7 rounded-[24px] border p-6 sm:p-8 ${
            hasFail
              ? "border-amber/30 bg-amber-soft/75"
              : "border-line bg-card"
          }`}
        >
          <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="max-w-[47rem]">
              <p
                className={`inline-flex items-center gap-2 text-[1rem] font-medium ${
                  hasFail ? "text-amber" : "text-ink-soft"
                }`}
              >
                {hasFail ? <Alert className="h-4 w-4" /> : <Check className="h-4 w-4 text-brand" />}
                {hasFail ? "One correction for your next try" : "For your next try"}
              </p>
              <h2
                id="next-try-heading"
                className="mt-2 text-[clamp(1.7rem,3vw,2.3rem)] font-medium leading-[1.1] tracking-[-0.035em] text-ink"
              >
                {correctionHeadline}
              </h2>
              <p className="mt-3 text-[1.1rem] leading-relaxed text-ink">
                {correctionDetail}
              </p>
              <p className="mt-2 text-[1rem] leading-snug text-ink-soft">{retryNote}</p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row xl:flex-col 2xl:flex-row">
              <button type="button" onClick={handleTryAgain} className={`btn ${tryAgainTone}`}>
                <RotateCcw className="h-5 w-5" />
                Try again
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                aria-expanded={showSteps}
                aria-controls="correct-steps"
                onClick={() => setShowSteps((value) => !value)}
              >
                See the correct steps
                <ArrowRight
                  className={`h-5 w-5 transition-transform ${showSteps ? "rotate-90" : ""}`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Correct steps reference */}
        {showSteps && (
          <section
            id="correct-steps"
            aria-label="The correct steps"
            className="mt-5 rounded-[24px] border border-line bg-card/80 p-5 sm:p-6"
          >
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <h2 className="text-[1.9rem] font-medium tracking-[-0.03em]">
                The six steps
              </h2>
              <p className="max-w-[26rem] text-[1rem] leading-snug text-ink-soft">{LABEL_NOTE}</p>
            </div>
            <ol className="mt-5 grid gap-4 md:grid-cols-2">
              {STEPS.map((step) => (
                <li key={step.id} className="rounded-[20px] border border-line bg-paper/50 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-[1rem] font-semibold text-paper">
                      {step.id + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[1.2rem] font-semibold tracking-[-0.02em]">
                        {step.name}
                      </h3>
                      <p className="mt-1 text-[1.04rem] leading-snug text-ink">{step.summary}</p>
                    </div>
                  </div>
                  <div className="mt-3 rounded-[16px] border border-line bg-card px-3 py-3">
                    <StepDemo stepId={step.id} className="mx-auto h-auto max-h-[170px] w-full" />
                  </div>
                  <p className="mt-3 text-[1rem] leading-snug text-ink-soft">
                    <span className="font-semibold text-ink">The app checks: </span>
                    {step.checkSummary}
                  </p>
                  {step.cannotCheck && (
                    <p className="mt-1.5 text-[1rem] leading-snug text-ink-soft">
                      <span className="font-semibold text-ink">Not checked: </span>
                      {step.cannotCheck}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Step results */}
        <section aria-labelledby="steps-heading" className="mt-10">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <h2
              id="steps-heading"
              className="text-[clamp(1.9rem,3.2vw,2.5rem)] font-normal tracking-[-0.04em]"
            >
              Your six steps
            </h2>
            <div className="flex flex-wrap gap-x-3 gap-y-2">
              {(Object.keys(STATUS_META) as ReviewStatus[]).map((status) => (
                <span key={status} className="inline-flex items-center gap-2">
                  <StatusBadge status={status} />
                </span>
              ))}
            </div>
          </div>

          <ol className="mt-5 grid gap-4 md:grid-cols-2">
            {STEPS.map((step) => {
              const result = results[step.id];
              const timeline =
                result.metrics?.breathStartAt !== undefined &&
                result.metrics?.breathEndAt !== undefined &&
                (result.outcome === "fail" || result.outcome === "unchecked");
              return (
                <li
                  key={step.id}
                  className="flex min-w-0 flex-col rounded-[24px] border border-line bg-card/85 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-[1rem] font-medium text-ink-soft">
                        {step.id + 1}
                      </span>
                      <h3 className="text-[1.25rem] font-semibold leading-tight tracking-[-0.02em]">
                        {step.name}
                      </h3>
                    </div>
                    <StatusBadge status={result.status} />
                  </div>

                  <div className="mt-3 rounded-[16px] border border-line bg-paper px-3 py-3">
                    <StepDemo stepId={step.id} className="mx-auto h-auto max-h-[170px] w-full" />
                  </div>

                  <p className="mt-3 text-[1.125rem] leading-[1.5] text-ink-soft">{result.detail}</p>
                  {result.attempts > 1 && (
                    <p className="mt-1.5 text-[1rem] font-medium text-ink-soft">
                      Tried {result.attempts} times
                    </p>
                  )}
                  {result.outcome === "fail" && result.correction && (
                    <p className="mt-3 inline-flex items-start gap-2 rounded-[12px] border border-amber/20 bg-amber-soft/70 px-3.5 py-2.5 text-[1rem] font-semibold leading-snug text-ink">
                      <Alert className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                      <span>
                        <span className="text-amber">Correction: </span>
                        {result.correction}
                      </span>
                    </p>
                  )}
                  {timeline && (
                    <TimelineStrip
                      className="mt-3"
                      pressAt={result.metrics?.pressAt}
                      breathStartAt={result.metrics?.breathStartAt}
                      breathEndAt={result.metrics?.breathEndAt}
                      syncDeltaMs={result.metrics?.syncDeltaMs}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {/* Trend and safety */}
        {isGuided ? (
          <SafetyNotice className="mt-8" />
        ) : (
          <div className="mt-8 grid gap-4 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <section
            aria-labelledby="trend-heading"
            className="card min-w-0 rounded-[24px] p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="trend-heading"
                className="text-[1.6rem] font-medium tracking-[-0.03em]"
              >
                Your last five camera tries
              </h2>
              <button
                type="button"
                onClick={handleClearHistory}
                disabled={history.length === 0 && !cleared}
                className="shrink-0 text-[1rem] font-medium text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink disabled:opacity-40"
              >
                Clear history
              </button>
            </div>
            <p className="mt-2 text-[1rem] leading-snug text-ink-soft">
              Stored in this browser only. Guided tries do not count.
            </p>
            <ul className="mt-3 divide-y divide-line/80 border-t border-line/80">
              {CAMERA_CHECKED_STEPS.map((stepId) => (
                <TrendRow key={stepId} stepId={stepId} label={STEPS[stepId].name} history={history} />
              ))}
            </ul>
            <p className="sr-only" role="status" aria-live="polite">
              {cleared ? "History cleared." : ""}
            </p>
            {cleared && (
              <p className="mt-2 text-[1rem] font-medium text-good" aria-hidden="true">
                History cleared from this browser.
              </p>
            )}
          </section>

          <SafetyNotice />
          </div>
        )}

        <footer className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-[1rem] text-ink-soft sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onHome}
            className="font-medium text-ink-soft underline decoration-line-strong underline-offset-[6px] hover:text-ink"
          >
            Back to home
          </button>
          <p className="text-[1rem]">No account · No uploads · Practice aid only</p>
        </footer>
      </main>
    </div>
  );
}
