/**
 * @file ponteDomLuisI.ts
 *
 * @version 0.4.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Ponte Dom Luís I.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Ponte Dom Luís I.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const ponteDomLuisIExclusions: LandmarkExclusion[] = [
  { id: 'ponte-dom-luis-i-north-pylons', lon: -8.60962, lat: 41.14079, halfW: 7.5, halfD: 30, rotY: 0.207, pad: false },
  { id: 'ponte-dom-luis-i-south-pylons', lon: -8.60908, lat: 41.13881, halfW: 7.5, halfD: 30, rotY: 0.207, pad: false },
  { id: 'ponte-dom-luis-i-muralha', lon: -8.60953, lat: 41.14107, halfW: 3.5, halfD: 49, rotY: 0.427, pad: false },
  {
    id: 'ponte-dom-luis-i-upper-deck',
    lon: -8.60935,
    lat: 41.13980,
    halfW: 5.5,
    halfD: 194,
    rotY: 0.207,
    pad: false,
    deckClearanceY: 41,
  },
];

export const ponteDomLuisICatalog: LandmarkCatalogEntry = {
  id: 'ponte-dom-luis-i',
  name: 'Ponte Dom Luís I',
  zone: 'Bridges',
  lon: -8.60935,
  lat: 41.1398,
  targetYOffset: 28,
  inspectOffset: [-210, 85, 140],
  meshNames: ['ponte-dom-luis-i'],
};
