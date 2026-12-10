/**
 * @file waterAndTerrain.test.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Integration tests for DEM surface construction, OSM water clamping, and slope footprint sampling.
 *
 * @description
 * Builds a real TerrainSystem surface from synthetic elevation data containing noisy river spikes,
 * verifies applyWaterPolygons strictly submerges terrain under water polygons (fixing land in
 * river), and verifies sampleFootprint captures extreme slope minimums across vertices and edges.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { lonLatToXZ, type Point2D } from '../src/geo/projection.ts';
import { TerrainSystem } from '../src/world/terrain.ts';
import { refreshTerrainMeshGeometry } from '../src/world/terrain/terrainMesh.ts';

// ---------- TEST SUITE

describe('TerrainSystem water clamping and footprint sampling', () => {
  it('submerges DEM spikes inside OSM water polygons and updates rendered mesh vertices', async () => {
    const terrain = new TerrainSystem();
    terrain.gridCols = 32;
    terrain.gridRows = 24;
    // Deliberately populate +14m noisy DEM land across the whole grid
    terrain.demGrid = new Float32Array(32 * 24).fill(14);
    await terrain.buildSurface();

    // Pick a spot near Freixo riverbank outside analytical channel width or edge
    const testSpot = lonLatToXZ(-8.5900, 41.1425);
    const waterBoxTester = (x: number, z: number): boolean =>
      Math.abs(x - testSpot.x) <= 40 && Math.abs(z - testSpot.z) <= 40;

    const geom = terrain.buildInnerGeometry();
    const coreMesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
    coreMesh.name = 'porto-terrain-core';
    const group = new THREE.Group();
    group.add(coreMesh);

    const clamped = terrain.applyWaterPolygons(waterBoxTester, group);
    assert.ok(clamped > 0);
    assert.ok(terrain.sampleElevation(testSpot.x, testSpot.z) <= -2.0);

    refreshTerrainMeshGeometry(group, {
      bounds: terrain.bounds,
      surfaceCols: terrain.surfaceCols,
      surfaceRows: terrain.surfaceRows,
      surface: terrain.surface!,
      surfaceX0: terrain.surfaceX0,
      surfaceZ0: terrain.surfaceZ0,
      computeHeight: (x, z) => terrain.computeHeight(x, z),
    });

    const posAttr = coreMesh.geometry.getAttribute('position');
    let submergedVertices = 0;
    for (let i = 0; i < posAttr.count; i++) {
      if (waterBoxTester(posAttr.getX(i), posAttr.getZ(i))) {
        assert.ok(posAttr.getY(i) <= -2.0);
        submergedVertices++;
      }
    }
    assert.ok(submergedVertices > 0);
  });

  it('captures steep slope minimums across building vertices and edges so skirts never hover', async () => {
    const terrain = new TerrainSystem();
    terrain.gridCols = 64;
    terrain.gridRows = 48;
    const grid = new Float32Array(64 * 48);
    // Steep west-to-east slope from 10m to 90m
    for (let r = 0; r < 48; r++) {
      for (let c = 0; c < 64; c++) {
        grid[r * 64 + c] = 10 + (c / 63) * 80;
      }
    }
    terrain.demGrid = grid;
    await terrain.buildSurface();

    const origin = lonLatToXZ(-8.6130, 41.1480);
    const ring: Point2D[] = [
      [origin.x - 18, -(origin.z - 12)],
      [origin.x + 18, -(origin.z - 12)],
      [origin.x + 18, -(origin.z + 12)],
      [origin.x - 18, -(origin.z + 12)],
    ];

    const fp = terrain.sampleFootprint(ring);
    assert.ok(fp.max - fp.min > 0.2);

    const safetyMargin = Math.max(2.5, (fp.max - fp.min) * 0.3 + 2.0);
    const skirtBaseY = fp.min - safetyMargin;

    for (const [px, py] of ring) {
      assert.ok(skirtBaseY <= terrain.sampleElevation(px, -py) - 2.0);
    }
  });
});
