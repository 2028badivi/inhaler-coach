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

const NAV_LINK =
  "inline-flex min-h-[48px] items-center text-[15px] font-semibold text-body no-underline transition-colors duration-150 hover:text-ink";

export function LandingScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-dvh bg-bg">
      <div className="bg-arena text-ink">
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
              <Button onClick={onStart} className="min-h-[44px] whitespace-nowrap px-4 text-[14px] sm:px-5 sm:text-[15px]">
                Start practice
              </Button>
            </>
          }
        />

        <HomeHero onStart={onStart} />
      </div>

      {/* Blue band: the six steps climb like a staircase. */}
      <section id="steps" aria-labelledby="steps-title" className="scroll-mt-4 bg-band text-ink">
        <div className="mx-auto grid w-full max-w-[1200px] items-end gap-10 px-5 py-14 sm:px-8 md:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:py-20">
          <div className="flex flex-col items-start gap-5">
            <p className="text-[14px] font-bold text-body">02 · Six steps</p>
            <h2
              id="steps-title"
              className="max-w-[15ch] text-[clamp(34px,4.2vw,52px)] leading-[1.02] tracking-[-0.02em] text-ink"
            >
              Do the step, then tap <em className="display-em">I did it.</em>
            </h2>
            <Button size="lg" onClick={onStart} className="w-full sm:w-auto">
              Start practice
            </Button>
          </div>

          <ol className="stairs" aria-label="The six steps">
            {STEPS.map((step, index) => (
              <li key={step.id} className={index === 0 ? "here" : undefined}>
                <div className="step">
                  <b>{index + 1}</b>
                  <span>{step.railName}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1200px] px-5 pb-4 sm:px-8 md:px-10">
        <section id="how-it-works" aria-label="How a try works" className="scroll-mt-4 py-12 lg:py-16">
          <HomeStory />
        </section>

        <Reveal className="border-t border-line py-14 lg:py-20">
          <section id="what-it-checks" className="scroll-mt-4">
            <p className="text-[14px] font-bold text-body">03 · What it checks</p>
            <h2 className="mt-2 max-w-[22ch] text-[clamp(34px,4.2vw,52px)] leading-[1.02] tracking-[-0.02em] text-ink">
              Four camera checks. Four <em className="display-em">limits.</em>
            </h2>
            <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-14">
              <div className="border-t-4 border-t-ink pt-5">
                <h3 className="text-[24px] leading-[1.15] tracking-[-0.01em] text-ink">
                  The camera checks
                </h3>
                <ul className="mt-4 grid gap-3">
                  {CAMERA_CHECKS.map((item) => (
                    <li
                      key={item}
                      className="flex items-baseline gap-3 text-[18px] leading-[1.4] text-ink"
                    >
                      <span aria-hidden="true" className="font-extrabold text-accent-strong">
                        ✓
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t-4 border-t-ink pt-5">
                <h3 className="text-[24px] leading-[1.15] tracking-[-0.01em] text-ink">
                  It cannot check
                </h3>
                <ul className="mt-4 grid gap-3">
                  {LIMITS.map((item) => (
                    <li
                      key={item}
                      className="flex items-baseline gap-3 text-[18px] leading-[1.4] text-body"
                    >
                      <span aria-hidden="true" className="font-extrabold text-mute">
                        –
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </Reveal>
      </main>

      <section id="safety" aria-label="Safety" className="scroll-mt-4 bg-bg-2">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-14 sm:px-8 md:px-10 lg:py-20">
          <div className="max-w-[860px]">
            <p className="text-[14px] font-bold text-body">04 · Safety</p>
            <SafetyNotice className="mt-5" />
          </div>
        </div>
      </section>

      <HomeCta onStart={onStart} />

      <AppFooter />
    </div>
  );
}
