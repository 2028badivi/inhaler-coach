"use client";

import Link from "next/link";
import { LIMITS, STEPS } from "../content/steps";
import { Button } from "./Button";
import { AppFooter } from "./Footer";
import { AppHeader } from "./Header";
import { HomeCta } from "./HomeCta";
import { HomeHero } from "./HomeHero";
import { HomeStory } from "./HomeStory";
import { Reveal } from "./Reveal";
import { SafetyNotice } from "./SafetyNotice";

const CAMERA_CHECKS = ["Shake", "Mouthpiece at lips", "Press during breath", "Hold time"];

function StepGlyph({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 text-accent"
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
  items: readonly string[];
  marker: "check" | "dash";
}) {
  return (
    <div className="overflow-hidden rounded-md border border-line bg-surface">
      <p className="border-b border-line px-5 py-3 text-[14px] font-medium text-mute">{title}</p>
      <ul>
        {items.map((item) => (
          <li
            key={item}
            className="flex items-baseline gap-3 border-t border-line px-5 py-3.5 text-[16px] leading-[1.5] text-body first:border-t-0"
          >
            <span
              aria-hidden="true"
              className={`shrink-0 text-[14px] ${marker === "check" ? "text-accent" : "text-faint"}`}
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

const NAV_LINK = "inline-flex min-h-[48px] items-center text-[14px] text-body no-underline transition-colors duration-150 hover:text-ink";

export function LandingScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-dvh">
      <AppHeader
        right={
          <>
            <nav aria-label="Page sections" className="hidden items-center gap-x-6 lg:flex">
              <a href="#how-it-works" className={NAV_LINK}>
                How it works
              </a>
              <a href="#what-it-checks" className={NAV_LINK}>
                Checks
              </a>
              <a href="#steps" className={NAV_LINK}>
                Steps
              </a>
              <a href="#safety" className={NAV_LINK}>
                Safety
              </a>
              <Link href="/notes" className={NAV_LINK}>
                Notes
              </Link>
            </nav>
            <Button onClick={onStart} className="min-h-[44px] sm:min-h-[48px]">
              Start practice
            </Button>
          </>
        }
      />

      <HomeHero onStart={onStart} />

      <main className="mx-auto w-full max-w-[1200px] px-5 pb-4 sm:px-8 md:px-10">
        <section
          id="how-it-works"
          aria-label="How a try works"
          className="scroll-mt-24 border-t border-line py-10 lg:py-16"
        >
          <HomeStory />
        </section>

        <Reveal className="border-t border-line py-16 lg:py-24">
          <section id="what-it-checks" className="scroll-mt-24">
            <p className="text-[14px] font-medium text-mute">
              <span className="text-accent">01</span> · What it checks
            </p>
            <h2 className="mt-3 max-w-[24ch] text-[clamp(32px,3.8vw,46px)] leading-[1.06] tracking-[-0.02em] text-ink">
              Four camera checks. Four <em className="display-em">limits.</em>
            </h2>
            <div className="mt-8 grid gap-5 lg:grid-cols-2 lg:gap-6">
              <RuledList title="The camera checks" items={CAMERA_CHECKS} marker="check" />
              <RuledList title="It cannot check" items={LIMITS} marker="dash" />
            </div>
          </section>
        </Reveal>

        <Reveal className="border-t border-line py-16 lg:py-24">
          <section id="steps" className="scroll-mt-24">
            <p className="text-[14px] font-medium text-mute">
              <span className="text-accent">02</span> · Six steps
            </p>
            <h2 className="mt-3 max-w-[24ch] text-[clamp(32px,3.8vw,46px)] leading-[1.06] tracking-[-0.02em] text-ink">
              Do the step, then tap <em className="display-em">I did it.</em>
            </h2>

            <ol className="mt-8 overflow-hidden rounded-md border border-line bg-surface">
              {STEPS.map((step, index) => (
                <li
                  key={step.id}
                  className="flex items-start gap-4 border-t border-line px-4 py-4 first:border-t-0 sm:px-5"
                >
                  <span className="mt-1 text-[14px] leading-[1.6] tabular-nums text-accent">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] font-semibold leading-[1.35] text-ink">{step.name}</p>
                    <p className="mt-1 text-[15px] leading-[1.55] text-body">{step.summary}</p>
                  </div>
                  <span className="mt-0.5 shrink-0">
                    <StepGlyph index={index} />
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>

        <Reveal className="border-t border-line py-16 lg:py-24">
          <section id="safety" className="scroll-mt-24">
            <p className="text-[14px] font-medium text-mute">
              <span className="text-accent">03</span> · Safety
            </p>
            <div className="mt-6 max-w-[760px]">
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
