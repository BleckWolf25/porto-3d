/**
 * @file alfandegaNova.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Alfândega Nova customs house.
 *
 * @description
 * Builds Alfândega Nova as a named, terrain-anchored group.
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

export function buildAlfandega(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.62130, 41.14330, terrain, 0.28);
  g.name = 'alfandega-nova';
  addShadowBox(g, 165, 19, 34, 0, 9.5, 0, m.warmLimestone);
  addShadowBox(g, 164, 4.0, 33, 0, 20.9, 0, m.terracotta);
  addShadowBox(g, 30, 23, 37, 0, 11.5, 0, m.granite);
  for (let x = -72; x <= 72; x += 12) {
    addShadowBox(g, 1.4, 18.5, 35.2, x, 9.3, 0, m.granite);
  }
  return g;
}
