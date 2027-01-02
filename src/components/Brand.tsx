export function BrandMark({ className = "h-5 w-5 text-accent" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <rect x="8.5" y="2.5" width="7" height="8" rx="1.5" fill="var(--accent)" />
      <rect
        x="6.5"
        y="10.5"
        width="11"
        height="9"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="M6.5 19.5h13v.5a1.5 1.5 0 0 1-1.5 1.5h-10a1.5 1.5 0 0 1-1.5-1.5Z" fill="currentColor" />
    </svg>
  );
}

/** Wordmark: 15px, weight 600, ink. */
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap text-[15px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink ${className}`}
    >
      <BrandMark className="h-5 w-5 text-accent" />
      Inhaler Coach
    </span>
  );
}
