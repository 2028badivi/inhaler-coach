export const SAFETY_TEXT =
  "Inhaler Coach is a practice aid, not a medical device. It does not replace your inhaler label, your asthma action plan, or advice from your doctor, nurse, or pharmacist. Practice with a placebo, trainer, or empty inhaler. Do not spray medicine at the camera. If you feel breathless or unwell, stop and follow your asthma action plan. For severe symptoms, call your local emergency number.";

const EMERGENCY_SENTENCE = "For severe symptoms, call your local emergency number.";
const SAFETY_PREFIX = SAFETY_TEXT.slice(
  0,
  SAFETY_TEXT.length - EMERGENCY_SENTENCE.length,
);

export function SafetyNotice({
  className = "",
}: {
  className?: string;
}) {
  return (
    <aside
      role="note"
      aria-label="Safety notice"
      className={`rounded-[var(--radius-m)] border border-line border-t-4 border-t-ink bg-surface p-5 sm:p-6 ${className}`}
    >
      <h2 className="font-sans text-[16px] font-bold leading-[1.3] tracking-[-0.01em] text-ink [font-stretch:100%]">
        Safety notice
      </h2>
      <p className="mt-2 text-[16px] leading-[1.6] text-body">
        {SAFETY_PREFIX}
        <span className="font-semibold text-danger-text">{EMERGENCY_SENTENCE}</span>
      </p>
    </aside>
  );
}
