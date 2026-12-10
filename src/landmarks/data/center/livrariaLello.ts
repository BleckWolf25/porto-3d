/**
 * @file livrariaLello.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Livraria Lello.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Livraria Lello.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const livrariaLelloExclusions: LandmarkExclusion[] = [
  {
    id: 'livraria-lello',
    lon: -8.61472,
    lat: 41.14681,
    halfW: 4.8,
    halfD: 11.0,
    rotY: 0.14,
    namePatterns: ['livraria lello'],
  },
];

export const livrariaLelloCatalog: LandmarkCatalogEntry = {
  id: 'livraria-lello',
  name: 'Livraria Lello',
  zone: 'Historic Center',
  lon: -8.61472,
  lat: 41.14681,
  targetYOffset: 10,
  inspectOffset: [-48, 34, -52],
  meshNames: ['livraria-lello'],
};
