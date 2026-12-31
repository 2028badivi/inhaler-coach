import type { StepId } from "../lib/types";
import { STEPS } from "../content/steps";
import { ILLUSTRATION_COLORS as C, ILLUSTRATION_FONT as FONT } from "./illustration";

function ShakeDemo() {
  return (
    <>
      <g
        stroke={C.green}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M98 60V37" />
        <path d="m90 45 8-8 8 8" />
      </g>
      <g
        stroke={C.green}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M202 46v23" />
        <path d="m194 61 8 8 8-8" />
      </g>

      {/* Hand behind the inhaler */}
      <path
        d="M119 98c7-11 48-14 62-5 10 7 11 31 2 45-8 12-48 14-61 4-9-8-10-33-3-44Z"
        fill={C.skin}
        stroke={C.ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M170 108c5 4 8 8 9 13"
        stroke={C.ink}
        strokeOpacity="0.35"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      {/* Inhaler body, mouthpiece, canister */}
      <rect x="139" y="83" width="22" height="50" rx="8" fill={C.green} stroke={C.ink} strokeWidth="2.5" />
      <rect x="136" y="128" width="28" height="14" rx="5" fill={C.greenDeep} stroke={C.ink} strokeWidth="2.5" />
      <rect x="143" y="55" width="14" height="32" rx="4" fill={C.canister} stroke={C.amber} strokeWidth="2.5" />
      <rect x="140" y="45" width="20" height="11" rx="3.5" fill={C.canisterTop} stroke={C.amber} strokeWidth="2.5" />
      {/* Thumb across the front */}
      <path
        d="M120 104c-5 9-7 17-6 25 1 5 7 6 10 2"
        fill={C.skin}
        stroke={C.ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </>
  );
}

function BreatheOutDemo() {
  return (
    <>
      {/* Simple head and lips */}
      <circle cx="68" cy="84" r="28" fill={C.skin} stroke={C.ink} strokeWidth="2.5" />
      <circle cx="80" cy="78" r="2.2" fill={C.ink} />
      <path
        d="M92 85c5 2 6 6 1 9"
        fill="none"
        stroke={C.ink}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M86 99c4-2 8-2 12 0" fill="none" stroke={C.ink} strokeWidth="2.5" strokeLinecap="round" />

      {/* Breath lines moving away from the inhaler */}
      <g fill="none" stroke={C.green} strokeWidth="3.2" strokeLinecap="round">
        <path d="M108 78c13-8 23 8 36 0s23 8 36 0" />
        <path d="M104 92h36c13 0 20 7 32 0" />
        <path d="M110 106c13-8 23 8 36 0s20 6 30 1" />
      </g>

      {/* Inhaler resting low and away */}
      <g>
        <rect x="218" y="96" width="46" height="40" rx="18" fill={C.skin} stroke={C.ink} strokeWidth="2.5" />
        <rect x="235" y="78" width="16" height="36" rx="6" fill={C.green} stroke={C.ink} strokeWidth="2.5" />
        <rect x="232" y="107" width="22" height="11" rx="4.5" fill={C.greenDeep} stroke={C.ink} strokeWidth="2.5" />
        <rect x="238" y="55" width="10" height="25" rx="3" fill={C.canister} stroke={C.amber} strokeWidth="2.5" />
        <rect x="235.5" y="47" width="15" height="9" rx="3" fill={C.canisterTop} stroke={C.amber} strokeWidth="2.5" />
        <path
          d="M219 108c-4 7-5 14-3 20 1 4 6 4 8 1"
          fill={C.skin}
          stroke={C.ink}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </g>
    </>
  );
}

function PositionDemo() {
  return (
    <>
      {/* Head */}
      <circle cx="150" cy="56" r="27" fill={C.skin} stroke={C.ink} strokeWidth="2.5" />
      <circle cx="141" cy="50" r="2.2" fill={C.ink} />
      <circle cx="159" cy="50" r="2.2" fill={C.ink} />
      <path d="M141 78h18" stroke={C.ink} strokeWidth="2.5" strokeLinecap="round" />

      {/* Mouth target ring */}
      <circle
        cx="150"
        cy="78"
        r="13"
        fill="none"
        stroke={C.amber}
        strokeWidth="2.5"
        strokeDasharray="4 5"
        strokeLinecap="round"
      />

      {/* Hand and inhaler at the lips */}
      <g>
        <rect
          x="127"
          y="40"
          width="46"
          height="46"
          rx="19"
          fill={C.skin}
          stroke={C.ink}
          strokeWidth="2.5"
        />
        <rect x="142" y="34" width="16" height="40" rx="6" fill={C.green} stroke={C.ink} strokeWidth="2.5" />
        <rect x="136" y="69" width="28" height="14" rx="5" fill={C.greenDeep} stroke={C.ink} strokeWidth="2.5" />
        <rect x="146" y="13" width="8" height="23" rx="3" fill={C.canister} stroke={C.amber} strokeWidth="2.5" />
        <rect x="143" y="6" width="14" height="9" rx="3" fill={C.canisterTop} stroke={C.amber} strokeWidth="2.5" />
        <path
          d="M131 53c-5 9-4 18 3 25"
          fill={C.skin}
          stroke={C.ink}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </>
  );
}

function PressBreatheDemo({ compact = false }: { compact?: boolean }) {
  return (
    <>
      {/* Device on the left */}
      <g>
        <path
          d="M57 12v12m-4-4 4 4 4-4"
          fill="none"
          stroke={C.amber}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="46" y="76" width="22" height="40" rx="8" fill={C.green} stroke={C.ink} strokeWidth="2.5" />
        <rect x="43" y="108" width="28" height="12" rx="5" fill={C.greenDeep} stroke={C.ink} strokeWidth="2.5" />
        <rect x="51" y="43" width="12" height="34" rx="4" fill={C.canister} stroke={C.amber} strokeWidth="2.5" />
        <rect x="48" y="34" width="18" height="10" rx="3" fill={C.canisterTop} stroke={C.amber} strokeWidth="2.5" />
      </g>

      {!compact && (
        <>
          <text x="57" y="140" textAnchor="middle" fontFamily={FONT} fontSize="14" fontWeight="500" fill={C.amber}>
            Press
          </text>
          <text x="276" y="54" textAnchor="end" fontFamily={FONT} fontSize="14" fontWeight="500" fill={C.green}>
            Breathe in for 3 s
          </text>

          {/* ±0.5 s sync window */}
          <text x="130" y="76" textAnchor="middle" fontFamily={FONT} fontSize="14" fill={C.amber}>
            ±0.5 s
          </text>
        </>
      )}
      <rect x="108" y="84" width="44" height="26" rx="7" fill={C.amberSoft} stroke={C.amber} strokeOpacity="0.55" strokeWidth="1.5" />

      {/* Breath track and bar */}
      <rect x="130" y="90" width="126" height="14" rx="7" fill={C.mint} />
      <rect x="130" y="90" width="126" height="14" rx="7" fill={C.green} />

      {/* Press tick */}
      <line x1="133" y1="86" x2="133" y2="114" stroke={C.amber} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="133" cy="85" r="4" fill={C.amber} />

      {/* Axis */}
      <line x1="100" y1="118" x2="276" y2="118" stroke={C.lineStrong} strokeWidth="2" strokeLinecap="round" />
      {[130, 172, 214, 256].map((x) => (
        <line key={x} x1={x} y1="118" x2={x} y2="123" stroke={C.lineStrong} strokeWidth="2" strokeLinecap="round" />
      ))}
      {!compact && (
        <>
          <text x="130" y="140" textAnchor="middle" fontFamily={FONT} fontSize="14" fill={C.soft}>
            0 s
          </text>
          <text x="256" y="140" textAnchor="middle" fontFamily={FONT} fontSize="14" fill={C.soft}>
            3 s
          </text>
        </>
      )}
    </>
  );
}

function HoldDemo({ compact = false }: { compact?: boolean }) {
  return (
    <>
      <circle cx="150" cy="70" r="42" fill="none" stroke={C.line} strokeWidth="10" />
      <circle
        cx="150"
        cy="70"
        r="42"
        fill="none"
        stroke={C.green}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray="164 263.9"
        transform="rotate(-90 150 70)"
      />
      {!compact && (
        <>
          <text
            x="150"
            y="76"
            textAnchor="middle"
            fontFamily={FONT}
            fontSize="30"
            fontWeight="600"
            letterSpacing="-0.04em"
            fill={C.ink}
          >
            10 s
          </text>
          <text x="150" y="94" textAnchor="middle" fontFamily={FONT} fontSize="14" fill={C.soft}>
            Goal
          </text>
        </>
      )}
    </>
  );
}

function AfterCareDemo() {
  return (
    <>
      {/* Glass */}
      <path
        d="M114 48h72l-10 70q-26 8-52 0Z"
        fill={C.paper}
        stroke={C.ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Water */}
      <path d="M119 78q15-6 31 0t31 0l-7 38q-24 6-48 0Z" fill={C.water} />
      <path
        d="M123 79q12-5 27 0t27 0"
        fill="none"
        stroke={C.green}
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Glass edges and highlight */}
      <path
        d="M114 48h72l-10 70q-26 8-52 0Z"
        fill="none"
        stroke={C.ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M124 60v18" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />

      {/* Small bubbles in the water */}
      <circle cx="136" cy="94" r="2.6" fill="#ffffff" fillOpacity="0.7" />
      <circle cx="163" cy="100" r="2.1" fill="#ffffff" fillOpacity="0.65" />
      <circle cx="155" cy="88" r="1.6" fill="#ffffff" fillOpacity="0.6" />

      {/* Done mark */}
      <g>
        <circle cx="214" cy="96" r="16" fill={C.goodSoft} stroke={C.good} strokeWidth="2" />
        <path
          d="m206.5 96 5 5 9.5-10"
          fill="none"
          stroke={C.good}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </>
  );
}

export function StepDemo({
  stepId,
  className = "",
  compact = false,
}: {
  stepId: StepId;
  className?: string;
  /** Hide small in-drawing labels for thumbnails. */
  compact?: boolean;
}) {
  const content = STEPS[stepId];
  return (
    <svg
      viewBox="0 0 300 150"
      role="img"
      aria-label={content.demoLabel}
      className={className}
      preserveAspectRatio="xMidYMid meet"
    >
      {stepId === 0 && <ShakeDemo />}
      {stepId === 1 && <BreatheOutDemo />}
      {stepId === 2 && <PositionDemo />}
      {stepId === 3 && <PressBreatheDemo compact={compact} />}
      {stepId === 4 && <HoldDemo compact={compact} />}
      {stepId === 5 && <AfterCareDemo />}
    </svg>
  );
}
