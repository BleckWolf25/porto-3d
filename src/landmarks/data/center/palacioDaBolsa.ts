/**
 * @file palacioDaBolsa.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Palácio da Bolsa.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Palácio da Bolsa.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const palacioDaBolsaExclusions: LandmarkExclusion[] = [
  {
    id: 'palacio-bolsa',
    lon: -8.61570,
    lat: 41.14140,
    halfW: 32,
    halfD: 27,
    rotY: 0.25,
    namePatterns: ['palácio da bolsa', 'palacio da bolsa'],
  },
];

export const palacioDaBolsaCatalog: LandmarkCatalogEntry = {
  id: 'palacio-da-bolsa',
  name: 'Palácio da Bolsa',
  zone: 'Historic Center',
  lon: -8.6157,
  lat: 41.1414,
  targetYOffset: 12,
  inspectOffset: [-95, 55, 105],
  meshNames: ['palacio-da-bolsa'],
};
