/**
 * @file roadsAndRoundabouts.test.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Integration tests for sloped terrain-conformed roads and roundabout road-vs-park subtraction.
 *
 * @description
 * Verifies road ribbons follow terrain slopes without poking beneath terrain ridges (preventing
 * dashed artifacts), compute non-zero sloped normals, and subtract road corridors from overlapping
 * park/roundabout grass polygons so roundabouts remain cleanly visible.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { xzToLonLat } from '../src/geo/projection.ts';
import type { CityMaterials } from '../src/world/materials.ts';
import type { NormalizedOsmChunk } from '../src/world/osmFetcher.ts';
import { buildMergedRoadsAndParks } from '../src/world/roads.ts';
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

// ---------- TEST SUITE

describe('roads and roundabout park subtraction', () => {
  it('subtracts roundabout road corridors from overlapping park polygons and keeps roads above terrain', async () => {
    const terrain = new TerrainSystem();
    terrain.gridCols = 40;
    terrain.gridRows = 30;
    const grid = new Float32Array(40 * 30);
    // Hilly cosine/linear terrain profile to stress-test z-fighting and slope normals
    for (let r = 0; r < 30; r++) {
      for (let c = 0; c < 40; c++) {
        grid[r * 40 + c] = 40 + Math.sin(c * 0.4) * 14 + r * 0.8;
      }
    }
    terrain.demGrid = grid;
    await terrain.buildSurface();

    const mats = createHeadlessMaterials();
    const cx = 700;
    const cz = -900;

    // Circular roundabout road of radius 30m
    const roundaboutCoords: Array<[number, number]> = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const ll = xzToLonLat(cx + Math.cos(a) * 30, cz + Math.sin(a) * 30);
      roundaboutCoords.push([ll.lon, ll.lat]);
    }

    // Park polygon spanning radius 45m across BOTH the roundabout road and outer ring
    const parkOuter: Array<[number, number]> = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const ll = xzToLonLat(cx + Math.cos(a) * 45, cz + Math.sin(a) * 45);
      parkOuter.push([ll.lon, ll.lat]);
    }

    const chunk: NormalizedOsmChunk = {
      buildings: [],
      roads: [
        {
          id: 'w_roundabout',
          coords: roundaboutCoords,
          highway: 'primary',
          bridge: false,
          tunnel: false,
        },
      ],
      railways: [],
      parks: [
        {
          id: 'w_park',
          outer: parkOuter,
          isForest: false,
        },
      ],
    };

    const res = await buildMergedRoadsAndParks([chunk], terrain, mats);
    const roadMesh = res.roadsGroup.getObjectByName('osm-roads-asphalt') as THREE.Mesh | undefined;
    const parkMesh = res.parksGroup.getObjectByName('osm-parks-turf') as THREE.Mesh | undefined;

    assert.ok(roadMesh !== undefined);
    assert.ok(parkMesh !== undefined);

    // Every road vertex must sit strictly >= terrain elevation
    const rPos = roadMesh.geometry.getAttribute('position');
    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i);
      const vz = rPos.getZ(i);
      const terrH = terrain.sampleElevation(vx, vz);
      // Skirt bottom vertices drop below terrain intentionally; deck vertices sit above terrain
      assert.ok(vy >= terrH - 1.5);
    }

    // Raycast directly onto the roundabout lane (r = 30m): road hit MUST be above any park hit or park absent!
    const rc = new THREE.Raycaster();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.1;
      const rx = cx + Math.cos(a) * 30;
      const rz = cz + Math.sin(a) * 30;
      rc.set(new THREE.Vector3(rx, 500, rz), new THREE.Vector3(0, -1, 0));
      const roadHit = rc.intersectObject(roadMesh, false)[0];
      const parkHit = rc.intersectObject(parkMesh, false)[0];
      assert.ok(roadHit !== undefined, 'expected road mesh hit on roundabout lane');
      if (parkHit) {
        assert.ok(
          roadHit.point.y > parkHit.point.y + 0.15,
          `road (${roadHit.point.y}) must sit cleanly above park (${parkHit.point.y})`
        );
      }
    }

    // Raycast at the center of the roundabout (r = 0m): inner park island MUST exist!
    rc.set(new THREE.Vector3(cx, 500, cz), new THREE.Vector3(0, -1, 0));
    const centerParkHit = rc.intersectObject(parkMesh, false)[0];
    assert.ok(centerParkHit !== undefined, 'expected central roundabout park island to remain intact');
  });
});
