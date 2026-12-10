/**
 * @file types.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Shared types for landmark exclusions, camera presets and the landmark catalog.
 *
 * @description
 * Type definitions consumed by the per-landmark data modules in ./data and by the registry.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */

// ---------- TYPES

export type LandmarkZone =
  | 'Bridges'
  | 'Historic Center'
  | 'Boavista & Foz'
  | 'Vila Nova de Gaia'
  | 'East Porto';

export interface LandmarkExclusion {
  id: string;
  lon: number;
  lat: number;
  radius?: number;
  halfW?: number;
  halfD?: number;
  rotY?: number;
  namePatterns?: string[];
  pad?: boolean;
  groundY?: number;
  forceLand?: boolean;
  deckClearanceY?: number;
}

export interface CameraPreset {
  id: string;
  label: string;
  targetLon: number;
  targetLat: number;
  targetYOffset: number;
  offset: [number, number, number];
}

export interface LandmarkCatalogEntry {
  id: string;
  name: string;
  zone: LandmarkZone;
  lon: number;
  lat: number;
  targetYOffset: number;
  inspectOffset: [number, number, number];
  meshNames: string[];
}
