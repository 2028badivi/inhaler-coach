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
        stroke="var(--teal)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 160 160)"
      />
      <line x1="160" y1="40" x2="160" y2="54" stroke="var(--teal-bright)" strokeWidth="2.5" />
      {/* Inhaler glyph */}
      <rect x="148" y="88" width="24" height="58" rx="5" fill="var(--box)" stroke="var(--line2)" strokeWidth="2" />
      <rect x="148" y="116" width="24" height="7" fill="var(--red)" />
      <rect x="144" y="142" width="32" height="12" rx="4" fill="var(--box)" stroke="var(--line2)" strokeWidth="2" />
      <rect x="140" y="152" width="40" height="82" rx="12" fill="#1f8578" stroke="var(--teal)" strokeWidth="2" />
      <rect x="147" y="162" width="8" height="46" rx="4" fill="rgba(46,211,194,0.4)" />
      <rect x="170" y="206" width="40" height="22" rx="6" fill="#0a1212" stroke="var(--teal)" strokeWidth="2" />
      <rect x="144" y="228" width="32" height="8" rx="4" fill="var(--box)" stroke="var(--line2)" strokeWidth="2" />
    </svg>
  );
}

export function HomeCta({ onStart }: { onStart: () => void }) {
  return (
    <section className="home-cta border-t border-line bg-bg-2" aria-labelledby="home-cta-title">
      <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-5 py-16 sm:px-8 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)] lg:items-center lg:gap-16 lg:py-28">
        <div>
          <p className="mono-label flex items-center gap-2.5">
            <span className="text-teal">→</span>
            <span className="text-mute">Start</span>
          </p>
          <h2
            id="home-cta-title"
            className="mt-5 text-[clamp(44px,8vw,110px)] font-medium leading-[0.98] tracking-[-0.04em] text-ink"
          >
            Start with{" "}
            <em className="display-em">one breath.</em>
          </h2>
          <p className="mt-6 max-w-[52ch] text-[18px] leading-[1.55] text-body">
            Sit beside your child. Take one try together.
          </p>
          <p className="mt-2 max-w-[52ch] text-[18px] leading-[1.55] text-body">
            About 2 minutes. Placebo or empty inhaler. Guided mode. No camera.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" onClick={onStart} className="min-h-[56px] w-full px-6 text-[16px] sm:w-auto">
              Start practice
            </Button>
            <a
              href="#what-it-checks"
              className="btn btn-secondary btn-lg min-h-[56px] w-full px-6 text-[16px] sm:w-auto"
            >
              See how the checks work
            </a>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[280px] lg:max-w-none">
          <ClosingRing />
        </div>
        <p className="font-mono text-[12px] leading-[1.5] tracking-[0.04em] text-mute lg:col-span-2">
          No account. No uploads. Video stays in your browser.
        </p>
      </div>
    </section>
  );
}
