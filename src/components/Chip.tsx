import type { ReactNode } from "react";

export type ChipTone = "neutral" | "pass" | "retry" | "error" | "you-checked";

const TONES: Record<ChipTone, string> = {
  neutral: "border-line bg-card text-muted",
  pass: "border-pass-soft bg-pass-soft text-pass",
  retry: "border-retry-soft bg-retry-soft text-retry-ink",
  error: "border-error-soft bg-error-soft text-error",
  "you-checked": "border-line-strong bg-card text-ink",
};

export function Chip({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: ChipTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-[16px] font-bold leading-[1.3] transition-colors duration-[180ms] ease-out ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
