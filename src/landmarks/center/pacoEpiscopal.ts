/**
 * @file pacoEpiscopal.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Paço Episcopal.
 *
 * @description
 * Builds Paço Episcopal as a named, terrain-anchored group.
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

export function buildPacoEpiscopal(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const paco = placeAtTerrain(-8.61190, 41.14215, terrain, 0.22);
  paco.name = 'paco-episcopal';
  addShadowBox(paco, 72, 18, 28, 0, 9, 0, m.whitePlaster);
  addShadowBox(paco, 73, 9.5, 29, 0, 0.25, 0, m.granite);
  for (let px = -32; px <= 32; px += 8) {
    addShadowBox(paco, 1.4, 18.2, 28.8, px, 9, 0, m.clerigosGranite);
  }
  const pacoRoof = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17, 73, 3), m.terracotta);
  pacoRoof.rotation.z = Math.PI / 2;
  pacoRoof.scale.set(0.45, 1, 1);
  pacoRoof.position.set(0, 21.8, 0);
  pacoRoof.castShadow = true;
  paco.add(pacoRoof);
  return paco;
}
