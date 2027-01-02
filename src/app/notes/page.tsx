import Link from "next/link";
import { AppFooter } from "../../components/Footer";
import { AppHeader } from "../../components/Header";
import { SafetyNotice } from "../../components/SafetyNotice";
import { LABEL_NOTE, LIMITS, STEPS } from "../../content/steps";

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
            className="inline-flex min-h-[48px] items-center text-[14px] text-body no-underline transition-colors duration-150 hover:text-ink"
          >
            Back to home
          </Link>
        }
      />

      <main className="mx-auto w-full max-w-[900px] px-5 pb-12 pt-10 sm:px-8">
        <h1 className="text-[clamp(36px,4.8vw,56px)] leading-[1.03] tracking-[-0.025em] text-ink">
          What it cannot check
        </h1>
        <p className="mt-4 max-w-[62ch] text-[17px] leading-[1.6] text-body">
          The camera sees position and movement. The microphone hears loudness. Neither knows what
          reaches your child&apos;s lungs.
        </p>

        <ul className="mt-8 overflow-hidden rounded-md border border-line bg-surface">
          {LIMITS.map((limit) => (
            <li
              key={limit}
              className="flex items-baseline gap-3 border-b border-line px-4 py-3.5 text-[16px] leading-[1.5] text-body last:border-b-0 sm:px-5"
            >
              <span aria-hidden="true" className="shrink-0 text-faint">
                –
              </span>
              {limit}
            </li>
          ))}
        </ul>

        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-[28px] leading-[1.12] tracking-[-0.015em] text-ink">
            What it does check
          </h2>
          <ul className="mt-4 overflow-hidden rounded-md border border-line bg-surface">
            {STEPS.map((step) => (
              <li
                key={step.id}
                className="flex gap-4 border-b border-line p-4 last:border-b-0 sm:px-5"
              >
                <span className="mt-1 text-[14px] tabular-nums leading-[1.6] text-accent">
                  {String(step.id + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="text-[16px] font-semibold leading-[1.35] text-ink">{step.name}</p>
                  <p className="mt-1 text-[15px] leading-[1.6] text-body">{step.checkSummary}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-[28px] leading-[1.12] tracking-[-0.015em] text-ink">
            Steps differ by brand
          </h2>
          <p className="mt-3 text-[16px] leading-[1.6] text-ink">{LABEL_NOTE}</p>
          <p className="mt-2 text-[16px] leading-[1.6] text-body">
            The numbers are starting values, not clinical limits.
          </p>
        </section>

        <section className="mt-12">
          <SafetyNotice />
        </section>

        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-[28px] leading-[1.12] tracking-[-0.015em] text-ink">Privacy</h2>
          <p className="mt-3 text-[16px] leading-[1.6] text-ink">
            No account. No uploads. Video stays in your browser.
          </p>
          <p className="mt-2 text-[15px] leading-[1.6] text-body">
            The last five tries stay on this device.
          </p>
        </section>
      </main>

      <AppFooter className="max-w-[900px]" />
    </div>
  );
}
