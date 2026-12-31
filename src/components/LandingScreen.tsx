"use client";

import { LABEL_NOTE, STEPS } from "../content/steps";
import type { StepId } from "../lib/types";
import { Brand, BrandMark } from "./Brand";
import { ArrowRight, Clock, EyeOff, Inhaler, Lock } from "./Icons";
import { SafetyNotice } from "./SafetyNotice";
import { StepDemo } from "./StepDemo";

const LANDING_CHECKS: { stepId: StepId; tag: string }[] = [
  { stepId: 0, tag: "Camera check" },
  { stepId: 2, tag: "Camera check" },
  { stepId: 3, tag: "Camera and mic" },
  { stepId: 4, tag: "Timer and mic" },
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
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-4 px-5 py-6 sm:px-8">
        <Brand />
        <a
          href="#how-it-works"
          className="text-[1rem] font-medium text-ink-soft underline decoration-line-strong underline-offset-[6px] transition-colors hover:text-ink"
        >
          How it works
        </a>
      </header>

      <main className="mx-auto w-full max-w-[1120px] px-5 sm:px-8">
        {/* Hero */}
        <section className="pb-12 pt-8 sm:pb-16 sm:pt-12">
          <span className="inline-flex items-center gap-2.5 rounded-full border border-line bg-card px-4 py-2 text-[1rem] font-medium text-ink-soft">
            <BrandMark className="h-4 w-4" />
            Press-and-breathe inhaler practice
          </span>

          <h1 className="mt-6 max-w-[52rem] text-[clamp(3rem,7.4vw,5.6rem)] font-normal leading-[1.02] tracking-[-0.05em] text-ink">
            See the step.
            <br />
            <span className="text-ink-faint">Fix the step.</span>
          </h1>

          <p className="mt-5 max-w-[36rem] text-[1.22rem] leading-[1.55] text-ink-soft sm:text-[1.34rem]">
            A browser coach that checks your inhaler technique and gives{" "}
            <span className="font-medium text-ink">one clear fix per try.</span>
          </p>

          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onStart}
              className="btn btn-primary min-h-[3.5rem] px-8 text-[1.05rem]"
            >
              Start practice
              <ArrowRight className="h-5 w-5" />
            </button>
            <a href="#how-it-works" className="btn btn-ghost min-h-[3.5rem] px-6 text-[1.05rem]">
              See how it works
            </a>
          </div>

          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5 text-[1.02rem] text-ink-soft">
            <li className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0" />
              Video stays in your browser
            </li>
            <li className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0" />
              About 2 minutes
            </li>
            <li className="inline-flex items-center gap-2">
              <Inhaler className="h-4 w-4 shrink-0" />
              Placebo or empty inhaler
            </li>
          </ul>

          {/* Six-step storyboard */}
          <section aria-label="The six steps" className="mt-10 sm:mt-12">
            <ol className="grid grid-cols-3 gap-2.5 lg:grid-cols-6 lg:gap-3">
              {STEPS.map((step, index) => (
                <li key={step.id} className="rounded-[20px] border border-line bg-card p-2">
                  <div className="flex h-[88px] items-center justify-center rounded-[14px] bg-paper px-2 sm:h-[100px]">
                    <StepDemo
                      stepId={step.id}
                      compact
                      className="mx-auto h-auto max-h-[76px] w-full"
                    />
                  </div>
                  <p className="mt-2.5 px-1 pb-1 text-center text-[0.98rem] leading-tight text-ink">
                    <span className="mr-1 font-medium text-brand">{index + 1}</span>
                    {step.railName}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-8 border-t border-line pt-12 sm:pt-16">
          <p className="text-[1rem] font-medium text-ink-soft">How it works</p>
          <div className="mt-3 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <h2 className="text-[clamp(2.2rem,4.6vw,3.5rem)] font-normal leading-[1.05] tracking-[-0.045em] text-ink">
              What the camera checks.
              <br />
              <span className="text-ink-faint">And what it cannot.</span>
            </h2>
            <p className="max-w-[26rem] text-[1.125rem] leading-relaxed text-ink-soft">
              A step counts as seen only when the camera or microphone can tell. Everything else is
              marked not checked.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {LANDING_CHECKS.map(({ stepId, tag }, index) => {
              const step = STEPS[stepId];
              return (
                <article key={step.id} className="rounded-[24px] border border-line bg-card p-4 sm:p-5">
                  <div className="rounded-[18px] border border-line bg-paper px-4 py-4 sm:px-6 sm:py-5">
                    <StepDemo stepId={step.id} className="mx-auto h-auto w-full max-w-[420px]" />
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 px-1">
                    <span className="text-[1rem] font-medium text-brand">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="rounded-full border border-line bg-paper px-3 py-1 text-[0.98rem] font-medium text-ink-soft">
                      {tag}
                    </span>
                  </div>
                  <h3 className="mt-1.5 px-1 text-[1.4rem] font-medium tracking-[-0.025em] text-ink">
                    {step.name}
                  </h3>
                  <p className="mt-1.5 px-1 text-[1.125rem] leading-relaxed text-ink-soft">
                    {step.passRule}
                  </p>
                </article>
              );
            })}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <section
              aria-labelledby="limits-heading"
              className="rounded-[24px] bg-ink p-6 text-paper sm:p-8"
            >
              <p className="text-[1rem] font-medium text-paper/65">What it cannot check</p>
              <h2
                id="limits-heading"
                className="mt-2 text-[clamp(1.8rem,3.2vw,2.4rem)] font-normal leading-[1.08] tracking-[-0.04em]"
              >
                It will say so.{" "}
                <span className="block text-paper/50">It will not guess.</span>
              </h2>
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {LIMITS.map((limit) => (
                  <li
                    key={limit}
                    className="flex items-center gap-3 rounded-[16px] bg-paper/[0.06] px-3.5 py-3 text-[1.125rem] leading-snug text-paper"
                  >
                    <EyeOff className="h-5 w-5 shrink-0 text-paper/65" />
                    {limit}
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-[1rem] leading-snug text-paper/70">{LABEL_NOTE}</p>
            </section>

            <SafetyNotice className="h-full" />
          </div>
        </section>
      </main>

      <footer className="mx-auto mt-14 w-full max-w-[1120px] px-5 pb-10 sm:mt-16 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-[1rem] text-ink-soft sm:flex-row sm:items-center">
          <p>
            <span className="font-medium text-ink">Inhaler Coach</span> · A practice aid, not a
            medical device.
          </p>
          <p>{STEPS.length} steps · One puff · About 2 minutes</p>
        </div>
      </footer>
    </div>
  );
}
