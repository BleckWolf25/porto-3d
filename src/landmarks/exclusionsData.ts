/**
 * @file exclusionsData.ts
 *
 * @version 0.5.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Assembles landmark exclusion footprints, camera presets and the inspectable landmark catalog.
 *
 * @description
 * Derives LANDMARK_EXCLUSIONS and LANDMARK_CATALOG from the ordered district manifest in
 * ./data/landmarkManifest.ts and re-exports shared types and camera presets.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import { CAMERA_PRESETS } from './cameraPresets.ts';
import { LANDMARK_MANIFEST } from './data/landmarkManifest.ts';
import type { LandmarkCatalogEntry, LandmarkExclusion } from './types.ts';

// ---------- PUBLIC API / EXPORTS

export { CAMERA_PRESETS };
export type { CameraPreset, LandmarkCatalogEntry, LandmarkExclusion, LandmarkZone } from './types.ts';

export const LANDMARK_EXCLUSIONS: LandmarkExclusion[] = LANDMARK_MANIFEST.flatMap(
  (entry) => entry.exclusions
);

export const LANDMARK_CATALOG: LandmarkCatalogEntry[] = LANDMARK_MANIFEST.map(
  (entry) => entry.catalog
);
