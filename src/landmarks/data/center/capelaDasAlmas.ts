/**
 * @file capelaDasAlmas.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Capela das Almas.
 *
 * @description
 * Spatial exclusion data (aligned to Rua de Santa Catarina / Rua de Fernandes Tomás) and the
 * inspectable catalog entry for Capela das Almas, officially Capela de Santa Catarina.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS
export const capelaDasAlmasExclusions: LandmarkExclusion[] = [
  {
    id: 'capela-almas',
    lon: -8.60556,
    lat: 41.14983,
    halfW: 12.8,
    halfD: 7.1,
    rotY: -0.26,
    namePatterns: ['capela das almas', 'capela de santa catarina'],
  },
];

export const capelaDasAlmasCatalog: LandmarkCatalogEntry = {
  id: 'capela-das-almas',
  name: 'Capela das Almas',
  zone: 'Historic Center',
  lon: -8.60556,
  lat: 41.14983,
  targetYOffset: 10,
  inspectOffset: [-34, 16, 36],
  meshNames: ['capela-das-almas'],
};
