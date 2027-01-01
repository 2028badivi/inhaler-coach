import { COACH_CONFIG } from "../../config/coach";
import type {
  Box,
  BreathEvent,
  DeviceObservation,
  FaceInfo,
  MotionSample,
  PressEvent,
} from "../types";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, alpha: number): number {
  return a + (b - a) * alpha;
}

function smoothBox(previous: Box, next: Box, alpha: number): Box {
  return {
    x: lerp(previous.x, next.x, alpha),
    y: lerp(previous.y, next.y, alpha),
    w: lerp(previous.w, next.w, alpha),
    h: lerp(previous.h, next.h, alpha),
  };
}

export function boxCenter(box: Box): { x: number; y: number } {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

export interface TrackedDevice {
  t: number;
  body: Box;
  canister?: Box;
  source: "detector" | "landmarks";
  deviationDeg: number;
  canisterHidden: boolean;
  canisterVisible: boolean;
}

/**
 * Smooths detector or landmark boxes across frames. Drops the track after a
 * short gap so stale boxes cannot drive a rule.
 */
export class DeviceTracker {
  private body: Box | null = null;
  private canister: Box | null = null;
  private canisterVisible = false;
  private deviationDeg = 0;
  private source: "detector" | "landmarks" = "landmarks";
  private canisterHidden = false;
  private lastSeenAt = -Infinity;
  private lastUpdateAt = -Infinity;

  reset(): void {
    this.body = null;
    this.canister = null;
    this.canisterVisible = false;
    this.deviationDeg = 0;
    this.canisterHidden = false;
    this.lastSeenAt = -Infinity;
    this.lastUpdateAt = -Infinity;
  }

  push(t: number, observation: DeviceObservation | null): TrackedDevice | undefined {
    if (!observation) {
      if (this.body && t - this.lastSeenAt <= 220) {
        return this.current(t);
      }
      this.reset();
      return undefined;
    }

    const dt = clamp(t - this.lastUpdateAt, 8, 200);
    const alpha = 1 - Math.exp(-dt / 70);
    const sourceChanged = this.body !== null && observation.source !== this.source;
    if (!this.body || sourceChanged) {
      // Do not blend a landmark guide box with a model box; snap to the new source.
      this.body = { ...observation.body };
      this.deviationDeg = observation.deviationDeg;
    } else {
      this.body = smoothBox(this.body, observation.body, alpha);
      this.deviationDeg = lerp(this.deviationDeg, observation.deviationDeg, 0.45);
    }

    this.source = observation.source;
    if (observation.canister) {
      if (!this.canister || !this.canisterVisible || sourceChanged) {
        this.canister = { ...observation.canister };
      } else {
        // A press lasts only a few frames, so follow the canister more closely than the body.
        const canisterAlpha = 1 - Math.exp(-dt / 35);
        this.canister = smoothBox(this.canister, observation.canister, canisterAlpha);
      }
      this.canisterVisible = true;
      this.canisterHidden = false;
    } else {
      this.canister = null;
      this.canisterVisible = false;
      // Landmark-only tracking never sees the metal top. Treat it as hidden.
      this.canisterHidden = observation.canisterHidden === true || observation.source === "landmarks";
    }

    this.lastSeenAt = t;
    this.lastUpdateAt = t;
    return this.current(t);
  }

  private current(t: number): TrackedDevice {
    return {
      t,
      body: this.body as Box,
      canister: this.canister ?? undefined,
      source: this.source,
      deviationDeg: this.deviationDeg,
      canisterHidden: this.canisterHidden,
      canisterVisible: this.canisterVisible,
    };
  }
}

// ---------------------------------------------------------------------------
// Shake
// ---------------------------------------------------------------------------

export class ShakeTracker {
  private reversals: number[] = [];
  private direction: 0 | 1 | -1 = 0;
  private extremeY: number | null = null;
  private uprightSince: number | null = null;
  private lastAxis = 0;

  reset(): void {
    this.reversals = [];
    this.direction = 0;
    this.extremeY = null;
    this.uprightSince = null;
    this.lastAxis = 0;
  }

  push(t: number, device: TrackedDevice | undefined, shoulderWidth: number): void {
    this.reversals = this.reversals.filter((rt) => t - rt <= COACH_CONFIG.shake.windowMs + 500);
    if (!device) {
      this.direction = 0;
      this.extremeY = null;
      this.uprightSince = null;
      return;
    }

    this.lastAxis = device.deviationDeg;
    const upright = device.deviationDeg <= COACH_CONFIG.shake.uprightToleranceDeg;
    if (!upright) {
      this.uprightSince = null;
      this.direction = 0;
      this.extremeY = null;
      return;
    }

    if (this.uprightSince === null) this.uprightSince = t;
    const scale = Math.max(shoulderWidth, 0.2);
    const y = boxCenter(device.body).y / scale;
    const deadband = COACH_CONFIG.shake.directionDeadband;

    if (this.extremeY === null) {
      this.extremeY = y;
      this.direction = 0;
      return;
    }

    const delta = y - this.extremeY;
    if (this.direction === 0) {
      if (Math.abs(delta) >= deadband) {
        this.direction = delta > 0 ? 1 : -1;
        this.extremeY = y;
      }
    } else if (this.direction === 1) {
      if (y > this.extremeY) this.extremeY = y;
      else if (this.extremeY - y >= deadband) {
        this.reversals.push(t);
        this.direction = -1;
        this.extremeY = y;
      }
    } else {
      if (y < this.extremeY) this.extremeY = y;
      else if (y - this.extremeY >= deadband) {
        this.reversals.push(t);
        this.direction = 1;
        this.extremeY = y;
      }
    }
  }

  changesInWindow(t: number): number {
    return this.reversals.filter((rt) => t - rt <= COACH_CONFIG.shake.windowMs).length;
  }

  uprightForMs(t: number): number {
    return this.uprightSince === null ? 0 : Math.max(0, t - this.uprightSince);
  }

  uprightNow(device: TrackedDevice | undefined): boolean {
    return !!device && device.deviationDeg <= COACH_CONFIG.shake.uprightToleranceDeg;
  }

  axisDeg(): number {
    return this.lastAxis;
  }
}

// ---------------------------------------------------------------------------
// Position
// ---------------------------------------------------------------------------

export interface PositionSnapshot {
  valid: boolean;
  validForMs: number;
  upright: boolean;
  atMouth: boolean;
  mouthDistance: number | null;
  deviceVisible: boolean;
  mouthVisible: boolean;
  axisAngleDeg: number;
}

function nearestPointOnBox(box: Box, point: { x: number; y: number }) {
  return {
    x: clamp(point.x, box.x, box.x + box.w),
    y: clamp(point.y, box.y, box.y + box.h),
  };
}

export class PositionTracker {
  private validSince: number | null = null;
  private upright = false;
  private atMouth = false;
  private mouthDistance: number | null = null;
  private axis = 0;

  reset(): void {
    this.validSince = null;
    this.upright = false;
    this.atMouth = false;
    this.mouthDistance = null;
    this.axis = 0;
  }

  push(t: number, device: TrackedDevice | undefined, face: FaceInfo | null): PositionSnapshot {
    const deviceVisible = !!device;
    const mouthVisible = !!face && face.faceWidth > 0.001;
    this.axis = device?.deviationDeg ?? 0;
    this.upright = !!device && device.deviationDeg <= COACH_CONFIG.position.uprightToleranceDeg;

    if (device && face && face.faceWidth > 0.001) {
      const near = nearestPointOnBox(device.body, face.mouth);
      const distance = Math.hypot(near.x - face.mouth.x, near.y - face.mouth.y);
      this.mouthDistance = distance / face.faceWidth;
      this.atMouth = this.mouthDistance <= COACH_CONFIG.position.maxMouthDistanceFaceWidths;
    } else {
      this.mouthDistance = null;
      this.atMouth = false;
    }

    const valid = this.upright && this.atMouth;
    if (valid) {
      if (this.validSince === null) this.validSince = t;
    } else {
      this.validSince = null;
    }

    return {
      valid,
      validForMs: this.validSince === null ? 0 : Math.max(0, t - this.validSince),
      upright: this.upright,
      atMouth: this.atMouth,
      mouthDistance: this.mouthDistance,
      deviceVisible,
      mouthVisible,
      axisAngleDeg: this.axis,
    };
  }
}

// ---------------------------------------------------------------------------
// Press
// ---------------------------------------------------------------------------

export interface PressOutcome {
  state: "detected" | "unsure" | "none";
  pressAt?: number;
  travelRatio?: number;
}

/**
 * Turns canister-top motion into press events.
 *
 * "Press" = the canister top moves toward the body by at least 6% of the body
 * box height and returns within 1 second. If the top is ever hidden while the
 * press would happen, the result becomes "unsure" instead of a failure.
 */
export class PressTracker {
  private history: Array<{ t: number; rel: number; bodyH: number }> = [];
  private active: { startAt: number; maxTravel: number } | null = null;
  private events: PressEvent[] = [];
  private totalSamples = 0;
  private bodySamples = 0;
  private canisterSamples = 0;
  private missingSamples = 0;
  private lastTravel: number | null = null;
  private maxTravel = 0;
  private maxTravelAt: number | null = null;

  reset(): void {
    this.history = [];
    this.active = null;
    this.events = [];
    this.totalSamples = 0;
    this.bodySamples = 0;
    this.canisterSamples = 0;
    this.missingSamples = 0;
    this.lastTravel = null;
    this.maxTravel = 0;
    this.maxTravelAt = null;
  }

  push(t: number, device: TrackedDevice | undefined): void {
    this.totalSamples += 1;
    if (!device) {
      this.lastTravel = null;
      if (this.active && t - this.active.startAt > 140) {
        this.events.push({
          pressAt: this.active.startAt,
          travelRatio: this.active.maxTravel,
          confidence: "unsure",
        });
        this.active = null;
      }
      return;
    }

    this.bodySamples += 1;

    if (!device.canister) {
      // A missing canister box (hidden by a hand, dropped by the detector, or
      // landmark-only fallback) can hide the press. Never report a clear "none"
      // when part of the clip had no canister box.
      this.lastTravel = null;
      this.missingSamples += 1;
      if (this.active) {
        this.events.push({
          pressAt: this.active.startAt,
          travelRatio: this.active.maxTravel,
          confidence: "unsure",
        });
        this.active = null;
      }
      return;
    }

    this.canisterSamples += 1;
    const bodyH = Math.max(device.body.h, 1e-4);
    const bodyBottom = device.body.y + device.body.h;
    const recent = this.history.filter((sample) => t - sample.t <= 1100);
    // Use the body bottom as the fixed anchor. If the detector boxes the whole
    // device, the top edge drops during a press; the largest recent body height
    // keeps the travel ratio stable while the box shrinks.
    const scaleH = Math.max(bodyH, ...recent.map((sample) => sample.bodyH));
    const rel = (boxCenter(device.canister).y - bodyBottom) / Math.max(scaleH, 1e-4);
    const baseline = Math.min(rel, ...recent.map((sample) => sample.rel));
    const travel = rel - baseline;
    this.lastTravel = travel;
    if (travel > this.maxTravel) {
      this.maxTravel = travel;
      this.maxTravelAt = t;
    }

    if (!this.active) {
      if (travel >= COACH_CONFIG.press.travelRatio) {
        this.active = { startAt: t, maxTravel: travel };
      }
    } else {
      this.active.maxTravel = Math.max(this.active.maxTravel, travel);
      const returned = travel <= COACH_CONFIG.press.travelRatio * 0.35;
      if (returned) {
        const elapsed = t - this.active.startAt;
        if (elapsed <= COACH_CONFIG.press.returnWithinMs) {
          this.events.push({
            pressAt: this.active.startAt,
            returnAt: t,
            travelRatio: this.active.maxTravel,
            confidence: "seen",
          });
        }
        this.active = null;
      } else if (t - this.active.startAt > COACH_CONFIG.press.returnWithinMs + 200) {
        // Held down too long to be a press. Wait for a fresh motion.
        this.active = null;
      }
    }

    this.history = [
      ...recent,
      { t, rel, bodyH },
    ];
  }

  /** Raw travel signal since the last reset, for offline diagnostics only. */
  getTravelSignal(): { lastTravel: number | null; maxTravel: number; maxTravelAt: number | null } {
    return { lastTravel: this.lastTravel, maxTravel: this.maxTravel, maxTravelAt: this.maxTravelAt };
  }

  getOutcome(): PressOutcome {
    const seen = this.events.find((event) => event.confidence === "seen");
    if (seen) {
      return { state: "detected", pressAt: seen.pressAt, travelRatio: seen.travelRatio };
    }
    const unsure =
      this.events.some((event) => event.confidence === "unsure") ||
      this.totalSamples === 0 ||
      this.bodySamples === 0 ||
      this.canisterSamples === 0 ||
      this.missingSamples > 0;
    if (unsure) return { state: "unsure" };
    return { state: "none" };
  }
}

// ---------------------------------------------------------------------------
// Stillness
// ---------------------------------------------------------------------------

export class MotionTracker {
  private window: Array<{ t: number; x: number; y: number }> = [];

  reset(): void {
    this.window = [];
  }

  /** Returns movement over the window as a share of the supplied scale. */
  push(t: number, motion: MotionSample | null): number {
    if (!motion) {
      if (this.window.length > 0 && t - this.window[this.window.length - 1].t > 250) {
        this.window = [];
      }
      return 0;
    }
    const scale = Math.max(motion.scale, 0.15);
    this.window.push({ t, x: motion.point.x / scale, y: motion.point.y / scale });
    const cutoff = t - COACH_CONFIG.hold.motionWindowMs;
    this.window = this.window.filter((sample) => sample.t >= cutoff);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const sample of this.window) {
      minX = Math.min(minX, sample.x);
      maxX = Math.max(maxX, sample.x);
      minY = Math.min(minY, sample.y);
      maxY = Math.max(maxY, sample.y);
    }
    if (!Number.isFinite(minX)) return 0;
    return Math.max(maxX - minX, maxY - minY);
  }
}

/** For offline lookups in replay/test code. */
export function firstBreathAfter(breaths: BreathEvent[], t: number): BreathEvent | undefined {
  return breaths.find((breath) => breath.endAt > t);
}
