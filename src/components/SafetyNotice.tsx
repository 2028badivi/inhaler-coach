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
      className={`rounded-2xl border border-line bg-card p-5 sm:p-6 ${className}`}
    >
      <h2 className="text-[20px] font-bold leading-[1.3] text-ink">Safety notice</h2>
      <p className="mt-2 text-[18px] leading-[1.5] text-body">
        {SAFETY_PREFIX}
        <span className="font-bold text-emergency">{EMERGENCY_SENTENCE}</span>
      </p>
    </aside>
  );
}
