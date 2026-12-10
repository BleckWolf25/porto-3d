/**
 * @file igrejaDoCarmo.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Igreja do Carmo.
 *
 * @description
 * Builds Igreja do Carmo as a named, terrain-anchored group.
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

export function buildIgrejaDoCarmo(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const carmo = placeAtTerrain(-8.61640, 41.14730, terrain, 0.08);
  carmo.name = 'igreja-do-carmo';
  addShadowBox(carmo, 14, 21, 36, 8.5, 10.5, 0, m.granite);
  addShadowBox(carmo, 0.9, 17, 26, 0, 8.5, 0, m.whitePlaster);
  addShadowBox(carmo, 14, 21, 36, -8.5, 10.5, 0, m.granite);
  addShadowBox(carmo, 0.4, 19, 35, 15.7, 10.5, 0, m.azulejo);
  addShadowBox(carmo, 14, 3.6, 36.5, 8.5, 22.8, 0, m.terracotta);
  addShadowBox(carmo, 14, 3.6, 36.5, -8.5, 22.8, 0, m.terracotta);
  return carmo;
}
