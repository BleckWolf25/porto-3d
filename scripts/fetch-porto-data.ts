/**
 * @file fetch-porto-data.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary High-fidelity offline data baker for Terrarium z14 DEM and 24 Porto Overpass spatial chunks.
 *
 * @description
 * Downloads AWS Terrarium elevation PNG tiles and bicubically resamples them into a high-
 * resolution 960x640 public/data/dem-z14.json grid, then fetches and normalizes all 24 Porto
 * spatial tiles (including water multipolygons, coastlines, plazas, buildings, and parts)
 * across rotating Overpass mirrors with automatic 2x2 sub-quadrant fallback.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { PORTO_BOUNDS, getChunkBoundsList, lonLatToTile, type ChunkBounds } from '../src/geo/projection.ts';
import type { OverpassElement, OverpassResponse } from '../src/world/osm/types.ts';
import {
  OVERPASS_ENDPOINTS,
  buildOverpassQuery,
  hasChunkContent,
  normalizeOverpassJson,
  type NormalizedOsmChunk,
} from '../src/world/osmFetcher.ts';
import { OSM_CHUNK_SCHEMA } from '../src/world/osm/normalize.ts';

// ---------- CONSTANTS

const PORTO_ORIGIN_LAT = 41.145;
const OUT_DIR = path.resolve('public/data');
const CHUNKS_DIR = path.join(OUT_DIR, 'chunks');
const ZOOM = 14;
const TILE_SIZE = 256;
const DEM_COLS = 960;
const DEM_ROWS = 640;
const LIDAR_DEM_COLS = 1440;
const LIDAR_DEM_ROWS = 960;
const FORCE_REFRESH = process.argv.includes('--force');
const CHUNKS_ONLY = process.argv.includes('--chunks-only');
const DEM_ONLY = process.argv.includes('--dem-only');

// DGT LiDAR MDT 10 m (CC BY 4.0, Direção-Geral do Território), mosaic by FC.UP/CIIMAR.
// Bare-earth terrain without buildings or trees, stored as a tiled BigTIFF we read by HTTP range.
const LIDAR_DEM_URL = 'https://gis.ciimar.up.pt/gis-data/lidar-dgt/MDT-10m-PT.tif';
const LIDAR_TILE = 512;
const LIDAR_CACHE_DIR = path.join(os.tmpdir(), 'porto3d-lidar-mdt10');
const LIDAR_TIFF_HEADER_BYTES = 131072;

// ---------- MODULE STATE

let preferredEndpointIdx = 0;

// ---------- HELPER FUNCTIONS

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePngRgb(buffer: Buffer): Float32Array {
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 2;
  const idatParts: Buffer[] = [];

  while (offset < buffer.length) {
    const len = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatParts.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + len;
  }

  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatParts));
  const stride = width * bpp;
  const pixels = new Uint8Array(width * height * bpp);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    const filter = raw[rowStart];
    const outRow = y * stride;
    const prevRow = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const val = raw[rowStart + 1 + x];
      const left = x >= bpp ? pixels[outRow + x - bpp] : 0;
      const up = y > 0 ? pixels[prevRow + x] : 0;
      const upLeft = y > 0 && x >= bpp ? pixels[prevRow + x - bpp] : 0;

      let recon = val;
      if (filter === 1) recon = (val + left) & 0xff;
      else if (filter === 2) recon = (val + up) & 0xff;
      else if (filter === 3) recon = (val + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) recon = (val + paethPredictor(left, up, upLeft)) & 0xff;
      pixels[outRow + x] = recon;
    }
  }

  const heights = new Float32Array(width * height);
  for (let i = 0; i < heights.length; i++) {
    const p = i * bpp;
    heights[i] = pixels[p] * 256 + pixels[p + 1] + pixels[p + 2] / 256 - 32768;
  }
  return heights;
}

interface GeoTiffLayout {
  width: number;
  height: number;
  tileSize: number;
  tileOffsets: number[];
  tileByteCounts: number[];
  originE: number;
  originN: number;
  pixelSize: number;
}

// ETRS89 / PT-TM06 (EPSG:3763) Transverse Mercator, GRS80 ellipsoid.
function lonLatToPtTm06(lon: number, lat: number): [number, number] {
  const a = 6378137.0;
  const f = 1 / 298.257222101;
  const e2 = 2 * f - f * f;
  const ep2 = e2 / (1 - e2);
  const lat0 = (39.6682583333324 * Math.PI) / 180;
  const lon0 = (-8.13310833333345 * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const lam = (lon * Math.PI) / 180;
  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);
  const tanPhi = Math.tan(phi);
  const N = a / Math.sqrt(1 - e2 * sinPhi * sinPhi);
  const T = tanPhi * tanPhi;
  const C = ep2 * cosPhi * cosPhi;
  const A = (lam - lon0) * cosPhi;
  const meridianArc = (p: number): number =>
    a *
    ((1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 ** 3) / 256) * p -
      ((3 * e2) / 8 + (3 * e2 * e2) / 32 + (45 * e2 ** 3) / 1024) * Math.sin(2 * p) +
      ((15 * e2 * e2) / 256 + (45 * e2 ** 3) / 1024) * Math.sin(4 * p) -
      ((35 * e2 ** 3) / 3072) * Math.sin(6 * p));
  const x =
    N *
    (A +
      ((1 - T + C) * A ** 3) / 6 +
      ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5) / 120);
  const y =
    meridianArc(phi) -
    meridianArc(lat0) +
    N *
      tanPhi *
      (A * A / 2 +
        ((5 - T + 9 * C + 4 * C * C) * A ** 4) / 24 +
        ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6) / 720);
  return [x, y];
}

function parseBigTiffLayout(buf: Buffer): GeoTiffLayout {
  if (buf.toString('ascii', 0, 2) !== 'II' || buf.readUInt16LE(2) !== 43) {
    throw new Error('Expected little-endian BigTIFF LiDAR DEM');
  }
  const ifd = Number(buf.readBigUInt64LE(8));
  const count = Number(buf.readBigUInt64LE(ifd));
  const tags = new Map<number, { type: number; count: number; inline: boolean; offset: number }>();
  for (let i = 0; i < count; i++) {
    const base = ifd + 8 + i * 20;
    const tag = buf.readUInt16LE(base);
    const type = buf.readUInt16LE(base + 2);
    const n = Number(buf.readBigUInt64LE(base + 4));
    const sizes: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 12: 8, 16: 8, 17: 8, 18: 8 };
    const total = (sizes[type] ?? 1) * n;
    const offset = total <= 8 ? base + 12 : Number(buf.readBigUInt64LE(base + 12));
    tags.set(tag, { type, count: n, inline: total <= 8, offset });
  }

  const readNumber = (tag: number): number => {
    const t = tags.get(tag);
    if (!t) throw new Error(`Missing TIFF tag ${tag}`);
    if (t.type === 3) return buf.readUInt16LE(t.offset);
    if (t.type === 4) return buf.readUInt32LE(t.offset);
    throw new Error(`Unsupported TIFF tag type ${t.type} for ${tag}`);
  };
  const readBigArray = (tag: number): number[] => {
    const t = tags.get(tag);
    if (!t) throw new Error(`Missing TIFF tag ${tag}`);
    const out: number[] = [];
    for (let i = 0; i < t.count; i++) {
      out.push(t.type === 16 || t.type === 18 ? Number(buf.readBigUInt64LE(t.offset + i * 8)) : buf.readUInt32LE(t.offset + i * 4));
    }
    return out;
  };

  const scaleTag = tags.get(33550);
  if (!scaleTag) throw new Error('Missing TIFF PixelScale');
  const pixelSize = buf.readDoubleLE(scaleTag.offset);
  const tieTag = tags.get(33922);
  if (!tieTag) throw new Error('Missing TIFF Tiepoint');
  const originE = buf.readDoubleLE(tieTag.offset + 24);
  const originN = buf.readDoubleLE(tieTag.offset + 32);

  const compression = readNumber(259);
  if (compression !== 8) throw new Error(`Unsupported LiDAR DEM compression ${compression}`);

  return {
    width: readNumber(256),
    height: readNumber(257),
    tileSize: readNumber(322),
    tileOffsets: readBigArray(324),
    tileByteCounts: readBigArray(325),
    originE,
    originN,
    pixelSize,
  };
}

async function fetchRange(url: string, start: number, end: number): Promise<Buffer> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const resp = await fetch(url, {
        headers: { Range: `bytes=${start}-${end}`, 'User-Agent': 'porto-3d-replica/0.5.0' },
        signal: AbortSignal.timeout(60000),
      });
      if (resp.status !== 206 && resp.status !== 200) throw new Error(`HTTP ${resp.status}`);
      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.length < Math.min(end - start + 1, 1)) throw new Error('Empty range response');
      return buf;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Range fetch failed');
}

async function bakeLidarDem(): Promise<void> {
  const demPath = path.join(OUT_DIR, 'dem-lidar.json');
  if (!FORCE_REFRESH) {
    try {
      const existing = JSON.parse(await fs.readFile(demPath, 'utf8')) as { cols?: number; rows?: number; heights?: number[] };
      if (Array.isArray(existing.heights) && (existing.cols ?? 0) >= LIDAR_DEM_COLS && (existing.rows ?? 0) >= LIDAR_DEM_ROWS) {
        console.log('Keeping existing LiDAR public/data/dem-lidar.json (pass --force to re-download).');
        return;
      }
    } catch {
      // Missing cache; fetch fresh
    }
  }

  console.log('Reading DGT LiDAR MDT 10 m catalogue...');
  const header = await fetchRange(LIDAR_DEM_URL, 0, LIDAR_TIFF_HEADER_BYTES - 1);
  const tiff = parseBigTiffLayout(header);
  const tilesX = Math.ceil(tiff.width / tiff.tileSize);
  const tilesY = Math.ceil(tiff.height / tiff.tileSize);

  // Bounding box of Porto in PT-TM06, padded by one source pixel.
  const corners: Array<[number, number]> = [
    lonLatToPtTm06(PORTO_BOUNDS.minLon, PORTO_BOUNDS.minLat),
    lonLatToPtTm06(PORTO_BOUNDS.maxLon, PORTO_BOUNDS.maxLat),
    lonLatToPtTm06(PORTO_BOUNDS.minLon, PORTO_BOUNDS.maxLat),
    lonLatToPtTm06(PORTO_BOUNDS.maxLon, PORTO_BOUNDS.minLat),
  ];
  const minE = Math.min(...corners.map((c) => c[0])) - 20;
  const maxE = Math.max(...corners.map((c) => c[0])) + 20;
  const minN = Math.min(...corners.map((c) => c[1])) - 20;
  const maxN = Math.max(...corners.map((c) => c[1])) + 20;
  const col0 = Math.max(0, Math.floor((minE - tiff.originE) / tiff.pixelSize / tiff.tileSize));
  const col1 = Math.min(tilesX - 1, Math.floor((maxE - tiff.originE) / tiff.pixelSize / tiff.tileSize));
  const row0 = Math.max(0, Math.floor((tiff.originN - maxN) / tiff.pixelSize / tiff.tileSize));
  const row1 = Math.min(tilesY - 1, Math.floor((tiff.originN - minN) / tiff.pixelSize / tiff.tileSize));

  await fs.mkdir(LIDAR_CACHE_DIR, { recursive: true });
  const jobs: Array<{ tx: number; ty: number }> = [];
  for (let ty = row0; ty <= row1; ty++) {
    for (let tx = col0; tx <= col1; tx++) jobs.push({ tx, ty });
  }
  console.log(`Fetching ${jobs.length} DGT LiDAR tiles (${col0}-${col1} x ${row0}-${row1}) by HTTP range...`);

  const compressed = new Map<string, Buffer>();
  let cursor = 0;
  let downloaded = 0;
  let cachedCount = 0;
  async function worker(): Promise<void> {
    while (cursor < jobs.length) {
      const { tx, ty } = jobs[cursor++];
      const idx = ty * tilesX + tx;
      const off = tiff.tileOffsets[idx];
      const len = tiff.tileByteCounts[idx];
      if (!Number.isFinite(off) || !len || len <= 0) continue;
      const key = `${tx}_${ty}`;
      const cachePath = path.join(LIDAR_CACHE_DIR, `mdt10_${tx}_${ty}.bin`);
      let data: Buffer | null = null;
      try {
        data = await fs.readFile(cachePath);
        cachedCount++;
      } catch {
        // Not cached yet
      }
      if (!data) {
        data = await fetchRange(LIDAR_DEM_URL, off, off + len - 1);
        await fs.writeFile(cachePath, data);
        downloaded++;
        if (downloaded % 25 === 0) console.log(`  downloaded ${downloaded} tiles...`);
      }
      compressed.set(key, data);
    }
  }
  await Promise.all(Array.from({ length: 6 }, () => worker()));
  console.log(`LiDAR tiles ready: ${downloaded} downloaded, ${cachedCount} from cache.`);

  let lastStandalone = 0;
  const decoded = new Map<string, Float32Array | null>();
  function getTile(tx: number, ty: number): Float32Array | null {
    const key = `${tx}_${ty}`;
    if (decoded.has(key)) return decoded.get(key) ?? null;
    const comp = compressed.get(key);
    let out: Float32Array | null = null;
    if (comp) {
      try {
        const raw = zlib.inflateSync(comp);
        if (raw.length >= LIDAR_TILE * LIDAR_TILE * 4) {
          const copy = new ArrayBuffer(LIDAR_TILE * LIDAR_TILE * 4);
          new Uint8Array(copy).set(raw.subarray(0, copy.byteLength));
          out = new Float32Array(copy);
        }
      } catch {
        out = null;
      }
    }
    if (decoded.size >= 64) {
      decoded.delete(decoded.keys().next().value as string);
    }
    decoded.set(key, out);
    return out;
  }
  function samplePixel(e: number, n: number): number | null {
    const px = (e - tiff.originE) / tiff.pixelSize - 0.5;
    const py = (tiff.originN - n) / tiff.pixelSize - 0.5;
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const fx = px - ix;
    const fy = py - iy;
    let sum = 0;
    let wSum = 0;
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 2; i++) {
        const gx = ix + i;
        const gy = iy + j;
        if (gx < 0 || gy < 0 || gx >= tiff.width || gy >= tiff.height) continue;
        const tx = Math.floor(gx / LIDAR_TILE);
        const ty = Math.floor(gy / LIDAR_TILE);
        const tile = getTile(tx, ty);
        if (!tile) continue;
        const v = tile[(gy - ty * LIDAR_TILE) * LIDAR_TILE + (gx - tx * LIDAR_TILE)];
        if (!Number.isFinite(v) || v <= -100) continue;
        const w = (i === 0 ? 1 - fx : fx) * (j === 0 ? 1 - fy : fy);
        sum += v * w;
        wSum += w;
      }
    }
    return wSum > 0 ? sum / wSum : null;
  }

  const total = LIDAR_DEM_COLS * LIDAR_DEM_ROWS;
  const heights = new Float32Array(total);
  const valid = new Uint8Array(total);
  let validCount = 0;
  for (let r = 0; r < LIDAR_DEM_ROWS; r++) {
    const lat = PORTO_BOUNDS.maxLat - (r / (LIDAR_DEM_ROWS - 1)) * (PORTO_BOUNDS.maxLat - PORTO_BOUNDS.minLat);
    for (let c = 0; c < LIDAR_DEM_COLS; c++) {
      const lon = PORTO_BOUNDS.minLon + (c / (LIDAR_DEM_COLS - 1)) * (PORTO_BOUNDS.maxLon - PORTO_BOUNDS.minLon);
      const [e, n] = lonLatToPtTm06(lon, lat);
      const h = samplePixel(e, n);
      const idx = r * LIDAR_DEM_COLS + c;
      if (h !== null) {
        heights[idx] = h;
        valid[idx] = 1;
        validCount++;
      } else {
        heights[idx] = NaN;
      }
    }
    if (r % 120 === 0) console.log(`  sampled row ${r}/${LIDAR_DEM_ROWS}`);
  }

  // Fill no-data cells (river, sea, quarries) from the nearest valid LiDAR cell so the grid is
  // continuous. Open water is clamped again at runtime by the Douro channel and OSM polygons.
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const enqueueIfInvalid = (idx: number): void => {
    if (!valid[idx]) {
      valid[idx] = 2;
      queue[tail++] = idx;
    }
  };
  for (let r = 0; r < LIDAR_DEM_ROWS; r++) {
    for (let c = 0; c < LIDAR_DEM_COLS; c++) {
      const idx = r * LIDAR_DEM_COLS + c;
      if (valid[idx] !== 1) continue;
      if (c > 0 && !valid[idx - 1]) enqueueIfInvalid(idx - 1);
      if (c < LIDAR_DEM_COLS - 1 && !valid[idx + 1]) enqueueIfInvalid(idx + 1);
      if (r > 0 && !valid[idx - LIDAR_DEM_COLS]) enqueueIfInvalid(idx - LIDAR_DEM_COLS);
      if (r < LIDAR_DEM_ROWS - 1 && !valid[idx + LIDAR_DEM_COLS]) enqueueIfInvalid(idx + LIDAR_DEM_COLS);
    }
  }
  while (head < tail) {
    const idx = queue[head++];
    const c = idx % LIDAR_DEM_COLS;
    const r = (idx - c) / LIDAR_DEM_COLS;
    const neighbors = [
      c > 0 ? idx - 1 : -1,
      c < LIDAR_DEM_COLS - 1 ? idx + 1 : -1,
      r > 0 ? idx - LIDAR_DEM_COLS : -1,
      r < LIDAR_DEM_ROWS - 1 ? idx + LIDAR_DEM_COLS : -1,
    ];
    let sum = 0;
    let count = 0;
    for (const nb of neighbors) {
      if (nb >= 0 && valid[nb] !== 2 && Number.isFinite(heights[nb])) {
        sum += heights[nb];
        count++;
      }
    }
    if (count > 0) {
      heights[idx] = sum / count;
      for (const nb of neighbors) {
        if (nb >= 0 && !valid[nb]) {
          valid[nb] = 2;
          queue[tail++] = nb;
        }
      }
    } else {
      queue[tail++] = idx;
      lastStandalone++;
      if (lastStandalone > total) break;
    }
  }

  // Some large modern roofs (concert hall, arena, hypermarkets, sheds) slip into the DGT
  // ground classification as flat "ground" plates. Replace those plates with terrain
  // interpolated from the building perimeter when the interior sits clearly above its ring.
  const cleanedCells = await cleanLargeRoofPlates(heights);
  if (cleanedCells > 0) console.log(`  removed roof plates from ${cleanedCells} DEM cells`);

  let minH = Infinity;
  let maxH = -Infinity;
  const rounded = new Array<number>(total);
  for (let i = 0; i < total; i++) {
    const h = Number.isFinite(heights[i]) ? heights[i] : 0;
    rounded[i] = Number(h.toFixed(2));
    if (h < minH) minH = h;
    if (h > maxH) maxH = h;
  }

  await fs.writeFile(
    demPath,
    JSON.stringify({
      source: 'DGT LiDAR MDT 10 m (CC BY 4.0) · Direção-Geral do Território',
      cols: LIDAR_DEM_COLS,
      rows: LIDAR_DEM_ROWS,
      heights: rounded,
    })
  );
  console.log(
    `Saved LiDAR DEM grid (${LIDAR_DEM_COLS}x${LIDAR_DEM_ROWS}), ${validCount}/${total} measured cells, range ${minH.toFixed(1)}..${maxH.toFixed(1)} m -> public/data/dem-lidar.json`
  );
}

async function cleanLargeRoofPlates(heights: Float32Array): Promise<number> {
  const METERS_PER_DEG_LON = 111320 * Math.cos((PORTO_ORIGIN_LAT * Math.PI) / 180);
  const METERS_PER_DEG_LAT = 111000;
  const cols = LIDAR_DEM_COLS;
  const rows = LIDAR_DEM_ROWS;
  let files: string[] = [];
  try {
    files = (await fs.readdir(CHUNKS_DIR)).filter((f) => f.endsWith('.json'));
  } catch {
    return 0;
  }
  if (files.length === 0) return 0;

  const gridLon = (c: number): number =>
    PORTO_BOUNDS.minLon + (c / (cols - 1)) * (PORTO_BOUNDS.maxLon - PORTO_BOUNDS.minLon);
  const gridLat = (r: number): number =>
    PORTO_BOUNDS.maxLat - (r / (rows - 1)) * (PORTO_BOUNDS.maxLat - PORTO_BOUNDS.minLat);
  const toCol = (lon: number): number =>
    ((lon - PORTO_BOUNDS.minLon) / (PORTO_BOUNDS.maxLon - PORTO_BOUNDS.minLon)) * (cols - 1);
  const toRow = (lat: number): number =>
    ((PORTO_BOUNDS.maxLat - lat) / (PORTO_BOUNDS.maxLat - PORTO_BOUNDS.minLat)) * (rows - 1);
  const cellAt = (lon: number, lat: number): number => {
    const c = Math.max(0, Math.min(cols - 1, Math.round(toCol(lon))));
    const r = Math.max(0, Math.min(rows - 1, Math.round(toRow(lat))));
    return heights[r * cols + c];
  };
  const pointInRing = (lon: number, lat: number, ring: Array<[number, number]>): boolean => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0];
      const yi = ring[i][1];
      const xj = ring[j][0];
      const yj = ring[j][1];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi) {
        inside = !inside;
      }
    }
    return inside;
  };

  let replaced = 0;
  for (const f of files) {
    let chunk: { buildings?: Array<{ outer: Array<[number, number]> }> };
    try {
      chunk = JSON.parse(await fs.readFile(path.join(CHUNKS_DIR, f), 'utf8'));
    } catch {
      continue;
    }
    for (const b of chunk.buildings ?? []) {
      const ring = b.outer;
      if (!Array.isArray(ring) || ring.length < 4) continue;
      let minLon = Infinity;
      let maxLon = -Infinity;
      let minLat = Infinity;
      let maxLat = -Infinity;
      let areaDeg = 0;
      for (let i = 0; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        const [lon2, lat2] = ring[(i + 1) % ring.length];
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        areaDeg += lon * lat2 - lon2 * lat;
      }
      const areaM2 = Math.abs(areaDeg) * 0.5 * METERS_PER_DEG_LON * METERS_PER_DEG_LAT;
      if (areaM2 < 1000) continue;

      const c0 = Math.max(0, Math.floor(toCol(minLon)));
      const c1 = Math.min(cols - 1, Math.ceil(toCol(maxLon)));
      const r0 = Math.max(0, Math.floor(toRow(maxLat)));
      const r1 = Math.min(rows - 1, Math.ceil(toRow(minLat)));
      if (c1 - c0 > 40 || r1 - r0 > 40) continue;

      // Sample ground around the building, 14 m outside its perimeter.
      const perim: Array<{ lon: number; lat: number; h: number }> = [];
      let cenLon = 0;
      let cenLat = 0;
      for (const [lon, lat] of ring) {
        cenLon += lon;
        cenLat += lat;
      }
      cenLon /= ring.length;
      cenLat /= ring.length;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const [blon, blat] = ring[(i + 1) % ring.length];
        const edgeLen = Math.hypot((blon - a[0]) * METERS_PER_DEG_LON, (blat - a[1]) * METERS_PER_DEG_LAT);
        const steps = Math.max(1, Math.ceil(edgeLen / 15));
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          const mx = a[0] + (blon - a[0]) * t;
          const my = a[1] + (blat - a[1]) * t;
          const dx = (mx - cenLon) * METERS_PER_DEG_LON;
          const dy = (my - cenLat) * METERS_PER_DEG_LAT;
          const dl = Math.hypot(dx, dy) || 1;
          const lon = mx + (dx / dl) * (14 / METERS_PER_DEG_LON);
          const lat = my + (dy / dl) * (14 / METERS_PER_DEG_LAT);
          const h = cellAt(lon, lat);
          if (Number.isFinite(h)) perim.push({ lon, lat, h });
        }
      }
      if (perim.length < 4) continue;
      const sortedPerim = perim.map((p) => p.h).sort((a, b) => a - b);
      const perimMed = sortedPerim[Math.floor(sortedPerim.length / 2)];

      const inside: Array<{ c: number; r: number; idx: number; h: number }> = [];
      for (let r = r0; r <= r1; r++) {
        const lat = gridLat(r);
        for (let c = c0; c <= c1; c++) {
          const lon = gridLon(c);
          if (!pointInRing(lon, lat, ring)) continue;
          const idx = r * cols + c;
          inside.push({ c, r, idx, h: heights[idx] });
        }
      }
      if (inside.length === 0) continue;
      const sortedInside = inside.map((p) => p.h).sort((a, b) => a - b);
      const insideMed = sortedInside[Math.floor(sortedInside.length / 2)];
      if (insideMed - perimMed < 3.0) continue;

      const updates: Array<[number, number]> = [];
      for (const cell of inside) {
        const lon = gridLon(cell.c);
        const lat = gridLat(cell.r);
        let wSum = 0;
        let hSum = 0;
        for (const p of perim) {
          const d2 = ((p.lon - lon) * METERS_PER_DEG_LON) ** 2 + ((p.lat - lat) * METERS_PER_DEG_LAT) ** 2;
          const w = 1 / (d2 + 100);
          wSum += w;
          hSum += w * p.h;
        }
        updates.push([cell.idx, hSum / wSum]);
      }
      for (const [idx, h] of updates) {
        heights[idx] = h;
        replaced++;
      }
    }
  }
  return replaced;
}

async function bakeTerrariumDem(): Promise<void> {
  const demPath = path.join(OUT_DIR, 'dem-z14.json');
  if (!FORCE_REFRESH) {
    try {
      const existing = JSON.parse(await fs.readFile(demPath, 'utf8')) as {
        cols?: number;
        heights?: number[];
      };
      if (Array.isArray(existing.heights) && (existing.cols ?? 0) >= DEM_COLS) {
        console.log('Keeping existing high-res public/data/dem-z14.json (pass --force to re-download).');
        return;
      }
    } catch {
      // Missing or lower-res DEM cache; fetch fresh
    }
  }

  console.log(`Fetching high-resolution Terrarium DEM tiles (z=14 -> ${DEM_COLS}x${DEM_ROWS})...`);
  const nw = lonLatToTile(PORTO_BOUNDS.minLon, PORTO_BOUNDS.maxLat, ZOOM);
  const se = lonLatToTile(PORTO_BOUNDS.maxLon, PORTO_BOUNDS.minLat, ZOOM);
  const tileCols = se.x - nw.x + 1;
  const tileMap = new Map<string, Float32Array>();

  const jobs: Array<{ tx: number; ty: number }> = [];
  for (let ty = nw.y; ty <= se.y; ty++) {
    for (let tx = nw.x; tx <= se.x; tx++) {
      jobs.push({ tx, ty });
    }
  }

  for (let i = 0; i < jobs.length; i += 6) {
    const batch = jobs.slice(i, i + 6);
    await Promise.all(
      batch.map(async ({ tx, ty }) => {
        const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${tx}/${ty}.png`;
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`DEM tile ${tx}/${ty} HTTP ${resp.status}`);
        const buf = Buffer.from(await resp.arrayBuffer());
        tileMap.set(`${tx - nw.x}_${ty - nw.y}`, decodePngRgb(buf));
      })
    );
  }

  const heights = new Array<number>(DEM_COLS * DEM_ROWS);

  for (let r = 0; r < DEM_ROWS; r++) {
    const lat = PORTO_BOUNDS.maxLat - (r / (DEM_ROWS - 1)) * (PORTO_BOUNDS.maxLat - PORTO_BOUNDS.minLat);
    for (let c = 0; c < DEM_COLS; c++) {
      const lon = PORTO_BOUNDS.minLon + (c / (DEM_COLS - 1)) * (PORTO_BOUNDS.maxLon - PORTO_BOUNDS.minLon);
      const tCoord = lonLatToTile(lon, lat, ZOOM);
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
      heights[r * DEM_COLS + c] = Number((h0 + (h1 - h0) * tyFrac).toFixed(2));
    }
  }

  await fs.writeFile(demPath, JSON.stringify({ cols: DEM_COLS, rows: DEM_ROWS, heights }));
  console.log(`Saved z14 DEM grid (${DEM_COLS}x${DEM_ROWS}) -> public/data/dem-z14.json`);
}

function formatNonJsonBody(text: string): string {
  return text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);
}

async function fetchRawFromMirrors(chunk: ChunkBounds): Promise<OverpassResponse> {
  const query = buildOverpassQuery(chunk);
  let lastErr: unknown;

  for (let m = 0; m < OVERPASS_ENDPOINTS.length; m++) {
    const idx = (preferredEndpointIdx + m) % OVERPASS_ENDPOINTS.length;
    const endpoint = OVERPASS_ENDPOINTS[idx];
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            Accept: 'application/json',
            'User-Agent': 'porto-3d-replica/0.4.0 (Porto-city-builder; +https://openstreetmap.org)',
          },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(55000),
        });

        if (resp.status === 429) {
          const retrySec = Math.min(30, Number(resp.headers.get('retry-after')) || 10);
          lastErr = new Error(`HTTP 429 from ${endpoint}`);
          console.warn(`  [429] Rate-limited by ${endpoint}; waiting ${retrySec}s before switching mirror...`);
          await new Promise((r) => setTimeout(r, retrySec * 1000));
          break;
        }

        if (!resp.ok) {
          const err = new Error(`HTTP ${resp.status} from ${endpoint}`);
          lastErr = err;
          console.warn(`  [mirror] ${chunk.id} (${endpoint}): ${err.message}`);
          break;
        }

        const text = await resp.text();
        if (!text.trim().startsWith('{')) {
          const err = new Error(`Non-JSON body from ${endpoint}: ${formatNonJsonBody(text)}`);
          lastErr = err;
          console.warn(`  [mirror] ${chunk.id} (${endpoint}): ${err.message}`);
          break;
        }

        const raw = JSON.parse(text) as OverpassResponse;
        if (raw.remark) {
          const err = new Error(`Overpass remark from ${endpoint}: ${raw.remark}`);
          lastErr = err;
          console.warn(`  [mirror] ${chunk.id} (${endpoint}): ${err.message}`);
          break;
        }

        preferredEndpointIdx = idx;
        return raw;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`  [retry] ${chunk.id} (${endpoint}): ${msg}`);
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error(`All Overpass mirrors failed on ${chunk.id}`);
}

function splitChunkIntoQuadrants(chunk: ChunkBounds): ChunkBounds[] {
  const midLon = (chunk.minLon + chunk.maxLon) * 0.5;
  const midLat = (chunk.minLat + chunk.maxLat) * 0.5;
  return [
    { ...chunk, id: `${chunk.id}_sw`, maxLon: midLon, maxLat: midLat },
    { ...chunk, id: `${chunk.id}_se`, minLon: midLon, maxLat: midLat },
    { ...chunk, id: `${chunk.id}_nw`, maxLon: midLon, minLat: midLat },
    { ...chunk, id: `${chunk.id}_ne`, minLon: midLon, minLat: midLat },
  ];
}

function mergeOverpassElements(groups: OverpassElement[][]): OverpassElement[] {
  const merged = new Map<string, OverpassElement>();
  for (const list of groups) {
    for (const el of list) {
      const key = `${el.type}_${el.id}`;
      const prev = merged.get(key);
      if (!prev || (el.tags && !prev.tags)) {
        merged.set(key, el);
      }
    }
  }
  return Array.from(merged.values());
}

async function fetchElementsWithFallback(chunk: ChunkBounds, depth = 0): Promise<OverpassElement[]> {
  try {
    const raw = await fetchRawFromMirrors(chunk);
    return raw.elements ?? [];
  } catch (err) {
    if (depth >= 2) throw err;
    console.warn(`  [subdivide] ${chunk.id} failed across mirrors; splitting 2x2 (depth ${depth + 1})...`);
    const quads = splitChunkIntoQuadrants(chunk);
    const partLists: OverpassElement[][] = [];
    for (const q of quads) {
      partLists.push(await fetchElementsWithFallback(q, depth + 1));
      await new Promise((r) => setTimeout(r, 800));
    }
    return mergeOverpassElements(partLists);
  }
}

async function fetchTileFromMirrors(chunk: ChunkBounds): Promise<NormalizedOsmChunk> {
  const elements = await fetchElementsWithFallback(chunk);
  const normalized = normalizeOverpassJson({ elements });
  if (!hasChunkContent(chunk, normalized)) {
    throw new Error(`Empty response for non-ocean tile ${chunk.id}`);
  }
  return normalized;
}

async function bakeOsmChunks(): Promise<void> {
  const chunks = getChunkBoundsList();
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    const outPath = path.join(CHUNKS_DIR, `${c.id}.json`);

    if (!FORCE_REFRESH) {
      try {
        const existing = JSON.parse(await fs.readFile(outPath, 'utf8')) as NormalizedOsmChunk;
        if (hasChunkContent(c, existing) && Array.isArray(existing.waters) && existing.schema === OSM_CHUNK_SCHEMA) {
          console.log(
            `[${i + 1}/${chunks.length}] Skipping valid ${c.id}.json (${existing.buildings.length} buildings, ${existing.waters.length} water features)`
          );
          continue;
        }
        console.log(`[${i + 1}/${chunks.length}] Upgrading ${c.id}.json with water polygons & parts...`);
      } catch {
        // File absent or unreadable; fetch fresh
      }
    }

    const normalized = await fetchTileFromMirrors(c);
    await fs.writeFile(outPath, JSON.stringify(normalized));
    console.log(
      `[${i + 1}/${chunks.length}] Baked ${c.id}.json (${normalized.buildings.length} buildings, ${normalized.roads.length} roads, ${normalized.parks.length} parks, ${normalized.waters?.length ?? 0} water)`
    );
    await new Promise((r) => setTimeout(r, 2200));
  }
}

async function main(): Promise<void> {
  await fs.mkdir(CHUNKS_DIR, { recursive: true });
  if (!CHUNKS_ONLY) {
    try {
      await bakeLidarDem();
    } catch (err) {
      console.warn('LiDAR DEM bake failed; Terrarium is the fallback source.');
      console.warn(err instanceof Error ? err.message : String(err));
      await bakeTerrariumDem();
    }
  }
  if (!DEM_ONLY) {
    await bakeOsmChunks();
  }
  console.log('Done! Run `bun run dev` to launch Porto 1:1.');
}

// ---------- ENTRYPOINT
main().catch((err) => {
  console.error(err);
  process.exit(1);
});
