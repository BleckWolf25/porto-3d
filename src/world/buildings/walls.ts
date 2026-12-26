/**
 * @file walls.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Building wall rings, stone gradient foundation skirts, and courtyard-aware cap triangulation.
 *
 * @description
 * Emits exterior and courtyard-hole wall rings across foundation skirts (using vertical stone
 * gradient shading instead of flat black), ground-floor granite plinths, and upper facade tiers,
 * and cleans rings before earcut hole triangulation so courtyard interiors stay genuinely open.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { dedupeAdjacentVertices2D, pointInPoly2D } from '../../geo/polygon2d.ts';
import { ensureCCW2D, ensureCW2D, polygonCentroid2D, polygonSignedArea2D, type Point2D } from '../../geo/projection.ts';
import type { BatchArrays } from '../geometry/meshBatch.ts';
import type { BuildingStyle } from './styles.ts';

// ---------- TYPES

export interface WallUvOptions {
  bayWidth: number;
  cols: number;
  floorHeight: number;
  rows: number;
  minBayEdge: number;
  solidMarginU: number;
  singleRow?: boolean;
  continuousUv?: boolean;
}

// ---------- CONSTANTS

export const FOUNDATION_UV_OPTS: WallUvOptions = {
  bayWidth: 8.0,
  cols: 1,
  floorHeight: 4.0,
  rows: 1,
  minBayEdge: 0,
  solidMarginU: 0.1,
  continuousUv: true,
};

const PLINTH_UV_OPTS: WallUvOptions = {
  bayWidth: 2.6,
  cols: 4,
  floorHeight: 3.4,
  rows: 1,
  minBayEdge: 2.1,
  solidMarginU: 0.045,
  singleRow: true,
};

const HISTORIC_UV_OPTS: WallUvOptions = {
  bayWidth: 2.35,
  cols: 4,
  floorHeight: 3.15,
  rows: 2,
  minBayEdge: 1.85,
  solidMarginU: 0.05,
};

const MODERN_UV_OPTS: WallUvOptions = {
  bayWidth: 2.15,
  cols: 8,
  floorHeight: 3.3,
  rows: 2,
  minBayEdge: 1.6,
  solidMarginU: 0.04,
};

// ---------- PUBLIC API / EXPORTS

export function emitWallRing(
  batch: BatchArrays,
  ring: Point2D[],
  yBottom: number,
  yTop: number,
  uvOpts: WallUvOptions,
  color: THREE.Color
): void {
  emitWallRingGradient(batch, ring, yBottom, yTop, uvOpts, color, color);
}

export function emitWallRingGradient(
  batch: BatchArrays,
  ring: Point2D[],
  yBottom: number,
  yTop: number,
  uvOpts: WallUvOptions,
  colorBottom: THREE.Color,
  colorTop: THREE.Color
): void {
  const h = yTop - yBottom;
  if (h <= 0.05) return;

  const vSpan = uvOpts.continuousUv
    ? h / uvOpts.floorHeight
    : uvOpts.singleRow
      ? 1.0
      : Math.max(1, Math.round(h / uvOpts.floorHeight)) / uvOpts.rows;

  for (let e = 0; e < ring.length; e++) {
    const p0 = ring[e];
    const p1 = ring[(e + 1) % ring.length];
    const segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    if (segLen < 0.1) continue;

    const uSpan = uvOpts.continuousUv
      ? segLen / uvOpts.bayWidth
      : segLen < uvOpts.minBayEdge
        ? uvOpts.solidMarginU
        : Math.max(1, Math.round(segLen / uvOpts.bayWidth)) / uvOpts.cols;

    const ax = p0[0];
    const az = -p0[1];
    const bx = p1[0];
    const bz = -p1[1];

    batch.pushTriVertColors(
      ax, yBottom, az,
      bx, yBottom, bz,
      bx, yTop, bz,
      0, 0, uSpan, 0, uSpan, vSpan,
      colorBottom, colorBottom, colorTop
    );
    batch.pushTriVertColors(
      ax, yBottom, az,
      bx, yTop, bz,
      ax, yTop, az,
      0, 0, uSpan, vSpan, 0, vSpan,
      colorBottom, colorTop, colorTop
    );
  }
}

export function emitTriangulatedCap(
  batch: BatchArrays,
  outer: Point2D[],
  holes2D: Point2D[][],
  y: number,
  color: THREE.Color,
  uvScale = 0.2,
  faceDown = false
): void {
  const cleanOuter = dedupeAdjacentVertices2D(ensureCCW2D(outer), 0.05);
  if (cleanOuter.length < 3) return;
  const outerArea = Math.abs(polygonSignedArea2D(cleanOuter));
  if (outerArea < 0.2) return;

  const validHoles: Point2D[][] = [];
  for (let i = 0; i < holes2D.length; i++) {
    const cleanHole = dedupeAdjacentVertices2D(ensureCW2D(holes2D[i]), 0.05);
    if (cleanHole.length < 3) continue;
    const hArea = Math.abs(polygonSignedArea2D(cleanHole));
    if (hArea < 0.2 || hArea >= outerArea) continue;
    const hCen = polygonCentroid2D(cleanHole);
    if (!pointInPoly2D(hCen[0], hCen[1], cleanOuter) && !pointInPoly2D(cleanHole[0][0], cleanHole[0][1], cleanOuter)) {
      continue;
    }
    validHoles.push(cleanHole);
  }

  const contour = cleanOuter.map(([x, py]) => new THREE.Vector2(x, py));
  const holes = validHoles.map((ring) => ring.map(([x, py]) => new THREE.Vector2(x, py)));
  const flatVerts = [cleanOuter, ...validHoles].flat();
  let tris: number[][];
  try {
    tris = THREE.ShapeUtils.triangulateShape(contour, holes);
  } catch {
    return;
  }

  for (let t = 0; t < tris.length; t++) {
    const [i0, i1, i2] = tris[t];
    const v0 = flatVerts[i0];
    const v1 = flatVerts[i1];
    const v2 = flatVerts[i2];
    if (!v0 || !v1 || !v2) continue;
    if (faceDown) {
      batch.pushTri(
        v0[0], y, -v0[1],
        v2[0], y, -v2[1],
        v1[0], y, -v1[1],
        v0[0] * uvScale, v0[1] * uvScale,
        v2[0] * uvScale, v2[1] * uvScale,
        v1[0] * uvScale, v1[1] * uvScale,
        color
      );
    } else {
      batch.pushTri(
        v0[0], y, -v0[1],
        v1[0], y, -v1[1],
        v2[0], y, -v2[1],
        v0[0] * uvScale, v0[1] * uvScale,
        v1[0] * uvScale, v1[1] * uvScale,
        v2[0] * uvScale, v2[1] * uvScale,
        color
      );
    }
  }
}

export function emitOpenCanopy(
  foundationWalls: BatchArrays,
  roofs: BatchArrays,
  outer: Point2D[],
  holes2D: Point2D[][],
  centroid: Point2D,
  minGround: number,
  eaveY: number,
  style: BuildingStyle
): void {
  const slabThick = 0.55;
  const slabBot = eaveY - slabThick;
  const fasciaUv: WallUvOptions = {
    bayWidth: 6.0,
    cols: 1,
    floorHeight: 2.0,
    rows: 1,
    minBayEdge: 0,
    solidMarginU: 0.1,
    continuousUv: true,
  };
  for (const ring of [outer, ...holes2D]) {
    emitWallRing(foundationWalls, ring, slabBot, eaveY, fasciaUv, style.plinthColor);
  }
  emitTriangulatedCap(roofs, outer, holes2D, eaveY, style.roofColor, 0.2);
  emitTriangulatedCap(foundationWalls, outer, holes2D, slabBot, style.plinthColor, 0.2, true);

  const colStep = Math.max(1, Math.floor(outer.length / 4));
  const postHalf = 0.22;
  const colUv: WallUvOptions = {
    bayWidth: 2,
    cols: 1,
    floorHeight: 4,
    rows: 1,
    minBayEdge: 0,
    solidMarginU: 0.1,
    continuousUv: true,
  };
  for (let v = 0; v < outer.length; v += colStep) {
    const pt = outer[v];
    const px = pt[0] + (centroid[0] - pt[0]) * 0.12;
    const py = pt[1] + (centroid[1] - pt[1]) * 0.12;
    const postRing: Point2D[] = [
      [px - postHalf, py - postHalf],
      [px + postHalf, py - postHalf],
      [px + postHalf, py + postHalf],
      [px - postHalf, py + postHalf],
    ];
    emitWallRingGradient(
      foundationWalls,
      postRing,
      minGround - 2.5,
      slabBot,
      colUv,
      style.foundationBaseColor,
      style.foundationTopColor
    );
  }
}

export function emitBuildingWalls(
  foundationWalls: BatchArrays,
  plinthWalls: BatchArrays,
  upperBatch: BatchArrays,
  outer: Point2D[],
  holes2D: Point2D[][],
  baseY: number,
  maxGround: number,
  minGround: number,
  eaveY: number,
  extraOffset: number,
  style: BuildingStyle,
  lite = false
): void {
  const allRings: Point2D[][] = [outer, ...holes2D];

  if (lite) {
    // Phones skip foundation, plinth, and cornice shells. The facade runs from just below
    // the highest ground point to the eave in one ring, which uses far less memory.
    const upperUvOpts = style.facadeKind === 'modern' ? MODERN_UV_OPTS : HISTORIC_UV_OPTS;
    const wallTop = eaveY - 0.42;
    const wallBase = extraOffset > 0 ? baseY : maxGround - 1.0;
    for (const ring of allRings) {
      emitWallRing(upperBatch, ring, wallBase, wallTop, upperUvOpts, style.wallColor);
    }
    return;
  }

  if (extraOffset > 0) {
    emitTriangulatedCap(foundationWalls, outer, holes2D, baseY, style.foundationTopColor, 0.2, true);
  }

  const upperUvOpts = style.facadeKind === 'modern' ? MODERN_UV_OPTS : HISTORIC_UV_OPTS;
  const corniceH = 0.42;
  const wallTop = eaveY - corniceH;
  const hasShopPlinth =
    style.facadeKind !== 'modern' &&
    extraOffset === 0 &&
    wallTop - maxGround >= 6.2;

  for (const ring of allRings) {
    if (hasShopPlinth) {
      const shopBottom = maxGround - 0.15;
      const shopTop = Math.min(maxGround + 3.35, wallTop - 2.9);
      if (shopBottom > baseY + 0.08) {
        emitWallRingGradient(
          foundationWalls,
          ring,
          baseY,
          shopBottom,
          FOUNDATION_UV_OPTS,
          style.foundationBaseColor,
          style.foundationTopColor
        );
      }
      emitWallRing(plinthWalls, ring, Math.max(baseY, shopBottom), shopTop, PLINTH_UV_OPTS, style.plinthColor);
      emitWallRing(upperBatch, ring, shopTop, wallTop, upperUvOpts, style.wallColor);
    } else if (extraOffset === 0 && maxGround - minGround > 1.0 && wallTop > maxGround + 2.8) {
      emitWallRingGradient(
        foundationWalls,
        ring,
        baseY,
        maxGround,
        FOUNDATION_UV_OPTS,
        style.foundationBaseColor,
        style.foundationTopColor
      );
      emitWallRing(upperBatch, ring, maxGround, wallTop, upperUvOpts, style.wallColor);
    } else {
      if (extraOffset === 0 && maxGround > baseY + 0.08) {
        emitWallRingGradient(
          foundationWalls,
          ring,
          baseY,
          maxGround,
          FOUNDATION_UV_OPTS,
          style.foundationBaseColor,
          style.foundationTopColor
        );
        emitWallRing(upperBatch, ring, maxGround, wallTop, upperUvOpts, style.wallColor);
      } else {
        emitWallRing(upperBatch, ring, baseY, wallTop, upperUvOpts, style.wallColor);
      }
    }
    emitWallRing(foundationWalls, ring, wallTop, eaveY + 0.15, FOUNDATION_UV_OPTS, style.plinthColor);
  }
}
