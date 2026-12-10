/**
 * @file igrejaDoCarmo.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Igreja do Carmo & Carmelitas.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Igreja do Carmo & Carmelitas.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const igrejaDoCarmoExclusions: LandmarkExclusion[] = [
  {
    id: 'carmo-carmelitas',
    lon: -8.61640,
    lat: 41.14730,
    halfW: 17.5,
    halfD: 20,
    rotY: 0.08,
    namePatterns: ['igreja do carmo', 'igreja dos carmelitas'],
  },
];

export const igrejaDoCarmoCatalog: LandmarkCatalogEntry = {
  id: 'igreja-do-carmo',
  name: 'Igreja do Carmo & Carmelitas',
  zone: 'Historic Center',
  lon: -8.6164,
  lat: 41.1473,
  targetYOffset: 12,
  inspectOffset: [65, 42, 75],
  meshNames: ['igreja-do-carmo'],
};
