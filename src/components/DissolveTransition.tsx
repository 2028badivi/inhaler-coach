"use client";

import { useEffect, useRef, type RefObject } from "react";
import { buildDustField, drawDissolve, type DustField, type DustRect } from "./dissolve";

export interface DissolveRun {
  id: number;
  /** Slide index leaving. */
  from: number;
  /** Slide index entering. */
  to: number;
  duration: number;
}

const MAX_DT = 50;
const MID_POINT = 0.47;

function rectInCanvas(el: Element | null, canvasRect: DOMRect): DustRect {
  if (!el) return { x: 0, y: 0, w: 0, h: 0 };
  const r = el.getBoundingClientRect();
  return {
    x: r.left - canvasRect.left,
    y: r.top - canvasRect.top,
    w: r.width,
    h: r.height,
  };
}

/**
 * Canvas overlay inside the story card. Draws fine dust that lifts and drifts off the
 * leaving slide, calls `onMid` once at the swap point, clears and stops its rAF loop
 * when done.
 */
export function DissolveTransition({
  run,
  cardRef,
  onMid,
  onDone,
}: {
  run: DissolveRun | null;
  cardRef: RefObject<HTMLDivElement | null>;
  onMid: (target: number) => void;
  onDone: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fieldRef = useRef<DustField | null>(null);
  const dprRef = useRef(1);
  const cancelRef = useRef<((complete: boolean) => void) | null>(null);
  const onMidRef = useRef(onMid);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onMidRef.current = onMid;
    onDoneRef.current = onDone;
  }, [onMid, onDone]);

  // Size the backing store and clear on resize.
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
      onMidRef.current(run.to);
      onDoneRef.current();
      return;
    }

    const card = cardRef.current;
    const canvasRect = canvas.getBoundingClientRect();
    const slide = card?.querySelector(`.story-slide[data-scene="${run.from}"]`) ?? null;
    const figureEl = slide?.querySelector(".story-figure svg") ?? slide?.querySelector(".story-figure") ?? null;
    const copyEl = slide?.querySelector(".story-copy") ?? null;
    const figureRect = rectInCanvas(figureEl, canvasRect);
    // The SVG box spans the card width; its drawing is the centred square of the short side.
    const side = Math.min(figureRect.w, figureRect.h);
    const figureSquare: DustRect = {
      x: figureRect.x + (figureRect.w - side) / 2,
      y: figureRect.y + (figureRect.h - side) / 2,
      w: side,
      h: side,
    };
    const count = window.innerWidth < 900 ? 170 : 320;
    const field = buildDustField({
      w: canvasRect.width,
      h: canvasRect.height,
      runId: run.id,
      duration: Math.max(200, run.duration),
      figure: figureSquare,
      copy: rectInCanvas(copyEl, canvasRect),
      count,
    });
    fieldRef.current = field;

    const duration = Math.max(200, run.duration);
    let rafId = 0;
    let stopped = false;
    let mid = false;
    let elapsed = 0;
    let last = performance.now();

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
        onMidRef.current(run.to);
      }
      clear();
      cancelRef.current = null;
      onDoneRef.current();
    };

    cancelRef.current = finish;

    const tick = (now: number) => {
      if (stopped) return;
      if (document.hidden) {
        finish(true);
        return;
      }
      const dt = Math.min(MAX_DT, Math.max(0, now - last));
      last = now;
      elapsed += dt;
      const t = Math.min(1, elapsed / duration);
      drawDissolve(ctx, canvas, field, dprRef.current, t);
      if (!mid && t >= MID_POINT) {
        mid = true;
        onMidRef.current(run.to);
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
  }, [run, cardRef]);

  return <canvas ref={canvasRef} className="story-dissolve" aria-hidden="true" />;
}
