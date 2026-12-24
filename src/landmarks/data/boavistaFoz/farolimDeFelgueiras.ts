/**
 * @file farolimDeFelgueiras.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Farolim de Felgueiras.
 *
 * @description
 * Keeps pad: false so the Atlantic floor stays submerged beneath the 18 m horseshoe pier head,
 * widens exclusion clearance around the pier head, and aligns the SW inspection camera to frame
 * the lighthouse, white ogee annex, red lantern, and approach breakwater against Foz do Douro.
 *
 * @since 09/12/2026
 * @updated 24/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const farolimDeFelgueirasExclusions: LandmarkExclusion[] = [
  {
    id: 'farolim-felgueiras',
    lon: -8.67729,
    lat: 41.14674,
    radius: 12,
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
  targetYOffset: 6,
  inspectOffset: [-26, 13, 28],
  meshNames: ['farolim-de-felgueiras'],
};
