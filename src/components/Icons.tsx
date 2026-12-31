import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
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

export function ArrowRight(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Base>
  );
}

export function ArrowLeft(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </Base>
  );
}

export function Check(props: IconProps) {
  return (
    <Base {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Base>
  );
}

export function Lock(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function Camera(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.2-2h5.2l1.2 2h1.7A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5Z" />
      <circle cx="12" cy="12.5" r="3.2" />
    </Base>
  );
}

export function Mic(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 18v3" />
      <path d="M9 21h6" />
    </Base>
  );
}

export function MicOff(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M9 9v2a3 3 0 0 0 4.8 2.4" />
      <path d="M15 10.5V6a3 3 0 0 0-5.7-1.3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 10.4 5.1" />
      <path d="M18.5 11.5a6.5 6.5 0 0 1-.4 2.2" />
      <path d="M12 18v3" />
      <path d="M9 21h6" />
      <path d="m4 4 16 16" />
    </Base>
  );
}

export function ShieldCheck(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 3.2 19 6v5.4c0 4.3-2.7 7.6-7 9.4-4.3-1.8-7-5.1-7-9.4V6Z" />
      <path d="m8.8 12 2.2 2.2 4.3-4.5" />
    </Base>
  );
}

export function Alert(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5" />
      <circle cx="12" cy="16.4" r="0.8" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function Info(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.2" />
      <circle cx="12" cy="7.7" r="0.8" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function RotateCcw(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 5v5h5" />
      <path d="M5.2 15a8 8 0 1 0 1.4-8.8L4 10" />
    </Base>
  );
}

export function Clock(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 7.2V12l3.2 2" />
    </Base>
  );
}

export function EyeOff(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3.5 12s3.2-5.5 8.5-5.5c1.2 0 2.3.3 3.3.7" />
      <path d="M20.5 12s-3.2 5.5-8.5 5.5c-1.2 0-2.3-.3-3.3-.7" />
      <path d="m4.5 4.5 15 15" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </Base>
  );
}

export function UserFrame(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3.5" y="4" width="17" height="16" rx="4" />
      <circle cx="12" cy="9.8" r="2.7" />
      <path d="M7.2 17.3c.9-2.1 2.7-3.1 4.8-3.1s3.9 1 4.8 3.1" />
    </Base>
  );
}

export function Inhaler(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="10" y="2.5" width="4.5" height="7" rx="1.4" />
      <path d="M8 9.5h7.5a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2Z" />
      <path d="M17.5 14h3.5v3h-3.5" />
    </Base>
  );
}

export function Sun(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.6v2.1M12 19.3v2.1M4.4 4.4l1.5 1.5M18.1 18.1l1.5 1.5M2.6 12h2.1M19.3 12h2.1M4.4 19.6l1.5-1.5M18.1 5.9l1.5-1.5" />
    </Base>
  );
}

export function Sound(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 10v4h3l4 3.5v-11L7 10H4Z" />
      <path d="M15 9.5a3.5 3.5 0 0 1 0 5" />
      <path d="M17.8 7a7 7 0 0 1 0 10" />
    </Base>
  );
}

