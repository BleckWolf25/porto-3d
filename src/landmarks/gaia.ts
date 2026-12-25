/**
 * @file gaia.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates Vila Nova de Gaia landmarks (one module per landmark in ./gaia).
 *
 * @description
 * Composes every per-landmark builder in ./gaia into the single gaia-landmarks group.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import type { TerrainSystem } from '../world/terrain.ts';
import { buildPortWineLodges } from './gaia/portWineLodges.ts';
import { buildSerraDoPilar } from './gaia/serraDoPilar.ts';
import { buildTelefericoDeGaia } from './gaia/telefericoDeGaia.ts';

// ---------- PUBLIC API / EXPORTS

export function buildGaiaLandmarks(terrain: TerrainSystem, materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'gaia-landmarks';
  group.add(
    buildSerraDoPilar(terrain, materials),
    buildPortWineLodges(terrain, materials),
    buildTelefericoDeGaia(terrain, materials)
  );
  return group;
}
