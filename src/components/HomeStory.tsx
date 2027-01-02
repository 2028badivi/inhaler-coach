import { Chip } from "./Chip";

const CAMERA_CHECKS = ["Shake", "Mouthpiece at your lips", "A breath while you press", "Hold time"];

const STATS = [
  { value: "0.5 s", label: "Press window" },
  { value: "3 s", label: "Breath" },
  { value: "5 s", label: "Hold pass" },
  { value: "10 s", label: "Hold goal" },
];

const SVG_TEXT = { fontFamily: "var(--font-sans)" } as const;
const SVG_WIDE = { fontFamily: "var(--font-display)", fontStretch: "118%" } as const;

function StageCamera() {
  return (
    <svg viewBox="0 0 200 200" className="h-auto w-full" aria-hidden="true" focusable="false">
      {/* Corner brackets */}
      <g fill="none" stroke="var(--accent-strong)" strokeWidth="7" strokeLinecap="round">
        <path d="M18 48V18h30" />
        <path d="M152 18h30v30" />
        <path d="M182 152v30h-30" />
        <path d="M48 182H18v-30" />
      </g>
      {/* Head and shoulders */}
      <path d="M96 70c0-22 8-36 24-36s24 14 24 36c-6-8-14-12-24-12s-18 4-24 12Z" fill="var(--accent-ink)" />
      <circle cx="120" cy="92" r="30" fill="var(--skin)" />
      <path d="M70 174c0-28 22-50 50-50s50 22 50 50" fill="var(--ink)" />
      <path d="M100 126c6 8 14 12 20 12s14-4 20-12" fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" />
      {/* Scan line */}
      <path d="M42 106h156" stroke="var(--accent-strong)" strokeWidth="4" strokeLinecap="round" strokeDasharray="12 10" />
    </svg>
  );
}

function StageTimer() {
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * 0.62;
  return (
    <svg viewBox="0 0 200 200" className="h-auto w-full" aria-hidden="true" focusable="false">
      <circle cx="100" cy="104" r={radius} fill="none" stroke="rgb(255 255 255 / 0.28)" strokeWidth="14" />
      <circle
        cx="100"
        cy="104"
        r={radius}
        fill="none"
        stroke="var(--accent-strong)"
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 100 104)"
      />
      <circle cx="100" cy="40" r="7" fill="var(--ink)" />
      <text x="100" y="110" textAnchor="middle" fill="var(--ink)" fontSize="40" fontWeight="800" style={SVG_WIDE}>
        3.0
      </text>
      <text x="100" y="132" textAnchor="middle" fill="#dbe6ff" fontSize="15" fontWeight="600" style={SVG_TEXT}>
        seconds
      </text>
    </svg>
  );
}

function StageVerdict() {
  return (
    <svg viewBox="0 0 200 200" className="h-auto w-full" aria-hidden="true" focusable="false">
      {/* Verdict card */}
      <rect x="22" y="46" width="156" height="108" rx="16" fill="var(--ink)" />
      <circle cx="66" cy="84" r="19" fill="var(--accent)" />
      <path
        d="M57 84l6.5 6.5L76 76"
        fill="none"
        stroke="var(--accent-ink)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="96" y="70" width="58" height="10" rx="5" fill="var(--accent-ink)" />
      <rect x="96" y="88" width="38" height="8" rx="4" fill="var(--accent-ink)" opacity=".35" />
      <rect x="44" y="120" width="110" height="8" rx="4" fill="var(--accent-ink)" opacity=".22" />
      <rect x="44" y="136" width="76" height="8" rx="4" fill="var(--accent-ink)" opacity=".16" />
      {/* Fix marker */}
      <circle cx="164" cy="44" r="12" fill="var(--warn)" />
    </svg>
  );
}

export function HomeStory() {
  return (
    <div className="home-story" aria-label="How a try works">
      <p className="text-[14px] font-bold text-body">01 · How it works</p>
      <h2 className="mt-2 max-w-[22ch] text-[clamp(34px,4.2vw,52px)] leading-[1.02] tracking-[-0.02em] text-ink">
        What the app <em className="display-em">watches.</em>
      </h2>

      <article className="mt-8 grid grid-cols-[104px_minmax(0,1fr)] items-center gap-5 border-t border-line py-8 sm:mt-10 sm:grid-cols-[168px_minmax(0,1fr)] sm:gap-8 sm:py-10">
        <div className="rounded-[14px] bg-band p-2.5 sm:p-4">
          <StageCamera />
        </div>
        <div>
          <p className="text-[14px] font-bold text-accent">Camera</p>
          <h3 className="mt-1.5 text-[clamp(23px,2.6vw,34px)] font-extrabold leading-[1.05] tracking-[-0.02em] text-ink [font-stretch:118%]">
            Face the camera, <em className="display-em">not your lungs.</em>
          </h3>
          <p className="mt-3 max-w-[52ch] text-[17px] leading-[1.5] text-body">
            It checks four things a camera can see.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="The camera checks">
            {CAMERA_CHECKS.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-2 rounded-full border border-line-2 bg-surface-2 px-3.5 py-1.5 text-[13px] font-semibold leading-[1.3] text-ink"
              >
                <span aria-hidden="true" className="font-extrabold text-accent-strong">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </article>

      <article className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-5 border-t border-line py-8 sm:grid-cols-[168px_minmax(0,1fr)] sm:gap-8 sm:py-10">
        <div className="rounded-[14px] bg-band p-2.5 sm:p-4">
          <StageTimer />
        </div>
        <div>
          <p className="text-[14px] font-bold text-accent">Timing</p>
          <h3 className="mt-1.5 text-[clamp(23px,2.6vw,34px)] font-extrabold leading-[1.05] tracking-[-0.02em] text-ink [font-stretch:118%]">
            Press as you breathe in, <em className="display-em">then hold.</em>
          </h3>
          <p className="mt-3 max-w-[52ch] text-[17px] leading-[1.5] text-body">
            The microphone times your press and breath.
          </p>
          <dl className="mt-4 grid max-w-[460px] grid-cols-2 gap-2 sm:grid-cols-4">
            {STATS.map((stat) => (
              <div key={stat.label} className="rounded-[10px] bg-surface-2 px-3.5 py-3">
                <dt className="text-[12px] font-semibold leading-[1.3] text-mute">{stat.label}</dt>
                <dd className="mt-1 text-[24px] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-accent-strong [font-stretch:118%]">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </article>

      <article className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-5 border-t border-line py-8 sm:grid-cols-[168px_minmax(0,1fr)] sm:gap-8 sm:py-10">
        <div className="rounded-[14px] bg-band p-2.5 sm:p-4">
          <StageVerdict />
        </div>
        <div>
          <p className="text-[14px] font-bold text-accent">Verdict</p>
          <h3 className="mt-1.5 text-[clamp(23px,2.6vw,34px)] font-extrabold leading-[1.05] tracking-[-0.02em] text-ink [font-stretch:118%]">
            One fix <em className="display-em">at a time.</em>
          </h3>
          <p className="mt-3 max-w-[52ch] text-[17px] leading-[1.5] text-body">
            See what passed, then pick one fix for the next try.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Chip tone="accent">Pass</Chip>
            <Chip tone="warn">Retry</Chip>
            <Chip tone="neutral">Not checked</Chip>
            <Chip tone="neutral">You check this</Chip>
          </div>
        </div>
      </article>
    </div>
  );
}
