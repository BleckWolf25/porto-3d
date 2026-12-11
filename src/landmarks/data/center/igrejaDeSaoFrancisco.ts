/**
 * @file igrejaDeSaoFrancisco.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Igreja de São Francisco.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Igreja de São Francisco and the
 * adjoining Ordem Terceira connecting wing.
 *
 * @since 09/12/2026
 * @updated 10/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS
export const igrejaDeSaoFranciscoExclusions: LandmarkExclusion[] = [
  {
    id: 'sao-francisco',
    lon: -8.61574,
    lat: 41.14098,
    halfW: 28,
    halfD: 15,
    rotY: -0.22,
    namePatterns: ['igreja de são francisco', 'igreja de sao francisco'],
  },
  {
    id: 'ordem-terceira-wing',
    lon: -8.61602,
    lat: 41.14111,
    halfW: 6,
    halfD: 6,
    rotY: -0.22,
    pad: false,
    namePatterns: ['ordem terceira', 'terceiros de são francisco'],
  },
];

export const igrejaDeSaoFranciscoCatalog: LandmarkCatalogEntry = {
  id: 'igreja-de-sao-francisco',
  name: 'Igreja de São Francisco',
  zone: 'Historic Center',
  lon: -8.61574,
  lat: 41.14098,
  targetYOffset: 10,
  inspectOffset: [-85, 40, 75],
  meshNames: ['igreja-de-sao-francisco'],
};
