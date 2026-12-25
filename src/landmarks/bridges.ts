/**
 * @file bridges.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates the six Douro bridges (one module per bridge in ./bridges).
 *
 * @description
 * Composes the manifest rows of the bridges district in ./bridges into the single douro-bridges
 * group using the shared landmark builder registry. The terrain argument matches the other
 * district aggregators so one builder signature covers every landmark.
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

export function buildDouroBridges(terrain: TerrainSystem, materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'douro-bridges';
  const entries = LANDMARK_MANIFEST.filter((entry) => entry.district === 'bridges');
  for (const entry of entries) {
    group.add(LANDMARK_BUILDERS[entry.catalog.id](terrain, materials));
  }
  return group;
}
