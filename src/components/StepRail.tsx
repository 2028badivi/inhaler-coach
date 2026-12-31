"use client";

import { STEPS } from "../content/steps";
import type { StepId, StepResults } from "../lib/types";
import { Check } from "./Icons";

export function StepRail({
  currentStep,
  results,
}: {
  currentStep: StepId;
  results: Partial<StepResults>;
}) {
  return (
    <nav aria-label="Practice steps">
      <ol className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6">
        {STEPS.map((step, index) => {
          const result = results[step.id];
          const done = !!result && result.outcome !== "fail";
          const active = step.id === currentStep;
          return (
            <li
              key={step.id}
              className="flex min-w-0 flex-col items-center gap-2"
              aria-current={active ? "step" : undefined}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full text-[0.9rem] font-medium ${
                  active
                    ? "bg-ink text-paper"
                    : done
                      ? "border border-line bg-surface text-brand"
                      : "border border-line-strong bg-card text-ink-soft"
                }`}
              >
                {done && !active ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <span
                className={`text-center text-[0.9rem] leading-[1.25] ${
                  active
                    ? "font-semibold text-ink"
                    : done
                      ? "font-normal text-ink-soft"
                      : "font-normal text-ink-faint"
                }`}
              >
                {step.railName}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
