/**
 * @file ponteMariaPia.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Ponte Maria Pia.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Ponte Maria Pia.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const ponteMariaPiaExclusions: LandmarkExclusion[] = [
  {
    id: 'ponte-maria-pia-deck',
    lon: -8.59720,
    lat: 41.13975,
    halfW: 4.5,
    halfD: 176,
    rotY: 0.1664,
    pad: false,
    deckClearanceY: 56,
  },
];

export const ponteMariaPiaCatalog: LandmarkCatalogEntry = {
  id: 'ponte-maria-pia',
  name: 'Ponte Maria Pia',
  zone: 'Bridges',
  lon: -8.5972,
  lat: 41.13975,
  targetYOffset: 38,
  inspectOffset: [-190, 68, 130],
  meshNames: ['ponte-maria-pia'],
};
