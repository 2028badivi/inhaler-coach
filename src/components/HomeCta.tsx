import { Button } from "./Button";

function ClosingRing() {
  const radius = 118;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * 0.62;
  return (
    <svg viewBox="0 0 320 320" aria-hidden="true" focusable="false" className="h-auto w-full">
      <circle
        cx="160"
        cy="160"
        r={radius}
        fill="none"
        stroke="rgb(255 255 255 / 0.24)"
        strokeWidth="12"
      />
      <circle
        cx="160"
        cy="160"
        r={radius}
        fill="none"
        stroke="var(--accent-strong)"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 160 160)"
      />
      <circle cx="160" cy="42" r="8" fill="var(--ink)" />
      {/* Inhaler */}
      <g transform="translate(-9 0)">
      <rect
        x="146"
        y="88"
        width="28"
        height="64"
        rx="6"
        fill="var(--arena-2)"
        stroke="var(--ink)"
        strokeWidth="3"
      />
      <rect x="146" y="114" width="28" height="9" fill="var(--accent)" />
      <rect x="143" y="74" width="34" height="18" rx="6" fill="var(--accent)" />
      <rect x="144" y="152" width="32" height="10" rx="4" fill="var(--ink)" />
      <rect x="138" y="162" width="44" height="74" rx="14" fill="var(--ink)" />
      <rect x="147" y="172" width="9" height="44" rx="4.5" fill="var(--accent)" />
      <rect x="178" y="210" width="40" height="22" rx="7" fill="var(--accent)" />
      <rect x="142" y="226" width="32" height="9" rx="4.5" fill="var(--accent-strong)" />
      </g>
    </svg>
  );
}

export function HomeCta({ onStart }: { onStart: () => void }) {
  return (
    <section className="home-cta bg-arena text-ink" aria-labelledby="home-cta-title">
      <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-5 py-16 sm:px-8 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)] lg:items-center lg:gap-16 lg:py-24">
        <div>
          <h2
            id="home-cta-title"
            className="max-w-[14ch] text-[clamp(44px,7vw,96px)] leading-[0.98] tracking-[-0.025em] text-ink"
          >
            Start with <em className="display-em">one breath.</em>
          </h2>
          <p className="mt-5 max-w-[40ch] text-[19px] leading-[1.45] text-body">
            Sit beside your child. Take one try together.
          </p>
          <div className="mt-7">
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
