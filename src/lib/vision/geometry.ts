import type { Box, DetectorBox, FaceInfo, Point } from "../types";

export interface DeviceBoxes {
  body: DetectorBox | null;
  canister: DetectorBox | null;
}

export interface BoxContext {
  hands?: Point[][];
  face?: FaceInfo | null;
}

const MIN_SIDE = 0.02;
const MAX_AREA = 0.6;
const HAND_RADIUS = 0.22;
const MOUTH_RADIUS_FACE_WIDTHS = 2.5;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function boxCenter(box: Box): { x: number; y: number } {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

export function boxArea(box: Box): number {
  return Math.max(0, box.w) * Math.max(0, box.h);
}

export function boxIou(a: Box, b: Box): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = boxArea(a) + boxArea(b) - intersection;
  return union > 0 ? Math.min(1, Math.max(0, intersection / union)) : 0;
}

/** Share of the inner box's area that lies inside the outer box. */
export function boxContainment(inner: Box, outer: Box): number {
  const innerArea = boxArea(inner);
  if (innerArea <= 0) return 0;
  const x1 = Math.max(inner.x, outer.x);
  const y1 = Math.max(inner.y, outer.y);
  const x2 = Math.min(inner.x + inner.w, outer.x + outer.w);
  const y2 = Math.min(inner.y + inner.h, outer.y + outer.h);
  const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return Math.min(1, Math.max(0, intersection / innerArea));
}

/**
 * Tilt from upright in degrees when a canister box is available.
 *
 * The reference point is the bottom-center of the body box, not its center:
 * the mouthpiece widens the body box toward one side, so a hand-held upright
 * inhaler often has the canister box noticeably left or right of the body
 * center. A body box that is clearly wider than tall means the device is held
 * sideways, so the result keeps a sideways floor even if the canister box is
 * near the body center.
 */
export function canisterDeviationDeg(body: Box, canister: Box): number {
  const anchor = { x: body.x + body.w / 2, y: body.y + body.h };
  const center = boxCenter(canister);
  const separation = Math.hypot(center.x - anchor.x, center.y - anchor.y);
  if (separation < Math.max(0.012, body.h * 0.04)) {
    return body.h >= body.w * 1.1 ? 0 : 90;
  }
  const angle = (Math.atan2(Math.abs(center.x - anchor.x), -(center.y - anchor.y)) * 180) / Math.PI;
  const sidewaysFloor = body.h < body.w * 0.85 ? 60 : 0;
  return Math.max(angle, sidewaysFloor);
}

function isPlausibleBox(box: DetectorBox): boolean {
  if (
    !Number.isFinite(box.x) ||
    !Number.isFinite(box.y) ||
    !Number.isFinite(box.w) ||
    !Number.isFinite(box.h) ||
    !Number.isFinite(box.score)
  ) {
    return false;
  }
  if (box.w < MIN_SIDE || box.h < MIN_SIDE) return false;
  if (box.w > 1 || box.h > 1) return false;
  if (box.score <= 0) return false;
  const right = box.x + box.w;
  const bottom = box.y + box.h;
  if (right <= 0 || bottom <= 0 || box.x >= 1 || box.y >= 1) return false;
  return boxArea(box) <= MAX_AREA;
}

function nearestPointDistance(point: { x: number; y: number }, groups: Point[][]): number {
  let best = Infinity;
  for (const group of groups) {
    for (const candidate of group) {
      if (!Number.isFinite(candidate.x) || !Number.isFinite(candidate.y)) continue;
      const distance = Math.hypot(candidate.x - point.x, candidate.y - point.y);
      if (distance < best) best = distance;
    }
  }
  return best;
}

/**
 * Ranks a body-box candidate with its detector score plus weak hand and face
 * context. The detector score stays dominant; context only breaks close calls
 * between several boxes (for example, a poster or a second inhaler in frame).
 */
export function scoreBodyBox(box: DetectorBox, context: BoxContext = {}): number {
  const center = boxCenter(box);
  let score = box.score;

  const hands = context.hands?.filter((group) => group.length >= 21) ?? [];
  if (hands.length > 0) {
    const handDistance = nearestPointDistance(center, hands);
    if (Number.isFinite(handDistance)) {
      score += 0.18 * Math.max(0, 1 - handDistance / HAND_RADIUS);
    }
  }

  const face = context.face;
  if (face && face.faceWidth > 0.01) {
    const mouthDistance = Math.hypot(center.x - face.mouth.x, center.y - face.mouth.y);
    const reach = face.faceWidth * MOUTH_RADIUS_FACE_WIDTHS;
    if (reach > 0) score += 0.06 * Math.max(0, 1 - mouthDistance / reach);
  }

  // Very large boxes are usually background or a hand holding a second item.
  score -= clamp01(boxArea(box) - 0.18) * 0.25;
  return score;
}

function canisterBelongsToBody(canister: DetectorBox, body: DetectorBox): boolean {
  const bodyArea = boxArea(body);
  const canisterArea = boxArea(canister);
  if (bodyArea <= 0 || canisterArea <= 0) return false;
  if (canisterArea > bodyArea * 0.6) return false;
  // A canister measurement can protrude from the body, but a box taller than
  // the body is usually the hand or sleeve extending downward.
  if (canister.h > body.h * 0.85) return false;
  if (canister.w > body.w * 1.15) return false;

  const center = boxCenter(canister);
  const marginX = body.w * 0.3;
  const marginY = body.h * 0.35;
  const nearBody =
    center.x >= body.x - marginX &&
    center.x <= body.x + body.w + marginX &&
    center.y >= body.y - marginY &&
    center.y <= body.y + body.h + marginY;
  if (nearBody) return true;
  if (boxContainment(canister, body) >= 0.2) return true;
  return boxIou(canister, body) >= 0.03;
}

/**
 * Picks one inhaler body and one canister top that belongs to it. A canister
 * box from a different object in frame is ignored rather than paired with the
 * wrong body.
 */
export function associateDetectorBoxes(boxes: DetectorBox[] | null, context: BoxContext = {}): DeviceBoxes {
  if (!boxes || boxes.length === 0) return { body: null, canister: null };

  let body: DetectorBox | null = null;
  let bestBodyScore = -Infinity;
  for (const box of boxes) {
    if (box.label !== "inhaler_body" || !isPlausibleBox(box)) continue;
    const score = scoreBodyBox(box, context);
    if (score > bestBodyScore) {
      body = box;
      bestBodyScore = score;
    }
  }
  if (!body) return { body: null, canister: null };

  let canister: DetectorBox | null = null;
  let bestCanisterScore = -Infinity;
  for (const box of boxes) {
    if (box.label !== "canister_top" || !isPlausibleBox(box)) continue;
    if (!canisterBelongsToBody(box, body)) continue;
    if (box.score > bestCanisterScore) {
      canister = box;
      bestCanisterScore = box.score;
    }
  }
  return { body, canister };
}
