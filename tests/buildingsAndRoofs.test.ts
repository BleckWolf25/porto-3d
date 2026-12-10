/**
 * @file buildingsAndRoofs.test.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Integration tests for building deduplication, skirts, roofs, courtyards, and color clamping.
 *
 * @description
 * Exercises buildMergedCityBuildings and building style helpers against all building-related bugs:
 * non-black gradient stone foundation skirts, gap-free footing on steep slopes, flat roofs on large
 * footprints, underground/tank artifact suppression, HSL normalization of neon Gaia building colors,
 * cross-chunk building:part outline suppression, and genuine open courtyard triangulation.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { xzToLonLat } from '../src/geo/projection.ts';
import { buildMergedCityBuildings } from '../src/world/buildings.ts';
import {
  normalizeOsmColor,
  shouldSkipNonBuildingTag,
} from '../src/world/buildings/styles.ts';
import type { CityMaterials } from '../src/world/materials.ts';
import type { NormalizedOsmChunk } from '../src/world/osmFetcher.ts';
import { TerrainSystem } from '../src/world/terrain.ts';

// ---------- HELPER FUNCTIONS

function createHeadlessMaterials(): CityMaterials {
  const mkStd = (): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ vertexColors: true });
  const mkPhys = (): THREE.MeshPhysicalMaterial => new THREE.MeshPhysicalMaterial();
  return {
    osmFoundationGranite: mkStd(),
    osmPlinthGranite: mkStd(),
    osmFacadeHistoric: mkStd(),
    osmFacadeAzulejo: mkStd(),
    osmFacadeModern: mkStd(),
    buildingRoofs: mkStd(),
    granite: mkStd(),
    darkGranite: mkStd(),
    clerigosGranite: mkStd(),
    saoBentoSandstone: mkStd(),
    saoBentoZinc: mkStd(),
    warmLimestone: mkStd(),
    warmLimestoneDouble: mkStd(),
    whitePlaster: mkStd(),
    whiteConcrete: mkStd(),
    boardConcreteDiag: mkStd(),
    towerPerforatedConcrete: mkStd(),
    terraceStoneGrid: mkStd(),
    terracotta: mkStd(),
    lodgeRoofDark: mkStd(),
    slateRoof: mkStd(),
    wroughtIron: mkStd(),
    bridgeSteelBlue: mkStd(),
    bronze: mkStd(),
    goldLeaf: mkStd(),
    glass: mkPhys(),
    corrugatedGlass: mkPhys(),
    warmInteriorGlow: mkStd(),
    stadiumTranslucent: mkPhys(),
    azulejo: mkStd(),
    clockDial: mkStd(),
    turqClockDial: mkStd(),
    calcada: mkStd(),
    asphalt: mkStd(),
    roadVertex: mkStd(),
    parkTurf: mkStd(),
    parkTurfFlat: mkStd(),
    palmTrunk: mkStd(),
    palmLeaf: mkStd(),
    riverWater: mkStd(),
    pitchGrass: mkStd(),
    portoBlue: mkStd(),
  };
}

function makeLonLatRect(cx: number, cz: number, halfW: number, halfD: number): Array<[number, number]> {
  const corners = [
    [cx - halfW, cz + halfD],
    [cx + halfW, cz + halfD],
    [cx + halfW, cz - halfD],
    [cx - halfW, cz - halfD],
  ];
  return corners.map(([x, z]) => {
    const ll = xzToLonLat(x, z);
    return [ll.lon, ll.lat];
  });
}

async function createSteepTestTerrain(): Promise<TerrainSystem> {
  const t = new TerrainSystem();
  t.gridCols = 40;
  t.gridRows = 30;
  const grid = new Float32Array(40 * 30);
  for (let r = 0; r < 30; r++) {
    for (let c = 0; c < 40; c++) {
      grid[r * 40 + c] = 20 + (c / 39) * 50;
    }
  }
  t.demGrid = grid;
  await t.buildSurface();
  return t;
}

// ---------- TEST SUITE

describe('buildings and roofs quality rules', () => {
  it('normalizes overly saturated OSM red/neon colors into restrained architectural tones', () => {
    const neonRed = normalizeOsmColor('#ff0000', 'wall');
    assert.ok(neonRed !== null);
    const hsl = { h: 0, s: 0, l: 0 };
    neonRed.getHSL(hsl);
    assert.ok(hsl.s <= 0.42, `expected muted saturation, got ${hsl.s}`);
    assert.ok(hsl.l >= 0.34 && hsl.l <= 0.84);

    const namedYellow = normalizeOsmColor('yellow', 'wall');
    assert.ok(namedYellow !== null);
    namedYellow.getHSL(hsl);
    assert.ok(hsl.s <= 0.42);
  });

  it('skips underground layers, tunnels, and non-building tanks/silos', () => {
    assert.equal(shouldSkipNonBuildingTag({ building: 'yes', layer: '-1', height: '10' }), true);
    assert.equal(shouldSkipNonBuildingTag({ building: 'yes', tunnel: 'yes' }), true);
    assert.equal(shouldSkipNonBuildingTag({ building: 'yes', man_made: 'storage_tank' }), true);
    assert.equal(shouldSkipNonBuildingTag({ building: 'residential', 'building:levels': '4' }), false);
  });

  it('suppresses parent outlines across chunks when building:part exists and deduplicates identical footprints', async () => {
    const terrain = await createSteepTestTerrain();
    const mats = createHeadlessMaterials();

    // Parent outline in chunk 1 (at a quiet urban coordinate outside landmark exclusions)
    const cx = 600;
    const cz = -900;
    const chunk1: NormalizedOsmChunk = {
      buildings: [
        {
          id: 'w1001',
          osmType: 'way',
          osmId: 1001,
          outer: makeLonLatRect(cx, cz, 12, 12),
          holes: [],
          tags: { building: 'yes', height: '12' },
        },
        // Duplicate building at slightly shifted spot in same chunk
        {
          id: 'w2001',
          osmType: 'way',
          osmId: 2001,
          outer: makeLonLatRect(cx + 80, cz, 7, 7),
          holes: [],
          tags: { building: 'residential', height: '10' },
        },
      ],
      buildingParts: [],
      roads: [],
      railways: [],
      parks: [],
    };

    // Part in chunk 2 covering w1001, plus duplicate w2002 overlapping w2001
    const chunk2: NormalizedOsmChunk = {
      buildings: [
        {
          id: 'w2002',
          osmType: 'way',
          osmId: 2002,
          outer: makeLonLatRect(cx + 80.4, cz + 0.3, 7, 7),
          holes: [],
          tags: { building: 'residential', height: '10' },
        },
      ],
      buildingParts: [
        {
          id: 'wp1002',
          osmType: 'way',
          osmId: 1002,
          outer: makeLonLatRect(cx, cz, 10, 10),
          holes: [],
          tags: { 'building:part': 'yes', height: '14' },
        },
      ],
      roads: [],
      railways: [],
      parks: [],
    };

    const res = await buildMergedCityBuildings([chunk1, chunk2], terrain, mats);
    // Should emit ONLY wp1002 and one copy of w2001/w2002 = 2 buildings!
    assert.equal(res.count, 2);
    assert.ok(res.skippedDuplicates >= 2);
  });

  it('emits non-black stone gradient foundations reaching strictly below min terrain elevation', async () => {
    const terrain = await createSteepTestTerrain();
    const mats = createHeadlessMaterials();

    const cx = 750;
    const cz = -950;
    const chunk: NormalizedOsmChunk = {
      buildings: [
        {
          id: 'w3001',
          osmType: 'way',
          osmId: 3001,
          outer: makeLonLatRect(cx, cz, 8, 6),
          holes: [],
          tags: { building: 'residential', height: '10' },
        },
      ],
      buildingParts: [],
      roads: [],
      railways: [],
      parks: [],
    };

    const res = await buildMergedCityBuildings([chunk], terrain, mats);
    assert.equal(res.count, 1);

    const foundationMesh = res.group.getObjectByName('osm-foundations') as THREE.Mesh | undefined;
    assert.ok(foundationMesh !== undefined);

    const colAttr = foundationMesh.geometry.getAttribute('color');
    const posAttr = foundationMesh.geometry.getAttribute('position');

    let minY = Infinity;
    let minBrightness = Infinity;
    for (let i = 0; i < posAttr.count; i++) {
      minY = Math.min(minY, posAttr.getY(i));
      const lum = (colAttr.getX(i) + colAttr.getY(i) + colAttr.getZ(i)) / 3;
      minBrightness = Math.min(minBrightness, lum);
    }

    const groundAtLeftEdge = terrain.sampleElevation(cx - 8, cz);
    assert.ok(minY <= groundAtLeftEdge - 2.0, `expected skirt <= ${groundAtLeftEdge - 2}, got ${minY}`);
    assert.ok(minBrightness > 0.15, `expected non-black stone skirt color, got luminance ${minBrightness}`);
  });

  it('uses flat roofs on huge (> 250 m2) footprints and leaves courtyard holes open', async () => {
    const terrain = await createSteepTestTerrain();
    const mats = createHeadlessMaterials();

    const cx = 800;
    const cz = -1050;
    // 30m x 30m = 900 m2 footprint with a 10m x 10m interior courtyard hole
    const outer = makeLonLatRect(cx, cz, 15, 15);
    const hole = makeLonLatRect(cx, cz, 5, 5);

    const chunk: NormalizedOsmChunk = {
      buildings: [
        {
          id: 'r4001_0',
          osmType: 'relation',
          osmId: 4001,
          outer,
          holes: [hole],
          tags: { building: 'residential', 'building:levels': '4' },
        },
      ],
      buildingParts: [],
      roads: [],
      railways: [],
      parks: [],
    };

    const res = await buildMergedCityBuildings([chunk], terrain, mats);
    assert.equal(res.count, 1);

    const roofMesh = res.group.getObjectByName('osm-roofs') as THREE.Mesh | undefined;
    assert.ok(roofMesh !== undefined);

    // Every roof vertex must share a flat roof deck Y (no pitched tent peak)
    const posAttr = roofMesh.geometry.getAttribute('position');
    let minRoofY = Infinity;
    let maxRoofY = -Infinity;
    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i);
      minRoofY = Math.min(minRoofY, y);
      maxRoofY = Math.max(maxRoofY, y);
    }
    assert.ok(maxRoofY - minRoofY < 0.05, `expected flat roof on >250 m2 block, span was ${maxRoofY - minRoofY}`);

    // Raycast directly through courtyard center (cx, cz): roof mesh must NOT block it!
    const rc = new THREE.Raycaster(new THREE.Vector3(cx, 500, cz), new THREE.Vector3(0, -1, 0));
    const hits = rc.intersectObject(roofMesh, false);
    assert.equal(hits.length, 0, 'courtyard interior must remain open (no solid roof triangle)');
  });
});
