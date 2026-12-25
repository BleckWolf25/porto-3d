/**
 * @file boavistaFoz.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates Boavista and Foz landmarks (one module per landmark in ./boavistaFoz).
 *
 * @description
 * Composes the manifest rows of the boavistaFoz district in ./boavistaFoz into the single
 * boavista-foz-landmarks group using the shared landmark builder registry.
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

export function buildBoavistaFozLandmarks(
  terrain: TerrainSystem,
  materials: CityMaterials
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'boavista-foz-landmarks';
  const entries = LANDMARK_MANIFEST.filter((entry) => entry.district === 'boavistaFoz');
  for (const entry of entries) {
    group.add(LANDMARK_BUILDERS[entry.catalog.id](terrain, materials));
  }
  return group;
}
