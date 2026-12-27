/**
 * @file cityLoader.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Orchestrates HMR-cached, Web Worker, and main-thread fallback loading for Porto 1:1.
 *
 * @description
 * Hydrates terrain and hand-modeled landmarks immediately, streams OSM spatial chunks off-thread
 * via cityBuilder.worker.ts with transferable Float32Array sector buffers (including clamped outer
 * terrain strip heights), falls back gracefully to main-thread generation when Workers fail, and
 * manages retry and GPU resource cleanup lifecycles.
 *
 * @since 23/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { getChunkBoundsList, type ChunkBounds } from '../geo/projection.ts';
import { TerrainSystem } from './terrain.ts';
import type { CityMaterials } from './materials.ts';
import { attachOsmWaterGeometry, createDouroRiverGroup } from './river.ts';
import { fetchOsmChunk, type NormalizedOsmChunk } from './osmFetcher.ts';
import { WaterStitcher, buildStitchedWaterGeometry } from './osm/waterStitcher.ts';
import {
  assembleBuildingSectorsFromBuffers,
  buildMergedCityBuildings,
} from './buildings.ts';
import {
  assembleRoadsAndParksFromBuffers,
  buildMergedRoadsAndParks,
} from './roads.ts';
import { disposeObject3D } from './dispose.ts';
import { getCachedCityWorld, setCachedCityWorld } from './worldCache.ts';
import { getDeviceProfile } from '../state/deviceProfile.ts';
import { clearHotLandmarksBinding, createHotLandmarksGroup } from '../landmarks/hotLandmarks.ts';
import type { WorkerRequest, WorkerResponse } from '../workers/cityBuilder.worker.ts';
import type { OsmProgressPayload } from '../types.ts';

// ---------- TYPES

export interface CityWorldObjects {
  terrain: TerrainSystem;
  terrainMesh: THREE.Group;
  riverGroup: THREE.Group;
  landmarksGroup: THREE.Group;
  buildingsGroup: THREE.Group;
  roadsGroup: THREE.Group;
  parksGroup: THREE.Group;
}

export interface CityReadyStats {
  buildingsCount: number;
  waterPolygonsCount: number;
  skippedDuplicates: number;
  generationTimeMs: number;
  completedTiles: number;
  failedCount: number;
  totalTiles: number;
}

export interface CityLoaderCallbacks {
  materials: CityMaterials;
  onDemStatus: (label: string) => void;
  onOsmProgress: (info: OsmProgressPayload) => void;
  onTerrainReady: (objects: CityWorldObjects) => void;
  onCityReady: (stats: CityReadyStats) => void;
  onLandmarkHmrSwap: () => void;
}

export interface CityLoaderHandle {
  retryFailedTiles: () => void;
  destroy: () => void;
}

// ---------- HELPER FUNCTIONS

function clearGroupChildren(groups: THREE.Group[]): void {
  for (const grp of groups) {
    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      disposeObject3D(child, false);
    }
  }
}

// ---------- PUBLIC API / EXPORTS

export function startCityWorldLoader(callbacks: CityLoaderCallbacks): CityLoaderHandle {
  const {
    materials,
    onDemStatus,
    onOsmProgress,
    onTerrainReady,
    onCityReady,
    onLandmarkHmrSwap,
  } = callbacks;

  let destroyed = false;
  const lowPower = getDeviceProfile().lowPower;
  let activeWorker: Worker | null = null;
  let failedTiles: ChunkBounds[] = [];
  let retryHandler: (() => Promise<void>) | null = null;

  let terrainRef: TerrainSystem | null = null;
  let terrainMeshRef: THREE.Group | null = null;
  let riverGroupRef: THREE.Group | null = null;
  let landmarksGroupRef: THREE.Group | null = null;
  let buildingsGroupRef: THREE.Group | null = null;
  let roadsGroupRef: THREE.Group | null = null;
  let parksGroupRef: THREE.Group | null = null;

  let lastBuildingsCount = 0;

  const cached = getCachedCityWorld();
  if (cached) {
    const lGroup = createHotLandmarksGroup(cached.terrain, materials, onLandmarkHmrSwap);
    terrainRef = cached.terrain;
    terrainMeshRef = cached.terrainMesh;
    riverGroupRef = cached.riverGroup;
    landmarksGroupRef = lGroup;
    buildingsGroupRef = cached.buildingsGroup;
    roadsGroupRef = cached.roadsGroup;
    parksGroupRef = cached.parksGroup;
    lastBuildingsCount = cached.buildingsCount;

    onDemStatus(cached.terrain.sourceLabel);
    onTerrainReady({
      terrain: cached.terrain,
      terrainMesh: cached.terrainMesh,
      riverGroup: cached.riverGroup,
      landmarksGroup: lGroup,
      buildingsGroup: cached.buildingsGroup,
      roadsGroup: cached.roadsGroup,
      parksGroup: cached.parksGroup,
    });
    onCityReady({
      buildingsCount: cached.buildingsCount,
      waterPolygonsCount: cached.waterPolygonsCount,
      skippedDuplicates: cached.skippedDuplicates,
      generationTimeMs: cached.generationTimeMs,
      completedTiles: cached.completedTiles,
      failedCount: 0,
      totalTiles: cached.totalTiles,
    });

    return {
      retryFailedTiles: () => {},
      destroy: () => {
        destroyed = true;
        clearHotLandmarksBinding();
        disposeObject3D(landmarksGroupRef, false);
      },
    };
  }

  async function initFallbackMainThread(): Promise<void> {
    const t = new TerrainSystem();
    await t.init((label) => {
      if (!destroyed) onDemStatus(label);
    });
    if (destroyed) return;

    const tMesh = t.createTerrainMesh();
    const rGroup = createDouroRiverGroup(materials);
    const lGroup = createHotLandmarksGroup(t, materials, onLandmarkHmrSwap);
    const bGroup = new THREE.Group();
    bGroup.name = 'layer-buildings';
    const rdGroup = new THREE.Group();
    rdGroup.name = 'layer-roads';
    const pGroup = new THREE.Group();
    pGroup.name = 'layer-parks';

    terrainRef = t;
    terrainMeshRef = tMesh;
    riverGroupRef = rGroup;
    landmarksGroupRef = lGroup;
    buildingsGroupRef = bGroup;
    roadsGroupRef = rdGroup;
    parksGroupRef = pGroup;

    onDemStatus(t.sourceLabel);
    onTerrainReady({
      terrain: t,
      terrainMesh: tMesh,
      riverGroup: rGroup,
      landmarksGroup: lGroup,
      buildingsGroup: bGroup,
      roadsGroup: rdGroup,
      parksGroup: pGroup,
    });

    const chunks = getChunkBoundsList();
    const loadedChunks = new Map<string, NormalizedOsmChunk>();
    let completedTiles = 0;
    const yieldFrame = (): Promise<void> => new Promise((res) => setTimeout(res, 0));

    async function rebuildMergedCity(): Promise<void> {
      if (destroyed) return;
      const startTime = performance.now();
      const chunkList = Array.from(loadedChunks.values());

      onOsmProgress({
        totalBuildings: lastBuildingsCount,
        completedTiles,
        failedCount: failedTiles.length,
        totalTiles: chunks.length,
        phaseLabel: 'Stitching water multipolygons...',
      });
      const stitcher = new WaterStitcher();
      for (let i = 0; i < chunkList.length; i++) stitcher.ingestChunk(chunkList[i]);
      const waterResult = stitcher.finalize();
      const waterLevels = t.computeWaterPolygonLevels(waterResult.polygons);
      const waterGeometry = buildStitchedWaterGeometry(waterResult.polygons, (_p, i) => waterLevels[i]);
      attachOsmWaterGeometry(rGroup, waterGeometry.geometry, materials.riverWater);
      t.applyWaterPolygons(waterResult.isPointInWaterXZ, tMesh, waterResult.polygons, waterLevels);
      await yieldFrame();
      if (destroyed) return;

      clearGroupChildren([bGroup, rdGroup, pGroup]);

      const bRes = await buildMergedCityBuildings(chunkList, t, materials, yieldFrame, lowPower);
      if (destroyed) return;
      bGroup.add(bRes.group);
      lastBuildingsCount = bRes.count;

      const rRes = await buildMergedRoadsAndParks(chunkList, t, materials, yieldFrame, lowPower);
      if (destroyed) return;
      rdGroup.add(rRes.roadsGroup);
      pGroup.add(rRes.parksGroup);

      const generationTimeMs = performance.now() - startTime;
      if (failedTiles.length === 0) {
        setCachedCityWorld({
          terrain: t,
          terrainMesh: tMesh,
          riverGroup: rGroup,
          buildingsGroup: bGroup,
          roadsGroup: rdGroup,
          parksGroup: pGroup,
          buildingsCount: bRes.count,
          waterPolygonsCount: waterResult.polygonCount,
          skippedDuplicates: bRes.skippedDuplicates,
          generationTimeMs,
          totalTiles: chunks.length,
          completedTiles,
        });
      }
      onCityReady({
        buildingsCount: bRes.count,
        waterPolygonsCount: waterResult.polygonCount,
        skippedDuplicates: bRes.skippedDuplicates,
        generationTimeMs,
        completedTiles,
        failedCount: failedTiles.length,
        totalTiles: chunks.length,
      });
    }

    async function fetchQueue(queue: ChunkBounds[]): Promise<void> {
      let cursor = 0;
      const newFailed: ChunkBounds[] = [];
      async function worker(): Promise<void> {
        while (cursor < queue.length && !destroyed) {
          const chunk = queue[cursor++];
          try {
            const data = await fetchOsmChunk(chunk);
            if (destroyed) return;
            loadedChunks.set(chunk.id, data);
            completedTiles = loadedChunks.size;
          } catch {
            newFailed.push(chunk);
          }
          if (!destroyed) {
            onOsmProgress({
              totalBuildings: lastBuildingsCount,
              completedTiles,
              failedCount: newFailed.length,
              totalTiles: chunks.length,
            });
          }
        }
      }
      await Promise.all(Array.from({ length: 4 }, () => worker()));
      if (!destroyed) {
        failedTiles = newFailed;
        await rebuildMergedCity();
      }
    }

    retryHandler = async () => {
      if (failedTiles.length === 0) return;
      await fetchQueue(failedTiles.slice());
    };

    await fetchQueue(chunks);
  }

  if (typeof Worker !== 'undefined') {
    const t = new TerrainSystem();
    const totalTiles = getChunkBoundsList().length;
    const bGroup = new THREE.Group();
    bGroup.name = 'layer-buildings';
    const rdGroup = new THREE.Group();
    rdGroup.name = 'layer-roads';
    const pGroup = new THREE.Group();
    pGroup.name = 'layer-parks';

    try {
      activeWorker = new Worker(new URL('../workers/cityBuilder.worker.ts', import.meta.url), {
        type: 'module',
      });

      activeWorker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        if (destroyed) return;
        const msg = event.data;

        if (msg.type === 'dem-status') {
          onDemStatus(msg.label);
        } else if (msg.type === 'terrain-ready') {
          t.hydrateSurface(msg);
          const tMesh = t.createTerrainMesh();
          const rGroup = createDouroRiverGroup(materials);
          const lGroup = createHotLandmarksGroup(t, materials, onLandmarkHmrSwap);

          terrainRef = t;
          terrainMeshRef = tMesh;
          riverGroupRef = rGroup;
          landmarksGroupRef = lGroup;
          buildingsGroupRef = bGroup;
          roadsGroupRef = rdGroup;
          parksGroupRef = pGroup;

          onDemStatus(t.sourceLabel);
          onTerrainReady({
            terrain: t,
            terrainMesh: tMesh,
            riverGroup: rGroup,
            landmarksGroup: lGroup,
            buildingsGroup: bGroup,
            roadsGroup: rdGroup,
            parksGroup: pGroup,
          });
        } else if (msg.type === 'osm-progress') {
          onOsmProgress({
            ...msg.payload,
            totalBuildings: lastBuildingsCount,
          });
        } else if (msg.type === 'city-ready') {
          t.updateSurfaceArray(msg.surface, terrainMeshRef, msg.stripHeights);

          if (riverGroupRef) {
            let waterGeom: THREE.BufferGeometry | null = null;
            if (msg.waterBuffers) {
              waterGeom = new THREE.BufferGeometry();
              waterGeom.setAttribute('position', new THREE.BufferAttribute(msg.waterBuffers.pos, 3));
              waterGeom.setAttribute('normal', new THREE.BufferAttribute(msg.waterBuffers.norm, 3));
              if (msg.waterBuffers.uv) {
                waterGeom.setAttribute('uv', new THREE.BufferAttribute(msg.waterBuffers.uv, 2));
              }
              waterGeom.computeBoundingSphere();
            }
            attachOsmWaterGeometry(riverGroupRef, waterGeom, materials.riverWater);
          }

          clearGroupChildren([bGroup, rdGroup, pGroup]);

          const bRes = assembleBuildingSectorsFromBuffers(msg.buildings, materials);
          bGroup.add(bRes.group);
          const rRes = assembleRoadsAndParksFromBuffers(msg.roadsAndParks, materials);
          rdGroup.add(rRes.roadsGroup);
          pGroup.add(rRes.parksGroup);

          lastBuildingsCount = bRes.count;
          failedTiles = msg.failedTiles;

          const completedTiles = totalTiles - failedTiles.length;
          if (failedTiles.length === 0 && terrainMeshRef && riverGroupRef) {
            setCachedCityWorld({
              terrain: t,
              terrainMesh: terrainMeshRef,
              riverGroup: riverGroupRef,
              buildingsGroup: bGroup,
              roadsGroup: rdGroup,
              parksGroup: pGroup,
              buildingsCount: bRes.count,
              waterPolygonsCount: msg.waterPolygonsCount,
              skippedDuplicates: bRes.skippedDuplicates,
              generationTimeMs: msg.generationTimeMs,
              totalTiles,
              completedTiles,
            });
            activeWorker?.terminate();
            activeWorker = null;
          }

          onCityReady({
            buildingsCount: bRes.count,
            waterPolygonsCount: msg.waterPolygonsCount,
            skippedDuplicates: bRes.skippedDuplicates,
            generationTimeMs: msg.generationTimeMs,
            completedTiles,
            failedCount: failedTiles.length,
            totalTiles,
          });
        }
      };

      activeWorker.onerror = () => {
        if (destroyed) return;
        activeWorker?.terminate();
        activeWorker = null;
        if (!terrainRef) {
          void initFallbackMainThread();
        }
      };

      retryHandler = async () => {
        if (!activeWorker || failedTiles.length === 0) return;
        activeWorker.postMessage({
          type: 'retry',
          origin: window.location.origin,
          tiles: failedTiles.slice(),
          lowPower,
        } satisfies WorkerRequest);
      };

      activeWorker.postMessage({
        type: 'start',
        origin: window.location.origin,
        lowPower,
      } satisfies WorkerRequest);
    } catch {
      void initFallbackMainThread();
    }
  } else {
    void initFallbackMainThread();
  }

  return {
    retryFailedTiles: () => {
      if (failedTiles.length > 0 && retryHandler) {
        void retryHandler();
      }
    },
    destroy: () => {
      destroyed = true;
      activeWorker?.terminate();
      clearHotLandmarksBinding();
      disposeObject3D(landmarksGroupRef, false);
      if (!getCachedCityWorld()) {
        disposeObject3D(terrainMeshRef, false);
        disposeObject3D(riverGroupRef, false);
        disposeObject3D(buildingsGroupRef, false);
        disposeObject3D(roadsGroupRef, false);
        disposeObject3D(parksGroupRef, false);
      }
    },
  };
}
