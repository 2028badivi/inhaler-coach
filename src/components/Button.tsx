import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
type Size = "md" | "lg";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  quiet: "btn-quiet",
  danger: "btn-danger",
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
  variant?: ButtonVariant;
  size?: Size;
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      ref={ref}
      type={type}
      className={`btn ${VARIANT_CLASS[variant]} ${size === "lg" ? "btn-lg" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
