/**
 * @file torreDosClerigos.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Torre dos Clérigos.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Torre dos Clérigos.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const torreDosClerigosExclusions: LandmarkExclusion[] = [
  {
    id: 'clerigos',
    lon: -8.61435,
    lat: 41.14574,
    halfW: 40,
    halfD: 18,
    rotY: 0.14,
    namePatterns: ['clérigos', 'clerigos'],
  },
];

export const torreDosClerigosCatalog: LandmarkCatalogEntry = {
  id: 'torre-dos-clerigos',
  name: 'Torre dos Clérigos',
  zone: 'Historic Center',
  lon: -8.6146,
  lat: 41.14575,
  targetYOffset: 34,
  inspectOffset: [-95, 58, 95],
  meshNames: ['torre-dos-clerigos'],
};
