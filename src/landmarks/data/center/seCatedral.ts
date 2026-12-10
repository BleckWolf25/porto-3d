/**
 * @file seCatedral.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Sé Catedral do Porto.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Sé Catedral do Porto.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const seCatedralExclusions: LandmarkExclusion[] = [
  {
    id: 'se-catedral',
    lon: -8.61110,
    lat: 41.14292,
    halfW: 50,
    halfD: 42,
    rotY: 0.22,
    namePatterns: ['sé do porto', 'se do porto', 'sé catedral', 'catedral do porto'],
  },
];

export const seCatedralCatalog: LandmarkCatalogEntry = {
  id: 'se-catedral',
  name: 'Sé Catedral do Porto',
  zone: 'Historic Center',
  lon: -8.6111,
  lat: 41.1429,
  targetYOffset: 16,
  inspectOffset: [-120, 72, 115],
  meshNames: ['se-catedral'],
};
