import type { BreathEvent } from "../types";

export interface BreathTrackerOptions {
  /** Loudness must be at least this many dB above the noise floor. */
  thresholdDb: number;
  /** How long the level must stay above the threshold to start a breath. */
  onsetMs: number;
  /** How long the level must stay below the threshold to end a breath. */
  endMs: number;
}

export interface BreathSignal {
  type: "start" | "end";
  t: number;
}

export interface BreathSnapshot {
  breaths: BreathEvent[];
  starts: number[];
  currentStartAt: number | null;
}

/**
 * Pure breath state machine. Feed it (t, dBFS) samples from any source:
 * live microphone, a decoded replay file, or a test script.
 */
export class BreathTracker {
  private noiseFloorDb: number | null;
  private candidateStart: number | null = null;
  private breathStart: number | null = null;
  private belowStart: number | null = null;
  private completed: BreathEvent[] = [];
  private starts: number[] = [];

  constructor(
    private readonly options: BreathTrackerOptions,
    noiseFloorDb: number | null = null,
  ) {
    this.noiseFloorDb = noiseFloorDb;
  }

  setNoiseFloor(noiseFloorDb: number | null): void {
    this.noiseFloorDb = noiseFloorDb;
  }

  /** Clear breaths and any breath in progress. Keep the room noise floor. */
  resetTracking(): void {
    this.candidateStart = null;
    this.breathStart = null;
    this.belowStart = null;
    this.completed = [];
    this.starts = [];
  }

  push(t: number, db: number): BreathSignal | null {
    if (this.noiseFloorDb === null) return null;
    const threshold = this.noiseFloorDb + this.options.thresholdDb;
    const above = db >= threshold;

    if (this.breathStart === null) {
      if (!above) {
        this.candidateStart = null;
        return null;
      }
      if (this.candidateStart === null) this.candidateStart = t;
      if (t - this.candidateStart >= this.options.onsetMs - 1) {
        this.breathStart = this.candidateStart;
        this.starts.push(this.breathStart);
        this.candidateStart = null;
        this.belowStart = null;
        return { type: "start", t: this.breathStart };
      }
      return null;
    }

    if (above) {
      this.belowStart = null;
      return null;
    }

    if (this.belowStart === null) this.belowStart = t;
    if (t - this.belowStart >= this.options.endMs - 1) {
      const startAt = this.breathStart;
      const endAt = this.belowStart;
      this.breathStart = null;
      this.belowStart = null;
      this.completed.push({ startAt, endAt, durationMs: endAt - startAt });
      return { type: "end", t: endAt };
    }
    return null;
  }

  snapshot(): BreathSnapshot {
    return {
      breaths: this.completed.slice(),
      starts: this.starts.slice(),
      currentStartAt: this.breathStart,
    };
  }
}

/** Noise floor from an array of dBFS samples. The median resists short spikes. */
export function medianNoiseFloorDb(samples: number[]): number | null {
  if (samples.length === 0) return null;
  const sorted = samples.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}
