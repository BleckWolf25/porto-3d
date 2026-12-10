/**
 * @file igrejaDeSaoFrancisco.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Igreja de São Francisco.
 *
 * @description
 * Builds Igreja de São Francisco as a named, terrain-anchored group.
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

export function buildIgrejaDeSaoFrancisco(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const sf = placeAtTerrain(-8.61585, 41.14090, terrain, 0.25);
  sf.name = 'igreja-de-sao-francisco';
  addShadowBox(sf, 38, 18.5, 22, 0, 9.2, 0, m.darkGranite);
  addShadowBox(sf, 38, 4.6, 22.8, 0, 20.6, 0, m.terracotta);
  const rose = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.4, 8, 18), m.warmLimestone);
  rose.rotation.y = Math.PI / 2;
  rose.position.set(-19.2, 13.5, 0);
  sf.add(rose);
  return sf;
}
