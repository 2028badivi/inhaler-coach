"use client";

import { STEPS } from "../content/steps";
import { Button } from "./Button";
import { AppFooter } from "./Footer";
import { AppHeader } from "./Header";
import { EyeIcon } from "./glyphs";
import { Reveal } from "./Reveal";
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

const FACTS = [
  { value: "6", label: "Steps checked", note: "From shake to after-care." },
  { value: "4", label: "Camera checks", note: "Position, press, breath, hold." },
  { value: "0", label: "Uploads", note: "Nothing is uploaded or saved." },
];

function RuledList({
  title,
  items,
  marker,
}: {
  title: string;
  items: string[];
  marker: "check" | "dash";
}) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-line">
      <div className="bg-box px-3.5 py-2.5 font-mono text-[11px] uppercase leading-[1.3] tracking-[0.08em] text-mute">
        {title}
      </div>
      <ul>
        {items.map((item) => (
          <li
            key={item}
            className="flex items-baseline gap-3 border-t border-line bg-surface px-3.5 py-3 text-[16px] leading-[1.5] text-body"
          >
            <span
              aria-hidden="true"
              className={`shrink-0 font-mono text-[13px] ${
                marker === "check" ? "text-teal" : "text-mute"
              }`}
            >
              {marker === "check" ? "✓" : "–"}
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Decorative flat inhaler illustration for the hero. Hidden from screen readers. */
function HeroIllustration() {
  return (
    <svg viewBox="0 0 520 460" aria-hidden="true" focusable="false" className="h-auto w-full">
      {/* Dotted timer ring behind the inhaler */}
      <circle
        cx="262"
        cy="232"
        r="170"
        fill="none"
        stroke="var(--line2)"
        strokeWidth="1.5"
        strokeDasharray="2 10"
      />
      {/* Mono tick marks */}
      <g stroke="var(--line2)" strokeWidth="1.5">
        <line x1="70" y1="150" x2="88" y2="150" />
        <line x1="70" y1="190" x2="80" y2="190" />
        <line x1="70" y1="230" x2="88" y2="230" />
        <line x1="70" y1="270" x2="80" y2="270" />
        <line x1="70" y1="310" x2="88" y2="310" />
      </g>
      <g fontFamily="var(--font-mono)" fontSize="10" fill="var(--mute)">
        <text x="44" y="153">03</text>
        <text x="44" y="233">04</text>
        <text x="44" y="313">05</text>
      </g>

      {/* Breath arcs from the mouthpiece */}
      <g fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round">
        <path d="M342 300c28-24 62-30 98-22" opacity="0.85" />
        <path d="M346 322c32-8 66-2 96 16" opacity="0.55" />
        <path d="M350 344c26 10 50 26 70 46" opacity="0.3" />
      </g>

      {/* Inhaler: canister, red band, actuator body, mouthpiece */}
      <rect
        x="252"
        y="42"
        width="38"
        height="96"
        rx="8"
        fill="var(--surface)"
        stroke="var(--line2)"
        strokeWidth="2"
      />
      <rect x="252" y="106" width="38" height="12" fill="var(--red)" />
      <rect
        x="244"
        y="122"
        width="54"
        height="18"
        rx="6"
        fill="var(--box)"
        stroke="var(--line2)"
        strokeWidth="2"
      />
      <rect x="236" y="136" width="68" height="214" rx="22" fill="var(--teal)" />
      <rect x="250" y="190" width="40" height="72" rx="8" fill="var(--teal-ink)" opacity="0.45" />
      <rect x="286" y="282" width="58" height="40" rx="12" fill="var(--teal)" />
      <rect x="334" y="292" width="10" height="20" rx="4" fill="var(--teal-ink)" opacity="0.5" />
      <rect
        x="244"
        y="344"
        width="52"
        height="12"
        rx="6"
        fill="var(--surface)"
        stroke="var(--line2)"
        strokeWidth="2"
      />
    </svg>
  );
}

export function LandingScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-dvh">
      <AppHeader
        right={
          <>
            <nav aria-label="Page sections" className="hidden items-center gap-x-5 md:flex">
              <a
                href="#what-it-checks"
                className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline hover:text-teal-bright"
              >
                What it cannot check
              </a>
              <a
                href="#safety"
                className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline hover:text-teal-bright"
              >
                Safety notice
              </a>
            </nav>
            <Button onClick={onStart} className="min-h-[44px] sm:min-h-[48px]">
              Start practice
            </Button>
          </>
        }
      />

      <main className="mx-auto w-full max-w-[1200px] px-5 pb-4 sm:px-8 md:px-10">
        <section className="pt-6 sm:pt-8">
          <div className="hero-panel relative overflow-hidden px-6 py-12 sm:px-10 sm:py-16 lg:flex lg:min-h-[620px] lg:flex-col lg:justify-center lg:px-14">
            <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-0" />
            <div className="relative grid gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center">
              <div className="max-w-[600px]">
                <p className="mono-label inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal" />
                  Inhaler technique coach
                </p>

                <h1 className="mt-5 text-[clamp(40px,6.4vw,80px)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
                  See the step.
                  <br />
                  <span className="text-teal-bright">Fix the step.</span>
                </h1>

                <p className="mt-5 max-w-[31rem] text-[17px] leading-[1.55] text-body sm:text-[18px]">
                  A browser coach that checks your inhaler technique and gives{" "}
                  <em className="font-serif italic text-ink">one clear fix</em> per try.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button size="lg" onClick={onStart} className="w-full sm:w-auto">
                    Start practice
                  </Button>
                  <a href="#what-it-checks" className="btn btn-secondary btn-lg w-full sm:w-auto">
                    See how it checks
                  </a>
                </div>

                <p className="mt-7 text-[14px] leading-[1.5] text-mute">
                  About 2 minutes. Placebo or empty inhaler.
                </p>
                <p className="mt-1.5 flex items-start gap-2 text-[14px] leading-[1.5] text-mute">
                  <EyeIcon className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                  No account. No uploads. Video stays in your browser.
                </p>
              </div>

              <div className="relative mx-auto w-full max-w-[500px]">
                <HeroIllustration />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-[14%] hidden items-center gap-2.5 rounded-[12px] border border-line2 bg-[rgba(16,22,22,0.72)] px-3.5 py-2.5 backdrop-blur-[12px] sm:flex"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 shrink-0 text-teal"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2 12h4l2.5-6 4 12L15 9l2 3h5" />
                  </svg>
                  <span className="text-[15px] leading-[1.3] text-ink">
                    Step 4 of 6 · Press &amp; breathe
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none mx-auto mt-3 flex w-fit items-center gap-2.5 rounded-[12px] border border-teal-line bg-[rgba(16,22,22,0.72)] px-3.5 py-2.5 backdrop-blur-[12px] sm:absolute sm:bottom-[8%] sm:right-0 sm:mx-0 sm:mt-0"
                >
                  <span className="h-2 w-2 rounded-full bg-teal" />
                  <span className="text-[15px] leading-[1.3] text-ink">
                    <span className="font-medium text-teal">Pass</span> · Breath lasted 3.4 s
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-3">
            {FACTS.map((fact, index) => (
              <div key={fact.label} className="bg-surface px-5 py-5">
                <p
                  className={`font-mono text-[clamp(34px,4vw,54px)] font-medium leading-none tracking-[-0.03em] tabular-nums ${
                    index === 2 ? "text-teal" : "text-ink"
                  }`}
                >
                  {fact.value}
                </p>
                <p className="mono-label mono-label-quiet mt-3">{fact.label}</p>
                <p className="mt-1 text-[13px] leading-[1.5] text-mute">{fact.note}</p>
              </div>
            ))}
          </div>

          <ol
            aria-label="The six steps"
            className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-line py-4 font-mono text-[12px] leading-[1.4]"
          >
            {STEPS.map((step, index) => (
              <li key={step.id} className="flex items-center gap-2">
                <span className="tabular-nums text-teal">{String(index + 1).padStart(2, "0")}</span>
                <span className="text-body">{step.railName}</span>
                {index < STEPS.length - 1 ? (
                  <span aria-hidden="true" className="text-faint">
                    —
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </section>

        <Reveal className="py-12 lg:py-20">
          <section id="what-it-checks" className="scroll-mt-24">
            <p className="mono-label">01 — What it checks</p>
            <h2 className="mt-3 text-[clamp(30px,4.4vw,54px)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">
              What it checks
            </h2>
            <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-8">
              <RuledList title="The camera checks" items={CAMERA_CHECKS} marker="check" />
              <RuledList title="It cannot check" items={LIMITS} marker="dash" />
            </div>
          </section>
        </Reveal>

        <Reveal className="border-t border-line py-12 lg:py-20">
          <section>
            <p className="mono-label">02 — How a try works</p>
            <h2 className="mt-3 text-[clamp(30px,4.4vw,54px)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">
              How a try works
            </h2>
            <p className="mt-4 max-w-[36rem] text-[16px] leading-[1.55] text-body sm:text-[17px]">
              Do the step, then tap I did it.
            </p>

            <details className="group mt-8 rounded-[14px] border border-line bg-surface">
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                See how the checks work
                <span aria-hidden="true" className="font-mono text-[16px] leading-none text-teal group-open:hidden">
                  +
                </span>
                <span aria-hidden="true" className="hidden font-mono text-[16px] leading-none text-teal group-open:inline">
                  −
                </span>
              </summary>
              <ol className="border-t border-line px-5">
                {STEPS.map((step) => (
                  <li
                    key={step.id}
                    className="flex gap-4 border-b border-line py-4 last:border-b-0"
                  >
                    <span className="mt-0.5 font-mono text-[12px] tabular-nums leading-[1.6] text-teal">
                      {String(step.id + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[16px] font-semibold leading-[1.4] text-ink">
                        {step.name}
                      </p>
                      <p className="mt-1 text-[15px] leading-[1.55] text-body">
                        {step.checkSummary}
                      </p>
                      {step.cannotCheck ? (
                        <p className="mt-1 text-[14px] leading-[1.5] text-mute">
                          Not checked: {step.cannotCheck}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </details>
          </section>
        </Reveal>

        <Reveal className="border-t border-line py-12 lg:py-20">
          <section id="safety" className="scroll-mt-24">
            <p className="mono-label">03 — Limits and safety</p>
            <h2 className="mt-3 text-[clamp(30px,4.4vw,54px)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">
              Limits and safety
            </h2>
            <div className="mt-8 max-w-[760px]">
              <SafetyNotice />
            </div>
          </section>
        </Reveal>
      </main>

      <AppFooter />
    </div>
  );
}
