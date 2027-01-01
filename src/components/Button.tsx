import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

type Variant = "primary" | "secondary" | "text" | "light";
type Size = "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-bold leading-[1.3] transition-colors duration-[180ms] ease-out disabled:cursor-not-allowed";

const SIZES: Record<Size, string> = {
  md: "min-h-[48px] px-6 text-[17px]",
  lg: "min-h-[48px] px-8 text-[18px] sm:min-h-[52px]",
};

const VARIANTS: Record<Variant, string> = {
  primary:
    "border-[1.5px] border-ink bg-ink text-paper hover:border-body hover:bg-body disabled:border-line disabled:bg-transparent disabled:text-muted",
  secondary:
    "border-[1.5px] border-line-strong bg-transparent text-ink hover:border-ink disabled:border-line disabled:text-muted",
  text: "min-h-[48px] bg-transparent px-2 text-ink underline decoration-line-strong decoration-[1.5px] underline-offset-4 hover:decoration-ink disabled:text-muted disabled:decoration-line",
  light:
    "border-[1.5px] border-paper bg-paper text-ink hover:border-pass-bright hover:bg-pass-bright disabled:border-white/25 disabled:bg-transparent disabled:text-white/50",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  type = "button",
  ref,
  ...props
}: {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      ref={ref}
      type={type}
      className={`${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
