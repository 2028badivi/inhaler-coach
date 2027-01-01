"use client";

import Link from "next/link";
import { STEPS } from "../content/steps";
import { Button } from "./Button";
import { AppFooter } from "./Footer";
import { AppHeader } from "./Header";
import { HomeCta } from "./HomeCta";
import { HomeHero } from "./HomeHero";
import { HomeStory } from "./HomeStory";
import { Reveal } from "./Reveal";
import { RevealHeading } from "./RevealHeading";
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

function StepGlyph({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 text-teal"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {index === 0 ? (
        <>
          <rect x="9" y="3" width="6" height="8" rx="1.5" />
          <path d="M8 11h8v5H8zM9.5 16h5v5h-5z" />
          <path d="M4.5 8v4M19.5 8v4" />
        </>
      ) : null}
      {index === 1 ? (
        <>
          <path d="M3 12h4M9 8c2 1.4 2 6.6 0 8M13 5.5c3.4 2.4 3.4 10.6 0 13M17 8.5c1.6 1.4 1.6 5.6 0 7" />
        </>
      ) : null}
      {index === 2 ? (
        <>
          <circle cx="12" cy="7" r="3" />
          <path d="M6 21c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <path d="M18 8h3" />
        </>
      ) : null}
      {index === 3 ? (
        <>
          <path d="M12 4v6" />
          <path d="M7 10h10v4H7z" />
          <path d="M4 17c2.7 2.7 13.3 2.7 16 0" />
        </>
      ) : null}
      {index === 4 ? (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l3 2" />
        </>
      ) : null}
      {index === 5 ? (
        <>
          <path d="M6 4h12l-2 7H8L6 4Z" />
          <path d="M10 11v3a3 3 0 0 0 6 0v-1" />
          <path d="M8 20h8" />
        </>
      ) : null}
    </svg>
  );
}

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
      <div className="bg-box px-4 py-2.5 font-mono text-[11px] uppercase leading-[1.3] tracking-[0.08em] text-mute">
        {title}
      </div>
      <ul>
        {items.map((item) => (
          <li
            key={item}
            className="flex items-baseline gap-3 border-t border-line bg-surface px-4 py-3 text-[16px] leading-[1.5] text-body"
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

export function LandingScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-dvh">
      <AppHeader
        right={
          <>
            <nav aria-label="Page sections" className="hidden items-center gap-x-5 lg:flex">
              <a
                href="#what-it-checks"
                className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline hover:text-teal-bright"
              >
                What it checks
              </a>
              <a
                href="#one-try"
                className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline hover:text-teal-bright"
              >
                One try
              </a>
              <a
                href="#limits"
                className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline hover:text-teal-bright"
              >
                Limits
              </a>
              <a
                href="#safety"
                className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline hover:text-teal-bright"
              >
                Safety
              </a>
              <Link
                href="/notes"
                className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline hover:text-teal-bright"
              >
                Notes
              </Link>
            </nav>
            <a
              href="#what-it-checks"
              className="btn btn-secondary hidden min-h-[44px] sm:inline-flex sm:min-h-[48px]"
            >
              See how the checks work
            </a>
            <Button onClick={onStart} className="min-h-[44px] sm:min-h-[48px]">
              Start practice
            </Button>
          </>
        }
      />

      <HomeHero onStart={onStart} />

      <main className="mx-auto w-full max-w-[1200px] px-5 pb-4 sm:px-8 md:px-10">
        <section className="py-16 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <RevealHeading
                as="h2"
                accent="one clear breath."
                className="text-[clamp(32px,4.6vw,48px)] font-medium leading-[1.02] tracking-[-0.03em] text-ink"
              >
                {"Six steps,\none clear breath."}
              </RevealHeading>
              <p className="mt-5 max-w-[52ch] text-[clamp(20px,2.2vw,26px)] leading-[1.3] tracking-[-0.015em] text-ink">
                A browser coach for parents and children. Your child does the steps; you both see
                what passed and one clear fix for the next try.
              </p>
              <p className="mt-4 max-w-[52ch] text-[18px] leading-[1.55] text-mute">
                Do the step, then tap I did it.
              </p>
            </div>
            <div>
              <ol
                aria-label="The six steps"
                className="step-strip grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-3 lg:grid-cols-2"
              >
                {STEPS.map((step, index) => (
                  <li
                    key={step.id}
                    className="flex items-center gap-3 bg-surface px-4 py-3.5 font-mono text-[12px] leading-[1.4]"
                  >
                    <span className="tabular-nums text-teal">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-ink">{step.railName}</span>
                  </li>
                ))}
              </ol>
              <div className="step-ruler" aria-hidden="true">
                {Array.from({ length: 25 }).map((_, index) => (
                  <span key={index} className={index % 4 === 0 ? "major" : undefined} />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-line py-10 lg:py-16" aria-label="How a try works">
          <HomeStory />
        </section>

        <Reveal className="border-t border-line py-16 lg:py-24">
          <section id="what-it-checks" className="scroll-mt-24">
            <p className="font-mono text-[12px] uppercase leading-[1.3] tracking-[0.06em] text-mute">
              <span className="text-teal">01</span> — What it checks
            </p>
            <h2 className="mt-3 max-w-[30ch] text-[clamp(24px,3.2vw,32px)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
              Four camera checks, and four limits you check yourself.
            </h2>
            <p className="mt-4 max-w-[62ch] text-[17px] leading-[1.55] text-body">
              The camera watches your child&apos;s hands, lips, and timing. It cannot see their
              lungs, so you check the rest.
            </p>
            <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-8">
              <RuledList title="The camera checks" items={CAMERA_CHECKS} marker="check" />
              <RuledList title="It cannot check" items={LIMITS} marker="dash" />
            </div>
            <div className="mt-8 grid gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-3">
              {FACTS.map((fact, index) => (
                <div key={fact.label} className="bg-surface px-5 py-5">
                  <p
                    className={`font-mono text-[clamp(34px,4vw,54px)] font-medium leading-none tracking-[-0.03em] tabular-nums ${
                      index === 2 ? "text-teal" : "text-ink"
                    }`}
                  >
                    {fact.value}
                  </p>
                  <p className="mt-3 font-mono text-[12px] uppercase leading-[1.3] tracking-[0.08em] text-mute">
                    {fact.label}
                  </p>
                  <p className="mt-1 text-[13px] leading-[1.5] text-mute">{fact.note}</p>
                </div>
              ))}
            </div>
          </section>
        </Reveal>

        <Reveal className="border-t border-line py-16 lg:py-24">
          <section id="one-try" className="scroll-mt-24">
            <p className="font-mono text-[12px] uppercase leading-[1.3] tracking-[0.06em] text-mute">
              <span className="text-teal">02</span> — One try, step by step
            </p>
            <h2 className="mt-3 max-w-[30ch] text-[clamp(24px,3.2vw,32px)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
              Do the step, then tap I did it.
            </h2>
            <p className="mt-4 max-w-[62ch] text-[17px] leading-[1.55] text-body">
              Read each step aloud. Your child does it, then taps I did it.
            </p>

            <ol className="mt-8 overflow-hidden rounded-[14px] border border-line">
              {STEPS.map((step, index) => (
                <li
                  key={step.id}
                  className="flex items-start gap-4 border-t border-line bg-surface px-4 py-4 first:border-t-0 sm:px-5"
                >
                  <span className="mt-0.5 font-mono text-[12px] leading-[1.6] tabular-nums text-teal">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[18px] font-medium leading-[1.35] tracking-[-0.01em] text-ink">
                      {step.name}
                    </p>
                    <p className="mt-1 text-[15px] leading-[1.55] text-body">{step.summary}</p>
                  </div>
                  <span className="mt-0.5 shrink-0">
                    <StepGlyph index={index} />
                  </span>
                </li>
              ))}
            </ol>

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
                  <li key={step.id} className="flex gap-4 border-b border-line py-4 last:border-b-0">
                    <span className="mt-0.5 font-mono text-[12px] tabular-nums leading-[1.6] text-teal">
                      {String(step.id + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[16px] font-semibold leading-[1.4] text-ink">{step.name}</p>
                      <p className="mt-1 text-[15px] leading-[1.55] text-body">{step.checkSummary}</p>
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

        <Reveal className="border-t border-line py-16 lg:py-24">
          <section id="limits" className="scroll-mt-24">
            <p className="font-mono text-[12px] uppercase leading-[1.3] tracking-[0.06em] text-mute">
              <span className="text-teal">03</span> — What it cannot check
            </p>
            <h2 className="mt-3 max-w-[30ch] text-[clamp(24px,3.2vw,32px)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
              These limits stay the same on every try.
            </h2>
            <p className="mt-4 max-w-[62ch] text-[17px] leading-[1.55] text-body">
              The same limits apply to every child and every try.
            </p>
            <ul className="mt-8 grid gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-2">
              {LIMITS.map((item) => (
                <li
                  key={item}
                  className="flex items-baseline gap-3 bg-box px-5 py-4 text-[16px] leading-[1.5] text-body"
                >
                  <span aria-hidden="true" className="shrink-0 font-mono text-[13px] text-mute">
                    –
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </Reveal>

        <Reveal className="border-t border-line py-16 lg:py-24">
          <section id="safety" className="scroll-mt-24">
            <p className="font-mono text-[12px] uppercase leading-[1.3] tracking-[0.06em] text-mute">
              <span className="text-teal">04</span> — Safety
            </p>
            <h2 className="mt-3 text-[clamp(24px,3.2vw,32px)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
              Limits and safety
            </h2>
            <div className="mt-8 max-w-[760px]">
              <SafetyNotice />
            </div>
          </section>
        </Reveal>
      </main>

      <HomeCta onStart={onStart} />

      <AppFooter />
    </div>
  );
}
