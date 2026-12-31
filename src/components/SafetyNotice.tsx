import { ShieldCheck } from "./Icons";

export const SAFETY_TEXT =
  "Inhaler Coach is a practice aid, not a medical device. It does not replace your inhaler label, your asthma action plan, or advice from your doctor, nurse, or pharmacist. Practice with a placebo, trainer, or empty inhaler. Do not spray medicine at the camera. If you feel breathless or unwell, stop and follow your asthma action plan. For severe symptoms, call your local emergency number.";

export function SafetyNotice({
  className = "",
}: {
  className?: string;
}) {
  return (
    <aside
      role="note"
      aria-label="Safety notice"
      className={`rounded-[24px] border border-line bg-card p-5 sm:p-6 ${className}`}
    >
      <div className="flex items-start gap-3.5">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-ink-soft"
          aria-hidden="true"
        >
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[1.1rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
            A practice aid, not a medical device
          </p>
          <p className="mt-1 text-[1.125rem] leading-relaxed text-ink-soft">
            Use a placebo, trainer, or empty inhaler. Do not spray medicine at the camera.
          </p>
          <details className="mt-2.5 text-[1.06rem] leading-relaxed text-ink-soft">
            <summary className="w-max cursor-pointer list-none font-medium text-ink underline decoration-line-strong underline-offset-[5px] hover:decoration-ink [&::-webkit-details-marker]:hidden">
              Full safety notice
            </summary>
            <p className="mt-2.5">{SAFETY_TEXT}</p>
          </details>
        </div>
      </div>
    </aside>
  );
}
