import { COACH_CONFIG } from "../../config/coach";
import {
  BreathTracker,
  medianNoiseFloorDb,
  type BreathSnapshot,
} from "../rules/breath";

export interface AudioState extends BreathSnapshot {
  enabled: boolean;
  calibrated: boolean;
  calibrating: boolean;
  noiseFloorDb: number | null;
  levelDb: number | null;
  quiet: boolean | null;
  error: string | null;
}

export function emptyAudioState(error: string | null = null): AudioState {
  const tracker = new BreathTracker({
    thresholdDb: COACH_CONFIG.audio.breathThresholdDb,
    onsetMs: COACH_CONFIG.audio.onsetMs,
    endMs: COACH_CONFIG.audio.endMs,
  });
  return {
    enabled: false,
    calibrated: false,
    calibrating: false,
    noiseFloorDb: null,
    levelDb: null,
    quiet: null,
    error,
    ...tracker.snapshot(),
  };
}

/**
 * Live microphone meter. It never records or uploads audio: it only samples
 * loudness and feeds the pure BreathTracker.
 */
export class BreathAudioEngine {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private interval: number | null = null;
  private buffer: Float32Array<ArrayBuffer> | null = null;
  private tracker: BreathTracker;
  private samples: number[] = [];
  private calStart = 0;
  private noiseFloorDb: number | null = null;
  private levelDb: number | null = null;
  private quiet: boolean | null = null;
  private calibrating = false;
  private error: string | null = null;
  private disposed = false;
  private trackEnded = false;

  constructor() {
    const audio = COACH_CONFIG.audio;
    this.tracker = new BreathTracker({
      thresholdDb: audio.breathThresholdDb,
      onsetMs: audio.onsetMs,
      endMs: audio.endMs,
    });
  }

  async attach(stream: MediaStream): Promise<void> {
    this.dispose();
    this.disposed = false;
    this.stream = stream;
    const track = stream.getAudioTracks()[0];
    if (!track) throw new Error("No microphone track");
    track.onended = () => {
      this.trackEnded = true;
    };

    const AudioCtor = window.AudioContext;
    if (!AudioCtor) throw new Error("Web Audio is not available in this browser");
    const ctx = new AudioCtor();
    this.ctx = ctx;
    await ctx.resume().catch(() => undefined);
    this.source = ctx.createMediaStreamSource(stream);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0;
    this.source.connect(this.analyser);
    this.buffer = new Float32Array(new ArrayBuffer(this.analyser.fftSize * 4));
    this.beginCalibration();
    this.interval = window.setInterval(() => this.tick(), COACH_CONFIG.audio.sampleMs);
  }

  private beginCalibration(): void {
    this.samples = [];
    this.calStart = performance.now();
    this.noiseFloorDb = null;
    this.quiet = null;
    this.calibrating = true;
    this.tracker.setNoiseFloor(null);
    this.tracker.resetTracking();
  }

  recalibrate(): void {
    if (!this.analyser || this.disposed) return;
    this.beginCalibration();
  }

  resetTracking(): void {
    this.tracker.resetTracking();
  }

  private tick(): void {
    if (this.disposed || !this.analyser || !this.buffer) return;
    try {
      this.analyser.getFloatTimeDomainData(this.buffer);
    } catch {
      return;
    }
    let sum = 0;
    for (let i = 0; i < this.buffer.length; i += 1) {
      sum += this.buffer[i] * this.buffer[i];
    }
    const rms = Math.sqrt(sum / this.buffer.length);
    const db = 20 * Math.log10(rms + 1e-9);
    this.levelDb = db;
    const t = performance.now();

    if (this.calibrating) {
      this.samples.push(db);
      if (t - this.calStart >= COACH_CONFIG.audio.calibrationMs) {
        const floor = medianNoiseFloorDb(this.samples);
        this.noiseFloorDb = floor;
        this.quiet = floor !== null ? floor <= COACH_CONFIG.audio.quietCeilingDb : false;
        this.tracker.setNoiseFloor(floor);
        this.calibrating = false;
      }
      return;
    }

    if (this.noiseFloorDb !== null) {
      this.tracker.push(t, db);
    }
  }

  snapshot(): AudioState {
    const enabled =
      !this.disposed &&
      !!this.analyser &&
      !!this.ctx &&
      !this.trackEnded &&
      this.ctx.state !== "closed";
    return {
      enabled,
      calibrated: this.noiseFloorDb !== null,
      calibrating: this.calibrating,
      noiseFloorDb: this.noiseFloorDb,
      levelDb: this.levelDb,
      quiet: this.quiet,
      error: this.error,
      ...this.tracker.snapshot(),
    };
  }

  dispose(): void {
    this.disposed = true;
    if (this.interval !== null) {
      window.clearInterval(this.interval);
      this.interval = null;
    }
    try {
      this.source?.disconnect();
      this.analyser?.disconnect();
    } catch {
      // Ignore disconnect errors on a closed context.
    }
    this.source = null;
    this.analyser = null;
    this.buffer = null;
    this.stream?.getAudioTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    this.stream = null;
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
    this.tracker.resetTracking();
    this.samples = [];
    this.noiseFloorDb = null;
    this.levelDb = null;
    this.quiet = null;
    this.calibrating = false;
    this.trackEnded = false;
    this.error = null;
  }
}
