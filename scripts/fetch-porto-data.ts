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

const OUT_DIR = path.resolve('public/data');
const CHUNKS_DIR = path.join(OUT_DIR, 'chunks');
const ZOOM = 14;
const TILE_SIZE = 256;
const DEM_COLS = 960;
const DEM_ROWS = 640;
const FORCE_REFRESH = process.argv.includes('--force');
const CHUNKS_ONLY = process.argv.includes('--chunks-only');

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
    await bakeTerrariumDem();
  }
  await bakeOsmChunks();
  console.log('Done! Run `bun run dev` to launch Porto 1:1.');
}

// ---------- ENTRYPOINT
main().catch((err) => {
  console.error(err);
  process.exit(1);
});
