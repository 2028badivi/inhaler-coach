"use client";

import { STEPS } from "../content/steps";
import { Button } from "./Button";
import { AppFooter } from "./Footer";
import { AppHeader } from "./Header";
import { EyeIcon } from "./glyphs";
import { SafetyNotice } from "./SafetyNotice";

const CAMERA_CHECKS = [
  "Shake",
  "Mouthpiece at your lips",
  "A breath while you press",
  "Hold time",
];

const LIMITS = [
  "Lip seal around the mouthpiece",
  "A silent breath through the nose",
  "Lung volume, breath depth, or dose",
  "Whether you shook hard enough",
];

export function LandingScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-dvh">
      <AppHeader
        right={
          <nav aria-label="Page sections" className="flex flex-wrap items-center gap-x-4">
            <a href="#what-it-checks" className="inline-flex min-h-[48px] items-center text-[16px]">
              What it cannot check
            </a>
            <a href="#safety" className="inline-flex min-h-[48px] items-center text-[16px]">
              Safety notice
            </a>
          </nav>
        }
      />

      <main className="mx-auto w-full max-w-[1120px] px-5 sm:px-8 md:px-12">
        <section className="pb-12 pt-8 sm:pb-16 sm:pt-12">
          <h1 className="max-w-[14ch] text-[clamp(40px,7vw,60px)] font-bold leading-[1.05] text-ink">
            See the step. Fix the step.
          </h1>

          <p className="mt-4 max-w-[34rem] text-[20px] leading-[1.5] text-body">
            A browser coach that checks your inhaler technique and gives one clear fix per try.
          </p>

          <Button variant="primary" size="lg" onClick={onStart} className="mt-6 w-full sm:w-auto">
            Start practice
          </Button>

          <p className="mt-4 text-[18px] leading-[1.5] text-muted">
            About 2 minutes. Placebo or empty inhaler.
          </p>
          <p className="mt-1 flex items-start gap-2 text-[18px] leading-[1.5] text-muted">
            <EyeIcon className="mt-1 h-5 w-5 shrink-0" />
            No account. No uploads. Video stays in your browser.
          </p>

          <ol
            aria-label="The six steps"
            className="mt-10 flex flex-wrap items-center gap-x-2 gap-y-3 text-[18px] leading-[1.3] text-body"
          >
            {STEPS.map((step, index) => (
              <li key={step.id} className="flex items-center gap-2">
                <span className="tabular-nums text-muted">{index + 1}</span>
                <span>{step.railName}</span>
                {index < STEPS.length - 1 ? (
                  <span aria-hidden="true" className="ml-2 hidden h-px w-6 bg-line sm:block" />
                ) : null}
              </li>
            ))}
          </ol>
        </section>

        <section
          id="what-it-checks"
          className="scroll-mt-8 border-t border-line pb-12 pt-12 sm:pb-16"
        >
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            <div>
              <h2 className="text-[28px] font-bold leading-[1.2] text-ink">What it checks</h2>

              <div className="mt-6">
                <h3 className="text-[18px] font-bold leading-[1.3] text-ink">The camera checks</h3>
                <ul className="mt-2 space-y-1 text-[20px] leading-[1.5] text-body">
                  {CAMERA_CHECKS.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 border-t border-line pt-6">
                <h3 className="text-[18px] font-bold leading-[1.3] text-ink">It cannot check</h3>
                <ul className="mt-2 space-y-1 text-[20px] leading-[1.5] text-body">
                  {LIMITS.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <details className="group mt-6 border-t border-line pt-6">
                <summary className="inline-flex min-h-[48px] cursor-pointer items-center text-[18px] font-bold text-ink underline decoration-line-strong decoration-[1.5px] underline-offset-4 hover:decoration-ink [&::-webkit-details-marker]:hidden">
                  See how the checks work
                </summary>
                <ol className="mt-4 space-y-4 text-[18px] leading-[1.5] text-body">
                  {STEPS.map((step) => (
                    <li key={step.id}>
                      <span className="font-bold text-ink">
                        {step.id + 1}. {step.name}
                      </span>
                      <span className="block">{step.checkSummary}</span>
                      {step.cannotCheck ? (
                        <span className="block text-muted">Not checked: {step.cannotCheck}</span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </details>
            </div>

            <div id="safety" className="scroll-mt-8">
              <SafetyNotice />
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
