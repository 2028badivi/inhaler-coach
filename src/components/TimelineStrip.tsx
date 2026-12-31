import { COACH_CONFIG } from "../config/coach";
import { formatSyncDelta, seconds } from "../lib/rules/engine";

export interface TimelineProps {
  pressAt?: number;
  breathStartAt?: number;
  breathEndAt?: number;
  syncDeltaMs?: number;
  className?: string;
}

/**
 * One shared strip for the press tick and the breath bar. The shaded band is
 * the ±0.5 s window for the press relative to the start of the breath.
 */
export function TimelineStrip({
  pressAt,
  breathStartAt,
  breathEndAt,
  syncDeltaMs,
  className = "",
}: TimelineProps) {
  if (breathStartAt === undefined || breathEndAt === undefined) return null;
  const tolerance = COACH_CONFIG.press.syncToleranceMs;
  const rangeStart = breathStartAt - tolerance - 400;
  const rangeEnd = Math.max(breathEndAt, breathStartAt + 3000) + 500;
  const span = Math.max(1, rangeEnd - rangeStart);
  const pct = (value: number) => `${Math.min(100, Math.max(0, ((value - rangeStart) / span) * 100))}%`;
  const widthPct = (from: number, to: number) =>
    `${Math.max(0, Math.min(100, ((to - from) / span) * 100))}%`;

  const bandLeft = pct(breathStartAt - tolerance);
  const bandWidth = widthPct(breathStartAt - tolerance, breathStartAt + tolerance);
  const breathLeft = pct(breathStartAt);
  const breathWidth = widthPct(breathStartAt, breathEndAt);
  const durationMs = breathEndAt - breathStartAt;

  const delta = syncDeltaMs ?? (pressAt !== undefined ? pressAt - breathStartAt : undefined);
  const summary =
    pressAt !== undefined && delta !== undefined
      ? `Press came ${formatSyncDelta(delta)} the breath started. Breath lasted ${seconds(durationMs)}.`
      : `No press tick was seen. Breath lasted ${seconds(durationMs)}.`;

  return (
    <figure
      className={`rounded-[16px] border border-line p-4 ${className}`}
      role="img"
      aria-label={`Press and breath timing. ${summary}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <figcaption className="text-[1rem] font-medium text-ink-soft">Press and breath timing</figcaption>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.95rem] font-medium text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-[3px] rounded-full bg-amber" />
            Press
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-5 rounded-full bg-brand" />
            Breath
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-4 rounded-[8px] border border-amber/40 bg-amber-soft" />
            ±0.5 s window
          </span>
        </div>
      </div>

      <div className="relative mt-7 h-[64px]" aria-hidden="true">
        {/* Sync window */}
        <div
          className="absolute bottom-4 top-0 rounded-[12px] border border-amber/40 bg-amber-soft/70"
          style={{ left: bandLeft, width: bandWidth }}
        />
        <span
          className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-[0.9rem] font-medium text-amber"
          style={{ left: pct(breathStartAt) }}
        >
          ±0.5 s
        </span>

        {/* Baseline */}
        <div className="absolute bottom-4 left-0 right-0 h-[2px] rounded-full bg-line-strong" />

        {/* Breath bar */}
        <div
          className="absolute top-[27px] h-[19px] min-w-[4px] rounded-full bg-brand"
          style={{ left: breathLeft, width: breathWidth }}
        >
          {parseFloat(breathWidth) > 22 && (
            <span className="absolute inset-0 flex items-center justify-center text-[0.9rem] font-semibold leading-none text-accent-ink">
              {seconds(durationMs)}
            </span>
          )}
        </div>
        {parseFloat(breathWidth) <= 22 && (
          <span
            className="absolute top-[16px] whitespace-nowrap text-[0.9rem] font-medium text-brand"
            style={{ left: breathLeft }}
          >
            {seconds(durationMs)}
          </span>
        )}

        {/* Press tick */}
        {pressAt !== undefined && (
          <div
            className="absolute bottom-4 top-0 w-[3px] -translate-x-1/2 rounded-full bg-amber"
            style={{ left: pct(pressAt) }}
          >
            <span className="absolute -left-[4.5px] -top-[1px] h-[10px] w-[10px] rounded-full border-2 border-paper bg-amber" />
          </div>
        )}
      </div>

      <p className="mt-2 text-[1.05rem] leading-snug text-ink" aria-hidden="true">
        {summary}
      </p>
    </figure>
  );
}
