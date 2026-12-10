/**
 * @file estacaoSaoBento.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Estação de São Bento with glazed train-shed canopies.
 *
 * @description
 * Builds Estação de São Bento as a named, terrain-anchored group.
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

export function buildSaoBento(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61015, 41.14560, terrain, 0.16);
  g.name = 'estacao-sao-bento';

  addShadowBox(g, 17, 19.5, 68, -28, 9.75, 0, m.saoBentoSandstone);
  addShadowBox(g, 16.5, 1.4, 67.5, -28, 20.1, 0, m.warmLimestone);

  addShadowBox(g, 18, 20.5, 34, -28, 10.25, 0, m.saoBentoSandstone);
  for (let dz = -12; dz <= 12; dz += 6) {
    addShadowBox(g, 0.8, 6.2, 3.6, -37.2, 13.5, dz, m.glass);
    addShadowBox(g, 0.8, 5.2, 3.6, -37.2, 3.2, dz, m.wroughtIron);
  }

  for (const dz of [-26, 26]) {
    addShadowBox(g, 20, 22, 16, -28, 11, dz, m.saoBentoSandstone);
    const mansard = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 10.6, 8.8, 4), m.saoBentoZinc);
    mansard.rotation.y = Math.PI / 4;
    mansard.position.set(-28, 26.4, dz);
    mansard.castShadow = true;
    g.add(mansard);
    addShadowBox(g, 6.5, 1.2, 6.5, -28, 31.4, dz, m.wroughtIron);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 2.2, 16), m.saoBentoSandstone);
    ped.rotation.z = Math.PI / 2;
    ped.position.set(-37.8, 22.8, dz);
    g.add(ped);

    const clock = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.4, 20), m.turqClockDial);
    clock.rotation.z = Math.PI / 2;
    clock.position.set(-38.9, 22.8, dz);
    g.add(clock);
  }

  addShadowBox(g, 52, 17.5, 12, -2, 8.75, -28, m.saoBentoSandstone);
  addShadowBox(g, 52, 17.5, 12, -2, 8.75, 28, m.saoBentoSandstone);
  addShadowBox(g, 16, 2.4, 5, -30, 1.2, 36.5, m.granite);

  for (const zBay of [-11, 11]) {
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 92, 16, 1, false, 0, Math.PI), m.glass);
    canopy.rotation.z = Math.PI / 2;
    canopy.rotation.y = Math.PI / 2;
    canopy.position.set(27, 11.5, zBay);
    g.add(canopy);

    for (let rx = -15; rx <= 69; rx += 14) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(10.6, 0.28, 6, 16, Math.PI), m.wroughtIron);
      rib.rotation.y = Math.PI / 2;
      rib.position.set(rx, 11.5, zBay);
      g.add(rib);
    }
  }

  return g;
}
