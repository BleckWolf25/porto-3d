/**
 * @file roofs.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Building roof geometry generators enforcing rectangularity limits and courtyard holes.
 *
 * @description
 * Generates hipped and pitched terracotta roofs strictly on small, roughly rectangular footprints
 * (< 250 m2, no courtyards, high rectangularity), while larger, irregular, curved, or courtyard
 * footprints receive flat roofs with offset parapet walls, courtyard parapets, and penthouses.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import {
  findSafeInteriorPoint,
  hasExplicitPitchedRoofTag,
  isConvexCCW,
  isEligibleForPitchedRoof,
  offsetPolygon2D,
  pointInPoly2D,
  pointInPolygonWithHoles,
  segmentsIntersect2D,
} from '../../geo/polygon2d.ts';
import { ensureCCW2D, ensureCW2D, type Point2D } from '../../geo/projection.ts';
import type { BatchArrays } from '../geometry/meshBatch.ts';
import type { BuildingStyle } from './styles.ts';
import { FOUNDATION_UV_OPTS, emitTriangulatedCap, emitWallRing } from './walls.ts';

// ---------- HELPER FUNCTIONS

function emitSlopedRoofFace(
  roofs: BatchArrays,
  p0: Point2D,
  p1: Point2D,
  r0: Point2D,
  r1: Point2D,
  eaveY: number,
  peakY: number,
  roofColor: THREE.Color,
  tileScale = 0.24
): void {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return;
  const ex = dx / len;
  const ey = dy / len;
  const nx = -ey;
  const ny = ex;
  const rise = peakY - eaveY;

  const u0 = 0;
  const u1 = len * tileScale;
  const ur0 = ((r0[0] - p0[0]) * ex + (r0[1] - p0[1]) * ey) * tileScale;
  const ur1 = ((r1[0] - p0[0]) * ex + (r1[1] - p0[1]) * ey) * tileScale;

  const perp0 = Math.abs((r0[0] - p0[0]) * nx + (r0[1] - p0[1]) * ny);
  const perp1 = Math.abs((r1[0] - p0[0]) * nx + (r1[1] - p0[1]) * ny);
  const vr0 = Math.hypot(perp0, rise) * tileScale;
  const vr1 = Math.hypot(perp1, rise) * tileScale;

  if (Math.hypot(r0[0] - r1[0], r0[1] - r1[1]) < 1e-3) {
    roofs.pushTri(
      p0[0], eaveY, -p0[1],
      p1[0], eaveY, -p1[1],
      r0[0], peakY, -r0[1],
      u0, 0, u1, 0, ur0, vr0,
      roofColor
    );
  } else {
    roofs.pushTri(
      p0[0], eaveY, -p0[1],
      p1[0], eaveY, -p1[1],
      r1[0], peakY, -r1[1],
      u0, 0, u1, 0, ur1, vr1,
      roofColor
    );
    roofs.pushTri(
      p0[0], eaveY, -p0[1],
      r1[0], peakY, -r1[1],
      r0[0], peakY, -r0[1],
      u0, 0, ur1, vr1, ur0, vr0,
      roofColor
    );
  }
}

function emitHipRoofForQuad(
  roofs: BatchArrays,
  eaveOuter: Point2D[],
  eaveY: number,
  peakY: number,
  roofColor: THREE.Color
): boolean {
  if (eaveOuter.length !== 4 || !isConvexCCW(eaveOuter)) return false;

  let bestLen = 0;
  let ux = 1;
  let uy = 0;
  for (let i = 0; i < 4; i++) {
    const a = eaveOuter[i];
    const b = eaveOuter[(i + 1) % 4];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len > bestLen) {
      bestLen = len;
      ux = dx / len;
      uy = dy / len;
    }
  }
  const vx = -uy;
  const vy = ux;

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (const p of eaveOuter) {
    const pu = p[0] * ux + p[1] * uy;
    const pv = p[0] * vx + p[1] * vy;
    if (pu < minU) minU = pu;
    if (pu > maxU) maxU = pu;
    if (pv < minV) minV = pv;
    if (pv > maxV) maxV = pv;
  }

  const lenSpan = maxU - minU;
  const widSpan = maxV - minV;
  if (lenSpan < widSpan * 1.12) return false;

  const midV = (minV + maxV) * 0.5;
  const inset = Math.min(lenSpan * 0.4, widSpan * 0.55);
  const u0 = minU + inset;
  const u1 = maxU - inset;
  if (u1 - u0 < 1.0) return false;

  const r0: Point2D = [u0 * ux + midV * vx, u0 * uy + midV * vy];
  const r1: Point2D = [u1 * ux + midV * vx, u1 * uy + midV * vy];

  if (!pointInPoly2D(r0[0], r0[1], eaveOuter) || !pointInPoly2D(r1[0], r1[1], eaveOuter)) {
    return false;
  }

  const assign = eaveOuter.map((p) => {
    const d0 = Math.hypot(p[0] - r0[0], p[1] - r0[1]);
    const d1 = Math.hypot(p[0] - r1[0], p[1] - r1[1]);
    return d0 <= d1 ? 0 : 1;
  });

  if (!assign.includes(0) || !assign.includes(1)) return false;

  for (let i = 0; i < 4; i++) {
    const p0 = eaveOuter[i];
    const p1 = eaveOuter[(i + 1) % 4];
    const rStart = assign[i] === 0 ? r0 : r1;
    const rEnd = assign[(i + 1) % 4] === 0 ? r0 : r1;
    emitSlopedRoofFace(roofs, p0, p1, rStart, rEnd, eaveY, peakY, roofColor);
  }

  return true;
}

function emitSlopedDeckRoof(
  roofs: BatchArrays,
  eaveOuter: Point2D[],
  eaveHoles: Point2D[][],
  eaveY: number,
  peakY: number,
  slopeRun: number,
  roofColor: THREE.Color
): boolean {
  const insetOuter = offsetPolygon2D(eaveOuter, slopeRun);
  if (!insetOuter) return false;

  const expandedHoles: Point2D[][] = [];
  for (let h = 0; h < eaveHoles.length; h++) {
    const exp = offsetPolygon2D(eaveHoles[h], slopeRun);
    if (!exp) return false;
    for (let k = 0; k < exp.length; k++) {
      if (!pointInPoly2D(exp[k][0], exp[k][1], insetOuter)) return false;
      const kNext = (k + 1) % exp.length;
      for (let e = 0; e < insetOuter.length; e++) {
        if (segmentsIntersect2D(exp[k], exp[kNext], insetOuter[e], insetOuter[(e + 1) % insetOuter.length])) {
          return false;
        }
      }
    }
    expandedHoles.push(exp);
  }

  for (let i = 0; i < eaveOuter.length; i++) {
    const next = (i + 1) % eaveOuter.length;
    emitSlopedRoofFace(roofs, eaveOuter[i], eaveOuter[next], insetOuter[i], insetOuter[next], eaveY, peakY, roofColor);
  }
  for (let h = 0; h < eaveHoles.length; h++) {
    const hole = eaveHoles[h];
    const exp = expandedHoles[h];
    for (let i = 0; i < hole.length; i++) {
      const next = (i + 1) % hole.length;
      emitSlopedRoofFace(roofs, hole[i], hole[next], exp[i], exp[next], eaveY, peakY, roofColor);
    }
  }

  emitTriangulatedCap(roofs, insetOuter, expandedHoles, peakY, roofColor, 0.2);
  return true;
}

// ---------- PUBLIC API / EXPORTS

export function emitBuildingRoof(
  foundationWalls: BatchArrays,
  roofs: BatchArrays,
  outer: Point2D[],
  holes2D: Point2D[][],
  centroid: Point2D,
  area: number,
  height: number,
  roofHeight: number,
  eaveY: number,
  seed: number,
  style: BuildingStyle,
  tags: Record<string, string> = {}
): void {
  const allowPitched =
    !style.flatRoof &&
    roofHeight > 0.3 &&
    isEligibleForPitchedRoof(outer, holes2D, area, hasExplicitPitchedRoofTag(tags));

  if (allowPitched) {
    const peakY = eaveY + 0.15 + roofHeight;
    const eaveOuter = offsetPolygon2D(outer, -0.26) ?? outer;

    if (eaveOuter !== outer) {
      emitTriangulatedCap(foundationWalls, eaveOuter, [ensureCW2D(outer)], eaveY + 0.15, style.plinthColor, 0.2, true);
    }

    let pitchedDone = false;
    if (eaveOuter.length === 4) {
      pitchedDone = emitHipRoofForQuad(roofs, eaveOuter, eaveY + 0.15, peakY, style.roofColor);
    }
    if (!pitchedDone && eaveOuter.length <= 6 && isConvexCCW(eaveOuter)) {
      const safeCen = findSafeInteriorPoint(centroid, eaveOuter, []);
      if (safeCen) {
        for (let e = 0; e < eaveOuter.length; e++) {
          const p0 = eaveOuter[e];
          const p1 = eaveOuter[(e + 1) % eaveOuter.length];
          emitSlopedRoofFace(roofs, p0, p1, safeCen, safeCen, eaveY + 0.15, peakY, style.roofColor);
        }
        pitchedDone = true;
      }
    }
    if (!pitchedDone) {
      const slopeRun = Math.max(1.8, Math.min(3.8, roofHeight * 1.35));
      pitchedDone = emitSlopedDeckRoof(roofs, eaveOuter, [], eaveY + 0.15, peakY, slopeRun, style.roofColor);
    }
    if (!pitchedDone) {
      emitTriangulatedCap(roofs, outer, holes2D, eaveY + 0.15, style.roofColor, 0.2);
    }

    if (area > 65 && seed % 3 === 0) {
      const safePt = findSafeInteriorPoint(centroid, outer, holes2D);
      if (safePt) {
        const chX = safePt[0] + ((seed % 5) - 2) * 0.45;
        const chY = safePt[1] + (((seed >> 3) % 5) - 2) * 0.45;
        if (pointInPolygonWithHoles(chX, chY, outer, holes2D)) {
          const chRing: Point2D[] = [
            [chX - 0.5, chY - 0.35],
            [chX + 0.5, chY - 0.35],
            [chX + 0.5, chY + 0.35],
            [chX - 0.5, chY + 0.35],
          ];
          const chTop = peakY + 0.9;
          emitWallRing(foundationWalls, chRing, eaveY, chTop, FOUNDATION_UV_OPTS, style.plinthColor);
          emitTriangulatedCap(foundationWalls, chRing, [], chTop, style.foundationTopColor, 0.5);
        }
      }
    }
    return;
  }

  // Flat parapet roof for large (> 250 m2), irregular, curved, or courtyard buildings
  const parapetH = height > 6 ? 0.68 : 0.28;
  const roofDeckY = eaveY + 0.15;
  const parapetTopY = roofDeckY + parapetH;
  const innerOuter = offsetPolygon2D(outer, 0.45);
  const innerHoles = holes2D.map((h) => offsetPolygon2D(h, 0.45));

  if (innerOuter && innerHoles.every(Boolean)) {
    const validInnerHoles = innerHoles as Point2D[][];
    emitWallRing(foundationWalls, outer, roofDeckY, parapetTopY, FOUNDATION_UV_OPTS, style.plinthColor);
    emitWallRing(foundationWalls, innerOuter, roofDeckY, parapetTopY, FOUNDATION_UV_OPTS, style.plinthColor);
    emitTriangulatedCap(foundationWalls, outer, [ensureCW2D(innerOuter)], parapetTopY, style.plinthColor, 0.25);

    for (let h = 0; h < holes2D.length; h++) {
      emitWallRing(foundationWalls, holes2D[h], roofDeckY, parapetTopY, FOUNDATION_UV_OPTS, style.plinthColor);
      emitWallRing(foundationWalls, validInnerHoles[h], roofDeckY, parapetTopY, FOUNDATION_UV_OPTS, style.plinthColor);
      emitTriangulatedCap(foundationWalls, ensureCCW2D(validInnerHoles[h]), [holes2D[h]], parapetTopY, style.plinthColor, 0.25);
    }

    emitTriangulatedCap(roofs, innerOuter, validInnerHoles, roofDeckY, style.roofColor, 0.15);
  } else {
    emitTriangulatedCap(roofs, outer, holes2D, roofDeckY, style.roofColor, 0.15);
  }

  if (height > 18 && area > 350) {
    const safePt = findSafeInteriorPoint(centroid, outer, holes2D);
    if (safePt) {
      const pw = Math.min(7, Math.sqrt(area) * 0.16);
      const pd = pw * 0.85;
      const ph = 2.6;
      const boxRing: Point2D[] = [
        [safePt[0] - pw, safePt[1] - pd],
        [safePt[0] + pw, safePt[1] - pd],
        [safePt[0] + pw, safePt[1] + pd],
        [safePt[0] - pw, safePt[1] + pd],
      ];
      if (boxRing.every(([bx, by]) => pointInPolygonWithHoles(bx, by, outer, holes2D))) {
        emitWallRing(foundationWalls, boxRing, roofDeckY, roofDeckY + ph, FOUNDATION_UV_OPTS, style.plinthColor);
        emitTriangulatedCap(roofs, boxRing, [], roofDeckY + ph, style.roofColor, 0.2);
      }
    }
  }
}
