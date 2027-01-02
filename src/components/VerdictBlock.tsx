export type VerdictTone = "pass" | "retry" | "unchecked" | "you-checked" | "idle" | "error";

const STRIPE: Record<VerdictTone, string> = {
  pass: "border-l-accent",
  retry: "border-l-warn",
  unchecked: "border-l-line2",
  "you-checked": "border-l-line2",
  idle: "border-l-line2",
  error: "border-l-line2",
};

const WORD_COLOR: Record<VerdictTone, string> = {
  pass: "text-accent",
  retry: "text-warn-text",
  unchecked: "text-ink",
  "you-checked": "text-ink",
  idle: "text-ink",
  error: "text-ink",
};

/**
 * Three lines, in order: the verdict word, one fix sentence (when the engine
 * sends one), and the measured numbers. The text lines are one live region so
 * a screen reader gets the whole result in one go.
 */
export function VerdictBlock({
  word,
  fix,
  detail,
  waiting,
  tone = "idle",
  className = "",
}: {
  word?: string | null;
  fix?: string | null;
  detail?: string | null;
  waiting?: string;
  tone?: VerdictTone;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[16px] border border-l-4 border-line bg-surface p-5 sm:p-6 ${STRIPE[tone]} ${className}`}
    >
      <div role="status" aria-live="polite" aria-atomic="true">
        {word ? (
          <>
            <p
              className={`font-display text-[clamp(34px,4.6vw,46px)] font-extrabold leading-[1.02] tracking-[-0.02em] [font-stretch:118%] ${WORD_COLOR[tone]}`}
            >
              {word}
            </p>
            {fix ? (
              <p className="mt-2 text-[19px] font-bold leading-[1.4] text-ink">{fix}</p>
            ) : null}
          </>
        ) : (
          <p className="text-[15px] leading-[1.5] text-mute">{waiting ?? "Waiting for the check."}</p>
        )}
        {detail ? (
          <p className="mt-3 border-t border-line pt-3 text-[14px] leading-[1.55] tabular-nums text-mute">
            {detail}
          </p>
        ) : null}
      </div>
    </div>
  );
}
