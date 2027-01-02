import { Button } from "./Button";
import { EyeIcon } from "./glyphs";
import { RevealHeading } from "./RevealHeading";

function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 400 340"
      className="mx-auto h-auto w-full max-w-[340px]"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="200" cy="170" r="136" fill="none" stroke="var(--line)" strokeWidth="1.5" />
      <circle
        cx="200"
        cy="170"
        r="106"
        fill="none"
        stroke="var(--accent-line)"
        strokeWidth="1.5"
        strokeDasharray="3 10"
      />

      {/* Quiet floor line */}
      <g stroke="var(--line)" strokeWidth="1">
        <line x1="112" y1="298" x2="288" y2="298" />
        <line x1="112" y1="298" x2="112" y2="304" />
        <line x1="200" y1="298" x2="200" y2="304" />
        <line x1="288" y1="298" x2="288" y2="304" />
      </g>

      {/* Breath arcs */}
      <g fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" opacity="0.85">
        <path d="M276 236c16-9 29-9 40-2" />
        <path d="M278 248c14-3 25 0 34 8" />
        <path d="M276 260c11 3 20 8 25 15" />
      </g>

      {/* Canister */}
      <rect
        x="180"
        y="70"
        width="40"
        height="88"
        rx="8"
        fill="var(--surface-2)"
        stroke="var(--line2)"
        strokeWidth="2"
      />
      <rect x="180" y="112" width="40" height="10" fill="var(--accent)" />

      {/* Collar */}
      <rect
        x="176"
        y="150"
        width="48"
        height="16"
        rx="6"
        fill="var(--surface-2)"
        stroke="var(--line2)"
        strokeWidth="2"
      />

      {/* Actuator body */}
      <rect
        x="172"
        y="164"
        width="56"
        height="112"
        rx="16"
        fill="var(--teal-deep)"
        stroke="var(--accent)"
        strokeWidth="2"
      />
      <rect x="182" y="178" width="12" height="64" rx="6" fill="var(--accent-soft)" />

      {/* Mouthpiece */}
      <rect
        x="216"
        y="246"
        width="60"
        height="28"
        rx="9"
        fill="var(--bg)"
        stroke="var(--accent)"
        strokeWidth="2"
      />

      {/* Base */}
      <rect
        x="176"
        y="276"
        width="48"
        height="10"
        rx="5"
        fill="var(--surface-2)"
        stroke="var(--line2)"
        strokeWidth="2"
      />

      {/* Check badge */}
      <circle cx="200" cy="52" r="12" fill="var(--surface)" stroke="var(--accent-strong)" strokeWidth="2" />
      <path
        d="M195 52l3.5 3.5 6.5-7"
        fill="none"
        stroke="var(--accent-strong)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HomeHero({ onStart }: { onStart: () => void }) {
  return (
    <section
      aria-label="Inhaler Coach"
      className="mx-auto w-full max-w-[1200px] px-5 pb-8 pt-10 sm:px-8 md:px-10 lg:pb-16 lg:pt-16"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
        <div>
          <p className="inline-flex items-center gap-2 text-[14px] font-medium text-mute">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
            For parents and children
          </p>

          <RevealHeading
            as="h1"
            accent="Get the step right."
            className="mt-5 text-balance text-[clamp(46px,6.6vw,80px)] leading-[0.98] tracking-[-0.025em] text-ink"
          >
            {"Learn it together.\nGet the step right."}
          </RevealHeading>

          <p className="mt-6 max-w-[44ch] text-[18px] leading-[1.6] text-body">
            A practice coach for one inhaler try. Your child does the steps, and you get{" "}
            <em className="display-em">one clear fix</em> for the next try.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" onClick={onStart} className="w-full sm:w-auto">
              Start practice
            </Button>
            <a href="#how-it-works" className="btn btn-secondary btn-lg w-full sm:w-auto">
              See how it works
            </a>
          </div>

          <div className="mt-7 space-y-1.5 text-[14px] leading-[1.5] text-mute">
            <p>About 2 minutes · Placebo or empty inhaler</p>
            <p className="flex items-start gap-2">
              <EyeIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              Video stays in your browser. No account.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5 sm:p-7">
          <HeroIllustration />
        </div>
      </div>
    </section>
  );
}
