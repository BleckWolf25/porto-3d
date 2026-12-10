/**
 * @file projection.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary WGS84 local metric tangent-plane projection and spatial tiling helpers for Porto 1:1.
 *
 * @description
 * Projects longitude/latitude coordinates onto a 1 unit = 1 meter local XZ Cartesian plane
 * centered near Ribeira/Sé, calculates Web Mercator tile coordinates for Terrarium DEM fetching,
 * provides signed-area winding helpers, and partitions Porto into a 6x4 spatial chunk grid.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */

// ---------- CONSTANTS

export const PORTO_ORIGIN = {
  lat: 41.1450,
  lon: -8.6130,
};

export const PORTO_BOUNDS = {
  minLon: -8.698,
  maxLon: -8.568,
  minLat: 41.116,
  maxLat: 41.182,
};

export const TILE_GRID = {
  cols: 6,
  rows: 4,
};

const WGS84_A = 6378137.0;
const WGS84_E2 = 0.00669437999014;
const DEG2RAD = Math.PI / 180;

const phi0 = PORTO_ORIGIN.lat * DEG2RAD;
const sinPhi0 = Math.sin(phi0);
const cosPhi0 = Math.cos(phi0);
const denom = Math.sqrt(1 - WGS84_E2 * sinPhi0 * sinPhi0);

const R_N = WGS84_A / denom;
const R_M = (WGS84_A * (1 - WGS84_E2)) / (denom * denom * denom);

export const METERS_PER_DEG_LON = R_N * cosPhi0 * DEG2RAD;
export const METERS_PER_DEG_LAT = R_M * DEG2RAD;

// ---------- TYPES

export type Point2D = [number, number];

export interface XZCoord {
  x: number;
  z: number;
}

export interface LonLatCoord {
  lon: number;
  lat: number;
}

export interface WorldBoundsXZ {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  width: number;
  depth: number;
}

export interface TileCoord {
  x: number;
  y: number;
  fx: number;
  fy: number;
}

export interface ChunkBounds {
  id: string;
  col: number;
  row: number;
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
  centerX: number;
  centerZ: number;
  priorityDist: number;
}

// ---------- PUBLIC API / EXPORTS

export function lonLatToXZ(lon: number, lat: number): XZCoord {
  return {
    x: (lon - PORTO_ORIGIN.lon) * METERS_PER_DEG_LON,
    z: -(lat - PORTO_ORIGIN.lat) * METERS_PER_DEG_LAT,
  };
}

export function xzToLonLat(x: number, z: number): LonLatCoord {
  return {
    lon: PORTO_ORIGIN.lon + x / METERS_PER_DEG_LON,
    lat: PORTO_ORIGIN.lat - z / METERS_PER_DEG_LAT,
  };
}

export function getWorldBoundsXZ(): WorldBoundsXZ {
  const nw = lonLatToXZ(PORTO_BOUNDS.minLon, PORTO_BOUNDS.maxLat);
  const se = lonLatToXZ(PORTO_BOUNDS.maxLon, PORTO_BOUNDS.minLat);
  return {
    minX: nw.x,
    maxX: se.x,
    minZ: nw.z,
    maxZ: se.z,
    width: se.x - nw.x,
    depth: se.z - nw.z,
  };
}

export function lonLatToTile(lon: number, lat: number, zoom: number): TileCoord {
  const n = 1 << zoom;
  const fx = ((lon + 180) / 360) * n;
  const latRad = lat * DEG2RAD;
  const fy = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return {
    x: Math.floor(fx),
    y: Math.floor(fy),
    fx,
    fy,
  };
}

export function polygonSignedArea2D(pts: Point2D[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum * 0.5;
}

export function ensureCCW2D(pts: Point2D[]): Point2D[] {
  return polygonSignedArea2D(pts) >= 0 ? pts.slice() : pts.slice().reverse();
}

export function ensureCW2D(pts: Point2D[]): Point2D[] {
  return polygonSignedArea2D(pts) <= 0 ? pts.slice() : pts.slice().reverse();
}

export function polygonCentroid2D(pts: Point2D[]): Point2D {
  if (pts.length === 0) return [0, 0];
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < pts.length; i++) {
    sx += pts[i][0];
    sy += pts[i][1];
  }
  return [sx / pts.length, sy / pts.length];
}

export function isOceanOnlyChunk(col: number, row: number): boolean {
  return col === 0 && row <= 1;
}

export function getChunkBoundsList(): ChunkBounds[] {
  const { minLon, maxLon, minLat, maxLat } = PORTO_BOUNDS;
  const { cols, rows } = TILE_GRID;
  const dLon = (maxLon - minLon) / cols;
  const dLat = (maxLat - minLat) / rows;
  const chunks: ChunkBounds[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cMinLon = minLon + c * dLon;
      const cMaxLon = cMinLon + dLon;
      const cMinLat = minLat + r * dLat;
      const cMaxLat = cMinLat + dLat;
      const center = lonLatToXZ((cMinLon + cMaxLon) * 0.5, (cMinLat + cMaxLat) * 0.5);
      const priorityDist = Math.hypot(center.x, center.z);
      chunks.push({
        id: `tile_${c}_${r}`,
        col: c,
        row: r,
        minLon: cMinLon,
        maxLon: cMaxLon,
        minLat: cMinLat,
        maxLat: cMaxLat,
        centerX: center.x,
        centerZ: center.z,
        priorityDist,
      });
    }
  }

  chunks.sort((a, b) => a.priorityDist - b.priorityDist);
  return chunks;
}
