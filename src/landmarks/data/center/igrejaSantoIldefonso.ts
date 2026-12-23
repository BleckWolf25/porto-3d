/**
 * @file igrejaSantoIldefonso.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Igreja de Santo Ildefonso.
 *
 * @description
 * Spatial exclusion data aligned with the elevated adro terrace, 22-step Praça da Batalha
 * staircase, hollow twin towers, octagonal nave, rear chancel, and side annexes (rotY = -0.17),
 * plus the hero inspection camera framing the SSW azulejo facade.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const igrejaSantoIldefonsoExclusions: LandmarkExclusion[] = [
  {
    id: 'santo-ildefonso',
    lon: -8.60663,
    lat: 41.14607,
    halfW: 12.2,
    halfD: 23.0,
    rotY: -0.17,
    namePatterns: ['santo ildefonso'],
  },
];

export const igrejaSantoIldefonsoCatalog: LandmarkCatalogEntry = {
  id: 'igreja-santo-ildefonso',
  name: 'Igreja de Santo Ildefonso',
  zone: 'Historic Center',
  lon: -8.60663,
  lat: 41.14607,
  targetYOffset: 15,
  inspectOffset: [-18, 16, 56],
  meshNames: ['igreja-santo-ildefonso'],
};
