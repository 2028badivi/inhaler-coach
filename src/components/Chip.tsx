import type { ReactNode } from "react";

export type ChipTone = "neutral" | "accent" | "warn" | "danger";

const TONES: Record<ChipTone, string> = {
  neutral: "border-white/25 bg-white/10 text-ink",
  accent: "border-transparent bg-accent text-accent-ink",
  warn: "border-transparent bg-warn text-[#230c02]",
  danger: "border-transparent bg-danger text-white",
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
      className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-bold leading-[1.3] transition-colors duration-150 ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
