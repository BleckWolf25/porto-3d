/**
 * @file landmarkRegistry.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Compiled spatial exclusion queries and landmark catalog lookup utilities.
 *
 * @description
 * Pre-compiles landmark exclusion circles, oriented rectangles, and bridge deck clearance
 * zones into fast bounding-box and local-space intersection tests used during OSM building
 * filtering, and re-exports presets and the inspectable landmark catalog.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import {
  pointInPolyXZ,
  segmentIntersectsAABB,
  segmentIntersectsCircle,
} from '../geo/polygon2d.ts';
import { lonLatToXZ, type Point2D } from '../geo/projection.ts';
import {
  CAMERA_PRESETS,
  LANDMARK_CATALOG,
  LANDMARK_EXCLUSIONS,
  type CameraPreset,
  type LandmarkCatalogEntry,
  type LandmarkExclusion,
  type LandmarkZone,
} from './exclusionsData.ts';

// ---------- TYPES

interface CompiledExclusion {
  cx: number;
  cz: number;
  rSq: number | null;
  halfW: number;
  halfD: number;
  cosR: number;
  sinR: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  deckClearanceY: number | null;
  namePatterns: string[];
}

// ---------- CONSTANTS

const BRIDGE_CLIP_MARGIN_W = 16;
const BRIDGE_CLIP_MARGIN_D = 60;

const COMPILED_EXCLUSIONS: CompiledExclusion[] = LANDMARK_EXCLUSIONS.map((item) => {
  const xz = lonLatToXZ(item.lon, item.lat);
  const rot = item.rotY ?? 0;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const rSq = item.radius !== undefined ? item.radius * item.radius : null;
  const halfW = item.halfW ?? 0;
  const halfD = item.halfD ?? 0;

  const extX =
    item.radius !== undefined
      ? item.radius
      : Math.abs(halfW * cosR) + Math.abs(halfD * sinR);
  const extZ =
    item.radius !== undefined
      ? item.radius
      : Math.abs(halfW * sinR) + Math.abs(halfD * cosR);

  return {
    cx: xz.x,
    cz: xz.z,
    rSq,
    halfW,
    halfD,
    cosR,
    sinR,
    minX: xz.x - extX,
    maxX: xz.x + extX,
    minZ: xz.z - extZ,
    maxZ: xz.z + extZ,
    deckClearanceY: item.deckClearanceY ?? null,
    namePatterns: (item.namePatterns ?? []).map((p) => p.toLowerCase()),
  };
});

// ---------- HELPER FUNCTIONS

function isPointInsideExclusion(px: number, pz: number, ex: CompiledExclusion): boolean {
  const dx = px - ex.cx;
  const dz = pz - ex.cz;
  if (ex.rSq !== null) {
    return dx * dx + dz * dz <= ex.rSq;
  }
  const localX = dx * ex.cosR - dz * ex.sinR;
  const localZ = dx * ex.sinR + dz * ex.cosR;
  return Math.abs(localX) <= ex.halfW && Math.abs(localZ) <= ex.halfD;
}

function polygonIntersectsExclusion(
  outerShape2D: Point2D[],
  polyMinX: number,
  polyMaxX: number,
  polyMinZ: number,
  polyMaxZ: number,
  ex: CompiledExclusion
): boolean {
  if (polyMaxX < ex.minX || polyMinX > ex.maxX || polyMaxZ < ex.minZ || polyMinZ > ex.maxZ) {
    return false;
  }

  const n = outerShape2D.length;
  if (ex.rSq !== null) {
    for (let i = 0; i < n; i++) {
      const a = outerShape2D[i];
      const b = outerShape2D[(i + 1) % n];
      if (segmentIntersectsCircle(a[0], -a[1], b[0], -b[1], ex.cx, ex.cz, ex.rSq)) {
        return true;
      }
    }
    return pointInPolyXZ(ex.cx, ex.cz, outerShape2D);
  }

  let prevLx = 0;
  let prevLz = 0;
  let firstLx = 0;
  let firstLz = 0;

  for (let i = 0; i < n; i++) {
    const dx = outerShape2D[i][0] - ex.cx;
    const dz = -outerShape2D[i][1] - ex.cz;
    const lx = dx * ex.cosR - dz * ex.sinR;
    const lz = dx * ex.sinR + dz * ex.cosR;

    if (Math.abs(lx) <= ex.halfW && Math.abs(lz) <= ex.halfD) {
      return true;
    }
    if (i === 0) {
      firstLx = lx;
      firstLz = lz;
    } else if (segmentIntersectsAABB(prevLx, prevLz, lx, lz, ex.halfW, ex.halfD)) {
      return true;
    }
    prevLx = lx;
    prevLz = lz;
  }

  if (n > 1 && segmentIntersectsAABB(prevLx, prevLz, firstLx, firstLz, ex.halfW, ex.halfD)) {
    return true;
  }

  return pointInPolyXZ(ex.cx, ex.cz, outerShape2D);
}

// ---------- PUBLIC API / EXPORTS

export { CAMERA_PRESETS, LANDMARK_CATALOG, LANDMARK_EXCLUSIONS };
export type { CameraPreset, LandmarkCatalogEntry, LandmarkExclusion, LandmarkZone };

export function isInsideLandmarkExclusion(lon: number, lat: number): boolean {
  const { x, z } = lonLatToXZ(lon, lat);
  for (let i = 0; i < COMPILED_EXCLUSIONS.length; i++) {
    const ex = COMPILED_EXCLUSIONS[i];
    if (ex.deckClearanceY !== null) continue;
    if (isPointInsideExclusion(x, z, ex)) return true;
  }
  return false;
}

/** True inside a hand-modeled Douro bridge deck envelope (those decks are built by landmarks). */
export function isInsideBridgeDeckEnvelope(x: number, z: number): boolean {
  for (let i = 0; i < COMPILED_EXCLUSIONS.length; i++) {
    const ex = COMPILED_EXCLUSIONS[i];
    if (ex.deckClearanceY === null) continue;
    // OSM decks include parallel carriageways, tram tracks and footways offset from the
    // bridge centreline, plus approaches beyond the span. Clip a wider band so no second
    // deck is drawn over the hand-modeled bridge.
    const dx = x - ex.cx;
    const dz = z - ex.cz;
    if (ex.rSq !== null) {
      const r = Math.sqrt(ex.rSq) + BRIDGE_CLIP_MARGIN_W;
      if (dx * dx + dz * dz <= r * r) return true;
      continue;
    }
    const lx = dx * ex.cosR - dz * ex.sinR;
    const lz = dx * ex.sinR + dz * ex.cosR;
    if (Math.abs(lx) <= ex.halfW + BRIDGE_CLIP_MARGIN_W && Math.abs(lz) <= ex.halfD + BRIDGE_CLIP_MARGIN_D) {
      return true;
    }
  }
  return false;
}

export function isBuildingBlockedByLandmark(
  outerShape2D: Point2D[],
  _centroid2D: Point2D,
  tags: Record<string, string>,
  buildingTopY?: number
): boolean {
  const nameLower = (tags.name ?? '').toLowerCase();
  if (nameLower) {
    for (let i = 0; i < COMPILED_EXCLUSIONS.length; i++) {
      const patterns = COMPILED_EXCLUSIONS[i].namePatterns;
      for (let p = 0; p < patterns.length; p++) {
        if (nameLower.includes(patterns[p])) return true;
      }
    }
  }

  let polyMinX = Infinity;
  let polyMaxX = -Infinity;
  let polyMinZ = Infinity;
  let polyMaxZ = -Infinity;
  for (let i = 0; i < outerShape2D.length; i++) {
    const x = outerShape2D[i][0];
    const z = -outerShape2D[i][1];
    if (x < polyMinX) polyMinX = x;
    if (x > polyMaxX) polyMaxX = x;
    if (z < polyMinZ) polyMinZ = z;
    if (z > polyMaxZ) polyMaxZ = z;
  }

  const isBridgeTag = tags.building === 'bridge' || tags.bridge === 'yes' || tags.man_made === 'bridge';

  for (let e = 0; e < COMPILED_EXCLUSIONS.length; e++) {
    const ex = COMPILED_EXCLUSIONS[e];
    if (ex.deckClearanceY !== null) {
      if (buildingTopY === undefined && !isBridgeTag) continue;
      if (buildingTopY !== undefined && !isBridgeTag && buildingTopY < ex.deckClearanceY - 3.0) {
        continue;
      }
    }
    if (polygonIntersectsExclusion(outerShape2D, polyMinX, polyMaxX, polyMinZ, polyMaxZ, ex)) {
      return true;
    }
  }
  return false;
}
