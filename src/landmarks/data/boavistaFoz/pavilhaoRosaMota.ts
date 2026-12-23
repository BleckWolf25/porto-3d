/**
 * @file pavilhaoRosaMota.ts
 *
 * @version 0.5.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Pavilhão Rosa Mota.
 *
 * @description
 * Spatial exclusion data (r = 48 m covering splayed concrete buttresses and esplanade apron)
 * and the hero inspection camera positioned North-West framing the SUPER BOCK ARENA entrance
 * facade, ribbed sage dome, and Douro River backdrop.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const pavilhaoRosaMotaExclusions: LandmarkExclusion[] = [
  {
    id: 'rosa-mota',
    lon: -8.62590,
    lat: 41.14790,
    radius: 48,
    namePatterns: ['pavilhão rosa mota', 'super bock arena', 'pavilhao rosa mota'],
  },
];

export const pavilhaoRosaMotaCatalog: LandmarkCatalogEntry = {
  id: 'pavilhao-rosa-mota',
  name: 'Pavilhão Rosa Mota',
  zone: 'Boavista & Foz',
  lon: -8.6259,
  lat: 41.1479,
  targetYOffset: 12,
  inspectOffset: [-48, 30, -86],
  meshNames: ['pavilhao-rosa-mota'],
};
