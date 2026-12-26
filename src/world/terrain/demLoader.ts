/**
 * @file demLoader.ts
 *
 * @version 1.1.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary High-resolution Terrarium DEM loader, Catmull-Rom resampler, and analytical fallback.
 *
 * @description
 * Loads pre-baked z14/z13 elevation grids or fetches live AWS Terrarium PNG tiles cached in
 * IndexedDB using OffscreenCanvas in Web Workers, bicubically resamples elevation heights onto
 * a dense metric grid, and provides Catmull-Rom interpolation plus analytical fallback.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import {
  PORTO_BOUNDS,
  lonLatToTile,
  xzToLonLat,
  type WorldBoundsXZ,
} from '../../geo/projection.ts';
import { timeoutSignal } from '../abortTimeout.ts';

// ---------- CONSTANTS

const TERRARIUM_ZOOM = 14;
const TILE_SIZE = 256;
const DEM_DB_NAME = 'porto-3d-dem-v2';
const DEM_STORE = 'tiles';

export const GROUND_CONTROL_POINTS: GroundControlPoint[] = [
  { name: 'Serra do Pilar monastery plateau (approx.)', lon: -8.6075, lat: 41.1382, elevation: 96, radius: 150 },
];

const ELEVATION_CONTROL_POINTS: Array<[number, number, number, number]> = [
  [-8.6093, 41.1408, 12, 180],
  [-8.6120, 41.1430, 78, 360],
  [-8.6146, 41.1457, 88, 380],
  [-8.6109, 41.1500, 86, 420],
  [-8.6065, 41.1460, 84, 380],
  [-8.6015, 41.1425, 72, 320],
  [-8.6075, 41.1383, 84, 340],
  [-8.6125, 41.1368, 18, 220],
  [-8.6060, 41.1260, 108, 700],
  [-8.6291, 41.1581, 82, 750],
  [-8.6500, 41.1630, 62, 850],
  [-8.6750, 41.1660, 14, 650],
  [-8.5839, 41.1618, 92, 680],
  [-8.5800, 41.1460, 48, 520],
];

// ---------- TYPES

export interface GroundControlPoint {
  name: string;
  lon: number;
  lat: number;
  elevation: number;
  radius: number;
}

export interface LoadedDemGrid {
  cols: number;
  rows: number;
  heights: Float32Array;
  sourceLabel: string;
}

// ---------- HELPER FUNCTIONS

function decodeTerrarium(r: number, g: number, b: number): number {
  return r * 256 + g + b / 256 - 32768;
}

function openDemDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DEM_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(DEM_STORE)) {
        req.result.createObjectStore(DEM_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

function readDbTile(db: IDBDatabase | null, key: string): Promise<Float32Array | null> {
  if (!db) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DEM_STORE, 'readonly');
      const req = tx.objectStore(DEM_STORE).get(key);
      req.onsuccess = () => {
        const val = req.result;
        resolve(val instanceof Float32Array ? val : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function writeDbTile(db: IDBDatabase | null, key: string, value: Float32Array): Promise<void> {
  if (!db) return Promise.resolve();
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DEM_STORE, 'readwrite');
      tx.objectStore(DEM_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function fetchTerrariumTileHeights(
  tx: number,
  ty: number,
  zoom: number,
  db: IDBDatabase | null
): Promise<Float32Array> {
  const key = `${zoom}/${tx}/${ty}`;
  const cached = await readDbTile(db, key);
  if (cached && cached.length === TILE_SIZE * TILE_SIZE) {
    return cached;
  }

  const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${tx}/${ty}.png`;
  const resp = await fetch(url, { mode: 'cors', signal: timeoutSignal(9000) });
  if (!resp.ok) {
    throw new Error(`Terrarium HTTP ${resp.status}`);
  }
  const blob = await resp.blob();
  const bitmap = await createImageBitmap(blob);

  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(TILE_SIZE, TILE_SIZE)
      : document.createElement('canvas');
  canvas.width = TILE_SIZE;
  canvas.height = TILE_SIZE;

  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) {
    bitmap.close();
    throw new Error('Failed to create 2D canvas context');
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const rgba = ctx.getImageData(0, 0, TILE_SIZE, TILE_SIZE).data;
  const out = new Float32Array(TILE_SIZE * TILE_SIZE);
  for (let i = 0; i < out.length; i++) {
    const p = i * 4;
    out[i] = decodeTerrarium(rgba[p], rgba[p + 1], rgba[p + 2]);
  }
  await writeDbTile(db, key, out);
  return out;
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

function catmullRom(t: number): [number, number, number, number] {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    -0.5 * t3 + t2 - 0.5 * t,
    1.5 * t3 - 2.5 * t2 + 1,
    -1.5 * t3 + 2 * t2 + 0.5 * t,
    0.5 * t3 - 0.5 * t2,
  ];
}

// ---------- PUBLIC API / EXPORTS

export async function tryLoadPrebakedDem(url: string, label: string): Promise<LoadedDemGrid | null> {
  try {
    const resp = await fetch(url, { signal: timeoutSignal(2500) });
    if (!resp.ok) return null;
    const json = (await resp.json()) as { cols?: number; rows?: number; heights?: number[] };
    if (json && Array.isArray(json.heights) && (json.cols ?? 0) > 1 && (json.rows ?? 0) > 1) {
      return {
        cols: json.cols!,
        rows: json.rows!,
        heights: Float32Array.from(json.heights),
        sourceLabel: label,
      };
    }
  } catch {
    // Pre-baked DEM absent
  }
  return null;
}

export async function fetchLiveTerrariumDem(): Promise<LoadedDemGrid> {
  const nw = lonLatToTile(PORTO_BOUNDS.minLon, PORTO_BOUNDS.maxLat, TERRARIUM_ZOOM);
  const se = lonLatToTile(PORTO_BOUNDS.maxLon, PORTO_BOUNDS.minLat, TERRARIUM_ZOOM);
  const tileCols = se.x - nw.x + 1;

  const db = await openDemDb();
  const tileJobs: Array<{ tx: number; ty: number; col: number; row: number }> = [];
  for (let ty = nw.y; ty <= se.y; ty++) {
    for (let tx = nw.x; tx <= se.x; tx++) {
      tileJobs.push({ tx, ty, col: tx - nw.x, row: ty - nw.y });
    }
  }

  const decoded: Array<{ col: number; row: number; heights: Float32Array }> = [];
  const batchSize = 8;
  for (let i = 0; i < tileJobs.length; i += batchSize) {
    const batch = tileJobs.slice(i, i + batchSize);
    const res = await Promise.all(
      batch.map(async (job) => ({
        col: job.col,
        row: job.row,
        heights: await fetchTerrariumTileHeights(job.tx, job.ty, TERRARIUM_ZOOM, db),
      }))
    );
    decoded.push(...res);
  }

  const targetCols = 960;
  const targetRows = 640;
  const out = new Float32Array(targetCols * targetRows);
  const tileMap = new Map<string, Float32Array>();
  for (const t of decoded) {
    tileMap.set(`${t.col}_${t.row}`, t.heights);
  }

  for (let r = 0; r < targetRows; r++) {
    const lat = PORTO_BOUNDS.maxLat - (r / (targetRows - 1)) * (PORTO_BOUNDS.maxLat - PORTO_BOUNDS.minLat);
    for (let c = 0; c < targetCols; c++) {
      const lon = PORTO_BOUNDS.minLon + (c / (targetCols - 1)) * (PORTO_BOUNDS.maxLon - PORTO_BOUNDS.minLon);
      const tCoord = lonLatToTile(lon, lat, TERRARIUM_ZOOM);
      const col = Math.max(0, Math.min(tileCols - 1, Math.floor(tCoord.fx) - nw.x));
      const row = Math.max(0, Math.min(se.y - nw.y, Math.floor(tCoord.fy) - nw.y));
      const tile = tileMap.get(`${col}_${row}`);
      if (!tile) continue;

      const px = (tCoord.fx - Math.floor(tCoord.fx)) * (TILE_SIZE - 1);
      const py = (tCoord.fy - Math.floor(tCoord.fy)) * (TILE_SIZE - 1);
      const x0 = Math.floor(px);
      const y0 = Math.floor(py);
      const x1 = Math.min(TILE_SIZE - 1, x0 + 1);
      const y1 = Math.min(TILE_SIZE - 1, y0 + 1);
      const txFrac = px - x0;
      const tyFrac = py - y0;

      const h00 = tile[y0 * TILE_SIZE + x0];
      const h10 = tile[y0 * TILE_SIZE + x1];
      const h01 = tile[y1 * TILE_SIZE + x0];
      const h11 = tile[y1 * TILE_SIZE + x1];

      const h0 = h00 + (h10 - h00) * txFrac;
      const h1 = h01 + (h11 - h01) * txFrac;
      out[r * targetCols + c] = h0 + (h1 - h0) * tyFrac;
    }
  }

  return {
    cols: targetCols,
    rows: targetRows,
    heights: out,
    sourceLabel: 'Terrarium DEM (live z14)',
  };
}

export function sampleRawDemGrid(
  grid: Float32Array,
  cols: number,
  rows: number,
  bounds: WorldBoundsXZ,
  x: number,
  z: number
): number {
  const u = clamp((x - bounds.minX) / bounds.width, 0, 1);
  const v = clamp((z - bounds.minZ) / bounds.depth, 0, 1);
  const gx = u * (cols - 1);
  const gy = v * (rows - 1);
  const ix = Math.min(cols - 2, Math.floor(gx));
  const iy = Math.min(rows - 2, Math.floor(gy));
  const wx = catmullRom(gx - ix);
  const wy = catmullRom(gy - iy);

  let acc = 0;
  for (let j = 0; j < 4; j++) {
    const yy = clamp(iy - 1 + j, 0, rows - 1) * cols;
    let rowAcc = 0;
    for (let i = 0; i < 4; i++) {
      rowAcc += wx[i] * grid[yy + clamp(ix - 1 + i, 0, cols - 1)];
    }
    acc += wy[j] * rowAcc;
  }
  return acc;
}

export function sampleAnalyticalDem(x: number, z: number): number {
  const { lon, lat } = xzToLonLat(x, z);
  let weightSum = 0;
  let valSum = 0;
  for (let i = 0; i < ELEVATION_CONTROL_POINTS.length; i++) {
    const [cLon, cLat, cElev, cRad] = ELEVATION_CONTROL_POINTS[i];
    const dx = (lon - cLon) * 84000;
    const dz = (lat - cLat) * 111000;
    const d2 = dx * dx + dz * dz;
    const w = 1 / (d2 + cRad * cRad * 0.4);
    weightSum += w;
    valSum += w * cElev;
  }
  return weightSum > 0 ? valSum / weightSum : 45;
}
