/**
 * @file igrejaSantoIldefonso.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Igreja de Santo Ildefonso.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Igreja de Santo Ildefonso.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const igrejaSantoIldefonsoExclusions: LandmarkExclusion[] = [
  {
    id: 'santo-ildefonso',
    lon: -8.60664,
    lat: 41.14609,
    halfW: 11.5,
    halfD: 20.5,
    rotY: 0.1,
    namePatterns: ['santo ildefonso'],
  },
];

export const igrejaSantoIldefonsoCatalog: LandmarkCatalogEntry = {
  id: 'igreja-santo-ildefonso',
  name: 'Igreja de Santo Ildefonso',
  zone: 'Historic Center',
  lon: -8.60663,
  lat: 41.14605,
  targetYOffset: 14,
  inspectOffset: [-68, 46, -74],
  meshNames: ['igreja-santo-ildefonso'],
};
