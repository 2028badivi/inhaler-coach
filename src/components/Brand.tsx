export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true" focusable="false">
      <rect x="13" y="3.5" width="10" height="10.5" rx="3" fill="#8ee394" />
      <rect
        x="10"
        y="12"
        width="16"
        height="13"
        rx="4.5"
        fill="none"
        stroke="#f3f5f2"
        strokeWidth="2.2"
      />
      <path d="M10 22.5h19.6a3.9 3.9 0 0 1 0 7.8H14.2a4.2 4.2 0 0 1-4.2-4.2Z" fill="#f3f5f2" />
      <path
        d="M6 14.8c-1.5 2.3-1.5 4.6 0 6.9"
        fill="none"
        stroke="#8ee394"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M3 12.5c-2 3.2-2 7.2 0 10.4"
        fill="none"
        stroke="#8ee394"
        strokeOpacity="0.55"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark className="h-8 w-8" />
      <span className="font-display text-[1.18rem] font-semibold tracking-[-0.02em] text-ink">
        Inhaler Coach
      </span>
    </span>
  );
}
