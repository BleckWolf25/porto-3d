/**
 * @file hospitalSantoAntonio.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Hospital de Santo António.
 *
 * @description
 * Builds Hospital de Santo António as a named, terrain-anchored group.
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

export function buildHospitalSantoAntonio(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const hsa = placeAtTerrain(-8.61940, 41.14650, terrain, 0.16);
  hsa.name = 'hospital-santo-antonio';
  addShadowBox(hsa, 120, 18, 16, 0, 9, -45, m.granite);
  addShadowBox(hsa, 120, 18, 16, 0, 9, 45, m.granite);
  addShadowBox(hsa, 16, 18, 106, -52, 9, 0, m.granite);
  addShadowBox(hsa, 16, 18, 106, 52, 9, 0, m.granite);
  addShadowBox(hsa, 26, 24, 20, 0, 12, -46, m.warmLimestone);
  for (let cx = -10; cx <= 10; cx += 4) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 16, 10), m.warmLimestone);
    col.position.set(cx, 10, -56.4);
    hsa.add(col);
  }
  return hsa;
}
