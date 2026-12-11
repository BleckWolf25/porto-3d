/**
 * @file palacioDaBolsa.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Palácio da Bolsa.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Palácio da Bolsa and Monument to
 * Infante Dom Henrique.
 *
 * @since 09/12/2026
 * @updated 10/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS
export const palacioDaBolsaExclusions: LandmarkExclusion[] = [
  {
    id: 'palacio-bolsa',
    lon: -8.61568,
    lat: 41.14138,
    halfW: 28,
    halfD: 32,
    rotY: -0.22,
    namePatterns: ['palácio da bolsa', 'palacio da bolsa'],
  },
  {
    id: 'monumento-infante-henrique',
    lon: -8.61490,
    lat: 41.14133,
    radius: 7,
    pad: false,
    namePatterns: ['infante dom henrique', 'infante d. henrique'],
  },
];

export const palacioDaBolsaCatalog: LandmarkCatalogEntry = {
  id: 'palacio-da-bolsa',
  name: 'Palácio da Bolsa',
  zone: 'Historic Center',
  lon: -8.61568,
  lat: 41.14138,
  targetYOffset: 12,
  inspectOffset: [95, 42, 48],
  meshNames: ['palacio-da-bolsa'],
};
