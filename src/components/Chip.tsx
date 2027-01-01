import type { ReactNode } from "react";

export type ChipTone =
  | "neutral"
  | "you-checked"
  | "teal"
  | "amber"
  | "red"
  | "pass"
  | "retry"
  | "error";

const TONES: Record<ChipTone, string> = {
  neutral: "border-line2 bg-box text-mute",
  "you-checked": "border-line2 bg-box text-mute",
  teal: "border-teal-line bg-teal-bg text-teal",
  pass: "border-teal-line bg-teal-bg text-teal",
  amber: "border-amber bg-amber-bg text-amber-text",
  retry: "border-amber bg-amber-bg text-amber-text",
  red: "border-red bg-red-bg text-red-text",
  error: "border-red bg-red-bg text-red-text",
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
      className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-[6px] border px-2.5 py-1 font-mono text-[12px] font-medium uppercase leading-[1.3] tracking-[0.06em] transition-colors duration-150 ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
