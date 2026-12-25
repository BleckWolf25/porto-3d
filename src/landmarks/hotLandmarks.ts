/**
 * @file hotLandmarks.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary District-scoped Vite HMR hot-swapper and staggered lazy builder for hand-modeled Porto landmarks.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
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
  timers: Map<string, ReturnType<typeof setTimeout>>;
}

type DistrictBuilder = (terrain: TerrainSystem, materials: CityMaterials) => THREE.Group;

// ---------- CONSTANTS

const DISTRICTS: Array<{ name: string; build: DistrictBuilder }> = [
  { name: 'douro-bridges', build: buildDouroBridges },
  { name: 'center-landmarks', build: buildCenterLandmarks },
  { name: 'boavista-foz-landmarks', build: buildBoavistaFozLandmarks },
  { name: 'gaia-landmarks', build: buildGaiaLandmarks }
];

// ---------- MODULE STATE

let binding: ActiveBinding | null = null;

// ---------- HELPER FUNCTIONS

function replaceDistrict(name: string, nextDistrict: THREE.Group): void {
  if (!binding) return;
  const pending = binding.timers.get(name);
  if (pending) {
    clearTimeout(pending);
    binding.timers.delete(name);
  }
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
  const active: ActiveBinding = { group, terrain, materials, onSwapped, timers: new Map() };
  binding = active;

  for (const district of DISTRICTS) {
    const timer = setTimeout(() => {
      active.timers.delete(district.name);
      if (binding !== active) return;
      group.add(district.build(terrain, materials));
      onSwapped();
    }, 0);
    active.timers.set(district.name, timer);
  }

  return group;
}

export function clearHotLandmarksBinding(): void {
  if (binding) {
    for (const timer of binding.timers.values()) {
      clearTimeout(timer);
    }
    binding.timers.clear();
  }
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
