/**
 * @file capelaDasAlmas.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Capela das Almas.
 *
 * @description
 * Builds Capela das Almas as a named, terrain-anchored group.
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

export function buildCapelaDasAlmas(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const almas = placeAtTerrain(-8.60568, 41.14988, terrain, 0.05);
  almas.name = 'capela-das-almas';
  addShadowBox(almas, 12, 16.5, 24, 0, 8.2, 0, m.azulejo);
  addShadowBox(almas, 4.6, 23, 4.6, 4.2, 11.5, -9, m.azulejo);
  addShadowBox(almas, 12.2, 3.2, 24.4, 0, 18.0, 0, m.terracotta);
  return almas;
}
