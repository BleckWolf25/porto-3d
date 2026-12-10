/**
 * @file worldCache.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Persistent HMR-safe cache for built terrain and procedural city groups.
 */
// ---------- IMPORTS
import type * as THREE from 'three';
import type { TerrainSystem } from './terrain.ts';

// ---------- TYPES

export interface CachedCityWorld {
  terrain: TerrainSystem;
  terrainMesh: THREE.Group;
  riverGroup: THREE.Group;
  buildingsGroup: THREE.Group;
  roadsGroup: THREE.Group;
  parksGroup: THREE.Group;
  buildingsCount: number;
  waterPolygonsCount: number;
  skippedDuplicates: number;
  generationTimeMs: number;
  totalTiles: number;
  completedTiles: number;
}

// ---------- MODULE STATE

let cachedWorld: CachedCityWorld | null = null;

// ---------- PUBLIC API / EXPORTS

export function getCachedCityWorld(): CachedCityWorld | null {
  return cachedWorld;
}

export function setCachedCityWorld(world: CachedCityWorld): void {
  cachedWorld = world;
}
