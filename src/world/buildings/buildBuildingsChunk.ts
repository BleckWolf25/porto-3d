/**
 * @file buildBuildingsChunk.ts
 *
 * @version 2.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Building batch mesh builders with cross-chunk deduplication, 4x3 sector culling, and skirt grounding.
 *
 * @description
 * Prepares OSM building and building:part footprints, globally registers all building:parts
 * prior to filtering parent outlines across tile borders, deduplicates canonical IDs and
 * overlapping geometry, routes emitted meshes into a 4x3 spatial sector grid for Three.js
 * frustum/shadow culling, disables shadow casting on buried foundations/plinths, and exposes
 * pure transferable buffer builders for Web Worker offloading.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { cleanAndSimplifyRingXZ, computeBBox2D } from '../../geo/polygon2d.ts';
import {
  ensureCCW2D,
  ensureCW2D,
  getWorldBoundsXZ,
  polygonCentroid2D,
  polygonSignedArea2D,
  type Point2D,
} from '../../geo/projection.ts';
import { isBuildingBlockedByLandmark } from '../../landmarks/landmarkRegistry.ts';
import {
  BatchArrays,
  buildGeometryFromRawBuffers,
  type RawGeometryBuffers,
} from '../geometry/meshBatch.ts';
import type { CityMaterials } from '../materials.ts';
import type { NormalizedOsmChunk, OsmBuilding } from '../osmFetcher.ts';
import type { TerrainSystem } from '../terrain.ts';
import { BuildingSpatialDedupe, type PreparedPoly } from './dedupe.ts';
import { emitBuildingRoof } from './roofs.ts';
import {
  chooseBuildingStyle,
  hashId,
  parseBuildingDimensions,
  shouldSkipNonBuildingTag,
} from './styles.ts';
import { emitBuildingWalls, emitOpenCanopy } from './walls.ts';

// ---------- CONSTANTS

const SECTOR_COLS = 4;
const SECTOR_ROWS = 3;

// ---------- TYPES

export interface BuildingsChunkResult {
  group: THREE.Group;
  count: number;
  skippedDuplicates: number;
}

export interface BuildingSectorBuffers {
  sectorKey: string;
  foundations: RawGeometryBuffers | null;
  plinths: RawGeometryBuffers | null;
  historic: RawGeometryBuffers | null;
  azulejo: RawGeometryBuffers | null;
  modern: RawGeometryBuffers | null;
  roofs: RawGeometryBuffers | null;
}

export interface CityBuildingsBufferResult {
  sectors: BuildingSectorBuffers[];
  count: number;
  skippedDuplicates: number;
}

interface SectorBatches {
  foundations: BatchArrays;
  plinths: BatchArrays;
  historic: BatchArrays;
  azulejo: BatchArrays;
  modern: BatchArrays;
  roofs: BatchArrays;
}

// ---------- HELPER FUNCTIONS

function getSectorKey(x: number, z: number): string {
  const b = getWorldBoundsXZ();
  const c = Math.max(0, Math.min(SECTOR_COLS - 1, Math.floor(((x - b.minX) / b.width) * SECTOR_COLS)));
  const r = Math.max(0, Math.min(SECTOR_ROWS - 1, Math.floor(((z - b.minZ) / b.depth) * SECTOR_ROWS)));
  return `${c}_${r}`;
}

function canonicalBuildingKey(b: OsmBuilding, isPart: boolean): string {
  if (b.osmType && b.osmId !== undefined) {
    return `${isPart ? 'p' : 'b'}_${b.osmType}_${b.osmId}_${b.id}`;
  }
  return `${isPart ? 'p' : 'b'}_${b.id}`;
}

function prepareEntries(
  items: OsmBuilding[],
  seenIds: Set<string>,
  consumedOutlineWayIds: Set<number>,
  isPart: boolean,
  duplicateCounter: { count: number }
): PreparedPoly[] {
  const out: PreparedPoly[] = [];
  for (let i = 0; i < items.length; i++) {
    const b = items[i];
    const key = canonicalBuildingKey(b, isPart);
    if (seenIds.has(key) || seenIds.has(b.id)) {
      duplicateCounter.count++;
      continue;
    }
    seenIds.add(key);
    seenIds.add(b.id);

    if (!isPart && b.osmType === 'way' && b.osmId !== undefined && consumedOutlineWayIds.has(b.osmId)) {
      duplicateCounter.count++;
      continue;
    }

    const tags = b.tags ?? {};
    if (shouldSkipNonBuildingTag(tags)) continue;

    const rawOuter = cleanAndSimplifyRingXZ(b.outer);
    if (rawOuter.length < 3) continue;
    const area = Math.abs(polygonSignedArea2D(rawOuter));
    if (area < 4) continue;

    const outer = ensureCCW2D(rawOuter);
    const centroid = polygonCentroid2D(outer);
    if (isBuildingBlockedByLandmark(outer, centroid, tags)) continue;

    const holes2D: Point2D[][] = [];
    for (const h of b.holes ?? []) {
      const cleaned = cleanAndSimplifyRingXZ(h);
      if (cleaned.length >= 3 && Math.abs(polygonSignedArea2D(cleaned)) >= 3) {
        holes2D.push(ensureCW2D(cleaned));
      }
    }

    const box = computeBBox2D(outer);
    out.push({
      raw: b,
      outer,
      holes2D,
      area,
      centroid,
      minX: box.minX,
      maxX: box.maxX,
      minY: box.minY,
      maxY: box.maxY,
    });
  }
  return out;
}

function emitPreparedBuildingsToSectors(
  prepParts: PreparedPoly[],
  prepBuildings: PreparedPoly[],
  terrain: TerrainSystem,
  spatialDedupe: BuildingSpatialDedupe,
  duplicateCounter: { count: number },
  sectorized: boolean,
  lite = false
): CityBuildingsBufferResult {
  for (let p = 0; p < prepParts.length; p++) {
    spatialDedupe.registerPart(prepParts[p]);
  }

  const sortedBuildings = prepBuildings.slice().sort((a, b) => b.area - a.area);
  const filteredBuildings: PreparedPoly[] = [];

  for (let i = 0; i < sortedBuildings.length; i++) {
    const b = sortedBuildings[i];
    if (b.raw.tags['building:parts'] === 'yes') {
      duplicateCounter.count++;
      continue;
    }
    if (spatialDedupe.isBlockedByParts(b)) {
      duplicateCounter.count++;
      continue;
    }
    filteredBuildings.push(b);
  }

  const sectorMap = new Map<string, SectorBatches>();
  const getSector = (x: number, z: number): SectorBatches => {
    const k = sectorized ? getSectorKey(x, z) : 'all';
    let s = sectorMap.get(k);
    if (!s) {
      s = {
        foundations: new BatchArrays(),
        plinths: new BatchArrays(),
        historic: new BatchArrays(),
        azulejo: new BatchArrays(),
        modern: new BatchArrays(),
        roofs: new BatchArrays(),
      };
      if (lite) {
        s.foundations.disabled = true;
        s.plinths.disabled = true;
      }
      sectorMap.set(k, s);
    }
    return s;
  };

  const finalEntries: Array<{ entry: PreparedPoly; isPart: boolean }> = [
    ...filteredBuildings.map((entry) => ({ entry, isPart: false })),
    ...prepParts.map((entry) => ({ entry, isPart: true })),
  ];
  let count = 0;

  for (let i = 0; i < finalEntries.length; i++) {
    const { entry, isPart } = finalEntries[i];
    const b = entry.raw;
    const outer = entry.outer;
    const holes2D = entry.holes2D;
    const area = entry.area;
    const [cx2, cy2] = entry.centroid;
    const czWorld = -cy2;

    const fp = terrain.sampleFootprint(outer, holes2D);
    if (fp.samples === 0 || fp.mean < 0.25 || fp.waterFraction > 0.35) continue;
    const minGround = fp.min;
    const maxGround = fp.max;

    const seed = hashId(b.id);
    const tags = b.tags ?? {};
    const dims = parseBuildingDimensions(tags, cx2, czWorld, area, seed);
    const height = dims.wallHeight;
    const extraOffset = dims.minHeight;

    const slopeSpan = Math.max(0, maxGround - minGround);
    const safetyMargin = Math.max(2.5, slopeSpan * 0.3 + 2.0);
    let baseY = extraOffset > 0 ? fp.mean + extraOffset : minGround - safetyMargin;
    const groundRef = maxGround + extraOffset;
    const eaveY = Math.max(groundRef + 2.8, fp.mean + extraOffset + height);

    if (isBuildingBlockedByLandmark(outer, entry.centroid, tags, eaveY + dims.roofHeight)) {
      continue;
    }

    if (isPart) {
      const parentShell = spatialDedupe.findEnclosingBuiltShell(entry);
      if (parentShell) {
        if (eaveY <= parentShell.eaveY + 0.6 && extraOffset === 0) {
          continue;
        }
        if (extraOffset > 0 && baseY < parentShell.eaveY) {
          baseY = Math.max(baseY, parentShell.eaveY - 0.35);
        }
      }
    } else {
      if (spatialDedupe.hasSubstantialOverlap(entry)) {
        duplicateCounter.count++;
        continue;
      }
      spatialDedupe.registerBuiltShell(entry, eaveY);
    }

    const style = chooseBuildingStyle(tags, cx2, czWorld, height, seed, outer, holes2D, area);
    const sec = getSector(cx2, czWorld);

    if (tags.building === 'roof') {
      emitOpenCanopy(sec.foundations, sec.roofs, outer, holes2D, entry.centroid, minGround, eaveY, style);
      count++;
      continue;
    }

    const upperBatch =
      style.facadeKind === 'modern'
        ? sec.modern
        : style.facadeKind === 'azulejo'
          ? sec.azulejo
          : sec.historic;

    emitBuildingWalls(
      sec.foundations,
      sec.plinths,
      upperBatch,
      outer,
      holes2D,
      baseY,
      maxGround,
      minGround,
      eaveY,
      extraOffset,
      style,
      lite
    );

    emitBuildingRoof(
      sec.foundations,
      sec.roofs,
      outer,
      holes2D,
      entry.centroid,
      area,
      height,
      dims.roofHeight,
      eaveY,
      seed,
      style,
      tags
    );

    count++;
  }

  const sectors: BuildingSectorBuffers[] = [];
  for (const [sectorKey, s] of sectorMap.entries()) {
    const trimmed = {
      sectorKey,
      foundations: s.foundations.toBufferData(),
      plinths: s.plinths.toBufferData(),
      historic: s.historic.toBufferData(),
      azulejo: s.azulejo.toBufferData(),
      modern: s.modern.toBufferData(),
      roofs: s.roofs.toBufferData(),
    };
    // Free the oversized source buffers as each sector is trimmed, so the build does not
    // hold two full copies at the same time.
    s.foundations.release();
    s.plinths.release();
    s.historic.release();
    s.azulejo.release();
    s.modern.release();
    s.roofs.release();
    sectors.push(trimmed);
  }

  return { sectors, count, skippedDuplicates: duplicateCounter.count };
}

// ---------- PUBLIC API / EXPORTS

export function assembleBuildingSectorsFromBuffers(
  result: CityBuildingsBufferResult,
  materials: CityMaterials
): BuildingsChunkResult {
  const group = new THREE.Group();
  for (const sec of result.sectors) {
    const suffix = sec.sectorKey === 'all' ? '' : `-${sec.sectorKey}`;
    const specs: Array<[RawGeometryBuffers | null, THREE.Material, string, boolean]> = [
      [sec.foundations, materials.osmFoundationGranite, `osm-foundations${suffix}`, false],
      [sec.plinths, materials.osmPlinthGranite, `osm-plinths${suffix}`, false],
      [sec.historic, materials.osmFacadeHistoric, `osm-historic${suffix}`, true],
      [sec.azulejo, materials.osmFacadeAzulejo, `osm-azulejo${suffix}`, true],
      [sec.modern, materials.osmFacadeModern, `osm-modern${suffix}`, true],
      [sec.roofs, materials.buildingRoofs, `osm-roofs${suffix}`, true],
    ];
    for (const [raw, mat, name, castShadow] of specs) {
      if (!raw) continue;
      const mesh = new THREE.Mesh(buildGeometryFromRawBuffers(raw), mat);
      mesh.name = name;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return { group, count: result.count, skippedDuplicates: result.skippedDuplicates };
}

export function buildBuildingsChunk(
  buildings: OsmBuilding[],
  buildingParts: OsmBuilding[],
  terrain: TerrainSystem,
  materials: CityMaterials,
  seenIds: Set<string>,
  spatialDedupe: BuildingSpatialDedupe = new BuildingSpatialDedupe()
): BuildingsChunkResult {
  const duplicateCounter = { count: 0 };
  const consumedOutlineWayIds = new Set<number>();
  for (let i = 0; i < buildings.length; i++) {
    for (const wid of buildings[i].outlineWayIds ?? []) {
      consumedOutlineWayIds.add(wid);
    }
  }
  const prepParts = prepareEntries(buildingParts, seenIds, consumedOutlineWayIds, true, duplicateCounter);
  const prepBuildings = prepareEntries(buildings, seenIds, consumedOutlineWayIds, false, duplicateCounter);
  const bufRes = emitPreparedBuildingsToSectors(
    prepParts,
    prepBuildings,
    terrain,
    spatialDedupe,
    duplicateCounter,
    false,
    false
  );
  return assembleBuildingSectorsFromBuffers(bufRes, materials);
}

export async function buildCityBuildingsBuffers(
  chunks: NormalizedOsmChunk[],
  terrain: TerrainSystem,
  onYield?: () => Promise<void>,
  lite = false,
  sectorized = true
): Promise<CityBuildingsBufferResult> {
  const seenIds = new Set<string>();
  const consumedOutlineWayIds = new Set<number>();
  const duplicateCounter = { count: 0 };

  const allRawParts: OsmBuilding[] = [];
  const allRawBuildings: OsmBuilding[] = [];

  for (let c = 0; c < chunks.length; c++) {
    const ch = chunks[c];
    for (const b of ch.buildings) {
      for (const wid of b.outlineWayIds ?? []) {
        consumedOutlineWayIds.add(wid);
      }
      allRawBuildings.push(b);
    }
    for (const p of ch.buildingParts ?? []) {
      allRawParts.push(p);
    }
  }

  const prepParts = prepareEntries(allRawParts, seenIds, consumedOutlineWayIds, true, duplicateCounter);
  if (onYield) await onYield();
  const prepBuildings = prepareEntries(allRawBuildings, seenIds, consumedOutlineWayIds, false, duplicateCounter);
  if (onYield) await onYield();

  const spatialDedupe = new BuildingSpatialDedupe();
  return emitPreparedBuildingsToSectors(
    prepParts,
    prepBuildings,
    terrain,
    spatialDedupe,
    duplicateCounter,
    sectorized,
    lite
  );
}

export async function buildMergedCityBuildings(
  chunks: NormalizedOsmChunk[],
  terrain: TerrainSystem,
  materials: CityMaterials,
  onYield?: () => Promise<void>,
  lite = false
): Promise<BuildingsChunkResult> {
  const bufRes = await buildCityBuildingsBuffers(chunks, terrain, onYield, lite, false);
  return assembleBuildingSectorsFromBuffers(bufRes, materials);
}
