"use client";

import { STEPS } from "../content/steps";
import type { StepId, StepResults } from "../lib/types";

/**
 * Six step marks in one horizontal row: number plus short name.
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
      <ol className="flex flex-nowrap gap-x-4 overflow-x-auto border-b border-white/20 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {STEPS.map((step, index) => {
          const result = results[step.id];
          const failed = result?.outcome === "fail";
          const done = !!result && !failed;
          const active = step.id === currentStep;
          const numberColor = active || done ? "text-accent-strong" : failed ? "text-warn-text" : "text-mute";
          const nameColor = active
            ? "text-ink"
            : failed
              ? "text-warn-text"
              : done
                ? "text-body"
                : "text-mute";
          return (
            <li
              key={step.id}
              className="shrink-0"
              aria-current={active ? "step" : undefined}
            >
              <span
                className={`-mb-px inline-flex items-center gap-1.5 border-b-[3px] pb-2.5 leading-[1.3] ${
                  active ? "border-accent" : "border-transparent"
                }`}
              >
                <span className={`text-[12px] font-bold tabular-nums ${numberColor}`}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className={`text-[14px] font-semibold ${nameColor}`}>{step.railName}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
