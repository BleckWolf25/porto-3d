/**
 * @file pacoEpiscopal.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Paço Episcopal.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Paço Episcopal.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const pacoEpiscopalExclusions: LandmarkExclusion[] = [
  {
    id: 'paco-episcopal',
    lon: -8.61190,
    lat: 41.14215,
    halfW: 39,
    halfD: 18,
    rotY: 0.22,
    namePatterns: ['paço episcopal', 'paco episcopal'],
  },
];

export const pacoEpiscopalCatalog: LandmarkCatalogEntry = {
  id: 'paco-episcopal',
  name: 'Paço Episcopal',
  zone: 'Historic Center',
  lon: -8.6119,
  lat: 41.14215,
  targetYOffset: 14,
  inspectOffset: [-110, 60, 100],
  meshNames: ['paco-episcopal'],
};
