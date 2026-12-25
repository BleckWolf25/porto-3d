/**
 * @file douroChannel.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Analytical Douro estuary centerline and Atlantic coastline signed-distance sampler.
 *
 * @description
 * Models the baseline Douro river corridor from Freixo past Ribeira and Arrábida out to Foz
 * and the Atlantic coastline, providing riverbank quay weights and signed distance fields
 * that cooperate with stitched OSM water polygons during terrain vertex clamping.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import { lonLatToXZ, type XZCoord } from '../geo/projection.ts';

// ---------- TYPES
export interface DouroWaypoint {
  lon: number;
  lat: number;
  halfWidth: number;
  quayNorth: number;
  quaySouth: number;
  x: number;
  z: number;
}

export interface DouroSample {
  isWater: boolean;
  isOcean: boolean;
  signedDist: number;
  halfWidth: number;
  quayWeight: number;
  bankSide: number;
}

// ---------- CONSTANTS

// One full water-wave texture tile covers this many meters on every water surface.
export const WATER_UV_METERS = 30;

const CENTERLINE_WGS84 = [
  { lon: -8.5450, lat: 41.1450, halfWidth: 165, quayNorth: 0, quaySouth: 0 },
  { lon: -8.5640, lat: 41.1436, halfWidth: 160, quayNorth: 0, quaySouth: 0 },
  { lon: -8.5750, lat: 41.1422, halfWidth: 155, quayNorth: 0, quaySouth: 0 },
  { lon: -8.5809, lat: 41.1417, halfWidth: 145, quayNorth: 0, quaySouth: 0 },
  { lon: -8.5900, lat: 41.1394, halfWidth: 135, quayNorth: 0, quaySouth: 0 },
  { lon: -8.5953, lat: 41.1389, halfWidth: 120, quayNorth: 0, quaySouth: 0 },
  { lon: -8.5972, lat: 41.1397, halfWidth: 112, quayNorth: 0, quaySouth: 0 },
  { lon: -8.6017, lat: 41.1411, halfWidth: 102, quayNorth: 0, quaySouth: 0 },
  { lon: -8.6062, lat: 41.1404, halfWidth: 94, quayNorth: 1, quaySouth: 1 },
  { lon: -8.6093, lat: 41.13965, halfWidth: 82, quayNorth: 1, quaySouth: 1 },
  { lon: -8.6132, lat: 41.1392, halfWidth: 104, quayNorth: 1, quaySouth: 1 },
  { lon: -8.6162, lat: 41.1391, halfWidth: 98, quayNorth: 1, quaySouth: 1 },
  { lon: -8.6190, lat: 41.1401, halfWidth: 112, quayNorth: 1, quaySouth: 0.8 },
  { lon: -8.6222, lat: 41.1417, halfWidth: 116, quayNorth: 1, quaySouth: 0.5 },
  { lon: -8.6305, lat: 41.1442, halfWidth: 145, quayNorth: 0.8, quaySouth: 0 },
  { lon: -8.6403, lat: 41.1476, halfWidth: 185, quayNorth: 0.4, quaySouth: 0 },
  { lon: -8.6495, lat: 41.1462, halfWidth: 230, quayNorth: 0.3, quaySouth: 0 },
  { lon: -8.6590, lat: 41.1450, halfWidth: 295, quayNorth: 0.4, quaySouth: 0 },
  { lon: -8.6695, lat: 41.1452, halfWidth: 245, quayNorth: 0.5, quaySouth: 0 },
  { lon: -8.6768, lat: 41.1452, halfWidth: 230, quayNorth: 0.4, quaySouth: 0 },
  { lon: -8.6980, lat: 41.1440, halfWidth: 950, quayNorth: 0, quaySouth: 0 },
];

export const DOURO_CHANNEL_POINTS: DouroWaypoint[] = CENTERLINE_WGS84.map((pt) => {
  const xz = lonLatToXZ(pt.lon, pt.lat);
  return { ...pt, x: xz.x, z: xz.z };
});

const COASTLINE_NORTH_WGS84 = [
  { lon: -8.6768, lat: 41.1467 },
  { lon: -8.6788, lat: 41.1505 },
  { lon: -8.6815, lat: 41.1560 },
  { lon: -8.6852, lat: 41.1620 },
  { lon: -8.6889, lat: 41.1680 },
  { lon: -8.6895, lat: 41.1750 },
  { lon: -8.6892, lat: 41.2050 },
];

const COASTLINE_SOUTH_WGS84 = [
  { lon: -8.6710, lat: 41.1422 },
  { lon: -8.6688, lat: 41.1370 },
  { lon: -8.6660, lat: 41.1290 },
  { lon: -8.6635, lat: 41.1155 },
  { lon: -8.6615, lat: 41.0950 },
];

export const COAST_NORTH_XZ: XZCoord[] = COASTLINE_NORTH_WGS84.map((p) => lonLatToXZ(p.lon, p.lat));
export const COAST_SOUTH_XZ: XZCoord[] = COASTLINE_SOUTH_WGS84.map((p) => lonLatToXZ(p.lon, p.lat));

const FOZ_MOUTH_X = lonLatToXZ(-8.6768, 41.1452).x;

// ---------- PUBLIC API / EXPORTS

export function getCoastlineXAtZ(z: number): number {
  const pts = z <= 0 ? COAST_NORTH_XZ : COAST_SOUTH_XZ;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const minZ = Math.min(a.z, b.z);
    const maxZ = Math.max(a.z, b.z);
    if (z >= minZ && z <= maxZ) {
      const t = Math.abs(b.z - a.z) < 1e-4 ? 0 : (z - a.z) / (b.z - a.z);
      return a.x + (b.x - a.x) * t;
    }
  }
  return z < pts[0].z ? pts[0].x : pts[pts.length - 1].x;
}

export function sampleDouroChannel(x: number, z: number): DouroSample {
  if (x <= FOZ_MOUTH_X + 520) {
    const coastX = getCoastlineXAtZ(z);
    if (x < coastX) {
      const seaDist = coastX - x;
      return {
        isWater: true,
        isOcean: true,
        signedDist: -seaDist,
        halfWidth: 950,
        quayWeight: 0,
        bankSide: 0,
      };
    }
  }

  let bestDistSq = Infinity;
  let bestHalfWidth = 120;
  let bestQuay = 0;
  let bestSide = 0;

  for (let i = 0; i < DOURO_CHANNEL_POINTS.length - 1; i++) {
    const a = DOURO_CHANNEL_POINTS[i];
    const b = DOURO_CHANNEL_POINTS[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lenSq)) : 0;
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    const vx = x - px;
    const vz = z - pz;
    const distSq = vx * vx + vz * vz;

    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestHalfWidth = a.halfWidth + (b.halfWidth - a.halfWidth) * t;
      const cross = dx * vz - dz * vx;
      bestSide = cross >= 0 ? -1 : 1;
      const quayN = a.quayNorth + (b.quayNorth - a.quayNorth) * t;
      const quayS = a.quaySouth + (b.quaySouth - a.quaySouth) * t;
      bestQuay = bestSide < 0 ? quayN : quayS;
    }
  }

  const dist = Math.sqrt(bestDistSq);
  const signedDist = dist - bestHalfWidth;

  return {
    isWater: signedDist <= 0,
    isOcean: false,
    signedDist,
    halfWidth: bestHalfWidth,
    quayWeight: bestQuay,
    bankSide: bestSide,
  };
}
