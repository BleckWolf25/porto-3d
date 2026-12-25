/**
 * @file forteDeSaoJoaoBaptista.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Forte de São João Baptista da Foz.
 *
 * @description
 * Spatial exclusion data centered at the true monument centroid (-8.67444, 41.14889) covering
 * the full 107 m × 72 m star-fort falsa-braga footprint and East approach causeway while
 * leaving the adjacent clay tennis courts and beach promenades untouched, plus the SW hero
 * inspection camera framing the guarita, flagpoles, barracks, and octagonal church dome.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS
export const forteDeSaoJoaoBaptistaExclusions: LandmarkExclusion[] = [
  {
    id: 'forte-de-sao-joao-baptista',
    lon: -8.67444,
    lat: 41.14889,
    halfW: 62,
    halfD: 42,
    rotY: -0.18,
    groundY: 5,
    forceLand: true,
    namePatterns: [
      'forte de são joão baptista',
      'forte de sao joao baptista',
      'forte de são joão batista',
      'forte da foz',
      'castelo da foz',
    ],
  },
];

export const forteDeSaoJoaoBaptistaCatalog: LandmarkCatalogEntry = {
  id: 'forte-de-sao-joao-baptista',
  name: 'Forte de São João Baptista',
  zone: 'Boavista & Foz',
  lon: -8.67444,
  lat: 41.14889,
  targetYOffset: 10,
  inspectOffset: [-92, 54, 86],
  meshNames: ['forte-de-sao-joao-baptista'],
};
