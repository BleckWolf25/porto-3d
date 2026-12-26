/**
 * @file osmFetcher.ts
 *
 * @version 1.1.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Resolving OSM chunk loader prioritizing pre-baked JSON, IndexedDB cache, and Overpass mirrors.
 *
 * @description
 * Orchestrates tile fetching across local pre-baked static chunks, IndexedDB persistence, and
 * rotating Overpass API mirrors with exponential backoff retries. Supports explicit baseUrl for
 * Web Worker execution.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import type { ChunkBounds } from '../geo/projection.ts';
import { timeoutSignal } from './abortTimeout.ts';
import { openOsmDb, readCachedChunk, writeCachedChunk } from './osm/cache.ts';
import { buildOverpassQuery, hasChunkContent, normalizeOverpassJson } from './osm/normalize.ts';
import type { NormalizedOsmChunk, OverpassResponse } from './osm/types.ts';

// ---------- CONSTANTS

export const OVERPASS_ENDPOINTS = [
  'https://ovp.dresel.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.vk.com/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

// ---------- MODULE STATE

let dbPromise: Promise<IDBDatabase | null> | null = null;

// ---------- PUBLIC API / EXPORTS

export { buildOverpassQuery, hasChunkContent, normalizeOverpassJson };
export type {
  NormalizedOsmChunk,
  OsmBeach,
  OsmBuilding,
  OsmPark,
  OsmPlaza,
  OsmRailway,
  OsmRoad,
  OsmWall,
  OsmWater,
} from './osm/types.ts';

export async function fetchOsmChunk(chunk: ChunkBounds, baseUrl = ''): Promise<NormalizedOsmChunk> {
  try {
    const prebaked = await fetch(`${baseUrl}/data/chunks/${chunk.id}.json`, {
      signal: timeoutSignal(2500),
    });
    if (prebaked.ok) {
      const json = (await prebaked.json()) as NormalizedOsmChunk;
      if (hasChunkContent(chunk, json)) {
        return json;
      }
    }
  } catch {
    // Fall through to IndexedDB / Overpass
  }

  if (!dbPromise) dbPromise = openOsmDb();
  const db = await dbPromise;

  const cached = await readCachedChunk(db, chunk.id);
  if (hasChunkContent(chunk, cached)) {
    return cached;
  }

  const query = buildOverpassQuery(chunk);
  let lastErr: unknown;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            Accept: 'application/json',
          },
          body: `data=${encodeURIComponent(query)}`,
          signal: timeoutSignal(45000),
        });
        if (!resp.ok) {
          throw new Error(`Overpass HTTP ${resp.status}`);
        }
        const text = await resp.text();
        if (!text.trim().startsWith('{')) {
          throw new Error('Overpass returned non-JSON response');
        }
        const raw = JSON.parse(text) as OverpassResponse;
        if (raw.remark && /runtime error|timeout|out of memory/i.test(raw.remark)) {
          throw new Error(`Overpass remark: ${raw.remark}`);
        }
        const normalized = normalizeOverpassJson(raw);
        if (!hasChunkContent(chunk, normalized)) {
          throw new Error(`Overpass returned empty urban tile ${chunk.id}`);
        }
        await writeCachedChunk(db, chunk.id, normalized);
        return normalized;
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Overpass fetch failed');
}
