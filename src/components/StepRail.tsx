"use client";

import { STEPS } from "../content/steps";
import type { StepId, StepResults } from "../lib/types";

/**
 * Six step marks in one horizontal row: mono number plus short name.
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
    <nav aria-label="Practice steps" className="mt-4">
      <ol className="flex flex-nowrap gap-x-5 overflow-x-auto border-b border-line">
        {STEPS.map((step, index) => {
          const result = results[step.id];
          const failed = result?.outcome === "fail";
          const done = !!result && !failed;
          const active = step.id === currentStep;
          const numberColor = active || done ? "text-teal" : failed ? "text-red-text" : "text-faint";
          const nameColor = active
            ? "text-ink"
            : failed
              ? "text-red-text"
              : done
                ? "text-body"
                : "text-faint";
          return (
            <li
              key={step.id}
              className="shrink-0"
              aria-current={active ? "step" : undefined}
            >
              <span
                className={`-mb-px inline-flex items-center gap-1.5 border-b-2 pb-2 leading-[1.3] ${
                  active ? "border-teal" : "border-transparent"
                }`}
              >
                <span className={`font-mono text-[12px] tabular-nums ${numberColor}`}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className={`text-[13px] font-medium ${nameColor}`}>{step.railName}</span>
                {done ? (
                  <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-teal" />
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
