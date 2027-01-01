/**
 * Fine dust dissolve, drawn on a 2D canvas. All values are CSS pixels; the caller
 * applies the DPR. Colours come only from the site palette tokens.
 */

const TAU = Math.PI * 2;

export interface DustRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DustParticle {
  x: number;
  y: number;
  size: number;
  color: string;
  delay: number;
  vx: number;
  vy: number;
  curlAmp: number;
  curlFreq: number;
  curlPhase: number;
  life: number;
  alpha: number;
}

export interface DustField {
  w: number;
  h: number;
  duration: number;
  particles: DustParticle[];
}

/** Deterministic PRNG seeded per run so the look is stable and repeatable. */
export function makeRandom(seed: number): () => number {
  let a = (seed | 0) + 0x6d2b79f5;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INK = "234,242,238";
const BODY = "195,210,204";
const MUTE = "147,166,158";
const TEAL = "46,211,194";
const TEAL_BRIGHT = "111,243,227";

function pickColor(rand: () => number): { color: string; alpha: number } {
  const roll = rand();
  if (roll < 0.6) {
    // Ink or body, individually faint.
    const channel = rand() < 0.6 ? INK : BODY;
    return { color: channel, alpha: 0.42 + rand() * 0.28 };
  }
  if (roll < 0.85) {
    return { color: MUTE, alpha: 0.38 + rand() * 0.26 };
  }
  // A small share of teal; never bright enough to read as sparkles.
  const channel = rand() < 0.6 ? TEAL : TEAL_BRIGHT;
  return { color: channel, alpha: 0.48 + rand() * 0.22 };
}

function pickSize(rand: () => number): number {
  if (rand() < 0.1) return 2.6 + rand() * 0.4;
  return 1.3 + rand() * 1.5;
}

/** Sample a point in a rect, denser near the edges and the upper half. */
function samplePoint(rect: DustRect, rand: () => number): { x: number; y: number; yn: number } {
  let ux = rand();
  let uy = rand();
  // Edge preference: pull half the samples into the outer bands of the box.
  if (rand() < 0.5) {
    ux = rand() < 0.5 ? ux * 0.28 : 1 - (1 - ux) * 0.28;
  }
  if (rand() < 0.5) {
    uy = rand() < 0.5 ? uy * 0.28 : 1 - (1 - uy) * 0.28;
  }
  // Upper half preference: bias toward the top of the box.
  uy = Math.pow(uy, 1.35);
  return { x: rect.x + ux * rect.w, y: rect.y + uy * rect.h, yn: uy };
}

export function buildDustField({
  w,
  h,
  runId,
  duration,
  figure,
  copy,
  count,
}: {
  w: number;
  h: number;
  runId: number;
  duration: number;
  figure: DustRect;
  copy: DustRect;
  count: number;
}): DustField {
  const rand = makeRandom(runId * 7919 + 104729);
  const particles: DustParticle[] = [];
  const birthSpan = duration * 0.55;
  const scale = duration / 1150;

  for (let i = 0; i < count; i += 1) {
    const useFigure = rand() < 0.7;
    const source = useFigure ? figure : copy;
    if (source.w <= 0 || source.h <= 0) continue;
    const point = samplePoint(source, rand);
    const { color, alpha } = pickColor(rand);

    // Births sweep gently from top to bottom, with some random scatter.
    const delay =
      birthSpan * Math.min(0.98, Math.max(0, 0.55 * rand() + 0.45 * point.yn));
    const maxLife = Math.max(140, duration - delay - 20);
    const life = Math.min(maxLife, (0.45 + rand() * 0.45) * 1000 * (0.9 + 0.1 * scale));
    const speed = 18 + rand() * 52;
    // A light draught to the right, like ash in still air.
    const drift = 4 + rand() * 18;
    const wavelength = 0.5 + rand() * 0.7;

    particles.push({
      x: point.x,
      y: point.y,
      size: pickSize(rand),
      color,
      delay,
      vx: drift,
      vy: -speed,
      curlAmp: 4 + rand() * 6,
      curlFreq: TAU / wavelength,
      curlPhase: rand() * TAU,
      life: Math.max(160, life),
      alpha: alpha * Math.min(1, 1.15 - point.yn * 0.15),
    });
  }

  return { w, h, duration, particles };
}

const HOLD_SHARE = 1 / 3;

/** Draw one frame. `t` runs from 0 (start) to 1 (done). No DOM reads here. */
export function drawDissolve(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  field: DustField,
  dpr: number,
  tRaw: number,
): void {
  const t = Math.min(1, Math.max(0, tRaw));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const elapsed = t * field.duration;

  for (const p of field.particles) {
    const age = elapsed - p.delay;
    if (age < 0) continue;
    const life = p.life;
    if (age >= life) continue;
    const u = age / life;
    // Hold through the first third, then ease out to zero.
    const fade =
      u < HOLD_SHARE ? 1 : Math.pow(1 - (u - HOLD_SHARE) / (1 - HOLD_SHARE), 1.8);
    // A soft one-frame birth ramp, no flash.
    const birth = Math.min(1, age / 60);
    const alpha = p.alpha * fade * (0.55 + 0.45 * birth);
    if (alpha <= 0.01) continue;

    const seconds = age / 1000;
    const sway =
      p.curlAmp * (Math.sin(p.curlFreq * seconds + p.curlPhase) - Math.sin(p.curlPhase));
    const x = p.x + p.vx * seconds + sway;
    const y = p.y + p.vy * seconds;
    const size = p.size * (1 - 0.4 * u);
    if (x < -4 || x > field.w + 4 || y < -4 || y > field.h + 4) continue;

    ctx.fillStyle = `rgba(${p.color},${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, size / 2, 0, TAU);
    ctx.fill();
  }
}
