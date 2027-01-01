export type VerdictTone = "pass" | "retry" | "unchecked" | "you-checked" | "idle";

const STRIPE: Record<VerdictTone, string> = {
  pass: "border-l-pass",
  retry: "border-l-retry",
  unchecked: "border-l-line-strong",
  "you-checked": "border-l-line-strong",
  idle: "border-l-line-strong",
};

const WORD_COLOR: Record<VerdictTone, string> = {
  pass: "text-pass",
  retry: "text-retry",
  unchecked: "text-ink",
  "you-checked": "text-ink",
  idle: "text-ink",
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
      className={`rounded-2xl border border-l-4 border-line bg-card p-5 shadow-card sm:p-6 ${word ? "min-h-[176px]" : ""} ${STRIPE[tone]} ${className}`}
    >
      <div role="status" aria-live="polite" aria-atomic="true">
        {word ? (
          <>
            <p
              className={`text-[clamp(28px,4vw,36px)] font-bold leading-[1.1] ${WORD_COLOR[tone]}`}
            >
              {word}
            </p>
            {fix ? (
              <p className="mt-2 text-[20px] font-bold leading-[1.4] text-ink">{fix}</p>
            ) : null}
          </>
        ) : (
          <p className="text-[20px] leading-[1.5] text-muted">{waiting ?? "Waiting for the check."}</p>
        )}
        {detail ? (
          <p className="mt-3 border-t border-line pt-3 text-[16px] leading-[1.4] tabular-nums text-muted">
            {detail}
          </p>
        ) : null}
      </div>
    </div>
  );
}
