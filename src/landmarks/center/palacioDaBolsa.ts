/**
 * @file palacioDaBolsa.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Palácio da Bolsa.
 *
 * @description
 * Builds Palácio da Bolsa as a named, terrain-anchored group.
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

export function buildPalacioDaBolsa(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const bolsa = placeAtTerrain(-8.61570, 41.14140, terrain, 0.25);
  bolsa.name = 'palacio-da-bolsa';
  addShadowBox(bolsa, 56, 22, 46, 0, 11, 0, m.granite);
  addShadowBox(bolsa, 57, 1.2, 47, 0, 22.4, 0, m.warmLimestone);
  for (let cx = -12; cx <= 12; cx += 4.8) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 14, 10), m.warmLimestone);
    col.position.set(cx, 12, 23.6);
    bolsa.add(col);
  }
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.5, 6.5, 8), m.glass);
  dome.position.set(0, 25, 0);
  bolsa.add(dome);
  return bolsa;
}
