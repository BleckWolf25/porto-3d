/**
 * @file rotundaDaBoavista.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Rotunda da Boavista.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Rotunda da Boavista.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const rotundaDaBoavistaExclusions: LandmarkExclusion[] = [
  {
    id: 'rotunda-boavista',
    lon: -8.62910,
    lat: 41.15795,
    radius: 89,
    namePatterns: ['monumento aos heróis da guerra peninsular', 'boavista'],
  },
];

export const rotundaDaBoavistaCatalog: LandmarkCatalogEntry = {
  id: 'rotunda-da-boavista',
  name: 'Rotunda da Boavista',
  zone: 'Boavista & Foz',
  lon: -8.6291,
  lat: 41.15795,
  targetYOffset: 20,
  inspectOffset: [125, 78, 125],
  meshNames: ['rotunda-da-boavista'],
};
