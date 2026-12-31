const RADIUS = 50;
const CIRC = 2 * Math.PI * RADIUS;

/**
 * A static progress ring with a large value in the middle. It only moves when
 * the parent gives it a new value, so no CSS animation runs.
 */
export function TimerRing({
  progress,
  value,
  label,
  ariaLabel,
  size = 128,
  tone = "good",
  silent = false,
  className = "",
}: {
  progress: number;
  value: string;
  label?: string;
  ariaLabel?: string;
  size?: number;
  tone?: "good" | "amber";
  /** Hide the ring from screen readers when a parent already names the value. */
  silent?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const stroke = tone === "good" ? "var(--color-brand)" : "var(--color-amber)";
  const spoken = ariaLabel ?? `${value}${label ? ` ${label}` : ""}`;
  return (
    <div
      role={silent ? undefined : "img"}
      aria-label={silent ? undefined : spoken}
      aria-hidden={silent ? true : undefined}
      className={`relative shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={RADIUS} fill="none" stroke="var(--color-line)" strokeWidth="8" />
        {clamped > 0 && (
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke={stroke}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - clamped)}
          />
        )}
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="whitespace-nowrap text-[1.7rem] font-semibold leading-none tracking-[-0.04em] tabular-nums text-ink">
          {value}
        </span>
        {label && (
          <span className="mt-1.5 text-[0.92rem] font-medium leading-none text-ink-soft">{label}</span>
        )}
      </span>
    </div>
  );
}
