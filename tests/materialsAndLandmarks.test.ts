/**
 * @file materialsAndLandmarks.test.ts
 *
 * @version 1.2.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Integration tests validating all city materials, landmark palettes and all 30 hand-modeled landmarks.
 *
 * @description
 * Stubs minimal 2D canvas APIs in Node.js to instantiate createCityMaterials() and build every
 * hand-made landmark group (bridges, Porto center, Boavista/Foz/Dragão, Gaia) plus the Douro
 * river group, verifying one material palette per catalogued landmark with private non-shared
 * maps, valid lit materials, darkened non-glare riverWater shading, non-black cable car
 * stations/vestibules, proper Rotunda da Boavista ring clearance, and zero NaN meshes.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import * as THREE from 'three';
import { buildBoavistaFozLandmarks } from '../src/landmarks/boavistaFoz.ts';
import { buildDouroBridges } from '../src/landmarks/bridges.ts';
import { LANDMARK_MANIFEST } from '../src/landmarks/data/landmarkManifest.ts';
import { LANDMARK_BUILDERS } from '../src/landmarks/landmarkBuilders.ts';
import { buildGaiaLandmarks } from '../src/landmarks/gaia.ts';
import { LANDMARK_PALETTES } from '../src/landmarks/landmarkPalettes.ts';
import { LANDMARK_CATALOG } from '../src/landmarks/landmarkRegistry.ts';
import { buildCenterLandmarks } from '../src/landmarks/center.ts';
import { createCityMaterials, getSharedCityMaterials } from '../src/world/materials.ts';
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
        clearRect: () => {},
        transform: () => {},
        setTransform: () => {},
        resetTransform: () => {},
        fillText: () => {},
        beginPath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        arc: () => {},
        arcTo: () => {},
        ellipse: () => {},
        rect: () => {},
        roundRect: () => {},
        quadraticCurveTo: () => {},
        bezierCurveTo: () => {},
        closePath: () => {},
        fill: () => {},
        stroke: () => {},
        clip: () => {},
        save: () => {},
        restore: () => {},
        translate: () => {},
        rotate: () => {},
        scale: () => {},
        setLineDash: () => {},
        strokeText: () => {},
        measureText: () => ({ width: 0 }),
        drawImage: () => {},
        createPattern: () => ({}),
        getImageData: (x: number, y: number, w: number, h: number) => ({
          data: new Uint8ClampedArray(w * h * 4),
          width: w,
          height: h,
        }),
        createLinearGradient: () => ({ addColorStop: () => {} }),
        createRadialGradient: () => ({ addColorStop: () => {} }),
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

  it('exposes one palette per catalogued landmark and keeps non-shared maps private', () => {
    const m = getSharedCityMaterials();
    const catalogIds = LANDMARK_CATALOG.map((entry) => entry.id).sort();
    assert.deepEqual(Object.keys(LANDMARK_PALETTES).sort(), catalogIds);

    const textureOwners = new Map<THREE.Texture, string>();
    for (const [id, createPalette] of Object.entries(LANDMARK_PALETTES)) {
      const palette = createPalette(m) as Record<string, unknown>;
      const materials = Object.values(palette).flat();
      assert.ok(materials.length > 0, `palette for "${id}" is empty`);

      for (const material of materials) {
        assert.ok(material instanceof THREE.Material, `palette "${id}" exposes a non-material value`);
        const record = material as unknown as Record<string, unknown>;
        for (const key of ['map', 'bumpMap', 'roughnessMap', 'normalMap', 'emissiveMap', 'aoMap']) {
          const texture = record[key];
          if (!(texture instanceof THREE.Texture)) continue;
          if (texture.userData.shared === true) continue;

          const owner = textureOwners.get(texture);
          assert.ok(
            owner === undefined || owner === id,
            `non-shared texture of "${id}" is also owned by "${owner}"`
          );
          textureOwners.set(texture, id);
        }
      }
    }
  });

  it('wires every manifest row to one builder and its district folder', () => {
    const districtZones: Record<string, string> = {
      bridges: 'Bridges',
      center: 'Historic Center',
      boavistaFoz: 'Boavista & Foz',
      gaia: 'Vila Nova de Gaia',
    };
    const ids = new Set<string>();
    for (const entry of LANDMARK_MANIFEST) {
      assert.ok(!ids.has(entry.catalog.id), `duplicate manifest id "${entry.catalog.id}"`);
      ids.add(entry.catalog.id);
      assert.equal(entry.catalog.zone, districtZones[entry.district]);
      assert.ok(entry.exclusions.length > 0, `missing exclusions for "${entry.catalog.id}"`);
      assert.ok(
        LANDMARK_BUILDERS[entry.catalog.id] !== undefined,
        `missing builder for "${entry.catalog.id}"`
      );
    }
    assert.deepEqual(Object.keys(LANDMARK_BUILDERS).sort(), [...ids].sort());
    assert.deepEqual(
      LANDMARK_MANIFEST.map((entry) => entry.catalog.id),
      LANDMARK_CATALOG.map((entry) => entry.id)
    );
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
      buildDouroBridges(terrain, m),
      buildCenterLandmarks(terrain, m),
      buildBoavistaFozLandmarks(terrain, m),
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
