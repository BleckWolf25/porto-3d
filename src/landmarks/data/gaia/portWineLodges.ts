/**
 * @file portWineLodges.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Caves do Vinho do Porto.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Caves do Vinho do Porto.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const portWineLodgesExclusions: LandmarkExclusion[] = [
  {
    id: 'calem-gaia',
    lon: -8.61140,
    lat: 41.13795,
    halfW: 30,
    halfD: 18,
    rotY: 0.12,
    namePatterns: ['calém', 'calem'],
  },
  {
    id: 'sandeman-gaia',
    lon: -8.61260,
    lat: 41.13760,
    halfW: 37,
    halfD: 20,
    rotY: 0.14,
    namePatterns: ['sandeman'],
  },
  {
    id: 'ramos-pinto-gaia',
    lon: -8.61520,
    lat: 41.13710,
    halfW: 30,
    halfD: 18,
    rotY: 0.22,
    namePatterns: ['ramos pinto'],
  },
  {
    id: 'taylors-gaia',
    lon: -8.61390,
    lat: 41.13420,
    halfW: 39,
    halfD: 24,
    rotY: -0.1,
    namePatterns: ['taylor'],
  },
  {
    id: 'grahams-gaia',
    lon: -8.62380,
    lat: 41.13980,
    halfW: 46,
    halfD: 27,
    rotY: 0.25,
    namePatterns: ['graham'],
  },
];

export const portWineLodgesCatalog: LandmarkCatalogEntry = {
  id: 'gaia-port-wine-lodges',
  name: 'Caves do Vinho do Porto',
  zone: 'Vila Nova de Gaia',
  lon: -8.6135,
  lat: 41.1375,
  targetYOffset: 10,
  inspectOffset: [-145, 70, -145],
  meshNames: ['gaia-port-wine-lodges'],
};
