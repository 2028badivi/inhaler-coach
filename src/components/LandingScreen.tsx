"use client";

import Link from "next/link";
import { STEPS } from "../content/steps";
import { Button } from "./Button";
import { AppFooter } from "./Footer";
import { AppHeader } from "./Header";
import { HomeHero } from "./HomeHero";
import { HomeStory } from "./HomeStory";
import { RevealHeading } from "./RevealHeading";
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
        <section className="pt-6 sm:pt-8">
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

        <section className="border-t border-line py-16 lg:py-24">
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
                A browser coach that checks your inhaler technique and gives one clear fix per
                try.
              </p>
              <p className="mt-4 max-w-[52ch] text-[18px] leading-[1.55] text-mute">
                Do the step, then tap I did it.
              </p>
            </div>
            <ol
              aria-label="The six steps"
              className="step-strip grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-3 lg:grid-cols-2"
            >
              {STEPS.map((step, index) => (
                <li
                  key={step.id}
                  className="flex items-center gap-3 bg-surface px-4 py-3.5 font-mono text-[12px] leading-[1.4]"
                >
                  <span className="tabular-nums text-teal">{String(index + 1).padStart(2, "0")}</span>
                  <span className="text-ink">{step.railName}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-line py-10 lg:py-16" aria-label="How a try works">
          <HomeStory />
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
