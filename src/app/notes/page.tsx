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
    <div className="min-h-dvh bg-bg">
      <div className="bg-arena text-ink">
        <AppHeader
          showBrandLink
          right={
            <Link href="/" className="round">
              Back to home
            </Link>
          }
        />

        <div className="mx-auto w-full max-w-[900px] px-5 pb-8 pt-2 sm:px-8">
          <h1 className="text-[clamp(36px,4.8vw,56px)] leading-[1.0] tracking-[-0.025em] text-ink">
            What it cannot check
          </h1>
          <p className="mt-4 max-w-[62ch] text-[18px] leading-[1.5] text-body">
            The camera sees position and movement. The microphone hears loudness. Neither knows what
            reaches your child&apos;s lungs.
          </p>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[900px] px-5 pb-12 pt-8 sm:px-8">
        <ul className="overflow-hidden rounded-[16px] border border-line border-t-4 border-t-ink bg-surface">
          {LIMITS.map((limit) => (
            <li
              key={limit}
              className="flex items-baseline gap-3 border-b border-line px-4 py-3.5 text-[17px] leading-[1.5] text-ink last:border-b-0 sm:px-5"
            >
              <span aria-hidden="true" className="shrink-0 font-extrabold text-accent-strong">
                –
              </span>
              {limit}
            </li>
          ))}
        </ul>

        <section className="mt-12">
          <h2 className="text-[clamp(28px,3.2vw,36px)] leading-[1.05] tracking-[-0.02em] text-ink">
            What it does check
          </h2>
          <ul className="mt-4 overflow-hidden rounded-[16px] border border-line bg-surface">
            {STEPS.map((step) => (
              <li
                key={step.id}
                className="flex gap-4 border-b border-line p-4 last:border-b-0 sm:px-5"
              >
                <span className="mt-1 text-[14px] font-bold tabular-nums leading-[1.6] text-accent-strong">
                  {String(step.id + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="text-[17px] font-bold leading-[1.3] text-ink">{step.name}</p>
                  <p className="mt-1 text-[15px] leading-[1.6] text-body">{step.checkSummary}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-[clamp(28px,3.2vw,36px)] leading-[1.05] tracking-[-0.02em] text-ink">
            Steps differ by brand
          </h2>
          <p className="mt-3 text-[17px] leading-[1.6] text-ink">{LABEL_NOTE}</p>
          <p className="mt-2 text-[16px] leading-[1.6] text-body">
            The numbers are starting values, not clinical limits.
          </p>
        </section>

        <section className="mt-12">
          <SafetyNotice />
        </section>

        <section className="mt-12 border-t border-line pt-8">
          <h2 className="text-[clamp(28px,3.2vw,36px)] leading-[1.05] tracking-[-0.02em] text-ink">
            Privacy
          </h2>
          <p className="mt-3 text-[17px] leading-[1.6] text-ink">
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
