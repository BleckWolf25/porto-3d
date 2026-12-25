/**
 * @file portWineLodges.ts
 *
 * @version 0.5.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Caves do Vinho do Porto.
 *
 * @description
 * Spatial exclusion data for the thirteen main Port wine lodges of Vila Nova de Gaia
 * (Burmester, Cálem, Kopke, Espaço Porto Cruz, Sandeman, Ferreira, Ramos Pinto, Graham's,
 * Taylor's, Fonseca, Offley, Croft and Cockburn's), plus the inspectable catalog entry for
 * Caves do Vinho do Porto.
 *
 * @since 09/12/2026
 * @updated 24/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const portWineLodgesExclusions: LandmarkExclusion[] = [
  {
    id: 'burmester-gaia',
    lon: -8.60881,
    lat: 41.13917,
    halfW: 30,
    halfD: 18,
    rotY: -0.35,
    namePatterns: ['burmester'],
  },
  {
    id: 'calem-gaia',
    lon: -8.6109182,
    lat: 41.1381447,
    halfW: 44,
    halfD: 22,
    rotY: -0.2,
    namePatterns: ['calém', 'calem'],
  },
  {
    id: 'kopke-gaia',
    lon: -8.6114003,
    lat: 41.1380153,
    halfW: 26,
    halfD: 16,
    rotY: -0.2,
    namePatterns: ['kopke'],
  },
  {
    id: 'porto-cruz-gaia',
    lon: -8.6129788,
    lat: 41.1376135,
    halfW: 34,
    halfD: 18,
    rotY: -0.15,
    namePatterns: ['porto cruz', 'espaço porto cruz', 'espaco porto cruz'],
  },
  {
    id: 'sandeman-gaia',
    lon: -8.61245,
    lat: 41.13763,
    halfW: 28,
    halfD: 40,
    rotY: -0.05,
    namePatterns: ['sandeman'],
  },
  {
    id: 'ferreira-gaia',
    lon: -8.619275,
    lat: 41.136925,
    halfW: 34,
    halfD: 26,
    rotY: 0.02,
    namePatterns: ['ferreira'],
  },
  {
    id: 'ramos-pinto-gaia',
    lon: -8.615278,
    lat: 41.137111,
    halfW: 32,
    halfD: 18,
    rotY: 0.02,
    namePatterns: ['ramos pinto'],
  },
  {
    id: 'grahams-gaia',
    lon: -8.625111,
    lat: 41.1380513,
    halfW: 48,
    halfD: 29,
    rotY: -0.12,
    namePatterns: ['graham'],
  },
  {
    id: 'taylors-gaia',
    lon: -8.61435,
    lat: 41.13394,
    halfW: 38,
    halfD: 41,
    rotY: 0.05,
    namePatterns: ['taylor'],
  },
  {
    id: 'fonseca-gaia',
    lon: -8.6143,
    lat: 41.13525,
    halfW: 32,
    halfD: 16,
    rotY: 0.05,
    namePatterns: ['fonseca'],
  },
  {
    id: 'offley-gaia',
    lon: -8.614138,
    lat: 41.1355484,
    halfW: 36,
    halfD: 14,
    rotY: 0.05,
    namePatterns: ['offley'],
  },
  {
    id: 'croft-gaia',
    lon: -8.6151,
    lat: 41.13474,
    halfW: 26,
    halfD: 28,
    rotY: 0.1,
    namePatterns: ['croft'],
  },
  {
    id: 'cockburns-gaia',
    lon: -8.6134,
    lat: 41.1357,
    halfW: 38,
    halfD: 18,
    rotY: 0.08,
    namePatterns: ['cockburn'],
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
