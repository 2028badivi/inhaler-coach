import { COACH_CONFIG } from "../../config/coach";
import { withBasePath } from "../basePath";
import type { DetectorBox } from "../types";

const DEFAULT_INPUT_SIZE = 640;

export interface DetectorInfo {
  status: "idle" | "loading" | "ready" | "error";
  fps: number;
  modelVersion: string | null;
  inputSize: number;
  message: string | null;
}

/** Main-thread client for the ONNX detector worker. Never blocks on inference. */
export class DetectorClient {
  private worker: Worker | null = null;
  private busy = false;
  private lastSentAt = -Infinity;
  private nextId = 1;
  private lastArrivalAt = -Infinity;
  private boxes: DetectorBox[] = [];
  private lastResultAt = -Infinity;
  private consecutiveErrors = 0;
  private disposed = false;

  info: DetectorInfo = {
    status: "idle",
    fps: 0,
    modelVersion: null,
    inputSize: DEFAULT_INPUT_SIZE,
    message: null,
  };

  start(): void {
    if (this.worker || typeof Worker === "undefined") return;
    this.info = { ...this.info, status: "loading", message: "Loading inhaler detector" };
    try {
      this.worker = new Worker(withBasePath("/workers/detector.worker.mjs"), { type: "module" });
    } catch (error) {
      this.info = {
        status: "error",
        fps: 0,
        modelVersion: null,
        inputSize: DEFAULT_INPUT_SIZE,
        message: error instanceof Error ? error.message : "Worker could not start",
      };
      return;
    }
    this.worker.onmessage = (event: MessageEvent) => this.onMessage(event.data);
    this.worker.onerror = (event) => {
      if (this.disposed) return;
      this.info = {
        status: "error",
        fps: 0,
        modelVersion: null,
        inputSize: DEFAULT_INPUT_SIZE,
        message: event.message || "Inhaler detector worker failed",
      };
      this.busy = false;
    };
    this.worker.postMessage({ type: "init", manifestUrl: COACH_CONFIG.detector.manifestUrl });
  }

  private onMessage(message: {
    type?: string;
    status?: "loading" | "ready" | "error";
    message?: string;
    modelVersion?: string | null;
    inputSize?: number;
    id?: number;
    t?: number;
    boxes?: DetectorBox[];
  }): void {
    if (this.disposed) return;
    if (message.type === "status") {
      const status = message.status ?? "error";
      const requestedSize = typeof message.inputSize === "number" ? message.inputSize : NaN;
      const inputSize =
        Number.isFinite(requestedSize) && requestedSize >= 160 && requestedSize <= 1280
          ? Math.round(requestedSize)
          : this.info.inputSize;
      this.info = {
        status,
        fps: status === "ready" ? this.info.fps : 0,
        modelVersion: message.modelVersion ?? null,
        inputSize,
        message: message.message ?? null,
      };
      return;
    }
    if (message.type === "result") {
      this.busy = false;
      this.consecutiveErrors = 0;
      const now = performance.now();
      if (this.lastArrivalAt > 0) {
        const instantFps = 1000 / Math.max(1, now - this.lastArrivalAt);
        this.info = {
          ...this.info,
          fps: this.info.fps > 0 ? this.info.fps * 0.8 + instantFps * 0.2 : instantFps,
        };
      }
      this.lastArrivalAt = now;
      this.boxes = Array.isArray(message.boxes) ? message.boxes : [];
      this.lastResultAt = typeof message.t === "number" ? message.t : now;
      if (this.info.message) {
        // Clear a transient error message after a successful frame.
        this.info = { ...this.info, message: null };
      }
      return;
    }
    if (message.type === "detector-error") {
      this.busy = false;
      this.consecutiveErrors += 1;
      const errorMessage = message.message ?? "Detector inference failed";
      if (this.consecutiveErrors < 3 && this.info.status === "ready") {
        // Allow a single bad frame to pass without killing detection for the whole session.
        this.info = { ...this.info, message: errorMessage };
      } else {
        this.info = {
          status: "error",
          fps: 0,
          modelVersion: this.info.modelVersion,
          inputSize: this.info.inputSize,
          message: errorMessage,
        };
      }
    }
  }

  /** Ask for a detection if the worker is free and the frame is due. */
  maybeDetect(video: HTMLVideoElement, t: number): void {
    if (this.disposed || !this.worker || this.busy || this.info.status !== "ready") return;
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    const interval = 1000 / COACH_CONFIG.detector.targetFps;
    if (t - this.lastSentAt < interval) return;

    this.lastSentAt = t;
    this.busy = true;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const inputSize = Math.min(1280, Math.max(160, this.info.inputSize || DEFAULT_INPUT_SIZE));
    const shrink = Math.min(1, inputSize / Math.max(vw, vh));
    const resizeWidth = Math.max(2, Math.round(vw * shrink));
    const resizeHeight = Math.max(2, Math.round(vh * shrink));

    createImageBitmap(video, {
      resizeWidth,
      resizeHeight,
      resizeQuality: "medium",
    })
      .then((bitmap) => {
        if (this.disposed || !this.worker) {
          bitmap.close();
          return;
        }
        const id = this.nextId++;
        this.worker.postMessage({ type: "detect", id, bitmap, t }, [bitmap]);
      })
      .catch(() => {
        this.busy = false;
      });
  }

  /** Fresh boxes only. Stale results are ignored so rules do not use old positions. */
  currentBoxes(t: number): DetectorBox[] | null {
    if (this.info.status !== "ready") return null;
    if (t - this.lastResultAt > COACH_CONFIG.detector.boxMaxAgeMs) return null;
    return this.boxes;
  }

  dispose(): void {
    this.disposed = true;
    this.worker?.terminate();
    this.worker = null;
    this.busy = false;
    this.consecutiveErrors = 0;
    this.boxes = [];
    this.info = {
      status: "idle",
      fps: 0,
      modelVersion: null,
      inputSize: DEFAULT_INPUT_SIZE,
      message: null,
    };
  }
}
