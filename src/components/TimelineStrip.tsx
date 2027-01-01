import { COACH_CONFIG } from "../config/coach";
import { formatSyncDelta, seconds } from "../lib/rules/engine";

export interface TimelineProps {
  pressAt?: number;
  breathStartAt?: number;
  breathEndAt?: number;
  syncDeltaMs?: number;
  pressNotChecked?: boolean;
  className?: string;
}

/**
 * Two-lane press/breath strip on one shared time axis, from -0.5 s to 4 s after
 * breath start. Breath band: 3 s to 4 s. Press window: ±0.5 s around breath start.
 */
export function TimelineStrip({
  pressAt,
  breathStartAt,
  breathEndAt,
  syncDeltaMs,
  pressNotChecked = false,
  className = "",
}: TimelineProps) {
  if (breathStartAt === undefined || breathEndAt === undefined) return null;
  const tolerance = COACH_CONFIG.press.syncToleranceMs;
  const minBreathMs = COACH_CONFIG.press.minBreathMs;
  const rangeStart = -tolerance;
  const rangeEnd = 4000;
  const span = rangeEnd - rangeStart;
  const pct = (ms: number) => Math.max(0, Math.min(100, ((ms - rangeStart) / span) * 100));

  const durationMs = breathEndAt - breathStartAt;
  const breathPassed = durationMs >= minBreathMs;
  const delta = syncDeltaMs ?? (pressAt !== undefined ? pressAt - breathStartAt : undefined);
  const summary =
    pressAt !== undefined && delta !== undefined
      ? `Press came ${formatSyncDelta(delta)} the breath started. Breath lasted ${seconds(durationMs)}.`
      : pressNotChecked
        ? `Press timing was not checked. Breath lasted ${seconds(durationMs)}.`
        : `No press tick was seen. Breath lasted ${seconds(durationMs)}.`;

  const pressMarkerPct = pressAt !== undefined ? pct(pressAt - breathStartAt) : null;

  return (
    <figure
      className={`rounded-[14px] border border-line bg-surface p-4 ${className}`}
      role="img"
      aria-label={`Press and breath timing. ${summary}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <figcaption className="font-mono text-[12px] uppercase leading-[1.4] tracking-[0.08em] text-mute">
          Press timing
        </figcaption>
        <span className="font-mono text-[12px] leading-[1.4] text-mute">Within 0.5 seconds</span>
      </div>

      <div className="mt-2 grid grid-cols-[52px_minmax(0,1fr)] items-center gap-x-2 gap-y-2" aria-hidden="true">
        <span className="font-mono text-[11px] uppercase leading-[1.4] tracking-[0.06em] text-mute">
          Breath
        </span>
        <div className="relative h-3 w-full rounded-[6px] border border-line2 bg-box">
          <div
            className={`absolute inset-y-0 rounded-[6px] ${
              breathPassed ? "bg-teal-bg" : "bg-amber-bg"
            }`}
            style={{ left: `${pct(minBreathMs)}%`, width: `${pct(4000) - pct(minBreathMs)}%` }}
          />
          <div
            className={`absolute inset-y-0 rounded-[6px] ${breathPassed ? "bg-teal" : "bg-amber"}`}
            style={{ left: `${pct(0)}%`, width: `${Math.max(0, pct(durationMs) - pct(0))}%` }}
          />
        </div>

        <span className="font-mono text-[11px] uppercase leading-[1.4] tracking-[0.06em] text-mute">
          Press
        </span>
        {pressNotChecked ? (
          <span className="font-mono text-[12px] leading-[1.4] text-mute">Not checked</span>
        ) : (
          <div className="relative h-3 w-full rounded-[6px] border border-line2 bg-box">
            <div
              className="absolute inset-y-0 rounded-[6px] border border-line2 bg-box"
              style={{ left: `${pct(-tolerance)}%`, width: `${pct(tolerance) - pct(-tolerance)}%` }}
            />
            {pressMarkerPct !== null && (
              <span
                className="absolute top-1/2 h-2.5 w-2 -translate-x-1/2 -translate-y-1/2 rounded-[2px] bg-teal-bright"
                style={{ left: `${pressMarkerPct}%` }}
              />
            )}
          </div>
        )}
      </div>

      <div className="relative mt-1 h-4 font-mono text-[11px] leading-[1.4] text-mute" aria-hidden="true">
        <span className="absolute left-0">-0.5 s</span>
        <span className="absolute" style={{ left: `${pct(0)}%`, transform: "translateX(-50%)" }}>
          0 s
        </span>
        <span className="absolute" style={{ left: `${pct(minBreathMs)}%`, transform: "translateX(-50%)" }}>
          3 s
        </span>
        <span className="absolute right-0">4 s</span>
      </div>

      <p className="mt-2 font-mono text-[12px] leading-[1.4] tabular-nums text-mute">{summary}</p>
    </figure>
  );
}
