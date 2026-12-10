/**
 * @file seCatedral.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Sé Catedral do Porto.
 *
 * @description
 * Builds Sé Catedral do Porto as a named, terrain-anchored group.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { addShadowBox, placeAtTerrain } from '../helpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildSeCatedral(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61110, 41.14290, terrain, 0.22);
  g.name = 'se-catedral';

  addShadowBox(g, 68, 5.5, 52, -10, -1.7, 8, m.terraceStoneGrid);
  addShadowBox(g, 69, 4.8, 53, -10, -2.5, 8, m.granite);
  const pelourinhoBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.6, 8), m.granite);
  pelourinhoBase.position.set(-25, 1.6, 12);
  const pelourinho = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 8.5, 10), m.warmLimestone);
  pelourinho.position.set(-25, 6.2, 12);
  g.add(pelourinhoBase, pelourinho);

  addShadowBox(g, 10.5, 22, 10.5, -24, 11, -18, m.clerigosGranite);
  addShadowBox(g, 8.8, 4.2, 8.8, -24, 20.6, -18, m.glass);

  for (const zSide of [-10, 10]) {
    addShadowBox(g, 10.2, 34, 10.2, -14, 17, zSide, m.clerigosGranite);
    for (const dx of [-3.8, 3.8]) {
      for (const dz of [-3.8, 3.8]) {
        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 4), m.clerigosGranite);
        finial.position.set(-14 + dx, 35.4, zSide + dz);
        g.add(finial);
      }
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8), m.clerigosGranite);
    dome.position.set(-14, 36.2, zSide);
    g.add(dome);
    for (const bOff of [-1.8, 1.8]) {
      addShadowBox(g, 0.5, 4.2, 1.8, -19.2, 29, zSide + bOff, m.wroughtIron);
    }
  }
  const northClock = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.4, 18), m.clockDial);
  northClock.rotation.x = Math.PI / 2;
  northClock.position.set(-14, 24.5, -15.2);
  g.add(northClock);

  addShadowBox(g, 7.8, 25, 11.5, -14, 12.5, 0, m.clerigosGranite);
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.45, 8, 20), m.warmLimestone);
  roseRing.rotation.y = Math.PI / 2;
  roseRing.position.set(-18.0, 17.8, 0);
  const roseGlass = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.8, 18), m.darkGranite);
  roseGlass.rotation.z = Math.PI / 2;
  roseGlass.position.set(-17.8, 17.8, 0);
  g.add(roseRing, roseGlass);

  addShadowBox(g, 28, 9.5, 5.5, 4, 4.8, -13.8, m.clerigosGranite);
  for (let bx = -7; bx <= 15; bx += 5.5) {
    addShadowBox(g, 3.2, 6.2, 1.0, bx, 4.0, -16.6, m.darkGranite);
  }

  addShadowBox(g, 46, 21, 22, 12, 10.5, 0, m.clerigosGranite);
  addShadowBox(g, 46, 4.2, 22.4, 12, 22.8, 0, m.terracotta);
  for (let mx = -9; mx <= 33; mx += 2.6) {
    addShadowBox(g, 1.2, 1.8, 1.0, mx, 22.0, -11.0, m.clerigosGranite);
    addShadowBox(g, 1.2, 1.8, 1.0, mx, 22.0, 11.0, m.clerigosGranite);
  }
  for (let bx = -4; bx <= 26; bx += 6.8) {
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.5, 15, 5.5), m.darkGranite);
    buttress.position.set(bx, 11.5, -13.2);
    buttress.rotation.x = 0.24;
    buttress.castShadow = true;
    g.add(buttress);
  }
  addShadowBox(g, 18, 22, 38, 22, 11, 0, m.clerigosGranite);
  addShadowBox(g, 28, 11, 5, 14, 5.5, 33, m.clerigosGranite);
  addShadowBox(g, 5, 11, 24, 2, 5.5, 23, m.clerigosGranite);
  addShadowBox(g, 5, 11, 24, 26, 5.5, 23, m.clerigosGranite);
  addShadowBox(g, 28, 2.2, 5.4, 14, 12.1, 33, m.terracotta);
  return g;
}
