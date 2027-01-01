/**
 * Hand-written canvas scene for the Home hero: a metered-dose inhaler as an
 * instrument, driven by scroll progress (0..1) and time (ms) for the small
 * in-stage motions. No images, no libraries, no React.
 */

const C = {
  teal: "#2ed3c2",
  tealDeep: "#1f8578",
  tealBright: "#6ff3e3",
  dark: "#0a1212",
  ink: "#eaf2ee",
  line: "#223030",
  line2: "#334747",
  red: "#ff4d4f",
  mute: "#93a69e",
  surface: "#131a1a",
  box: "#0d1414",
};

const TICKS = 60;

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function easeOut(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOut(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

/** Size the backing store to the CSS box, DPR capped. Returns false if hidden. */
export function sizeHeroCanvas(canvas: HTMLCanvasElement, maxDpr = 2): boolean {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return false;
  const pw = Math.round(width * dpr);
  const ph = Math.round(height * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  return true;
}

function drawFloor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  k: number,
) {
  const left = x - 190 * k;
  const right = x + 200 * k;
  const floorY = y + 186 * k;
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left, floorY);
  ctx.lineTo(right, floorY);
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i <= 10; i += 1) {
    const tx = left + ((right - left) * i) / 10;
    const major = i % 5 === 0;
    ctx.moveTo(tx, floorY);
    ctx.lineTo(tx, floorY + (major ? 8 : 4) * k);
  }
  ctx.stroke();

  ctx.fillStyle = C.mute;
  ctx.font = '500 10px "Geist Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("0", left, floorY + 11 * k);
  ctx.fillText("5", left + ((right - left) * 5) / 10, floorY + 11 * k);
  ctx.fillText("10", right, floorY + 11 * k);
}

function drawRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  k: number,
  stage: number,
  local: number,
) {
  const radius = 150 * k;
  let reveal = 1;
  let filled = 0;
  let passOn = false;

  if (stage === 0) {
    reveal = easeOut(local);
  } else if (stage === 3) {
    filled = easeInOut(clamp01(local / 0.8));
    passOn = local > 0.8;
  }

  const count = Math.round(TICKS * reveal);
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (i / TICKS) * Math.PI * 2;
    const passed = stage === 3 && filled * TICKS > i;
    const isPassTick = i === 0;
    const inner = radius - (isPassTick ? 9 : 5) * k;
    const outer = radius + (isPassTick ? 9 : 5) * k;
    ctx.strokeStyle = passed && stage === 3 ? C.tealBright : C.line2;
    ctx.lineWidth = passed && stage === 3 ? 2 : isPassTick ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
    ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
    ctx.stroke();
  }

  if (stage === 3 && passOn) {
    const cy = y - radius;
    ctx.fillStyle = C.box;
    ctx.beginPath();
    ctx.arc(x, cy, 11 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.tealBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, cy, 11 * k, 0, Math.PI * 2);
    ctx.stroke();
    const t = easeOut(clamp01((local - 0.8) / 0.18));
    ctx.strokeStyle = C.tealBright;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 5 * k, cy);
    ctx.lineTo(x - 1.5 * k, cy + 3.5 * k);
    ctx.lineTo(x + 5.5 * k - (1 - t) * 6 * k, cy - 3.5 * k);
    ctx.stroke();
    ctx.lineCap = "butt";
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawInhaler(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  k: number,
  canOffset: number,
  capReveal: number,
  mouthOpen: number,
) {
  const u = (v: number) => v * k;

  // Cap outline draws in during assembly.
  if (capReveal > 0) {
    const capX = x - u(29);
    const capY = y - u(162) + canOffset;
    const capW = u(58);
    const capH = u(108);
    const perim = 2 * (capW + capH);
    ctx.save();
    ctx.strokeStyle = C.teal;
    ctx.lineWidth = 2;
    ctx.setLineDash([perim * capReveal, perim]);
    roundRect(ctx, capX, capY, capW, capH, u(9));
    ctx.stroke();
    ctx.restore();
  }

  // Canister.
  roundRect(ctx, x - u(22), y - u(150) + canOffset, u(44), u(94), u(6));
  ctx.fillStyle = C.surface;
  ctx.fill();
  ctx.strokeStyle = C.line2;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Red band on the canister.
  ctx.fillStyle = C.red;
  ctx.fillRect(x - u(22), y - u(104) + canOffset, u(44), u(10));

  // Collar.
  roundRect(ctx, x - u(26), y - u(60), u(52), u(18), u(5));
  ctx.fillStyle = C.box;
  ctx.fill();
  ctx.strokeStyle = C.line2;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Actuator body.
  roundRect(ctx, x - u(30), y - u(46), u(60), u(120), u(16));
  ctx.fillStyle = C.tealDeep;
  ctx.fill();
  ctx.strokeStyle = C.teal;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Body highlight.
  roundRect(ctx, x - u(20), y - u(34), u(13), u(70), u(6.5));
  ctx.fillStyle = "rgba(46, 211, 194, 0.4)";
  ctx.fill();

  // Mouthpiece, pointing right.
  roundRect(ctx, x + u(16), y + u(40), u(68), u(32), u(9));
  ctx.fillStyle = C.dark;
  ctx.fill();
  ctx.strokeStyle = C.teal;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Tip opening, opens a little during the breathe-out stage.
  ctx.fillStyle = C.teal;
  ctx.globalAlpha = 0.5 + mouthOpen * 0.5;
  roundRect(ctx, x + u(76), y + u(46) - u(mouthOpen * 3), u(8), u(20 + mouthOpen * 6), u(3));
  ctx.fill();
  ctx.globalAlpha = 1;

  // Base foot.
  roundRect(ctx, x - u(26), y + u(66), u(52), u(10), u(5));
  ctx.fillStyle = C.surface;
  ctx.fill();
  ctx.strokeStyle = C.line2;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawShakeArcs(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  k: number,
  time: number,
  alpha: number,
) {
  if (alpha <= 0) return;
  const pulse = 0.55 + 0.45 * Math.sin(time * 0.012);
  ctx.strokeStyle = C.tealBright;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i += 1) {
    const offset = (38 + i * 12) * k;
    const arcAlpha = alpha * pulse * (1 - i * 0.22);
    ctx.globalAlpha = arcAlpha;
    const span = (26 + i * 6) * k;
    ctx.beginPath();
    ctx.arc(x - offset, y + 8 * k, span, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + offset, y + 8 * k, span, -Math.PI * 0.28, Math.PI * 0.28);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = "butt";
}

function drawBreathOut(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  k: number,
  local: number,
  time: number,
  alpha: number,
) {
  if (alpha <= 0) return;
  ctx.strokeStyle = C.tealBright;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let j = 0; j < 4; j += 1) {
    const phase = (local * 1.2 + j / 4 + ((time * 0.00018) % 1)) % 1;
    const sx = x + (88 + phase * 74) * k;
    const sy = y + (44 + j * 9) * k;
    const len = 26 * k;
    ctx.globalAlpha = alpha * Math.sin(phase * Math.PI) * 0.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + len / 2, sy - 5 * k, sx + len, sy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = "butt";
}

function drawPuff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  k: number,
  local: number,
  alpha: number,
) {
  if (alpha <= 0) return;
  ctx.lineWidth = 2;
  for (let j = 0; j < 4; j += 1) {
    const phase = (easeOut(clamp01(local)) * 1.1 + j / 4) % 1;
    const radius = (8 + phase * 46) * k;
    const cx = x + (92 + phase * 56) * k;
    const cy = y + 56 * k;
    const ringAlpha = (1 - phase) * 0.55 * alpha;
    if (ringAlpha <= 0.01) continue;
    ctx.strokeStyle = "rgba(46, 211, 194, " + ringAlpha.toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -1.1, 1.1);
    ctx.stroke();
  }
}

function drawLabels(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  k: number,
  stage: number,
  local: number,
  labelsAlpha: number,
  mobile: boolean,
) {
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  if (labelsAlpha > 0 && !mobile) {
    ctx.globalAlpha = labelsAlpha;
    ctx.fillStyle = C.mute;
    ctx.font = '500 10px "Geist Mono", ui-monospace, monospace';
    const canLabelX = x + 158 * k;
    const canLabelY = y - 118 * k;
    ctx.fillText("CANISTER", canLabelX, canLabelY);
    ctx.strokeStyle = C.line2;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 30 * k, y - 138 * k);
    ctx.lineTo(canLabelX - 6 * k, canLabelY - 2 * k);
    ctx.stroke();

    const mouthLabelX = x + 46 * k;
    const mouthLabelY = y + 104 * k;
    ctx.fillText("MOUTHPIECE", mouthLabelX, mouthLabelY);
    ctx.beginPath();
    ctx.moveTo(x + 64 * k, y + 76 * k);
    ctx.lineTo(mouthLabelX + 22 * k, mouthLabelY - 9 * k);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (stage === 1) {
    ctx.fillStyle = C.tealBright;
    ctx.font = '500 11px "Geist Mono", ui-monospace, monospace';
    const lx = x - (mobile ? 84 : 128) * k;
    const ly = y - (mobile ? 84 : 70) * k;
    ctx.fillText("SHAKE", lx, ly);
    ctx.fillStyle = C.mute;
    const seconds = (clamp01(local) * 5).toFixed(1);
    ctx.fillText(seconds + " s", lx, ly + 18 * k);
    // Five second ticks.
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = local * 5 > i + 0.5 ? C.teal : C.line2;
      ctx.fillRect(lx + i * 10 * k, ly + 34 * k, 6 * k, 2);
    }
  }

  if (stage === 3) {
    ctx.fillStyle = C.tealBright;
    ctx.font = '500 11px "Geist Mono", ui-monospace, monospace';
    const lx = x - (mobile ? 84 : 128) * k;
    const ly = y - (mobile ? 84 : 70) * k;
    ctx.fillText("PRESS &", lx, ly);
    ctx.fillText("BREATHE", lx, ly + 16 * k);
  }
}

export function drawHeroScene(
  canvas: HTMLCanvasElement,
  progress: number,
  time: number,
  dpr: number,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const safeDpr = dpr > 0 ? dpr : 1;
  const w = canvas.width / safeDpr;
  const h = canvas.height / safeDpr;
  if (w <= 0 || h <= 0) return;

  ctx.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const p = clamp01(progress);
  const mobile = w < 768;
  const stage = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
  const local =
    stage === 0
      ? p / 0.25
      : stage === 1
        ? (p - 0.25) / 0.25
        : stage === 2
          ? (p - 0.5) / 0.25
          : (p - 0.75) / 0.25;

  const shortMobile = mobile && h < 700;
  const cx = mobile ? w * 0.5 : w * 0.7;
  const cy = mobile ? h * (shortMobile ? 0.68 : 0.7) : h * 0.5;
  const k =
    Math.min(
      mobile ? w * 0.58 : w * 0.3,
      mobile ? h * (shortMobile ? 0.24 : 0.36) : h * 0.62,
    ) / 320;
  if (k <= 0) return;

  drawFloor(ctx, cx, cy, k);
  drawRing(ctx, cx, cy, k, stage, local);

  // Inhaler motion and extras per stage.
  let riseY = 0;
  let shakeX = 0;
  let canOffset = 0;
  let capReveal = 0;
  let mouthOpen = 0;
  let labelsAlpha = 0;

  if (stage === 0) {
    riseY = (1 - easeOut(local)) * 24;
    capReveal = easeOut(clamp01(local / 0.7));
    labelsAlpha = easeOut(clamp01((local - 0.35) / 0.5)) * 0.9;
    drawLabels(ctx, cx, cy, k, stage, local, labelsAlpha, mobile);
  } else if (stage === 1) {
    shakeX = Math.sin((time / 1000) * Math.PI * 2 * 9) * 3;
    labelsAlpha = 0.9;
    drawShakeArcs(ctx, cx + shakeX, cy + riseY, k, time, easeOut(clamp01(local / 0.2)));
    drawLabels(ctx, cx, cy, k, stage, local, labelsAlpha, mobile);
  } else if (stage === 2) {
    mouthOpen = easeOut(clamp01(local / 0.3));
    labelsAlpha = 0.9;
    drawBreathOut(ctx, cx, cy, k, local, time, easeOut(clamp01(local / 0.25)));
    drawLabels(ctx, cx, cy, k, stage, local, labelsAlpha, mobile);
  } else {
    canOffset = easeOut(clamp01(local / 0.25)) * 7;
    mouthOpen = 1;
    labelsAlpha = 0.9;
    drawPuff(ctx, cx, cy, k, local, easeOut(clamp01(local / 0.2)));
    drawLabels(ctx, cx, cy, k, stage, local, labelsAlpha, mobile);
  }

  const ox = cx + shakeX;
  const oy = cy + riseY;
  ctx.save();
  drawInhaler(ctx, ox, oy, k, canOffset, capReveal, mouthOpen);
  ctx.restore();

  // Keep final frame composed once p reaches 1.
  if (p >= 1 && stage === 3) {
    drawPuff(ctx, cx, cy, k, 1, 1);
  }
}
