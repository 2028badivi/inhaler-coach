import { Chip } from "./Chip";

const CAMERA_CHECKS = ["Shake", "Mouthpiece at your lips", "A breath while you press", "Hold time"];

const STATS = [
  { value: "0.5 s", label: "Press window" },
  { value: "3 s", label: "Breath" },
  { value: "5 s", label: "Hold pass" },
  { value: "10 s", label: "Hold goal" },
];

const SANS = { fontFamily: "var(--font-sans)" } as const;
const DISPLAY = { fontFamily: "var(--font-display)" } as const;

function StageCamera() {
  return (
    <svg viewBox="0 0 460 460" className="h-auto w-full" aria-hidden="true" focusable="false">
      {/* Corner brackets */}
      <g fill="none" stroke="var(--accent)" strokeWidth="2">
        <path d="M64 120V80h40" />
        <path d="M356 80h40v40" />
        <path d="M396 340v40h-40" />
        <path d="M104 380H64v-40" />
      </g>
      {/* Head and shoulders */}
      <g fill="none" stroke="var(--line2)" strokeWidth="2">
        <circle cx="230" cy="190" r="46" />
        <path d="M150 330c0-44 36-78 80-78s80 34 80 78" />
      </g>
      {/* Scanning hairline */}
      <g stroke="var(--accent)" strokeWidth="1.5">
        <line x1="96" y1="238" x2="364" y2="238" opacity="0.8" />
        <line x1="96" y1="238" x2="96" y2="246" />
        <line x1="364" y1="238" x2="364" y2="246" />
      </g>
      <text x="86" y="114" fill="var(--mute)" style={SANS} fontSize="18">
        Camera checks
      </text>
      <text x="82" y="342" fill="var(--ink)" style={DISPLAY} fontSize="88">
        4
      </text>
      <text x="86" y="370" fill="var(--mute)" style={SANS} fontSize="16">
        checks
      </text>
    </svg>
  );
}

function StageTimer() {
  const radius = 118;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * 0.62;
  return (
    <svg viewBox="0 0 460 460" className="h-auto w-full" aria-hidden="true" focusable="false">
      <circle
        cx="230"
        cy="230"
        r={radius}
        fill="none"
        stroke="var(--line2)"
        strokeWidth="2"
        strokeDasharray="2 9"
      />
      <circle
        cx="230"
        cy="230"
        r={radius}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 230 230)"
      />
      {/* Pass tick at 12 o'clock */}
      <line x1="230" y1="98" x2="230" y2="112" stroke="var(--accent-strong)" strokeWidth="2.5" />
      {/* Breath arcs */}
      <g fill="none" stroke="var(--accent-strong)" strokeWidth="2" strokeLinecap="round">
        <path d="M274 218c22-14 42-14 60-2" />
        <path d="M276 232c18-4 34 0 46 10" />
        <path d="M272 246c13 4 24 10 31 20" />
      </g>
      <text x="230" y="244" textAnchor="middle" fill="var(--ink)" style={DISPLAY} fontSize="60">
        3.0
      </text>
      <text x="230" y="270" textAnchor="middle" fill="var(--mute)" style={SANS} fontSize="16">
        seconds
      </text>
      <text x="86" y="88" fill="var(--mute)" style={SANS} fontSize="18">
        Press &amp; breathe
      </text>
      <text x="86" y="396" fill="var(--mute)" style={SANS} fontSize="16">
        Press ±0.5 s · Breath ≥ 3 s
      </text>
    </svg>
  );
}

function StageVerdict() {
  return (
    <svg viewBox="0 0 460 460" className="h-auto w-full" aria-hidden="true" focusable="false">
      <rect
        x="70"
        y="128"
        width="320"
        height="204"
        rx="14"
        fill="var(--surface)"
        stroke="var(--line2)"
        strokeWidth="1.5"
      />
      <line x1="71" y1="142" x2="71" y2="318" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
      <rect
        x="98"
        y="150"
        width="94"
        height="34"
        rx="17"
        fill="var(--accent-soft)"
        stroke="var(--accent-line)"
        strokeWidth="1"
      />
      <path
        d="M111 167l5 5 10-11"
        fill="none"
        stroke="var(--accent-strong)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="136" y="173" fill="var(--accent-strong)" style={SANS} fontSize="18" fontWeight="500">
        Pass
      </text>
      <text x="98" y="222" fill="var(--ink)" style={SANS} fontSize="24" fontWeight="600">
        Press as the breath starts.
      </text>
      <text x="98" y="250" fill="var(--mute)" style={SANS} fontSize="18">
        One fix at a time.
      </text>
      <line x1="98" y1="270" x2="362" y2="270" stroke="var(--line)" strokeWidth="1" />
      <text x="98" y="298" fill="var(--mute)" style={SANS} fontSize="17">
        Breath ≥ 3 s · Press ±0.5 s
      </text>
      <text x="70" y="110" fill="var(--mute)" style={SANS} fontSize="18">
        One fix at a time
      </text>
    </svg>
  );
}

export function HomeStory() {
  return (
    <div className="home-story" aria-label="How a try works">
      <article className="grid gap-6 border-t border-line py-10 first:border-t-0 first:pt-2 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:items-center md:gap-12">
        <div className="mx-auto w-full max-w-[320px] rounded-lg border border-line bg-surface p-4 md:max-w-none">
          <StageCamera />
        </div>
        <div>
          <p className="text-[14px] font-medium text-mute">
            <span className="text-accent">Camera</span>
          </p>
          <h2 className="mt-2 text-[clamp(30px,3.4vw,40px)] leading-[1.05] tracking-[-0.02em] text-ink">
            Face the camera, <em className="display-em">not your lungs.</em>
          </h2>
          <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.6] text-body">
            It checks four things a camera can see.
          </p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="The camera checks">
            {CAMERA_CHECKS.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[13px] leading-[1.4] text-body"
              >
                <span aria-hidden="true" className="text-accent">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </article>

      <article className="grid gap-6 border-t border-line py-10 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:items-center md:gap-12">
        <div className="mx-auto w-full max-w-[320px] rounded-lg border border-line bg-surface p-4 md:max-w-none">
          <StageTimer />
        </div>
        <div>
          <p className="text-[14px] font-medium text-mute">
            <span className="text-accent">Timing</span>
          </p>
          <h2 className="mt-2 text-[clamp(30px,3.4vw,40px)] leading-[1.05] tracking-[-0.02em] text-ink">
            Press as you breathe in, <em className="display-em">then hold.</em>
          </h2>
          <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.6] text-body">
            The microphone times your press and breath.
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-4">
            {STATS.map((stat) => (
              <div key={stat.label} className="bg-surface px-4 py-3">
                <dt className="text-[13px] leading-[1.4] text-mute">{stat.label}</dt>
                <dd className="mt-1 text-[22px] font-medium leading-none tracking-[-0.01em] text-ink tabular-nums">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </article>

      <article className="grid gap-6 border-t border-line py-10 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:items-center md:gap-12">
        <div className="mx-auto w-full max-w-[320px] rounded-lg border border-line bg-surface p-4 md:max-w-none">
          <StageVerdict />
        </div>
        <div>
          <p className="text-[14px] font-medium text-mute">
            <span className="text-accent">Verdict</span>
          </p>
          <h2 className="mt-2 text-[clamp(30px,3.4vw,40px)] leading-[1.05] tracking-[-0.02em] text-ink">
            One fix <em className="display-em">at a time.</em>
          </h2>
          <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.6] text-body">
            See what passed, then pick one fix for the next try.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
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
