export function BrandMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <rect x="9" y="2.5" width="6" height="7" rx="2" fill="currentColor" />
      <rect
        x="6.5"
        y="10"
        width="11"
        height="8.5"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M6.5 19h13v.5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2Z" fill="currentColor" />
    </svg>
  );
}

/** Plain wordmark, ink, weight 700, 20px. */
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap text-[20px] font-bold leading-[1.3] text-ink ${className}`}
    >
      <BrandMark className="h-5 w-5" />
      Inhaler Coach
    </span>
  );
}
