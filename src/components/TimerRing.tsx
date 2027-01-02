import { COACH_CONFIG } from "../config/coach";

const RADIUS = 50;
const CIRC = 2 * Math.PI * RADIUS;
const PASS_PROGRESS = COACH_CONFIG.hold.passMs / COACH_CONFIG.hold.goalMs;

// The SVG is rotated -90deg, so 0 deg here sits at the top of the ring.
function tick(p: number): { x1: number; y1: number; x2: number; y2: number } {
  const angle = (Math.max(0, Math.min(1, p)) * 360 * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x1: 60 + cos * 45.5, y1: 60 + sin * 45.5, x2: 60 + cos * 54.5, y2: 60 + sin * 54.5 };
}

/**
 * A determinate progress ring. Track is --line; the fill is --accent (good) or
 * --warn (retry tone). It only moves when the parent gives it a new value, so
 * no CSS animation runs.
 */
export function TimerRing({
  progress,
  value,
  label,
  ariaLabel,
  size = 220,
  tone = "good",
  silent = false,
  className = "",
}: {
  progress: number;
  value: string;
  label?: string;
  ariaLabel?: string;
  size?: number;
  tone?: "good" | "warn";
  /** Hide the ring from screen readers when a parent already names the value. */
  silent?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const fill = tone === "good" ? "var(--accent)" : "var(--warn)";
  const spoken = ariaLabel ?? `${value}${label ? ` ${label}` : ""}`;
  const passTick = tick(PASS_PROGRESS);
  const goalTick = tick(1);
  const halo = clamped >= PASS_PROGRESS;
  return (
    <div
      role={silent ? undefined : "img"}
      aria-label={silent ? undefined : spoken}
      aria-hidden={silent ? true : undefined}
      className={`relative shrink-0 rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        boxShadow: halo ? "0 0 0 6px var(--accent-soft)" : undefined,
      }}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={RADIUS} fill="none" stroke="var(--line)" strokeWidth="10" />
        {clamped > 0 && (
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke={fill}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - clamped)}
          />
        )}
        <line
          x1={passTick.x1}
          y1={passTick.y1}
          x2={passTick.x2}
          y2={passTick.y2}
          stroke="var(--accent-strong)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1={goalTick.x1}
          y1={goalTick.y1}
          x2={goalTick.x2}
          y2={goalTick.y2}
          stroke="var(--mute)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="whitespace-nowrap font-display font-extrabold tracking-[-0.02em] text-ink [font-stretch:118%]"
          style={{ fontSize: Math.round(size * 0.26), lineHeight: 1, fontVariantNumeric: "tabular-nums" }}
        >
          {value}
        </span>
        {label && (
          <span className="mt-2 text-[13px] font-semibold leading-none text-mute">
            {label}
          </span>
        )}
      </span>
    </div>
  );
}
