/**
 * @file igrejaSantoIldefonso.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Igreja de Santo Ildefonso.
 *
 * @description
 * Builds Igreja de Santo Ildefonso as a named, terrain-anchored group.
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

export function buildIgrejaSantoIldefonso(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const ildefonso = placeAtTerrain(-8.60663, 41.14605, terrain, 0.1);
  ildefonso.name = 'igreja-santo-ildefonso';
  addShadowBox(ildefonso, 18, 19, 30, 0, 9.5, 0, m.azulejo);
  addShadowBox(ildefonso, 4.6, 29, 4.6, -7, 14.5, -13, m.granite);
  addShadowBox(ildefonso, 4.6, 29, 4.6, 7, 14.5, -13, m.granite);
  addShadowBox(ildefonso, 20, 3.4, 9, 0, 1.7, -19, m.granite);
  for (const sx of [-7, 7]) {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.2, 4), m.slateRoof);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(sx, 31.1, -13);
    ildefonso.add(cap);
  }
  return ildefonso;
}
