/**
 * Blocky vortex transition (PowerPoint "Vortex" style), drawn on a 2D canvas.
 * All values are CSS pixels; the caller scales the context by the DPR.
 */

const TAU = Math.PI * 2;

export type VortexTileKind = 0 | 1 | 2;

export interface VortexTile {
  ox: number;
  oy: number;
  r: number;
  base: number;
  kind: VortexTileKind;
  size: number;
}

export interface VortexGrid {
  w: number;
  h: number;
  cx: number;
  cy: number;
  maxR: number;
  cell: number;
  tiles: VortexTile[];
}

/** Dark block, ink highlight, teal highlight. All from the site palette. */
const TILE_COLORS = ["#0b1010", "rgba(234,242,238,0.9)", "rgba(46,211,194,0.92)"];

function hash(col: number, row: number): number {
  let x = (col * 374761393 + row * 668265263) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return ((x >>> 0) % 10000) / 10000;
}

function easeInCubic(x: number): number {
  return x * x * x;
}

function easeInQuad(x: number): number {
  return x * x;
}

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}

/** Tile table for the current card size. Precomputed once per resize. */
export function buildVortexGrid(w: number, h: number): VortexGrid {
  const cell = Math.min(28, Math.max(14, Math.round(Math.min(w, h) / 22)));
  const cols = Math.ceil(w / cell) + 2;
  const rows = Math.ceil(h / cell) + 2;
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.hypot(cx, cy) || 1;
  const startX = -((cols - 1) * cell) / 2;
  const startY = -((rows - 1) * cell) / 2;
  const size = cell * 0.95;
  const tiles: VortexTile[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const ox = startX + col * cell;
      const oy = startY + row * cell;
      const r = Math.min(1, Math.hypot(ox, oy) / maxR);
      const base = Math.atan2(oy, ox);
      const value = hash(col, row);
      // Checker bands become spiral arms once the inner tiles rotate faster.
      const band = ((col + row) & 1) === 0;
      const kind: VortexTileKind = band ? (value < 0.22 ? 2 : 1) : 0;
      tiles.push({ ox, oy, r, base, kind, size });
    }
  }

  return { w, h, cx, cy, maxR, cell, tiles };
}

/**
 * Draw one frame. `t` runs from 0 (start) to 1 (done). Phase A pulls the blocks into a
 * spiral; the caller swaps the slide at t = 0.5; phase B spins them back out.
 */
export function drawVortex(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  grid: VortexGrid,
  dpr: number,
  tRaw: number,
): void {
  const t = Math.min(1, Math.max(0, tRaw));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let radiusFactor: number;
  let turn: number;
  let alpha: number;
  let revealR = 0;

  if (t < 0.5) {
    const u = t / 0.5;
    radiusFactor = 1 - easeInCubic(u) * 0.25;
    turn = easeInQuad(u) * 2.0;
    alpha = Math.min(1, t / 0.12);
  } else {
    const v = (t - 0.5) / 0.5;
    radiusFactor = 0.75 + easeOutCubic(v) * 0.37;
    turn = 2.0 + (1 - Math.pow(1 - v, 2)) * 0.7;
    alpha = v > 0.7 ? 1 - (v - 0.7) / 0.3 : 1;
    revealR = v * 1.2;
  }

  // Dark scrim under the blocks so the slide swap stays hidden in the gaps.
  ctx.fillStyle = `rgba(7,10,10,${(0.72 * alpha).toFixed(3)})`;
  ctx.fillRect(0, 0, grid.w, grid.h);

  // Faint teal core glow.
  const glowR = grid.cell * 5;
  const glow = ctx.createRadialGradient(grid.cx, grid.cy, 0, grid.cx, grid.cy, glowR);
  glow.addColorStop(0, `rgba(46,211,194,${(0.16 * alpha).toFixed(3)})`);
  glow.addColorStop(1, "rgba(46,211,194,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(grid.cx - glowR, grid.cy - glowR, glowR * 2, glowR * 2);

  ctx.globalAlpha = alpha;
  for (const tile of grid.tiles) {
    if (revealR > 0 && tile.r < revealR) continue;
    const theta = tile.base + (turn * TAU) / (0.25 + tile.r);
    const radius = radiusFactor * tile.r * grid.maxR;
    const x = grid.cx + radius * Math.cos(theta);
    const y = grid.cy + radius * Math.sin(theta);
    const half = tile.size / 2;
    ctx.fillStyle = TILE_COLORS[tile.kind];
    ctx.fillRect(x - half, y - half, tile.size, tile.size);
  }
  ctx.globalAlpha = 1;
}
