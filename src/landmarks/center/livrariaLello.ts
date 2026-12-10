/**
 * @file livrariaLello.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Livraria Lello.
 *
 * @description
 * Builds Livraria Lello as a named, terrain-anchored group.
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

export function buildLivrariaLello(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const lello = placeAtTerrain(-8.61472, 41.14681, terrain, 0.14);
  lello.name = 'livraria-lello';
  addShadowBox(lello, 10, 18, 22, 0, 9, 0, m.warmLimestone);
  addShadowBox(lello, 2, 22.5, 2, -4, 11.2, -10.5, m.warmLimestone);
  addShadowBox(lello, 2, 22.5, 2, 4, 11.2, -10.5, m.warmLimestone);
  addShadowBox(lello, 6, 7, 0.5, 0, 4.5, -11.1, m.glass);
  return lello;
}
