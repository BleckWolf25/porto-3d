/**
 * @file alfandegaNova.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Alfândega Nova do Porto.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Alfândega Nova do Porto, aligned
 * with the real riverside quay axis (rotY = -0.58) and true 184 m × 52 m footprint.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS
export const alfandegaNovaExclusions: LandmarkExclusion[] = [
  {
    id: 'alfandega-nova',
    lon: -8.62162,
    lat: 41.14308,
    halfW: 94,
    halfD: 27,
    rotY: -0.58,
    namePatterns: ['alfândega', 'alfandega'],
  },
];

export const alfandegaNovaCatalog: LandmarkCatalogEntry = {
  id: 'alfandega-nova',
  name: 'Alfândega Nova do Porto',
  zone: 'Historic Center',
  lon: -8.62162,
  lat: 41.14308,
  targetYOffset: 10,
  inspectOffset: [-125, 62, 135],
  meshNames: ['alfandega-nova'],
};
