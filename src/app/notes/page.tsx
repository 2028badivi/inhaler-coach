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
          <Link href="/" className="inline-flex min-h-[48px] items-center text-[16px]">
            Back to home
          </Link>
        }
      />

      <main className="mx-auto w-full max-w-[680px] px-5 pb-12 pt-6 sm:px-8">
        <h1 className="text-[clamp(32px,5vw,44px)] font-bold leading-[1.1] text-ink">
          What it cannot check
        </h1>

        <p className="mt-4 text-[20px] leading-[1.5] text-body">
          The camera sees position and movement. The microphone hears loudness. Neither can tell
          what reaches your lungs.
        </p>

        <ul className="mt-6 border-t border-line">
          {LIMITS.map((limit) => {
            const step = STEPS[limit.stepId];
            return (
              <li key={limit.label} className="border-b border-line py-4">
                <p className="text-[20px] font-bold leading-[1.3] text-ink">{limit.label}</p>
                {step.cannotCheck ? (
                  <p className="mt-1 text-[18px] leading-[1.5] text-body">{step.cannotCheck}</p>
                ) : null}
              </li>
            );
          })}
        </ul>

        <section className="mt-10">
          <h2 className="text-[28px] font-bold leading-[1.2] text-ink">What it does check</h2>
          <ul className="mt-4 border-t border-line">
            {STEPS.map((step) => (
              <li key={step.id} className="border-b border-line py-4">
                <p className="text-[20px] font-bold leading-[1.3] text-ink">
                  {step.id + 1}. {step.name}
                </p>
                <p className="mt-1 text-[18px] leading-[1.5] text-body">{step.checkSummary}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10 border-t border-line pt-8">
          <h2 className="text-[28px] font-bold leading-[1.2] text-ink">Steps differ by brand</h2>
          <p className="mt-3 text-[20px] leading-[1.5] text-body">{LABEL_NOTE}</p>
          <p className="mt-2 text-[20px] leading-[1.5] text-body">
            The numbers in this app are starting values. They are not clinical limits.
          </p>
        </section>

        <section className="mt-10">
          <SafetyNotice />
        </section>

        <section className="mt-10 border-t border-line pt-8">
          <h2 className="text-[28px] font-bold leading-[1.2] text-ink">Privacy</h2>
          <p className="mt-3 text-[20px] leading-[1.5] text-body">
            No account. No uploads. Video stays in your browser.
          </p>
          <p className="mt-2 text-[18px] leading-[1.5] text-body">
            The last five attempts stay on this device and hold labels and short text only.
          </p>
        </section>
      </main>

      <AppFooter className="max-w-[680px] sm:px-8" />
    </div>
  );
}
