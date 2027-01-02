/** White viewfinder corner brackets. Decorative. */
export function ViewfinderCorners({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-3 z-10 h-[calc(100%-24px)] w-[calc(100%-24px)] ${className}`}
    >
      <g fill="none" stroke="var(--ink)" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round">
        <path d="M0 10V0h10" />
        <path d="M90 0h10v10" />
        <path d="M100 90v10h-10" />
        <path d="M10 100H0V90" />
      </g>
    </svg>
  );
}

/** Faint head-and-shoulders framing guide for the camera-off state. Decorative. */
export function CameraOffGuide() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 200 240"
      className="pointer-events-none absolute left-1/2 top-1/2 h-[88%] -translate-x-1/2 -translate-y-1/2 opacity-40"
    >
      <g fill="none" stroke="rgb(255 255 255 / 0.45)" strokeWidth="2">
        <circle cx="100" cy="84" r="34" />
        <path d="M42 200c0-34 26-58 58-58s58 24 58 58" />
      </g>
      <g fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round">
        <path d="M18 44V24h22" />
        <path d="M160 24h22v20" />
        <path d="M182 196v20h-22" />
        <path d="M40 216H18v-20" />
      </g>
    </svg>
  );
}
