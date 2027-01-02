import { Button } from "./Button";
import { EyeIcon } from "./glyphs";
import { RevealHeading } from "./RevealHeading";

function CourtIllustration() {
  return (
    <svg viewBox="0 0 520 360" className="block h-auto w-full" aria-hidden="true" focusable="false">
      {/* Court floor */}
      <g fill="none" stroke="var(--ink)" strokeLinecap="round">
        <path d="M36 296h448" strokeWidth="4" />
        <path d="M36 296v30M260 296v30M484 296v30" strokeWidth="3" opacity=".65" />
        <path d="M112 326h296" strokeWidth="2" opacity=".35" />
      </g>

      {/* Quiet rings */}
      <circle cx="260" cy="142" r="126" fill="none" stroke="var(--ink)" strokeOpacity=".22" strokeWidth="2" />
      <circle
        cx="260"
        cy="142"
        r="96"
        fill="none"
        stroke="var(--ink)"
        strokeOpacity=".42"
        strokeWidth="2"
        strokeDasharray="3 11"
      />

      {/* Breath arcs */}
      <g fill="none" stroke="var(--accent-strong)" strokeWidth="4" strokeLinecap="round">
        <path d="M352 196c20-12 38-12 54-3" />
        <path d="M356 214c18-4 34 0 48 10" />
        <path d="M354 232c14 4 26 10 34 20" />
      </g>

      {/* Inhaler */}
      <g>
        <rect
          x="238"
          y="62"
          width="44"
          height="92"
          rx="9"
          fill="var(--surface-2)"
          stroke="var(--ink)"
          strokeWidth="3"
        />
        <rect x="238" y="98" width="44" height="13" fill="var(--accent)" />
        <rect x="234" y="42" width="52" height="24" rx="9" fill="var(--accent)" />
        <rect x="232" y="154" width="56" height="16" rx="6" fill="var(--ink)" />
        <rect x="224" y="170" width="72" height="114" rx="20" fill="var(--ink)" />
        <rect x="238" y="186" width="14" height="70" rx="7" fill="var(--accent)" />
        <rect x="286" y="248" width="70" height="34" rx="11" fill="var(--accent)" />
        <rect x="298" y="258" width="46" height="5" rx="2.5" fill="var(--accent-ink)" opacity=".35" />
        <rect x="230" y="276" width="60" height="14" rx="7" fill="var(--accent-strong)" />
      </g>

      {/* Check ball */}
      <g>
        <circle cx="62" cy="60" r="26" fill="var(--accent)" />
        <path
          d="M50 60l8 8 16-18"
          fill="none"
          stroke="var(--accent-ink)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function HomeHero({ onStart }: { onStart: () => void }) {
  return (
    <section
      aria-label="Inhaler Coach"
      className="mx-auto w-full max-w-[1200px] px-5 pb-12 pt-4 sm:px-8 md:px-10 lg:pb-20 lg:pt-8"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <div>
          <RevealHeading
            as="h1"
            accent="Get the step right."
            className="text-balance text-[clamp(42px,5.4vw,72px)] leading-[1.0] tracking-[-0.025em] text-ink"
          >
            {"Learn it together.\nGet the step right."}
          </RevealHeading>

          <p className="mt-5 max-w-[40ch] text-[19px] leading-[1.45] text-body">
            A practice coach for one inhaler try. Your child does the steps, and you get{" "}
            <em className="display-em">one clear fix</em> for the next try.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" onClick={onStart} className="w-full sm:w-auto">
              Start practice
            </Button>
            <a href="#how-it-works" className="btn btn-secondary btn-lg w-full sm:w-auto">
              See how it works
            </a>
          </div>

          <div className="mt-6 space-y-1.5 text-[15px] leading-[1.5] text-body">
            <p>About 2 minutes · Placebo or empty inhaler</p>
            <p className="flex items-start gap-2">
              <EyeIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-strong" />
              Video stays in your browser. No account.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-[18px] bg-band shadow-[0_0_0_4px_var(--ink)]">
          <CourtIllustration />
        </div>
      </div>
    </section>
  );
}
