import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Glyph({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Privacy: video stays on the device. */
export function EyeIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </Glyph>
  );
}

/** Breath and microphone. */
export function SoundIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M3 10v4h3l3.5 3V7L6 10H3Z" />
      <path d="M13 9.5a3.5 3.5 0 0 1 0 5" />
      <path d="M15.8 7a7 7 0 0 1 0 10" />
    </Glyph>
  );
}

/** Self-check: you check this step. */
export function HandIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M11 11V4.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M14 11V6.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L4 14.5a1.5 1.5 0 0 1 2.4-1.8L8 14" />
    </Glyph>
  );
}
