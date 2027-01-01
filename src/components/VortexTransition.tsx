"use client";

import { useEffect, useRef } from "react";
import { buildVortexGrid, drawVortex, type VortexGrid } from "./vortex";

export interface VortexRun {
  id: number;
  /** Slide index to show under the covered canvas at the midpoint. */
  target: number;
  duration: number;
}

/**
 * Canvas overlay inside the story card. Draws one blocky vortex run between slides,
 * calls `onMid` once at the swap point, clears and stops its rAF loop when done.
 */
export function VortexTransition({
  run,
  onMid,
  onDone,
}: {
  run: VortexRun | null;
  onMid: (target: number) => void;
  onDone: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<VortexGrid | null>(null);
  const dprRef = useRef(1);
  const cancelRef = useRef<((complete: boolean) => void) | null>(null);
  const onMidRef = useRef(onMid);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onMidRef.current = onMid;
    onDoneRef.current = onDone;
  }, [onMid, onDone]);

  // Size the backing store and rebuild the tile grid on resize.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w <= 0 || h <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      dprRef.current = dpr;
      gridRef.current = buildVortexGrid(w, h);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    resize();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      cancelRef.current?.(true);
      resize();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // One rAF loop per run; stops and clears when the run ends or is cancelled.
  useEffect(() => {
    if (!run) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      onMidRef.current(run.target);
      onDoneRef.current();
      return;
    }

    const duration = Math.max(200, run.duration);
    const startedAt = performance.now();
    let rafId = 0;
    let stopped = false;
    let mid = false;

    const clear = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const finish = (complete: boolean) => {
      if (stopped) return;
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      if (complete && !mid) {
        mid = true;
        onMidRef.current(run.target);
      }
      clear();
      cancelRef.current = null;
      onDoneRef.current();
    };

    cancelRef.current = finish;

    const tick = (now: number) => {
      if (stopped) return;
      const t = Math.min(1, Math.max(0, (now - startedAt) / duration));
      const grid = gridRef.current;
      if (grid) drawVortex(ctx, canvas, grid, dprRef.current, t);
      if (!mid && t >= 0.5) {
        mid = true;
        onMidRef.current(run.target);
      }
      if (t >= 1) {
        finish(false);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (stopped) return;
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      cancelRef.current = null;
      clear();
    };
  }, [run]);

  return <canvas ref={canvasRef} className="story-vortex" aria-hidden="true" />;
}
