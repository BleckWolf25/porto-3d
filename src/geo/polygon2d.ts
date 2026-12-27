/**
 * @file polygon2d.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary 2D computational geometry primitives for footprints, earcut sanitization, OBBs, and clipping.
 *
 * @description
 * Implements bounding boxes, ring simplification, duplicate/spike sanitization before earcut
 * triangulation, point-in-polygon with holes, segment-vs-circle/AABB/capsule intersection tests,
 * mitered polygon offsetting, minimum-area oriented bounding boxes, and strict pitched-roof
 * rectangularity eligibility checks.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import { lonLatToXZ, polygonSignedArea2D, type Point2D } from './projection.ts';

// ---------- CONSTANTS

const PITCHED_ROOF_MAX_AREA_M2 = 250;
const PITCHED_ROOF_MIN_AREA_M2 = 12;
const PITCHED_ROOF_MIN_RECTANGULARITY = 0.80;
const PITCHED_ROOF_MAX_VERTICES = 8;
const PITCHED_ROOF_MIN_WIDTH_M = 2.6;

// ---------- TYPES

export interface BBox2D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface OrientedBBox2D {
  width: number;
  depth: number;
  area: number;
  rectangularity: number;
  center: Point2D;
  ux: number;
  uy: number;
}

// ---------- PUBLIC API / EXPORTS

export function computeBBox2D(pts: Point2D[]): BBox2D {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i];
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  return { minX, maxX, minY, maxY };
}

export function dedupeAdjacentVertices2D(pts: Point2D[], eps = 0.05): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i < pts.length; i++) {
    const pt = pts[i];
    if (!Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue;
    if (out.length > 0) {
      const prev = out[out.length - 1];
      if (Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) < eps) continue;
    }
    out.push([pt[0], pt[1]]);
  }
  while (out.length > 2) {
    const first = out[0];
    const last = out[out.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) < eps) {
      out.pop();
    } else {
      break;
    }
  }
  return out;
}

export function sanitizePolygonRingForEarcut(pts: Point2D[], minEdge = 0.12): Point2D[] {
  const deduped = dedupeAdjacentVertices2D(pts, minEdge);
  if (deduped.length <= 3) return deduped;

  const out: Point2D[] = [];
  const n = deduped.length;
  for (let i = 0; i < n; i++) {
    const a = deduped[(i - 1 + n) % n];
    const b = deduped[i];
    const c = deduped[(i + 1) % n];
    const abx = b[0] - a[0];
    const aby = b[1] - a[1];
    const bcx = c[0] - b[0];
    const bcy = c[1] - b[1];
    const l1 = Math.hypot(abx, aby);
    const l2 = Math.hypot(bcx, bcy);
    if (l1 < minEdge || l2 < minEdge) continue;

    // Drop near-collinear points along straight runs and 180-degree backtracking needles
    const cross = Math.abs(abx * bcy - aby * bcx) / (l1 * l2);
    const dot = (abx * bcx + aby * bcy) / (l1 * l2);
    if (cross < 0.015 && dot > 0.99) continue;
    if (cross < 0.02 && dot < -0.995) continue;
    out.push(b);
  }
  return out.length >= 3 ? out : deduped;
}

/** Cleans duplicate vertices and collapses near-collinear shared-node wall points. */
export function cleanAndSimplifyRingXZ(
  ringLonLat: Array<[number, number]>,
  minDist = 0.35
): Point2D[] {
  const pts2D: Point2D[] = [];
  for (let i = 0; i < ringLonLat.length; i++) {
    const [lon, lat] = ringLonLat[i];
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    const { x, z } = lonLatToXZ(lon, lat);
    const y2 = -z;
    if (pts2D.length > 0) {
      const prev = pts2D[pts2D.length - 1];
      if (Math.hypot(x - prev[0], y2 - prev[1]) < minDist) continue;
    }
    pts2D.push([x, y2]);
  }
  while (pts2D.length > 2) {
    const first = pts2D[0];
    const last = pts2D[pts2D.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) < minDist) {
      pts2D.pop();
    } else {
      break;
    }
  }
  if (pts2D.length <= 4) return pts2D;

  const out: Point2D[] = [];
  const n = pts2D.length;
  for (let i = 0; i < n; i++) {
    const a = pts2D[(i - 1 + n) % n];
    const b = pts2D[i];
    const c = pts2D[(i + 1) % n];
    const dx = c[0] - a[0];
    const dy = c[1] - a[1];
    const chord = Math.hypot(dx, dy);
    if (chord < 1e-4) continue;
    const cross = Math.abs((b[0] - a[0]) * dy - (b[1] - a[1]) * dx);
    const perpDist = cross / chord;
    const dot = (b[0] - a[0]) * dx + (b[1] - a[1]) * dy;
    if (perpDist < 0.12 && dot > 0 && dot < chord * chord) {
      continue;
    }
    out.push(b);
  }
  return out.length >= 3 ? out : pts2D;
}

export function pointInPoly2D(px: number, py: number, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function pointInPolygonWithHoles(
  px: number,
  py: number,
  outer: Point2D[],
  holes: Point2D[][]
): boolean {
  if (!pointInPoly2D(px, py, outer)) return false;
  for (let i = 0; i < holes.length; i++) {
    if (pointInPoly2D(px, py, holes[i])) return false;
  }
  return true;
}

export function pointInPolyXZ(px: number, pz: number, polyShape: Point2D[]): boolean {
  return pointInPoly2D(px, -pz, polyShape);
}

export function segmentsIntersect2D(a: Point2D, b: Point2D, c: Point2D, d: Point2D): boolean {
  const ccw = (p1: Point2D, p2: Point2D, p3: Point2D) =>
    (p3[1] - p1[1]) * (p2[0] - p1[0]) > (p2[1] - p1[1]) * (p3[0] - p1[0]);
  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

export function pointToSegmentDistSq2D(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-10) {
    return (px - ax) * (px - ax) + (py - ay) * (py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const qx = ax + dx * t - px;
  const qy = ay + dy * t - py;
  return qx * qx + qy * qy;
}

export function segmentIntersectsCircle(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  rSq: number
): boolean {
  return pointToSegmentDistSq2D(cx, cz, ax, az, bx, bz) <= rSq;
}

export function segmentIntersectsAABB(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  halfW: number,
  halfD: number
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  let t0 = 0;
  let t1 = 1;

  const checks: Array<[number, number]> = [
    [-dx, ax + halfW],
    [dx, halfW - ax],
    [-dz, az + halfD],
    [dz, halfD - az],
  ];

  for (let i = 0; i < 4; i++) {
    const p = checks[i][0];
    const q = checks[i][1];
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

export function offsetPolygon2D(pts: Point2D[], d: number): Point2D[] | null {
  const n = pts.length;
  if (n < 3) return null;
  const origArea = polygonSignedArea2D(pts);
  if (Math.abs(origArea) < 0.5) return null;

  const res: Point2D[] = [];
  const maxLen = Math.abs(d) * 2.4;

  for (let i = 0; i < n; i++) {
    const pPrev = pts[(i - 1 + n) % n];
    const pCurr = pts[i];
    const pNext = pts[(i + 1) % n];

    const e1x = pCurr[0] - pPrev[0];
    const e1y = pCurr[1] - pPrev[1];
    const l1 = Math.hypot(e1x, e1y);
    const e2x = pNext[0] - pCurr[0];
    const e2y = pNext[1] - pCurr[1];
    const l2 = Math.hypot(e2x, e2y);
    if (l1 < 1e-4 || l2 < 1e-4) return null;

    const n1x = -e1y / l1;
    const n1y = e1x / l1;
    const n2x = -e2y / l2;
    const n2y = e2x / l2;

    const bx = n1x + n2x;
    const by = n1y + n2y;
    const bLen = Math.hypot(bx, by);
    if (bLen < 1e-4) {
      res.push([pCurr[0] + n1x * d, pCurr[1] + n1y * d]);
      continue;
    }

    const ux = bx / bLen;
    const uy = by / bLen;
    const cosHalf = ux * n1x + uy * n1y;
    const miterScale = d / Math.max(0.35, cosHalf);
    const clamped = Math.sign(miterScale) * Math.min(Math.abs(miterScale), maxLen);
    res.push([pCurr[0] + ux * clamped, pCurr[1] + uy * clamped]);
  }

  const newArea = polygonSignedArea2D(res);
  if (newArea * origArea <= 0 || Math.abs(newArea) < 0.5) return null;

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const ox = pts[next][0] - pts[i][0];
    const oy = pts[next][1] - pts[i][1];
    const nx = res[next][0] - res[i][0];
    const ny = res[next][1] - res[i][1];
    if (ox * nx + oy * ny <= 0) return null;
  }

  for (let i = 0; i < n; i++) {
    const iNext = (i + 1) % n;
    for (let j = i + 2; j < n; j++) {
      const jNext = (j + 1) % n;
      if (jNext === i) continue;
      if (segmentsIntersect2D(res[i], res[iNext], res[j], res[jNext])) return null;
    }
  }

  return res;
}

export function isConvexCCW(pts: Point2D[]): boolean {
  const n = pts.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const c = pts[(i + 2) % n];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (cross <= 1e-4) return false;
  }
  return true;
}

export function computeOrientedBoundingBox2D(pts: Point2D[]): OrientedBBox2D {
  const n = pts.length;
  if (n < 3) {
    return { width: 0, depth: 0, area: 0, rectangularity: 0, center: [0, 0], ux: 1, uy: 0 };
  }

  const polyArea = Math.abs(polygonSignedArea2D(pts));
  let bestArea = Infinity;
  let bestW = 0;
  let bestD = 0;
  let bestUx = 1;
  let bestUy = 0;
  let bestCenter: Point2D = [0, 0];

  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-5) continue;
    const ux = dx / len;
    const uy = dy / len;
    const vx = -uy;
    const vy = ux;

    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (let k = 0; k < n; k++) {
      const pu = pts[k][0] * ux + pts[k][1] * uy;
      const pv = pts[k][0] * vx + pts[k][1] * vy;
      if (pu < minU) minU = pu;
      if (pu > maxU) maxU = pu;
      if (pv < minV) minV = pv;
      if (pv > maxV) maxV = pv;
    }

    const spanU = maxU - minU;
    const spanV = maxV - minV;
    const obbArea = spanU * spanV;
    if (obbArea < bestArea) {
      bestArea = obbArea;
      bestW = Math.min(spanU, spanV);
      bestD = Math.max(spanU, spanV);
      bestUx = ux;
      bestUy = uy;
      const midU = (minU + maxU) * 0.5;
      const midV = (minV + maxV) * 0.5;
      bestCenter = [midU * ux + midV * vx, midU * uy + midV * vy];
    }
  }

  if (!Number.isFinite(bestArea) || bestArea < 1e-6) {
    return { width: 0, depth: 0, area: 0, rectangularity: 0, center: [0, 0], ux: 1, uy: 0 };
  }

  return {
    width: bestW,
    depth: bestD,
    area: bestArea,
    rectangularity: Math.min(1, polyArea / bestArea),
    center: bestCenter,
    ux: bestUx,
    uy: bestUy,
  };
}

export function isEligibleForPitchedRoof(
  outer: Point2D[],
  holes2D: Point2D[][],
  area: number,
  explicitPitched = false
): boolean {
  if (holes2D.length > 0) return false;
  const maxArea = explicitPitched ? 1800 : PITCHED_ROOF_MAX_AREA_M2;
  if (area < PITCHED_ROOF_MIN_AREA_M2 || area >= maxArea) return false;
  if (outer.length < 4 || outer.length > (explicitPitched ? 14 : PITCHED_ROOF_MAX_VERTICES)) return false;
  const obb = computeOrientedBoundingBox2D(outer);
  if (obb.width < PITCHED_ROOF_MIN_WIDTH_M) return false;
  if (obb.rectangularity < (explicitPitched ? 0.62 : PITCHED_ROOF_MIN_RECTANGULARITY)) return false;
  return true;
}

/** True when OSM says the roof is not flat (gabled, hipped, pyramidal, skillion, ...). */
export function hasExplicitPitchedRoofTag(tags: Record<string, string>): boolean {
  const shape = (tags['roof:shape'] ?? '').trim().toLowerCase();
  return (
    shape !== '' &&
    shape !== 'flat' &&
    shape !== 'no' &&
    shape !== 'many'
  );
}

export function findSafeInteriorPoint(
  centroid: Point2D,
  outer: Point2D[],
  holes: Point2D[][]
): Point2D | null {
  if (pointInPolygonWithHoles(centroid[0], centroid[1], outer, holes)) {
    return centroid;
  }
  const box = computeBBox2D(outer);
  for (let sy = 0.25; sy <= 0.75; sy += 0.25) {
    for (let sx = 0.25; sx <= 0.75; sx += 0.25) {
      const px = box.minX + (box.maxX - box.minX) * sx;
      const py = box.minY + (box.maxY - box.minY) * sy;
      if (pointInPolygonWithHoles(px, py, outer, holes)) {
        return [px, py];
      }
    }
  }
  return null;
}
