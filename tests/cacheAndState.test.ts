/**
 * @file cacheAndState.test.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Unit tests for view state, Landmarks-Only mode, IndexedDB cache wrapper, and landmark registry.
 *
 * @description
 * Tests resolveEffectiveLayerVisibility for Hand-Made 3D Models Only mode, lighting clamping,
 * landmark search filtering, coordinate formatting, LandmarkCatalog integrity, bridge clearance
 * exclusions, and IndexedDB read/write behavior with an in-memory mock database.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lonLatToXZ, xzToLonLat } from '../src/geo/projection.ts';
import {
  CAMERA_PRESETS,
  LANDMARK_CATALOG,
  isBuildingBlockedByLandmark,
} from '../src/landmarks/landmarkRegistry.ts';
import {
  DEFAULT_LAYERS_STATE,
  DEFAULT_LIGHTING_CONFIG,
  clampLightingConfig,
  computeProgressPercent,
  filterLandmarksByQuery,
  formatCoordinates,
  resolveEffectiveLayerVisibility,
  toggleLayerState,
  toggleViewMode,
} from '../src/state/cityViewState.ts';
import { openOsmDb, readCachedChunk, writeCachedChunk } from '../src/world/osm/cache.ts';
import type { NormalizedOsmChunk } from '../src/world/osmFetcher.ts';

// ---------- TEST SUITE

describe('city view state, landmark registry, and cache helpers', () => {
  it('hides all procedural layers in landmarks-only mode while forcing landmarks visible', () => {
    const layers = { ...DEFAULT_LAYERS_STATE, landmarks: false };
    const effectiveLandmarksOnly = resolveEffectiveLayerVisibility(layers, 'landmarks-only');
    assert.deepEqual(effectiveLandmarksOnly, {
      landmarks: true,
      buildings: false,
      roads: false,
      parks: false,
      terrain: false,
      water: false,
    });

    const effectiveCity = resolveEffectiveLayerVisibility(layers, 'city');
    assert.deepEqual(effectiveCity, layers);
    assert.equal(toggleViewMode('city'), 'landmarks-only');
    assert.equal(toggleViewMode('landmarks-only'), 'city');
  });

  it('clamps lighting config, toggles layers, filters landmarks, and formats telemetry', () => {
    const nextLayers = toggleLayerState(DEFAULT_LAYERS_STATE, 'buildings', false);
    assert.equal(nextLayers.buildings, false);
    assert.equal(nextLayers.roads, true);

    const lit = clampLightingConfig(DEFAULT_LIGHTING_CONFIG, {
      sunElevationDeg: 140,
      sunAzimuthDeg: -30,
      wireframe: true,
    });
    assert.equal(lit.sunElevationDeg, 85);
    assert.equal(lit.sunAzimuthDeg, 330);
    assert.equal(lit.wireframe, true);

    assert.equal(formatCoordinates(41.1399, -8.6093, 45.6), '41.1399° N, 8.6093° W | 46 m');
    assert.equal(computeProgressPercent(12, 2, 24), 58);

    const filtered = filterLandmarksByQuery(LANDMARK_CATALOG, 'luís');
    assert.ok(filtered.some((l) => l.id === 'ponte-dom-luis-i'));
  });

  it('maintains unique landmark catalog entries and valid camera presets', () => {
    const ids = new Set(LANDMARK_CATALOG.map((l) => l.id));
    assert.equal(ids.size, LANDMARK_CATALOG.length);
    assert.ok(LANDMARK_CATALOG.length >= 25);
    assert.equal(CAMERA_PRESETS.length, 8);
  });

  it('blocks buildings intersecting landmarks while permitting Ribeira buildings safely under bridge decks', () => {
    const clerigosXZ = lonLatToXZ(-8.61435, 41.14574);
    assert.equal(
      isBuildingBlockedByLandmark(
        [
          [clerigosXZ.x - 5, -clerigosXZ.z - 5],
          [clerigosXZ.x + 5, -clerigosXZ.z - 5],
          [clerigosXZ.x + 5, -clerigosXZ.z + 5],
          [clerigosXZ.x - 5, -clerigosXZ.z + 5],
        ],
        [clerigosXZ.x, -clerigosXZ.z],
        { building: 'yes' }
      ),
      true
    );

    // A 12m building near Ponte Infante deck (deckClearanceY = 69) must NOT be blocked
    const infanteXZ = lonLatToXZ(-8.60165, 41.14105);
    assert.equal(
      isBuildingBlockedByLandmark(
        [
          [infanteXZ.x - 4, -infanteXZ.z - 4],
          [infanteXZ.x + 4, -infanteXZ.z - 4],
          [infanteXZ.x + 4, -infanteXZ.z + 4],
          [infanteXZ.x - 4, -infanteXZ.z + 4],
        ],
        [infanteXZ.x, -infanteXZ.z],
        { building: 'yes' },
        15
      ),
      false
    );
  });

  it('round-trips projection coordinates with millimeter precision', () => {
    const xz = lonLatToXZ(-8.6307, 41.1589);
    const ll = xzToLonLat(xz.x, xz.z);
    assert.ok(Math.abs(ll.lon - -8.6307) < 1e-8);
    assert.ok(Math.abs(ll.lat - 41.1589) < 1e-8);
  });

  it('handles missing IndexedDB gracefully and supports mocked IDB round-trip', async () => {
    const db = await openOsmDb();
    assert.equal(db, null);
    assert.equal(await readCachedChunk(null, 'tile_0_0'), null);

    const storeData = new Map<string, NormalizedOsmChunk>();
    const fakeDb = {
      transaction: () => {
        const tx = {
          oncomplete: null as (() => void) | null,
          onerror: null as (() => void) | null,
          objectStore: () => ({
            get: (key: string) => {
              const req = {
                result: storeData.get(key),
                onsuccess: null as (() => void) | null,
                onerror: null as (() => void) | null,
              };
              queueMicrotask(() => req.onsuccess?.());
              return req;
            },
            put: (val: NormalizedOsmChunk, key: string) => {
              storeData.set(key, val);
              queueMicrotask(() => tx.oncomplete?.());
            },
          }),
        };
        return tx;
      },
    } as unknown as IDBDatabase;

    const sample: NormalizedOsmChunk = {
      buildings: [],
      roads: [],
      railways: [],
      parks: [],
      waters: [],
    };
    await writeCachedChunk(fakeDb, 'tile_1_1', sample);
    const readBack = await readCachedChunk(fakeDb, 'tile_1_1');
    assert.deepEqual(readBack, sample);
  });
});
