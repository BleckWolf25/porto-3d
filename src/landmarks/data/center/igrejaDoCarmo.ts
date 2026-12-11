/**
 * @file igrejaDoCarmo.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Igreja do Carmo & Carmelitas.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Igreja do Carmo, Casa Escondida,
 * Igreja dos Carmelitas, and the SW Bell Tower.
 *
 * @since 09/12/2026
 * @updated 11/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const igrejaDoCarmoExclusions: LandmarkExclusion[] = [
  {
    id: 'carmo-carmelitas',
    lon: -8.61635,
    lat: 41.14734,
    halfW: 18.5,
    halfD: 22.0,
    rotY: 0.08,
    namePatterns: ['igreja do carmo', 'igreja dos carmelitas', 'casa escondida'],
  },
];

export const igrejaDoCarmoCatalog: LandmarkCatalogEntry = {
  id: 'igreja-do-carmo',
  name: 'Igreja do Carmo & Carmelitas',
  zone: 'Historic Center',
  lon: -8.61635,
  lat: 41.14734,
  targetYOffset: 13,
  inspectOffset: [46, 26, 62],
  meshNames: ['igreja-do-carmo'],
};
