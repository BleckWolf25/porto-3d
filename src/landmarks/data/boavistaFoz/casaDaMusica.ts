/**
 * @file casaDaMusica.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Casa da Música.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Casa da Música.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const casaDaMusicaExclusions: LandmarkExclusion[] = [
  {
    id: 'casa-da-musica',
    lon: -8.63070,
    lat: 41.15890,
    halfW: 78,
    halfD: 54,
    rotY: -0.35,
    namePatterns: ['casa da música', 'casa da musica'],
  },
];

export const casaDaMusicaCatalog: LandmarkCatalogEntry = {
  id: 'casa-da-musica',
  name: 'Casa da Música',
  zone: 'Boavista & Foz',
  lon: -8.6307,
  lat: 41.1589,
  targetYOffset: 22,
  inspectOffset: [95, 58, 115],
  meshNames: ['casa-da-musica'],
};
