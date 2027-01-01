"use client";

import { STEPS } from "../content/steps";
import { Button } from "./Button";
import { AppFooter } from "./Footer";
import { AppHeader } from "./Header";
import { EyeIcon } from "./glyphs";
import { SafetyNotice } from "./SafetyNotice";
import { TimerRing } from "./TimerRing";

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

const FACTS = [
  { value: "6", label: "Steps checked", note: "From shake to after-care." },
  { value: "4", label: "Camera checks", note: "Position, press, breath, hold." },
  { value: "0", label: "Uploads", note: "Nothing is uploaded or saved." },
];

function CheckRow({ label, width }: { label: string; width: string }) {
  return (
    <div>
      <p className="text-[14px] leading-[1.3] text-muted">{label}</p>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-paper-deep">
        <div className="h-full rounded-full bg-pass" style={{ width }} />
      </div>
    </div>
  );
}

/** Decorative product preview for the hero. Not a control and hidden from screen readers. */
function HeroPreview() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[420px]">
      <div className="rounded-[28px] bg-paper p-3 shadow-lift">
        <div className="rounded-[22px] bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[14px] leading-[1.3] text-muted">Step 4 of 6</span>
            <span className="rounded-full bg-ink px-3 py-1 text-[13px] font-bold leading-[1.3] text-paper">
              Press &amp; breathe
            </span>
          </div>

          <p className="mt-4 font-display text-[24px] font-bold leading-[1.2] text-ink">
            Press once as you start a slow, deep breath.
          </p>

          <div className="mt-5 flex items-center gap-5">
            <TimerRing progress={0.72} value="4 s" label="step timer" size={148} silent />
            <div className="min-w-0 flex-1 space-y-3">
              <CheckRow label="Breath starts within ±0.5 s of the press" width="88%" />
              <CheckRow label="Breath lasts 3 s or more" width="76%" />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-pass-soft bg-pass-soft px-4 py-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pass text-paper">
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
                <path
                  d="m4.5 10.5 3.5 3.5 7.5-8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div>
              <p className="text-[18px] font-bold leading-[1.2] text-pass">Pass</p>
              <p className="mt-0.5 text-[15px] leading-[1.4] text-ink">
                Good timing. Breath lasted 3.4 s.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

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

      <main className="mx-auto w-full max-w-[1120px] px-5 pb-4 sm:px-8 md:px-12">
        <section className="pt-4 sm:pt-6">
          <div className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
            <div className="grid gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:items-center">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-[14px] font-bold leading-[1.3] text-pass-bright">
                  <span className="h-1.5 w-1.5 rounded-full bg-pass-bright" />
                  Inhaler technique coach
                </p>

                <h1 className="mt-6 font-display text-[clamp(44px,6.4vw,76px)] font-bold leading-[1.02] tracking-[-0.03em] text-paper">
                  See the step.
                  <br />
                  <span className="text-pass-bright">Fix the step.</span>
                </h1>

                <p className="mt-5 max-w-[30rem] text-[20px] leading-[1.5] text-paper/80">
                  A browser coach that checks your inhaler technique and gives one clear fix per
                  try.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    variant="light"
                    size="lg"
                    onClick={onStart}
                    className="w-full whitespace-nowrap sm:w-auto"
                  >
                    Start practice
                  </Button>
                  <a
                    href="#what-it-checks"
                    className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap px-2 text-[17px] font-bold text-paper underline decoration-white/40 decoration-[1.5px] underline-offset-4 hover:decoration-paper"
                  >
                    See how it checks
                  </a>
                </div>

                <p className="mt-6 text-[17px] leading-[1.5] text-paper/70">
                  About 2 minutes. Placebo or empty inhaler.
                </p>
                <p className="mt-1 flex items-start gap-2 text-[17px] leading-[1.5] text-paper/70">
                  <EyeIcon className="mt-1 h-5 w-5 shrink-0" />
                  No account. No uploads. Video stays in your browser.
                </p>
              </div>

              <HeroPreview />
            </div>
          </div>

          <div className="mt-6 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
            {FACTS.map((fact) => (
              <div key={fact.label} className="flex items-baseline gap-4 bg-card px-5 py-5">
                <span className="font-display text-[40px] font-bold leading-none tabular-nums text-ink">
                  {fact.value}
                </span>
                <span>
                  <span className="block text-[16px] font-bold leading-[1.3] text-ink">
                    {fact.label}
                  </span>
                  <span className="block text-[15px] leading-[1.4] text-muted">{fact.note}</span>
                </span>
              </div>
            ))}
          </div>

          <ol
            aria-label="The six steps"
            className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 px-1 text-[17px] leading-[1.3] text-body"
          >
            {STEPS.map((step, index) => (
              <li key={step.id} className="flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-paper-deep text-[13px] font-bold tabular-nums text-ink">
                  {index + 1}
                </span>
                <span>{step.railName}</span>
                {index < STEPS.length - 1 ? (
                  <span aria-hidden="true" className="ml-1 hidden h-px w-5 bg-line-strong/50 sm:block" />
                ) : null}
              </li>
            ))}
          </ol>
        </section>

        <section
          id="what-it-checks"
          className="scroll-mt-8 pb-12 pt-12 sm:pb-16 sm:pt-16"
        >
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <div className="rounded-3xl border border-line bg-card p-6 shadow-card sm:p-8">
              <h2 className="font-display text-[32px] font-bold leading-[1.15] text-ink">
                What it checks
              </h2>

              <div className="mt-6">
                <h3 className="text-[17px] font-bold leading-[1.3] text-ink">The camera checks</h3>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {CAMERA_CHECKS.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-[19px] leading-[1.4] text-body">
                      <span aria-hidden="true" className="text-[16px] font-bold text-pass">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 border-t border-line pt-6">
                <h3 className="text-[17px] font-bold leading-[1.3] text-ink">It cannot check</h3>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {LIMITS.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-[19px] leading-[1.4] text-body">
                      <span aria-hidden="true" className="text-[16px] font-bold text-muted">–</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <details className="group mt-6 border-t border-line pt-4">
                <summary className="inline-flex min-h-[48px] cursor-pointer items-center text-[18px] font-bold text-ink underline decoration-line-strong decoration-[1.5px] underline-offset-4 hover:decoration-ink [&::-webkit-details-marker]:hidden">
                  See how the checks work
                </summary>
                <ol className="mt-2 space-y-4 text-[17px] leading-[1.5] text-body">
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
              <SafetyNotice className="shadow-card" />
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
