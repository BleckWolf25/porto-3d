/**
 * @file ponteDoFreixo.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Ponte do Freixo.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Ponte do Freixo.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const ponteDoFreixoExclusions: LandmarkExclusion[] = [
  {
    id: 'ponte-freixo-deck',
    lon: -8.58085,
    lat: 41.14170,
    halfW: 17,
    halfD: 222,
    rotY: 0.1544,
    pad: false,
    deckClearanceY: 30,
  },
];

export const ponteDoFreixoCatalog: LandmarkCatalogEntry = {
  id: 'ponte-freixo',
  name: 'Ponte do Freixo',
  zone: 'Bridges',
  lon: -8.58085,
  lat: 41.1417,
  targetYOffset: 24,
  inspectOffset: [-230, 75, 165],
  meshNames: ['ponte-freixo'],
};
