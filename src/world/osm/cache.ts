/**
 * @file cache.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary IndexedDB persistence layer for normalized OpenStreetMap spatial chunks.
 *
 * @description
 * Stores and retrieves normalized OSM chunks in browser IndexedDB (upgraded schema v4
 * carrying water multipolygons and canonical building part metadata) with graceful fallback
 * when IndexedDB is unavailable in Node/test environments.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import type { NormalizedOsmChunk } from './types.ts';

// ---------- CONSTANTS

const OSM_DB_NAME = 'porto-3d-osm-v4';
const OSM_STORE = 'chunks';
const CACHE_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// ---------- PUBLIC API / EXPORTS

export function openOsmDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(OSM_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(OSM_STORE)) {
        req.result.createObjectStore(OSM_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function readCachedChunk(
  db: IDBDatabase | null,
  id: string
): Promise<NormalizedOsmChunk | null> {
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(OSM_STORE, 'readonly');
      const req = tx.objectStore(OSM_STORE).get(id);
      req.onsuccess = () => {
        const result = req.result as (NormalizedOsmChunk & { timestamp?: number } | undefined);
        if (!result) {
          resolve(null);
          return;
        }

        // Check if cache has expired
        if (result.timestamp && Date.now() - result.timestamp > CACHE_EXPIRY_MS) {
          // Remove expired entry
          void deleteCachedChunk(db, id);
          resolve(null);
          return;
        }

        resolve((result as NormalizedOsmChunk | undefined) ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeCachedChunk(
  db: IDBDatabase | null,
  id: string,
  data: NormalizedOsmChunk
): Promise<void> {
  if (!db) return;
  return new Promise((resolve) => {
    try {
      // Add timestamp to the data
      const dataWithTimestamp = {
        ...data,
        timestamp: Date.now()
      };

      const tx = db.transaction(OSM_STORE, 'readwrite');
      tx.objectStore(OSM_STORE).put(dataWithTimestamp, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteCachedChunk(
  db: IDBDatabase | null,
  id: string
): Promise<void> {
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(OSM_STORE, 'readwrite');
      tx.objectStore(OSM_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
