/**
 * @file estadioDoDragao.ts
 *
 * @version 0.4.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Estádio do Dragão.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Estádio do Dragão.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const estadioDoDragaoExclusions: LandmarkExclusion[] = [
  {
    id: 'estadio-dragao',
    lon: -8.58390,
    lat: 41.16180,
    halfW: 114,
    halfD: 136,
    rotY: 0.14,
    namePatterns: ['estádio do dragão', 'estadio do dragao'],
  },
];

export const estadioDoDragaoCatalog: LandmarkCatalogEntry = {
  id: 'estadio-do-dragao',
  name: 'Estádio do Dragão',
  zone: 'Boavista & Foz',
  lon: -8.5839,
  lat: 41.1618,
  targetYOffset: 22,
  inspectOffset: [-200, 120, 210],
  meshNames: ['estadio-do-dragao'],
};
