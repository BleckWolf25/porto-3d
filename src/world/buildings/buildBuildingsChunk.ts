/**
 * @file buildBuildingsChunk.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Building batch mesh builders with cross-chunk deduplication, part suppression, and skirt grounding.
 *
 * @description
 * Prepares OSM building and building:part footprints, globally registers all building:parts
 * prior to filtering parent outlines across tile borders, deduplicates canonical IDs and
 * overlapping geometry, enforces strict min-footprint foundation skirt margins below terrain,
 * and constructs textured Three.js building meshes.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { cleanAndSimplifyRingXZ, computeBBox2D } from '../../geo/polygon2d.ts';
import { ensureCCW2D, ensureCW2D, polygonCentroid2D, polygonSignedArea2D, type Point2D } from '../../geo/projection.ts';
import { isBuildingBlockedByLandmark } from '../../landmarks/landmarkRegistry.ts';
import { BatchArrays } from '../geometry/meshBatch.ts';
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

// ---------- TYPES

export interface BuildingsChunkResult {
  group: THREE.Group;
  count: number;
  skippedDuplicates: number;
}

// ---------- HELPER FUNCTIONS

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

function emitPreparedBuildings(
  prepParts: PreparedPoly[],
  prepBuildings: PreparedPoly[],
  terrain: TerrainSystem,
  materials: CityMaterials,
  spatialDedupe: BuildingSpatialDedupe,
  duplicateCounter: { count: number }
): BuildingsChunkResult {
  const foundationWalls = new BatchArrays();
  const plinthWalls = new BatchArrays();
  const historicWalls = new BatchArrays();
  const azulejoWalls = new BatchArrays();
  const modernWalls = new BatchArrays();
  const roofs = new BatchArrays();

  for (let p = 0; p < prepParts.length; p++) {
    spatialDedupe.registerPart(prepParts[p]);
  }

  // Sort larger buildings first so canonical shells win deterministic overlap checks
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
    if (spatialDedupe.hasSubstantialOverlap(b)) {
      duplicateCounter.count++;
      continue;
    }
    filteredBuildings.push(b);
  }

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

    // Ground-level buildings & parts extend strictly below minGround with slope-scaled safety margin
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
        // Only elevated min_height parts stack onto parent roofs; ground parts stay anchored to terrain
        if (extraOffset > 0 && baseY < parentShell.eaveY) {
          baseY = Math.max(baseY, parentShell.eaveY - 0.35);
        }
      }
    } else {
      spatialDedupe.registerBuiltShell(entry, eaveY);
    }

    const style = chooseBuildingStyle(tags, cx2, czWorld, height, seed, outer, holes2D, area);

    if (tags.building === 'roof') {
      emitOpenCanopy(foundationWalls, roofs, outer, holes2D, entry.centroid, minGround, eaveY, style);
      count++;
      continue;
    }

    const upperBatch =
      style.facadeKind === 'modern'
        ? modernWalls
        : style.facadeKind === 'azulejo'
          ? azulejoWalls
          : historicWalls;

    emitBuildingWalls(
      foundationWalls,
      plinthWalls,
      upperBatch,
      outer,
      holes2D,
      baseY,
      maxGround,
      minGround,
      eaveY,
      extraOffset,
      style
    );

    emitBuildingRoof(
      foundationWalls,
      roofs,
      outer,
      holes2D,
      entry.centroid,
      area,
      height,
      dims.roofHeight,
      eaveY,
      seed,
      style
    );

    count++;
  }

  const group = new THREE.Group();
  const batches: Array<[THREE.BufferGeometry | null, THREE.Material, string]> = [
    [foundationWalls.toGeometry(), materials.osmFoundationGranite, 'osm-foundations'],
    [plinthWalls.toGeometry(), materials.osmPlinthGranite, 'osm-plinths'],
    [historicWalls.toGeometry(), materials.osmFacadeHistoric, 'osm-historic'],
    [azulejoWalls.toGeometry(), materials.osmFacadeAzulejo, 'osm-azulejo'],
    [modernWalls.toGeometry(), materials.osmFacadeModern, 'osm-modern'],
    [roofs.toGeometry(), materials.buildingRoofs, 'osm-roofs'],
  ];

  for (const [geom, mat, name] of batches) {
    if (!geom) continue;
    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return { group, count, skippedDuplicates: duplicateCounter.count };
}

// ---------- PUBLIC API / EXPORTS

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
  return emitPreparedBuildings(prepParts, prepBuildings, terrain, materials, spatialDedupe, duplicateCounter);
}

export async function buildMergedCityBuildings(
  chunks: NormalizedOsmChunk[],
  terrain: TerrainSystem,
  materials: CityMaterials,
  onYield?: () => Promise<void>
): Promise<BuildingsChunkResult> {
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
  return emitPreparedBuildings(prepParts, prepBuildings, terrain, materials, spatialDedupe, duplicateCounter);
}
