/**
 * @file alfandegaNova.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Alfândega do Porto.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Alfândega do Porto.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const alfandegaNovaExclusions: LandmarkExclusion[] = [
  {
    id: 'alfandega',
    lon: -8.62130,
    lat: 41.14330,
    halfW: 86,
    halfD: 23,
    rotY: 0.28,
    namePatterns: ['alfândega', 'alfandega'],
  },
];

export const alfandegaNovaCatalog: LandmarkCatalogEntry = {
  id: 'alfandega-nova',
  name: 'Alfândega do Porto',
  zone: 'Historic Center',
  lon: -8.6213,
  lat: 41.1433,
  targetYOffset: 12,
  inspectOffset: [-135, 65, 145],
  meshNames: ['alfandega-nova'],
};
