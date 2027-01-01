"use client";

import { STEPS } from "../content/steps";
import type { StepId, StepResults } from "../lib/types";

/**
 * Six step marks: number plus short name. The current step is ink on paper.
 * Display only, so the marks are not focusable.
 */
export function StepRail({
  currentStep,
  results,
}: {
  currentStep: StepId;
  results: Partial<StepResults>;
}) {
  return (
    <nav aria-label="Practice steps" className="mt-3">
      <ol className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
        {STEPS.map((step, index) => {
          const result = results[step.id];
          const done = !!result && result.outcome !== "fail";
          const active = step.id === currentStep;
          return (
            <li
              key={step.id}
              className="shrink-0"
              aria-current={active ? "step" : undefined}
            >
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[16px] leading-[1.3] ${
                  active
                    ? "border-ink bg-ink font-bold text-paper"
                    : done
                      ? "border-pass-soft bg-pass-soft font-bold text-pass"
                      : "border-line font-normal text-muted"
                }`}
              >
                <span className="tabular-nums">{index + 1}</span>
                <span>{step.railName}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
