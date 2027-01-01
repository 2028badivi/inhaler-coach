import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

type Variant = "primary" | "secondary" | "quiet" | "danger" | "text" | "light";
type Size = "md" | "lg";

const VARIANT_CLASS: Record<Variant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  quiet: "btn-quiet",
  danger: "btn-danger",
  text: "btn-quiet",
  light: "btn-secondary",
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
      className={`btn ${VARIANT_CLASS[variant]} ${size === "lg" ? "btn-lg" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
