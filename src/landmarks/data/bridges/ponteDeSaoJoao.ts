/**
 * @file ponteDeSaoJoao.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Ponte de São João.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Ponte de São João.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const ponteDeSaoJoaoExclusions: LandmarkExclusion[] = [
  { id: 'ponte-sao-joao-north-pier', lon: -8.59543, lat: 41.14001, halfW: 7, halfD: 8, rotY: 0.1578, pad: false },
  { id: 'ponte-sao-joao-south-pier', lon: -8.59497, lat: 41.13779, halfW: 7, halfD: 8, rotY: 0.1578, pad: false },
  {
    id: 'ponte-sao-joao-deck',
    lon: -8.59520,
    lat: 41.13890,
    halfW: 6.5,
    halfD: 242,
    rotY: 0.1578,
    pad: false,
    deckClearanceY: 60,
  },
];

export const ponteDeSaoJoaoCatalog: LandmarkCatalogEntry = {
  id: 'ponte-sao-joao',
  name: 'Ponte de São João',
  zone: 'Bridges',
  lon: -8.5952,
  lat: 41.1389,
  targetYOffset: 42,
  inspectOffset: [-240, 85, 160],
  meshNames: ['ponte-sao-joao'],
};
