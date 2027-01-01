import Link from "next/link";
import { AppFooter } from "../../components/Footer";
import { AppHeader } from "../../components/Header";
import { SafetyNotice } from "../../components/SafetyNotice";
import { LABEL_NOTE, STEPS } from "../../content/steps";
import type { StepId } from "../../lib/types";

const LIMITS: { label: string; stepId: StepId }[] = [
  { label: "Lip seal around the mouthpiece", stepId: 2 },
  { label: "A silent breath through the nose", stepId: 4 },
  { label: "Lung volume, breath depth, or dose", stepId: 3 },
  { label: "Whether you shook hard enough", stepId: 0 },
];

export const metadata = {
  title: "What it cannot check — Inhaler Coach",
};

export default function NotesPage() {
  return (
    <div className="min-h-dvh">
      <AppHeader
        showBrandLink
        right={
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline hover:text-teal-bright"
          >
            Back to home
          </Link>
        }
      />

      <main className="mx-auto w-full max-w-[900px] px-5 pb-12 pt-8 sm:px-8">
        <p className="mono-label">Notes</p>
        <h1 className="mt-3 text-[clamp(32px,4.4vw,52px)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">
          What it cannot check
        </h1>

        <p className="mt-4 max-w-[62ch] text-[17px] leading-[1.55] text-body">
          The camera sees position and movement. The microphone hears loudness. Neither can tell
          what reaches your child&apos;s lungs.
        </p>
        <p className="mt-3 max-w-[62ch] text-[15px] leading-[1.55] text-mute">
          For parents: read the limits once before the first try.
        </p>

        <ul className="mt-8 overflow-hidden rounded-[14px] border border-line">
          {LIMITS.map((limit) => {
            const step = STEPS[limit.stepId];
            return (
              <li
                key={limit.label}
                className="border-b border-line bg-surface p-4 last:border-b-0 sm:px-5"
              >
                <p className="text-[16px] font-semibold leading-[1.35] text-ink">{limit.label}</p>
                {step.cannotCheck ? (
                  <p className="mt-1 text-[14px] leading-[1.55] text-body">{step.cannotCheck}</p>
                ) : null}
              </li>
            );
          })}
        </ul>

        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
            What it does check
          </h2>
          <ul className="mt-4 overflow-hidden rounded-[14px] border border-line">
            {STEPS.map((step) => (
              <li
                key={step.id}
                className="flex gap-4 border-b border-line bg-surface p-4 last:border-b-0 sm:px-5"
              >
                <span className="mt-0.5 font-mono text-[12px] tabular-nums leading-[1.6] text-teal">
                  {String(step.id + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="text-[16px] font-semibold leading-[1.35] text-ink">{step.name}</p>
                  <p className="mt-1 text-[14px] leading-[1.55] text-body">{step.checkSummary}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
            Steps differ by brand
          </h2>
          <p className="mt-3 text-[16px] leading-[1.55] text-ink">{LABEL_NOTE}</p>
          <p className="mt-2 text-[16px] leading-[1.55] text-body">
            The numbers in this app are starting values. They are not clinical limits.
          </p>
        </section>

        <section className="mt-12">
          <SafetyNotice />
        </section>

        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
            Privacy
          </h2>
          <p className="mt-3 text-[16px] leading-[1.55] text-ink">
            No account. No uploads. Video stays in your browser.
          </p>
          <p className="mt-2 text-[15px] leading-[1.55] text-body">
            The last five tries stay on this device. They hold labels and short text only.
          </p>
        </section>
      </main>

      <AppFooter className="max-w-[900px]" />
    </div>
  );
}
