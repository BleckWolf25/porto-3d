/**
 * @file hotLandmarks.ts
 *
 * @version 1.0.0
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
import { buildPortoCenterLandmarks } from './portoCenter.ts';
import { buildBoavistaFozEastLandmarks } from './boavistaFozEast.ts';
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
    buildDouroBridges(materials),
    buildPortoCenterLandmarks(terrain, materials),
    buildBoavistaFozEastLandmarks(terrain, materials),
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
      replaceDistrict('douro-bridges', mod.buildDouroBridges(binding.materials));
    }
  });
  import.meta.hot.accept('./portoCenter.ts', (mod) => {
    if (mod && binding) {
      replaceDistrict('porto-center-landmarks', mod.buildPortoCenterLandmarks(binding.terrain, binding.materials));
    }
  });
  import.meta.hot.accept('./boavistaFozEast.ts', (mod) => {
    if (mod && binding) {
      replaceDistrict(
        'boavista-foz-east-landmarks',
        mod.buildBoavistaFozEastLandmarks(binding.terrain, binding.materials)
      );
    }
  });
  import.meta.hot.accept('./gaia.ts', (mod) => {
    if (mod && binding) {
      replaceDistrict('gaia-landmarks', mod.buildGaiaLandmarks(binding.terrain, binding.materials));
    }
  });
}
