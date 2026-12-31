import { COACH_CONFIG } from "../../config/coach";
import type { DetectorBox } from "../types";

export interface DetectorInfo {
  status: "idle" | "loading" | "ready" | "error";
  fps: number;
  modelVersion: string | null;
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
  private disposed = false;

  info: DetectorInfo = {
    status: "idle",
    fps: 0,
    modelVersion: null,
    message: null,
  };

  start(): void {
    if (this.worker || typeof Worker === "undefined") return;
    this.info = { ...this.info, status: "loading", message: "Loading inhaler detector" };
    try {
      this.worker = new Worker("/workers/detector.worker.mjs", { type: "module" });
    } catch (error) {
      this.info = {
        status: "error",
        fps: 0,
        modelVersion: null,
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
    id?: number;
    t?: number;
    boxes?: DetectorBox[];
  }): void {
    if (this.disposed) return;
    if (message.type === "status") {
      const status = message.status ?? "error";
      this.info = {
        status,
        fps: status === "ready" ? this.info.fps : 0,
        modelVersion: message.modelVersion ?? null,
        message: message.message ?? null,
      };
      return;
    }
    if (message.type === "result") {
      this.busy = false;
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
      return;
    }
    if (message.type === "detector-error") {
      this.busy = false;
      this.info = {
        status: "error",
        fps: 0,
        modelVersion: this.info.modelVersion,
        message: message.message ?? "Detector inference failed",
      };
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
    const shrink = Math.min(1, 640 / Math.max(vw, vh));
    const resizeWidth = Math.max(2, Math.round(vw * shrink));
    const resizeHeight = Math.max(2, Math.round(vh * shrink));

    createImageBitmap(video, {
      resizeWidth,
      resizeHeight,
      resizeQuality: "low",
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
    this.boxes = [];
    this.info = { status: "idle", fps: 0, modelVersion: null, message: null };
  }
}
