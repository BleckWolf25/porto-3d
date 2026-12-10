/**
 * @file casteloDoQueijo.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Castelo do Queijo.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Castelo do Queijo.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const casteloDoQueijoExclusions: LandmarkExclusion[] = [
  {
    id: 'castelo-queijo',
    lon: -8.68990,
    lat: 41.16840,
    radius: 46,
    groundY: 4.5,
    forceLand: true,
    namePatterns: ['castelo do queijo', 'forte de são francisco xavier'],
  },
];

export const casteloDoQueijoCatalog: LandmarkCatalogEntry = {
  id: 'castelo-do-queijo',
  name: 'Castelo do Queijo',
  zone: 'Boavista & Foz',
  lon: -8.6899,
  lat: 41.1684,
  targetYOffset: 8,
  inspectOffset: [-95, 48, 95],
  meshNames: ['castelo-do-queijo'],
};
