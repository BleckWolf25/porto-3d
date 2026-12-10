/**
 * @file capelaDasAlmas.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Capela das Almas.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Capela das Almas.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const capelaDasAlmasExclusions: LandmarkExclusion[] = [
  {
    id: 'capela-almas',
    lon: -8.60568,
    lat: 41.14988,
    halfW: 5.8,
    halfD: 12.2,
    rotY: 0.05,
    namePatterns: ['capela das almas'],
  },
];

export const capelaDasAlmasCatalog: LandmarkCatalogEntry = {
  id: 'capela-das-almas',
  name: 'Capela das Almas',
  zone: 'Historic Center',
  lon: -8.60568,
  lat: 41.14988,
  targetYOffset: 10,
  inspectOffset: [58, 36, -64],
  meshNames: ['capela-das-almas'],
};
