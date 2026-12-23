/**
 * @file livrariaLello.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Livraria Lello.
 *
 * @description
 * Spatial exclusion data aligned with the 9.2 m × 22.0 m neo-Gothic building footprint on
 * Rua das Carmelitas (rotY = 0.14), plus the inspection camera positioned over Praça de Lisboa
 * framing the front facade and stained-glass roof skylight.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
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
    halfD: 11.2,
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
  inspectOffset: [-12, 10, 32],
  meshNames: ['livraria-lello'],
};
