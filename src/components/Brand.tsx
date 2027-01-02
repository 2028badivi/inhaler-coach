export function BrandMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="11" fill="var(--accent)" />
      <path
        d="M4.6 8.6c4-2.8 10.8-2.8 14.8 0M3.6 14.8c2.4 3.4 7 5.2 11.6 4"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="3" fill="var(--accent-ink)" />
    </svg>
  );
}

/** Wordmark: wide heavy sans, ink. */
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap text-[19px] font-extrabold leading-none tracking-[-0.02em] text-ink [font-stretch:112%] sm:gap-2.5 sm:text-[22px] sm:[font-stretch:118%] ${className}`}
    >
      <BrandMark className="h-5 w-5 sm:h-6 sm:w-6" />
      Inhaler Coach
    </span>
  );
}
