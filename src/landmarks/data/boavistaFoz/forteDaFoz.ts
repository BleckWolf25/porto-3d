/**
 * @file forteDaFoz.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Forte de São João Baptista.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Forte de São João Baptista.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const forteDaFozExclusions: LandmarkExclusion[] = [
  {
    id: 'forte-foz',
    lon: -8.67490,
    lat: 41.14830,
    halfW: 28,
    halfD: 25,
    rotY: -0.2,
    groundY: 5,
    forceLand: true,
    namePatterns: ['forte de são joão baptista', 'forte da foz'],
  },
];

export const forteDaFozCatalog: LandmarkCatalogEntry = {
  id: 'forte-da-foz',
  name: 'Forte de São João Baptista',
  zone: 'Boavista & Foz',
  lon: -8.6749,
  lat: 41.1483,
  targetYOffset: 8,
  inspectOffset: [-95, 50, 95],
  meshNames: ['forte-da-foz'],
};
