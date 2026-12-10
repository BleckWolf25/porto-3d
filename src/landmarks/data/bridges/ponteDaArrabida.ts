/**
 * @file ponteDaArrabida.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Ponte da Arrábida.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Ponte da Arrábida.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const ponteDaArrabidaExclusions: LandmarkExclusion[] = [
  { id: 'ponte-arrabida-north-towers', lon: -8.64000, lat: 41.14878, halfW: 16, halfD: 10, rotY: -0.1823, pad: false },
  { id: 'ponte-arrabida-south-towers', lon: -8.64060, lat: 41.14632, halfW: 16, halfD: 10, rotY: -0.1823, pad: false },
  {
    id: 'ponte-arrabida-deck',
    lon: -8.64030,
    lat: 41.14755,
    halfW: 14.5,
    halfD: 292,
    rotY: -0.1823,
    pad: false,
    deckClearanceY: 66,
  },
];

export const ponteDaArrabidaCatalog: LandmarkCatalogEntry = {
  id: 'ponte-arrabida',
  name: 'Ponte da Arrábida',
  zone: 'Bridges',
  lon: -8.6403,
  lat: 41.14755,
  targetYOffset: 38,
  inspectOffset: [-290, 95, 180],
  meshNames: ['ponte-arrabida'],
};
