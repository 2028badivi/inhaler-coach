import { Button } from "./Button";

function ClosingRing() {
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * 0.62;
  return (
    <svg viewBox="0 0 320 320" aria-hidden="true" focusable="false" className="h-auto w-full">
      <circle
        cx="160"
        cy="160"
        r={radius}
        fill="none"
        stroke="var(--line2)"
        strokeWidth="2"
        strokeDasharray="2 9"
      />
      <circle
        cx="160"
        cy="160"
        r={radius}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 160 160)"
      />
      <line x1="160" y1="40" x2="160" y2="54" stroke="var(--accent-strong)" strokeWidth="2.5" />
      {/* Inhaler glyph */}
      <rect
        x="148"
        y="88"
        width="24"
        height="58"
        rx="5"
        fill="var(--surface-2)"
        stroke="var(--line2)"
        strokeWidth="2"
      />
      <rect x="148" y="116" width="24" height="7" fill="var(--accent)" />
      <rect
        x="144"
        y="142"
        width="32"
        height="12"
        rx="4"
        fill="var(--surface-2)"
        stroke="var(--line2)"
        strokeWidth="2"
      />
      <rect
        x="140"
        y="152"
        width="40"
        height="82"
        rx="12"
        fill="var(--teal-deep)"
        stroke="var(--accent)"
        strokeWidth="2"
      />
      <rect x="147" y="162" width="8" height="46" rx="4" fill="var(--accent-soft)" />
      <rect
        x="170"
        y="206"
        width="40"
        height="22"
        rx="6"
        fill="var(--bg)"
        stroke="var(--accent)"
        strokeWidth="2"
      />
      <rect
        x="144"
        y="228"
        width="32"
        height="8"
        rx="4"
        fill="var(--surface-2)"
        stroke="var(--line2)"
        strokeWidth="2"
      />
    </svg>
  );
}

export function HomeCta({ onStart }: { onStart: () => void }) {
  return (
    <section className="home-cta border-t border-line bg-bg-2" aria-labelledby="home-cta-title">
      <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-5 py-16 sm:px-8 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)] lg:items-center lg:gap-16 lg:py-24">
        <div>
          <h2
            id="home-cta-title"
            className="text-[clamp(46px,7.6vw,104px)] leading-[0.97] tracking-[-0.025em] text-ink"
          >
            Start with <em className="display-em">one breath.</em>
          </h2>
          <p className="mt-6 max-w-[44ch] text-[18px] leading-[1.6] text-body">
            Sit beside your child. Take one try together.
          </p>
          <div className="mt-8">
            <Button size="lg" onClick={onStart} className="w-full sm:w-auto">
              Start practice
            </Button>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[220px] lg:max-w-none">
          <ClosingRing />
        </div>
      </div>
    </section>
  );
}
