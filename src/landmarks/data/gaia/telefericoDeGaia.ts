/**
 * @file telefericoDeGaia.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Teleférico de Gaia.
 *
 * @description
 * Spatial exclusion data for the two stations and three support towers, taken from the real
 * OpenStreetMap footprints (Estação Baixa - Cais de Gaia and Estação Alta - Jardim do Morro,
 * plus the three aerialway pylons), and the inspectable catalog entry for Teleférico de Gaia.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

const CABLE_NAME_PATTERNS = ['teleférico', 'teleferico', 'cable car', 'gaia cable'];

export const telefericoDeGaiaExclusions: LandmarkExclusion[] = [
  {
    id: 'teleferico-baixo',
    lon: -8.61621,
    lat: 41.137333,
    halfW: 13.0,
    halfD: 9.0,
    rotY: 0.113,
    namePatterns: CABLE_NAME_PATTERNS,
  },
  {
    id: 'teleferico-topo',
    lon: -8.609599,
    lat: 41.137912,
    halfW: 24.0,
    halfD: 14.0,
    rotY: 0.113,
    namePatterns: CABLE_NAME_PATTERNS,
  },
  {
    // Open riverfront plaza in front of the lower station
    id: 'teleferico-baixo-quay',
    lon: -8.61622,
    lat: 41.137423,
    halfW: 14.0,
    halfD: 10.0,
    rotY: 0.113,
    pad: false,
    namePatterns: CABLE_NAME_PATTERNS,
  },
  { id: 'teleferico-pylon-1', lon: -8.615989, lat: 41.137351, radius: 5, pad: false },
  { id: 'teleferico-pylon-2', lon: -8.614531, lat: 41.137479, radius: 6, pad: false },
  { id: 'teleferico-pylon-3', lon: -8.60985, lat: 41.137878, radius: 5, pad: false },
];

export const telefericoDeGaiaCatalog: LandmarkCatalogEntry = {
  id: 'teleferico-de-gaia',
  name: 'Teleférico de Gaia',
  zone: 'Vila Nova de Gaia',
  lon: -8.61621,
  lat: 41.137333,
  targetYOffset: 8,
  inspectOffset: [-14, 18, -50],
  meshNames: ['teleferico-de-gaia'],
};
