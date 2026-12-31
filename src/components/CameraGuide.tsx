import { ILLUSTRATION_COLORS as C } from "./illustration";

/**
 * Static framing guide for the setup screen: where the face, shoulders, and
 * inhaler should sit in the camera view.
 */
export function CameraGuide({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 300 180"
      role="img"
      aria-label="Framing guide: face and shoulders in view, inhaler held in one hand beside the face."
      className={className}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* Viewfinder */}
      <rect x="14" y="12" width="272" height="156" rx="20" fill={C.paper} stroke={C.line} strokeWidth="2" />

      {/* Corner marks */}
      <g fill="none" stroke={C.green} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M40 34v-8a4 4 0 0 1 4-4h8" />
        <path d="M260 34v-8a4 4 0 0 0-4-4h-8" />
        <path d="M40 146v8a4 4 0 0 0 4 4h8" />
        <path d="M260 146v8a4 4 0 0 1-4 4h-8" />
      </g>

      {/* Person: shoulders and head */}
      <path
        d="M92 156c7-30 29-46 58-46s51 16 58 46Z"
        fill={C.shirt}
        stroke={C.ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="150" cy="80" r="28" fill={C.skin} stroke={C.ink} strokeWidth="2.5" />
      <circle cx="140" cy="76" r="2.2" fill={C.ink} />
      <circle cx="160" cy="76" r="2.2" fill={C.ink} />
      <path d="M143 91c4 3 10 3 14 0" fill="none" stroke={C.ink} strokeWidth="2.5" strokeLinecap="round" />

      {/* Inhaler target area */}
      <rect
        x="214"
        y="52"
        width="58"
        height="88"
        rx="16"
        fill="none"
        stroke={C.green}
        strokeWidth="2"
        strokeDasharray="5 6"
        strokeLinecap="round"
      />
      {/* Hand and inhaler, upright */}
      <g>
        <rect x="225" y="98" width="38" height="34" rx="15" fill={C.skin} stroke={C.ink} strokeWidth="2.5" />
        <rect x="238" y="87" width="12" height="30" rx="4" fill={C.green} stroke={C.ink} strokeWidth="2.5" />
        <rect x="234" y="110" width="20" height="10" rx="4" fill={C.greenDeep} stroke={C.ink} strokeWidth="2.5" />
        <rect x="241" y="68" width="8" height="21" rx="2.5" fill={C.canister} stroke={C.amber} strokeWidth="2.5" />
        <rect x="238.5" y="61" width="12" height="8" rx="2.5" fill={C.canisterTop} stroke={C.amber} strokeWidth="2.5" />
      </g>
    </svg>
  );
}
