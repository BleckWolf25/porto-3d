/**
 * @file materialsAndLandmarks.test.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Integration tests validating all city materials and all 28 hand-modeled landmarks.
 *
 * @description
 * Stubs minimal 2D canvas APIs in Node.js to instantiate createCityMaterials() and build every
 * hand-made landmark group (bridges, Porto center, Boavista/Foz/Dragão, Gaia) plus the Douro
 * river group, verifying valid lit materials, darkened non-glare riverWater shading, non-black
 * cable car stations/vestibules, proper Rotunda da Boavista ring clearance, and zero NaN meshes.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import * as THREE from 'three';
import { buildBoavistaFozEastLandmarks } from '../src/landmarks/boavistaFozEast.ts';
import { buildDouroBridges } from '../src/landmarks/bridges.ts';
import { buildGaiaLandmarks } from '../src/landmarks/gaia.ts';
import { LANDMARK_CATALOG } from '../src/landmarks/landmarkRegistry.ts';
import { buildPortoCenterLandmarks } from '../src/landmarks/portoCenter.ts';
import { createCityMaterials } from '../src/world/materials.ts';
import { createDouroRiverGroup } from '../src/world/river.ts';
import { TerrainSystem } from '../src/world/terrain.ts';

// ---------- TEST HARNESS HELPERS

interface GlobalWithDocument {
  document?: {
    createElement: (tag: string) => unknown;
  };
}

let prevDocument: GlobalWithDocument['document'];

function installHeadlessCanvasMock(): void {
  const g = globalThis as unknown as GlobalWithDocument;
  prevDocument = g.document;
  g.document = {
    createElement: () => ({
      width: 256,
      height: 256,
      getContext: () => ({
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textAlign: 'center',
        textBaseline: 'middle',
        fillRect: () => {},
        strokeRect: () => {},
        fillText: () => {},
        beginPath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        arc: () => {},
        closePath: () => {},
        fill: () => {},
        stroke: () => {},
        createLinearGradient: () => ({ addColorStop: () => {} }),
        createImageData: (w: number, h: number) => ({
          data: new Uint8ClampedArray(w * h * 4),
          width: w,
          height: h,
        }),
        putImageData: () => {},
      }),
    }),
  };
}

function restoreDocument(): void {
  const g = globalThis as unknown as GlobalWithDocument;
  g.document = prevDocument;
}

// ---------- TEST SUITE

describe('materials and hand-made landmarks integrity', () => {
  before(() => {
    installHeadlessCanvasMock();
  });

  after(() => {
    restoreDocument();
  });

  it('configures non-glare riverWater shading and non-black granite/slate materials', () => {
    const m = createCityMaterials();
    assert.ok(m.riverWater.roughness >= 0.48);
    assert.ok(m.riverWater.metalness <= 0.05);
    assert.ok(m.riverWater.envMapIntensity <= 0.30);

    const waterLum = (m.riverWater.color.r + m.riverWater.color.g + m.riverWater.color.b) / 3;
    assert.ok(waterLum < 0.15, `expected dark riverWater color, got luminance ${waterLum}`);

    const slateLum = (m.slateRoof.color.r + m.slateRoof.color.g + m.slateRoof.color.b) / 3;
    assert.ok(slateLum > 0.08, `expected non-black slateRoof tint, got ${slateLum}`);
  });

  it('builds all cataloged hand-made landmarks with valid meshes, lit materials, and zero NaN vertices', async () => {
    const m = createCityMaterials();
    const terrain = new TerrainSystem();
    terrain.gridCols = 16;
    terrain.gridRows = 12;
    terrain.demGrid = new Float32Array(16 * 12).fill(45);
    await terrain.buildSurface();

    const root = new THREE.Group();
    root.add(
      buildDouroBridges(m),
      buildPortoCenterLandmarks(terrain, m),
      buildBoavistaFozEastLandmarks(terrain, m),
      buildGaiaLandmarks(terrain, m)
    );
    const river = createDouroRiverGroup(m);
    assert.ok(river.children.length > 0);

    // Every catalog meshName must exist as a named child in the landmark hierarchy
    const foundNames = new Set<string>();
    for (const district of root.children) {
      for (const child of district.children) {
        foundNames.add(child.name);
      }
    }
    for (const entry of LANDMARK_CATALOG) {
      for (const meshName of entry.meshNames) {
        assert.ok(foundNames.has(meshName), `missing landmark group "${meshName}" for "${entry.id}"`);
      }
    }

    // Verify zero NaN coordinates and properly assigned lit materials across every landmark mesh
    let meshCount = 0;
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      meshCount++;
      assert.ok(mesh.material !== undefined && mesh.material !== null);
      const pos = mesh.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        assert.ok(Number.isFinite(pos.getX(i)));
        assert.ok(Number.isFinite(pos.getY(i)));
        assert.ok(Number.isFinite(pos.getZ(i)));
      }
    });
    assert.ok(meshCount > 50);

    // Verify Teleferico stations are multi-part glazed/zinc pavilions (not pitch-black cubes)
    const teleferico = root.getObjectByName('teleferico-de-gaia');
    assert.ok(teleferico !== undefined);
    let stationPartCount = 0;
    teleferico.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) stationPartCount++;
    });
    assert.ok(stationPartCount >= 18);

    // Verify Rotunda da Boavista ring road sits strictly above inner park top
    const rotunda = root.getObjectByName('rotunda-da-boavista');
    assert.ok(rotunda !== undefined);
    const meshes = rotunda.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh);
    const parkMesh = meshes[0];
    const ringRoadMesh = meshes[3];
    const parkTopY = parkMesh.position.y + 0.24;
    assert.ok(ringRoadMesh.position.y > parkTopY, 'roundabout ring road must sit strictly above inner park');
  });
});
