/**
 * @file hotLandmarks.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary District-scoped Vite HMR hot-swapper for hand-modeled Porto landmarks.
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import type { TerrainSystem } from '../world/terrain.ts';
import { disposeObject3D } from '../world/dispose.ts';
import { buildDouroBridges } from './bridges.ts';
import { buildCenterLandmarks } from './center.ts';
import { buildBoavistaFozLandmarks } from './boavistaFoz.ts';
import { buildGaiaLandmarks } from './gaia.ts';

// ---------- TYPES

interface ActiveBinding {
  group: THREE.Group;
  terrain: TerrainSystem;
  materials: CityMaterials;
  onSwapped: () => void;
}

// ---------- MODULE STATE

let binding: ActiveBinding | null = null;

// ---------- HELPER FUNCTIONS

function replaceDistrict(name: string, nextDistrict: THREE.Group): void {
  if (!binding) return;
  const prev = binding.group.getObjectByName(name);
  if (prev) {
    binding.group.remove(prev);
    disposeObject3D(prev, false);
  }
  binding.group.add(nextDistrict);
  binding.onSwapped();
}

// ---------- PUBLIC API / EXPORTS

export function createHotLandmarksGroup(
  terrain: TerrainSystem,
  materials: CityMaterials,
  onSwapped: () => void
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'layer-landmarks';
  group.add(
    buildDouroBridges(terrain, materials),
    buildCenterLandmarks(terrain, materials),
    buildBoavistaFozLandmarks(terrain, materials),
    buildGaiaLandmarks(terrain, materials)
  );
  binding = { group, terrain, materials, onSwapped };
  return group;
}

export function clearHotLandmarksBinding(): void {
  binding = null;
}

// ---------- VITE HMR ACCEPTANCE

if (import.meta.hot) {
  import.meta.hot.accept('./bridges.ts', (mod) => {
    if (mod && binding) {
      replaceDistrict(
        'douro-bridges',
        mod.buildDouroBridges(binding.terrain, binding.materials)
      );
    }
  });
  import.meta.hot.accept('./center.ts', (mod) => {
    if (mod && binding) {
      replaceDistrict('center-landmarks', mod.buildCenterLandmarks(binding.terrain, binding.materials));
    }
  });
  import.meta.hot.accept('./boavistaFoz.ts', (mod) => {
    if (mod && binding) {
      replaceDistrict(
        'boavista-foz-landmarks',
        mod.buildBoavistaFozLandmarks(binding.terrain, binding.materials)
      );
    }
  });
  import.meta.hot.accept('./gaia.ts', (mod) => {
    if (mod && binding) {
      replaceDistrict('gaia-landmarks', mod.buildGaiaLandmarks(binding.terrain, binding.materials));
    }
  });
}
