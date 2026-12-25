/**
 * @file gaia.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates Vila Nova de Gaia landmarks (one module per landmark in ./gaia).
 *
 * @description
 * Composes the manifest rows of the gaia district in ./gaia into the single gaia-landmarks group
 * using the shared landmark builder registry.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import type { TerrainSystem } from '../world/terrain.ts';
import { LANDMARK_MANIFEST } from './data/landmarkManifest.ts';
import { LANDMARK_BUILDERS } from './landmarkBuilders.ts';

// ---------- PUBLIC API / EXPORTS

export function buildGaiaLandmarks(terrain: TerrainSystem, materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'gaia-landmarks';
  const entries = LANDMARK_MANIFEST.filter((entry) => entry.district === 'gaia');
  for (const entry of entries) {
    group.add(LANDMARK_BUILDERS[entry.catalog.id](terrain, materials));
  }
  return group;
}
