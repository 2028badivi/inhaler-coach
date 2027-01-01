import { COACH_CONFIG } from "../config/coach";

/**
 * Presentational measurement strips. They are hidden from screen readers; the
 * same facts sit in the measured-numbers line of the verdict block. No value is
 * ever invented: when a value is unknown the right label says it.
 */

function Marker({ leftPct }: { leftPct: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute top-0 flex h-full -translate-x-1/2 flex-col items-center"
      style={{ left: `${leftPct}%` }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-teal-bright" />
      <span className="w-0.5 flex-1 bg-teal-bright" />
    </span>
  );
}

function HeadingRow({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="font-mono text-[11px] uppercase leading-[1.4] tracking-[0.08em] text-mute">
        {left}
      </span>
      <span className="font-mono text-[11px] leading-[1.4] tabular-nums text-ink">{right}</span>
    </div>
  );
}

function ScaleRow({ items }: { items: { at: number; label: string }[] }) {
  return (
    <div className="relative mt-1 h-4 font-mono text-[11px] leading-[1.4] text-mute">
      {items.map((item) => (
        <span
          key={item.label}
          className="absolute whitespace-nowrap"
          style={{
            left: `${item.at}%`,
            transform:
              item.at === 0 ? "translateX(0)" : item.at === 100 ? "translateX(-100%)" : "translateX(-50%)",
          }}
        >
          {item.label}
        </span>
      ))}
    </div>
  );
}

/** Step 0 Shake: count fill that grows with each counted direction change. */
export function ShakeStrip({ changes, waiting }: { changes: number; waiting: boolean }) {
  const counted = Math.max(0, Math.min(4, changes));
  const fillPct = (counted / 4) * 100;
  const passed = counted >= 4;
  return (
    <div aria-hidden="true">
      <HeadingRow
        left="Up-and-down changes"
        right={waiting ? "Waiting for the camera" : "4 in 5 seconds"}
      />
      <div className="relative mt-2 h-3 w-full overflow-hidden rounded-[6px] border border-line2 bg-box">
        <div className={`absolute inset-0 ${passed ? "bg-teal-bg" : "bg-amber-bg"}`} />
        <div
          className="absolute inset-y-0 left-0 bg-teal transition-[width] duration-[180ms] ease-out"
          style={{ width: `${waiting ? 0 : fillPct}%` }}
        />
        {[25, 50, 75, 100].map((at) => (
          <span
            key={at}
            className="absolute inset-y-0 w-px bg-line2"
            style={{ left: `calc(${at}% - 1px)` }}
          />
        ))}
      </div>
      <ScaleRow
        items={[
          { at: 0, label: "0" },
          { at: 100, label: "4 direction changes" },
        ]}
      />
    </div>
  );
}

/** Step 2 Position: time at the lips from 0 to 1.5 s, band from 0.5 s to 1.5 s. */
export function PositionStrip({ valueSec, waiting }: { valueSec: number; waiting: boolean }) {
  const max = 1.5;
  const bandStart = COACH_CONFIG.position.holdMs / 1000;
  const value = Math.max(0, Math.min(max, valueSec));
  const inBand = !waiting && value >= bandStart;
  const markerPct = (value / max) * 100;
  return (
    <div aria-hidden="true">
      <HeadingRow
        left="At your lips"
        right={waiting ? "Waiting for the camera" : "0.5 seconds"}
      />
      <div className="relative mt-2 h-3 w-full rounded-[6px] border border-line2 bg-box">
        <div
          className={`absolute inset-y-0 rounded-[6px] ${
            waiting ? "bg-box" : inBand ? "bg-teal-bg" : "bg-amber-bg"
          }`}
          style={{ left: `${(bandStart / max) * 100}%`, width: `${((max - bandStart) / max) * 100}%` }}
        />
        {!waiting && (
          <span
            className="absolute top-0 h-full transition-[left] duration-[110ms] ease-linear"
            style={{ left: `${markerPct}%` }}
          >
            <Marker leftPct={0} />
          </span>
        )}
      </div>
      <ScaleRow
        items={[
          { at: 0, label: "0 s" },
          { at: (bandStart / max) * 100, label: "0.5 s" },
          { at: 100, label: "1.5 s" },
        ]}
      />
    </div>
  );
}

/**
 * Step 3 Press and breathe: two lanes on one shared time axis from -0.5 s to
 * 4 s after breath start. Breath band from 3 s to 4 s; press window ±0.5 s
 * around breath start.
 */
export function PressBreatheStrip({
  breathStartAt,
  breathEndAt,
  pressAt,
  pressNotChecked,
  waiting,
}: {
  breathStartAt?: number;
  breathEndAt?: number;
  pressAt?: number;
  pressNotChecked?: boolean;
  waiting: boolean;
}) {
  const minBreathMs = COACH_CONFIG.press.minBreathMs;
  const tolerance = COACH_CONFIG.press.syncToleranceMs;
  const rangeStart = -tolerance;
  const rangeEnd = 4000;
  const span = rangeEnd - rangeStart;
  const pct = (ms: number) => Math.max(0, Math.min(100, ((ms - rangeStart) / span) * 100));

  const hasBreath = breathStartAt !== undefined && breathEndAt !== undefined;
  const durationMs = hasBreath ? breathEndAt - breathStartAt : 0;
  const breathPassed = hasBreath && durationMs >= minBreathMs;

  const bandLeft = pct(minBreathMs);
  const bandWidth = pct(4000) - pct(minBreathMs);
  const breathLeft = pct(0);
  const breathWidth = hasBreath ? Math.max(0, pct(durationMs) - pct(0)) : 0;
  const pressMarkerPct =
    pressAt !== undefined && breathStartAt !== undefined ? pct(pressAt - breathStartAt) : null;

  return (
    <div aria-hidden="true">
      <HeadingRow
        left="Press timing"
        right={waiting ? "Waiting for the microphone" : "Within 0.5 seconds"}
      />
      <div className="mt-2 grid grid-cols-[52px_minmax(0,1fr)] items-center gap-x-2 gap-y-2">
        <span className="font-mono text-[11px] uppercase leading-[1.4] tracking-[0.06em] text-mute">
          Breath
        </span>
        <div className="relative h-3 w-full rounded-[6px] border border-line2 bg-box">
          <div
            className={`absolute inset-y-0 rounded-[6px] ${
              waiting ? "bg-box" : breathPassed ? "bg-teal-bg" : "bg-amber-bg"
            }`}
            style={{ left: `${bandLeft}%`, width: `${bandWidth}%` }}
          />
          {hasBreath && (
            <div
              className={`absolute inset-y-0 rounded-[6px] transition-[width] duration-[110ms] ease-linear ${
                breathPassed ? "bg-teal" : "bg-amber"
              }`}
              style={{ left: `${breathLeft}%`, width: `${breathWidth}%` }}
            />
          )}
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
      <ScaleRow
        items={[
          { at: pct(0), label: "0 s" },
          { at: pct(minBreathMs), label: "3 s" },
          { at: pct(4000), label: "4 s" },
        ]}
      />
    </div>
  );
}
