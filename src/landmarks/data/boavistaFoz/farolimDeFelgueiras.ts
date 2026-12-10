/**
 * @file farolimDeFelgueiras.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Farolim de Felgueiras.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Farolim de Felgueiras.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const farolimDeFelgueirasExclusions: LandmarkExclusion[] = [
  {
    id: 'farolim-felgueiras',
    lon: -8.67729,
    lat: 41.14674,
    radius: 9,
    pad: false,
    namePatterns: ['farolim de felgueiras', 'farol de felgueiras'],
  },
];

export const farolimDeFelgueirasCatalog: LandmarkCatalogEntry = {
  id: 'farolim-de-felgueiras',
  name: 'Farolim de Felgueiras',
  zone: 'Boavista & Foz',
  lon: -8.67729,
  lat: 41.14674,
  targetYOffset: 10,
  inspectOffset: [-48, 28, 52],
  meshNames: ['farolim-de-felgueiras'],
};
