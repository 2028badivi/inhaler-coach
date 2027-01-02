import type { ReactNode } from "react";

export type ChipTone = "neutral" | "accent" | "warn" | "danger";

const TONES: Record<ChipTone, string> = {
  neutral: "border-line2 bg-surface-2 text-body",
  accent: "border-accent-line bg-accent-soft text-accent",
  warn: "border-warn-line bg-warn-soft text-warn-text",
  danger: "border-danger-line bg-danger-soft text-danger-text",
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
      className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium leading-[1.3] transition-colors duration-150 ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
