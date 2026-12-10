/**
 * @file ponteDoInfante.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Ponte do Infante.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Ponte do Infante.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const ponteDoInfanteExclusions: LandmarkExclusion[] = [
  { id: 'ponte-infante-north-abut', lon: -8.60194, lat: 41.14240, halfW: 12, halfD: 12, rotY: 0.1629, pad: false },
  { id: 'ponte-infante-south-abut', lon: -8.60136, lat: 41.13970, halfW: 12, halfD: 12, rotY: 0.1629, pad: false },
  {
    id: 'ponte-infante-deck',
    lon: -8.60165,
    lat: 41.14105,
    halfW: 10.5,
    halfD: 186,
    rotY: 0.1629,
    pad: false,
    deckClearanceY: 69,
  },
];

export const ponteDoInfanteCatalog: LandmarkCatalogEntry = {
  id: 'ponte-infante',
  name: 'Ponte do Infante',
  zone: 'Bridges',
  lon: -8.60165,
  lat: 41.14105,
  targetYOffset: 54,
  inspectOffset: [-220, 75, 145],
  meshNames: ['ponte-infante'],
};
