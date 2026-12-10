/**
 * @file telefericoDeGaia.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Teleférico de Gaia.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Teleférico de Gaia.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const telefericoDeGaiaExclusions: LandmarkExclusion[] = [
  {
    id: 'teleferico-baixo',
    lon: -8.61300,
    lat: 41.13825,
    halfW: 9,
    halfD: 7,
    rotY: 0.14,
    namePatterns: ['teleférico', 'teleferico'],
  },
  {
    id: 'teleferico-topo',
    lon: -8.60855,
    lat: 41.13755,
    halfW: 9,
    halfD: 7,
    rotY: -0.18,
    namePatterns: ['teleférico', 'teleferico'],
  },
  { id: 'teleferico-pylon-1', lon: -8.61131, lat: 41.13798, radius: 5, pad: false },
  { id: 'teleferico-pylon-2', lon: -8.60980, lat: 41.13775, radius: 5, pad: false },
];

export const telefericoDeGaiaCatalog: LandmarkCatalogEntry = {
  id: 'teleferico-de-gaia',
  name: 'Teleférico de Gaia',
  zone: 'Vila Nova de Gaia',
  lon: -8.6108,
  lat: 41.1379,
  targetYOffset: 18,
  inspectOffset: [-115, 65, -145],
  meshNames: ['teleferico-de-gaia'],
};
