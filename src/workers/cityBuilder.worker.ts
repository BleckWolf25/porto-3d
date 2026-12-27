/**
 * @file cityBuilder.worker.ts
 *
 * @version 1.2.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Web Worker offloading DEM surface synthesis, OSM chunk loading, water stitching, and city meshing.
 *
 * @description
 * Builds TerrainSystem surface grids off-thread for instant first paint, streams all 24 OSM
 * chunks, runs global WaterStitcher + riverbed clamping, and transfers Float32Array sector
 * geometry buffers back to the main thread with zero-copy ArrayBuffer transferables.
 *
 * @since 10/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import type * as THREE from 'three';
import { getChunkBoundsList, type ChunkBounds } from '../geo/projection.ts';
import { TerrainSystem } from '../world/terrain.ts';
import { fetchOsmChunk, type NormalizedOsmChunk } from '../world/osmFetcher.ts';
import { WaterStitcher, buildStitchedWaterGeometry } from '../world/osm/waterStitcher.ts';
import {
  buildCityBuildingsBuffers,
  type CityBuildingsBufferResult,
} from '../world/buildings/buildBuildingsChunk.ts';
import {
  buildRoadsAndParksBuffers,
  type RoadsAndParksBufferResult,
} from '../world/roads.ts';
import { collectTransferables, type RawGeometryBuffers } from '../world/geometry/meshBatch.ts';
import type { OsmProgressPayload } from '../types.ts';

// ---------- TYPES

export type WorkerRequest =
  | { type: 'start'; origin: string; lowPower: boolean }
  | { type: 'retry'; origin: string; tiles: ChunkBounds[]; lowPower: boolean };

export type WorkerResponse =
  | { type: 'dem-status'; label: string }
  | {
      type: 'terrain-ready';
      gridCols: number;
      gridRows: number;
      demGrid: Float32Array | null;
      sourceLabel: string;
      surfaceCols: number;
      surfaceRows: number;
      surface: Float32Array;
    }
  | { type: 'osm-progress'; payload: OsmProgressPayload }
  | {
      type: 'city-ready';
      surface: Float32Array;
      stripHeights: Float32Array[];
      waterBuffers: RawGeometryBuffers | null;
      waterPolygonsCount: number;
      buildings: CityBuildingsBufferResult;
      roadsAndParks: RoadsAndParksBufferResult;
      failedTiles: ChunkBounds[];
      generationTimeMs: number;
    };

// ---------- WORKER STATE

const terrain = new TerrainSystem();
const loadedChunks = new Map<string, NormalizedOsmChunk>();
let totalTilesCount = 0;

// ---------- HELPER FUNCTIONS

function postTerrainReady(): void {
  const demCopy = terrain.demGrid ? terrain.demGrid.slice() : null;
  const surfCopy = terrain.surface!.slice();
  const transfer: Transferable[] = [surfCopy.buffer];
  if (demCopy) transfer.push(demCopy.buffer);

  self.postMessage(
    {
      type: 'terrain-ready',
      gridCols: terrain.gridCols,
      gridRows: terrain.gridRows,
      demGrid: demCopy,
      sourceLabel: terrain.sourceLabel,
      surfaceCols: terrain.surfaceCols,
      surfaceRows: terrain.surfaceRows,
      surface: surfCopy,
    } satisfies WorkerResponse,
    { transfer }
  );
}

async function fetchQueueAndRebuild(queue: ChunkBounds[], origin: string, lowPower: boolean): Promise<void> {
  let cursor = 0;
  const failedTiles: ChunkBounds[] = [];

  async function worker(): Promise<void> {
    while (cursor < queue.length) {
      const chunk = queue[cursor++];
      try {
        const data = await fetchOsmChunk(chunk, origin);
        loadedChunks.set(chunk.id, data);
      } catch {
        failedTiles.push(chunk);
      }
      self.postMessage({
        type: 'osm-progress',
        payload: {
          totalBuildings: 0,
          completedTiles: loadedChunks.size,
          failedCount: failedTiles.length,
          totalTiles: totalTilesCount,
        },
      } satisfies WorkerResponse);
    }
  }

  await Promise.all(Array.from({ length: 4 }, () => worker()));

  const t0 = performance.now();
  const chunkList = Array.from(loadedChunks.values());

  self.postMessage({
    type: 'osm-progress',
    payload: {
      totalBuildings: 0,
      completedTiles: loadedChunks.size,
      failedCount: failedTiles.length,
      totalTiles: totalTilesCount,
      phaseLabel: 'Stitching water multipolygons...',
    },
  } satisfies WorkerResponse);

  const stitcher = new WaterStitcher();
  for (let i = 0; i < chunkList.length; i++) {
    stitcher.ingestChunk(chunkList[i]);
  }
  const waterResult = stitcher.finalize();
  const waterLevels = terrain.computeWaterPolygonLevels(waterResult.polygons);
  terrain.applyWaterPolygons(waterResult.isPointInWaterXZ, null, waterResult.polygons, waterLevels);
  const waterGeometry = buildStitchedWaterGeometry(waterResult.polygons, (_p, i) => waterLevels[i]);

  let waterBuffers: RawGeometryBuffers | null = null;
  if (waterGeometry.geometry) {
    const g = waterGeometry.geometry;
    waterBuffers = {
      pos: (g.getAttribute('position') as THREE.BufferAttribute).array as Float32Array,
      norm: (g.getAttribute('normal') as THREE.BufferAttribute).array as Float32Array,
      uv: (g.getAttribute('uv') as THREE.BufferAttribute).array as Float32Array,
      col: new Float32Array(0),
    };
  }

  self.postMessage({
    type: 'osm-progress',
    payload: {
      totalBuildings: 0,
      completedTiles: loadedChunks.size,
      failedCount: failedTiles.length,
      totalTiles: totalTilesCount,
      phaseLabel: 'Building sector city blocks...',
    },
  } satisfies WorkerResponse);

  const buildings = await buildCityBuildingsBuffers(chunkList, terrain, undefined, lowPower);
  const roadsAndParks = await buildRoadsAndParksBuffers(chunkList, terrain, undefined, lowPower);
  const generationTimeMs = Math.round(performance.now() - t0);
  // Mesh buffers are already built. Drop the parsed OSM objects before posting the result.
  loadedChunks.clear();

  const finalSurf = terrain.surface!.slice();
  const stripHeights = terrain.computeOuterStripHeights();
  const transfer: Transferable[] = [finalSurf.buffer, ...stripHeights.map((a) => a.buffer)];
  if (waterBuffers) {
    transfer.push(waterBuffers.pos.buffer, waterBuffers.norm.buffer);
    if (waterBuffers.uv) transfer.push(waterBuffers.uv.buffer);
  }
  for (const s of buildings.sectors) {
    collectTransferables([s.foundations, s.plinths, s.historic, s.azulejo, s.modern, s.roofs], transfer);
  }
  for (const s of roadsAndParks.sectors) {
    collectTransferables([s.asphalt, s.calcada, s.walls, s.parks], transfer);
  }
  const tr = roadsAndParks.traffic;
  if (tr) {
    transfer.push(
      tr.edgePaths.buffer,
      tr.edgeOffsets.buffer,
      tr.edgeMeta.buffer,
      tr.nodes.buffer,
      tr.nodeOutgoingOffsets.buffer,
      tr.nodeOutgoingEdges.buffer
    );
  }
  if (roadsAndParks.treeData.length > 0) {
    transfer.push(roadsAndParks.treeData.buffer);
  }

  self.postMessage(
    {
      type: 'city-ready',
      surface: finalSurf,
      stripHeights,
      waterBuffers,
      waterPolygonsCount: waterResult.polygonCount,
      buildings,
      roadsAndParks,
      failedTiles,
      generationTimeMs,
    } satisfies WorkerResponse,
    { transfer }
  );
}

// ---------- WORKER ENTRYPOINT

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'start') {
    await terrain.init((label) => {
      self.postMessage({ type: 'dem-status', label } satisfies WorkerResponse);
    }, msg.origin);
    postTerrainReady();

    const chunks = getChunkBoundsList();
    totalTilesCount = chunks.length;
    await fetchQueueAndRebuild(chunks, msg.origin, msg.lowPower === true);
  } else if (msg.type === 'retry' && msg.tiles.length > 0) {
    await fetchQueueAndRebuild(msg.tiles, msg.origin, msg.lowPower === true);
  }
};
