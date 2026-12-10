/**
 * @file camaraAliados.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Câmara Municipal do Porto and the Avenida dos Aliados esplanade.
 *
 * @description
 * Builds Câmara Municipal, the terrain-following Aliados promenade, pool, fountains and Monument to D. Pedro IV.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { addShadowBox, placeAtTerrain } from '../helpers.ts';

// ---------- HELPER FUNCTIONS

function localTerrainDeltaY(
  group: THREE.Group,
  terrain: TerrainSystem,
  localX: number,
  localZ: number
): number {
  const cosR = Math.cos(group.rotation.y);
  const sinR = Math.sin(group.rotation.y);
  const wx = group.position.x + localX * cosR + localZ * sinR;
  const wz = group.position.z - localX * sinR + localZ * cosR;
  return terrain.sampleElevation(wx, wz) - group.position.y;
}

// ---------- PUBLIC API / EXPORTS

export function buildCamaraAliados(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61086, 41.15000, terrain, -0.05);
  g.name = 'camara-municipal-aliados';

  // Câmara Municipal building & granite terrace podium (columns sit directly on podium)
  addShadowBox(g, 76, 6.0, 34, 0, -2.5, 4, m.granite);
  addShadowBox(g, 74, 24, 25, 0, 12, 0, m.granite);
  addShadowBox(g, 73, 4.8, 24, 0, 26.4, 0, m.slateRoof);

  addShadowBox(g, 24, 26, 6, 0, 13, 12, m.warmLimestone);
  addShadowBox(g, 26, 4.4, 6, 0, 2.2, 15.2, m.granite);
  for (let cx = -9; cx <= 9; cx += 3.6) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 16, 10), m.warmLimestone);
    col.position.set(cx, 12, 15.2);
    col.castShadow = true;
    g.add(col);
  }
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(13.5, 5.5, 4), m.granite);
  pediment.rotation.y = Math.PI / 4;
  pediment.scale.set(1.2, 1, 0.45);
  pediment.position.set(0, 28.5, 12);
  g.add(pediment);

  addShadowBox(g, 12.5, 62, 12.5, 0, 31, 1, m.granite);
  addShadowBox(g, 13.6, 1.6, 13.6, 0, 56, 1, m.warmLimestone);
  const clockDial = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.4, 20), m.clockDial);
  clockDial.rotation.x = Math.PI / 2;
  clockDial.position.set(0, 46, 7.5);
  g.add(clockDial);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.8, 11, 4), m.slateRoof);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0, 67.5, 1);
  g.add(spire);

  // Terraced stepped Aliados promenade matching the sloping terrain profile
  const terraceSegments = 10;
  const zStart = 22;
  const zEnd = 232;
  const segLen = (zEnd - zStart) / terraceSegments;
  for (let i = 0; i < terraceSegments; i++) {
    const zMid = zStart + (i + 0.5) * segLen;
    const dy = localTerrainDeltaY(g, terrain, 0, zMid);
    addShadowBox(g, 36, 3.6, segLen + 0.6, 0, dy - 1.5, zMid, m.calcada);
  }

  // Ground-anchored granite reflecting pool & water basins
  const poolDy = localTerrainDeltaY(g, terrain, 0, 152);
  addShadowBox(g, 15.2, 0.6, 63.2, 0, poolDy + 0.25, 152, m.warmLimestone);
  const pool = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.25, 61.6), m.riverWater);
  pool.position.set(0, poolDy + 0.45, 152);
  g.add(pool);

  // Ground-anchored fountain basins with stone rims (never floating dark cylinders)
  for (const dz of [98, 116]) {
    const fDy = localTerrainDeltaY(g, terrain, 0, dz);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.0, 0.5, 24), m.warmLimestone);
    rim.position.set(0, fDy + 0.35, dz);
    rim.receiveShadow = true;
    const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.52, 24), m.riverWater);
    basinWater.position.set(0, fDy + 0.36, dz);
    g.add(rim, basinWater);
  }

  // Ground-anchored Aliados tree rows
  for (let z = 122; z <= 182; z += 12) {
    for (const sx of [-12, 12]) {
      const tDy = localTerrainDeltaY(g, terrain, sx, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 2.8, 6), m.palmTrunk);
      trunk.position.set(sx, tDy + 1.4, z);
      trunk.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), m.palmLeaf);
      canopy.position.set(sx, tDy + 4.1, z);
      canopy.castShadow = true;
      g.add(trunk, canopy);
    }
  }

  // Monument to D. Pedro IV on Praça da Liberdade grounded to local elevation
  const monDy = localTerrainDeltaY(g, terrain, 0, 224);
  addShadowBox(g, 8.2, 3.4, 8.2, 0, monDy + 1.1, 224, m.granite);
  addShadowBox(g, 5.4, 5.6, 5.4, 0, monDy + 5.2, 224, m.warmLimestone);
  addShadowBox(g, 2.8, 3.6, 4.2, 0, monDy + 9.8, 224, m.bronze);

  return g;
}
