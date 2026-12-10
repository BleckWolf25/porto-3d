/**
 * @file igrejaDeSaoFrancisco.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Igreja de São Francisco.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Igreja de São Francisco.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const igrejaDeSaoFranciscoExclusions: LandmarkExclusion[] = [
  {
    id: 'sao-francisco',
    lon: -8.61585,
    lat: 41.14086,
    halfW: 23,
    halfD: 15,
    rotY: 0.25,
    namePatterns: ['igreja de são francisco', 'igreja de sao francisco'],
  },
];

export const igrejaDeSaoFranciscoCatalog: LandmarkCatalogEntry = {
  id: 'igreja-de-sao-francisco',
  name: 'Igreja de São Francisco',
  zone: 'Historic Center',
  lon: -8.61585,
  lat: 41.1409,
  targetYOffset: 10,
  inspectOffset: [-80, 45, 90],
  meshNames: ['igreja-de-sao-francisco'],
};
