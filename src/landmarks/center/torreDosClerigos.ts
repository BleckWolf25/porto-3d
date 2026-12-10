/**
 * @file torreDosClerigos.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Torre dos Clérigos with baroque church nave and tiered granite tower.
 *
 * @description
 * Builds Torre dos Clérigos as a named, terrain-anchored group.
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

export function buildClerigos(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61460, 41.14575, terrain, 0.14);
  g.name = 'torre-dos-clerigos';

  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(
      new THREE.CylinderGeometry(8.2 - s * 0.75, 8.5 - s * 0.75, 0.55, 18, 1, false, Math.PI * 0.5, Math.PI),
      m.clerigosGranite
    );
    step.position.set(-4.5, 0.28 + s * 0.52, 0);
    step.receiveShadow = true;
    g.add(step);
  }

  addShadowBox(g, 38, 21.5, 22, 22, 10.75, 0, m.whitePlaster);
  for (let px = 6; px <= 38; px += 8) {
    addShadowBox(g, 1.3, 22, 22.8, px, 11, 0, m.clerigosGranite);
  }
  const naveRoof = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 12.2, 39, 3), m.terracotta);
  naveRoof.rotation.z = Math.PI / 2;
  naveRoof.scale.set(0.42, 1, 1);
  naveRoof.position.set(22, 23.6, 0);
  naveRoof.castShadow = true;
  g.add(naveRoof);

  const chancel = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.8, 19, 12), m.whitePlaster);
  chancel.position.set(43, 9.5, 0);
  g.add(chancel);
  const chancelRoof = new THREE.Mesh(new THREE.ConeGeometry(9.8, 4.5, 12), m.terracotta);
  chancelRoof.position.set(43, 21.2, 0);
  g.add(chancelRoof);

  const tiers: Array<[number, number, number]> = [
    [9.4, 21, 10.5],
    [8.4, 18, 30.0],
    [7.8, 15, 46.5],
    [6.5, 11, 60.5],
  ];
  for (const [w, h, cy] of tiers) {
    addShadowBox(g, w, h, w, 0, cy, 0, m.clerigosGranite);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addShadowBox(g, 1.1, h, 1.1, sx * (w * 0.5 - 0.25), cy, sz * (w * 0.5 - 0.25), m.darkGranite);
      }
    }
    addShadowBox(g, w + 1.0, 1.15, w + 1.0, 0, cy + h * 0.5, 0, m.clerigosGranite);
  }

  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.35, 1.8, 12), m.bronze);
  bell.position.set(0, 44.5, 0);
  g.add(bell);

  for (let side = 0; side < 4; side++) {
    const angle = side * (Math.PI / 2);
    const rx = Math.sin(angle);
    const rz = Math.cos(angle);

    const belfryVoid = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.6, 0.6), m.wroughtIron);
    belfryVoid.position.set(rx * 3.85, 44.8, rz * 3.85);
    belfryVoid.rotation.y = angle;
    g.add(belfryVoid);

    const upperLouver = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.2, 0.5), m.wroughtIron);
    upperLouver.position.set(rx * 3.25, 60.2, rz * 3.25);
    upperLouver.rotation.y = angle;
    g.add(upperLouver);

    const clock = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.35, 18), m.clockDial);
    clock.rotation.x = Math.PI / 2;
    clock.rotation.z = -angle;
    clock.position.set(rx * 4.05, 51.6, rz * 4.05);
    g.add(clock);
  }

  addShadowBox(g, 9.5, 1.7, 9.5, 0, 54.6, 0, m.clerigosGranite);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.4, 8), m.clerigosGranite);
      finial.position.set(sx * 4.2, 56.6, sz * 4.2);
      g.add(finial);
    }
  }

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.3, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    m.clerigosGranite
  );
  dome.position.set(0, 66, 0);
  g.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, 7.8, 8), m.clerigosGranite);
  spire.position.set(0, 72.5, 0);
  g.add(spire);
  addShadowBox(g, 0.25, 2.8, 0.25, 0, 77.4, 0, m.wroughtIron);
  addShadowBox(g, 1.5, 0.22, 0.22, 0, 78.0, 0, m.wroughtIron);

  return g;
}
