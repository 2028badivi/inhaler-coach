"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { LiveEngineApi, LiveSnapshot } from "../hooks/useLiveEngine";
import { COACH_CONFIG } from "../config/coach";

export type OverlayMode = "setup" | "shake" | "position" | "press" | "hold" | "none";

/** Read the colour tokens from the page so the canvas matches the CSS theme. */
function readColors(canvas: HTMLCanvasElement) {
  const style = getComputedStyle(canvas);
  const value = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    pass: value("--pass", "#14654a"),
    retry: value("--retry", "#8a5300"),
    lineStrong: value("--line-strong", "#6e8479"),
    card: value("--card", "#ffffff"),
    ink: value("--ink", "#13211c"),
    fontFamily: style.fontFamily || "Arial, sans-serif",
  };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  colors: { card: string; ink: string; fontFamily: string },
  align: "left" | "right" = "left",
): void {
  ctx.font = `700 13.5px ${colors.fontFamily}`;
  const textWidth = ctx.measureText(text).width;
  const pillW = textWidth + 16;
  const pillH = 24;
  let px = align === "left" ? x : x - pillW;
  let py = y - pillH;
  px = Math.max(6, Math.min(width - pillW - 6, px));
  py = Math.max(6, Math.min(height - pillH - 6, py));
  ctx.fillStyle = colors.card;
  roundRect(ctx, px, py, pillW, pillH, 8);
  ctx.fill();
  ctx.fillStyle = colors.ink;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, px + 8, py + pillH / 2 + 0.5);
}

function drawOverlay(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  snapshot: LiveSnapshot | null,
  mode: OverlayMode,
): void {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.max(1, Math.round(rect.width));
  const ch = Math.max(1, Math.round(rect.height));
  const pw = Math.round(cw * dpr);
  const ph = Math.round(ch * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const colors = readColors(canvas);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  if (!snapshot || mode === "none" || !video.videoWidth || !video.videoHeight) return;

  // Match object-fit: cover, then mirror x like the selfie preview.
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const scale = Math.max(cw / vw, ch / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;
  const tx = (x: number) => dx + (1 - Math.min(1, Math.max(0, x))) * dw;
  const ty = (y: number) => dy + Math.min(1, Math.max(0, y)) * dh;

  const device = snapshot.device;
  const face = snapshot.frame.face;
  const cfg = COACH_CONFIG;

  // Mouth target ring for the Position step.
  if (mode === "position" && face) {
    const mx = tx(face.mouth.x);
    const my = ty(face.mouth.y);
    const radius = Math.max(15, face.mouthWidth * dw * 1.05);
    let atMouth = false;
    if (device) {
      const body = device.body;
      const nearX = Math.max(body.x, Math.min(face.mouth.x, body.x + body.w));
      const nearY = Math.max(body.y, Math.min(face.mouth.y, body.y + body.h));
      const distance = Math.hypot(nearX - face.mouth.x, nearY - face.mouth.y) / Math.max(face.faceWidth, 0.001);
      atMouth =
        distance <= cfg.position.maxMouthDistanceFaceWidths &&
        device.deviationDeg <= cfg.position.uprightToleranceDeg;
    }
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = atMouth ? colors.pass : colors.lineStrong;
    ctx.setLineDash(atMouth ? [] : [5, 5]);
    ctx.beginPath();
    ctx.arc(mx, my, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = atMouth ? colors.pass : colors.lineStrong;
    ctx.beginPath();
    ctx.arc(mx, my, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (!device) return;

  const bw = Math.max(0, Math.min(1, device.body.w));
  const bh = Math.max(0, Math.min(1, device.body.h));
  const x0 = Math.min(1, Math.max(0, device.body.x));
  const y0 = Math.min(1, Math.max(0, device.body.y));
  // The box may extend past a frame edge. Use raw width limited to the preview.
  const rawW = Math.min(1, bw) * dw;
  const rawH = Math.min(1, bh) * dh;
  const left = Math.max(dx, tx(x0 + bw));
  const top = Math.max(dy, ty(y0));
  const boxWidth = Math.min(dx + dw - left, Math.max(0, rawW));
  const boxHeight = Math.min(dy + dh - top, Math.max(0, rawH));
  if (boxWidth < 4 || boxHeight < 4) return;

  const centerX = left + boxWidth / 2;
  const centerY = top + boxHeight / 2;
  const upright = device.deviationDeg <= cfg.shake.uprightToleranceDeg;
  const guideColor = upright ? colors.pass : colors.retry;

  // Upright guide line.
  ctx.save();
  ctx.strokeStyle = guideColor;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  ctx.moveTo(centerX, Math.max(dy + 8, top - 34));
  ctx.lineTo(centerX, Math.min(dy + dh - 8, top + boxHeight + 28));
  ctx.stroke();
  ctx.setLineDash([]);
  const capY = Math.max(dy + 8, top - 34);
  ctx.beginPath();
  ctx.moveTo(centerX - 7, capY);
  ctx.lineTo(centerX + 7, capY);
  ctx.stroke();
  ctx.restore();

  // Inhaler body box.
  ctx.save();
  ctx.fillStyle = colors.pass;
  ctx.globalAlpha = 0.12;
  roundRect(ctx, left, top, boxWidth, boxHeight, Math.min(14, boxWidth * 0.28));
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = colors.pass;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Canister-top marker.
  if (device.canister) {
    const c = device.canister;
    const cx = tx(c.x + c.w / 2);
    const cy = ty(c.y + c.h / 2);
    const radius = Math.max(9, Math.min(18, c.w * dw * 0.45));
    ctx.save();
    ctx.strokeStyle = colors.retry;
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = colors.retry;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.fillStyle = colors.retry;
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Shake arrows.
  if (mode === "shake") {
    const arrowX = Math.min(dx + dw - 18, left + boxWidth + 26);
    const half = Math.max(24, boxHeight * 0.62);
    const topY = centerY - half;
    const bottomY = centerY + half;
    ctx.save();
    ctx.strokeStyle = colors.pass;
    ctx.fillStyle = colors.pass;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(arrowX, topY + 8);
    ctx.lineTo(arrowX, bottomY - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(arrowX - 8, topY + 13);
    ctx.lineTo(arrowX, topY + 3);
    ctx.lineTo(arrowX + 8, topY + 13);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(arrowX - 8, bottomY - 13);
    ctx.lineTo(arrowX, bottomY - 3);
    ctx.lineTo(arrowX + 8, bottomY - 13);
    ctx.stroke();
    ctx.restore();
  }

  // Small labels, clamped inside the preview.
  if (boxHeight > 26) {
    if (device.canister) {
      drawPill(ctx, "Canister top", left + boxWidth, top, cw, ch, colors, "left");
    }
    const inhalerLabelY = device.canister ? top + 28 : top;
    drawPill(ctx, "Inhaler", left, inhalerLabelY, cw, ch, colors, "left");
  }
}

export function CameraStage({
  live,
  overlayMode,
  className = "",
  children,
}: {
  live: LiveEngineApi;
  overlayMode: OverlayMode;
  className?: string;
  children?: ReactNode;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<OverlayMode>(overlayMode);
  const { subscribe, getSnapshot, status, videoRef } = live;

  useEffect(() => {
    modeRef.current = overlayMode;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (canvas && video) {
      drawOverlay(canvas, video, getSnapshot(), overlayMode);
    }
  }, [overlayMode, getSnapshot, videoRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const unsubscribe = subscribe((snapshot) => {
      const video = videoRef.current;
      if (video) drawOverlay(canvas, video, snapshot, modeRef.current);
    });
    return unsubscribe;
  }, [subscribe, videoRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const observer = new ResizeObserver(() => {
      const video = videoRef.current;
      if (video) drawOverlay(canvas, video, getSnapshot(), modeRef.current);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [getSnapshot, videoRef]);

  useEffect(() => {
    if (status === "streaming") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }, [status]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-card ${className}`}
    >
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-label="Live camera preview. It is mirrored like a mirror and stays in your browser."
        className={`absolute inset-0 h-full w-full -scale-x-100 object-cover ${
          status === "streaming" ? "opacity-100" : "opacity-0"
        }`}
      />
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      {children}
    </div>
  );
}
