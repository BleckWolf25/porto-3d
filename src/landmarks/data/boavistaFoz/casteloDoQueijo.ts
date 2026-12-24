/**
 * @file casteloDoQueijo.ts
 *
 * @version 0.6.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Castelo do Queijo.
 *
 * @description
 * Spatial exclusion data (r = 46 m coastal headland pad at 4.5 m) and the ESE hero inspection
 * camera framing the recessed gatehouse, twin drawbridge chains, royal coat-of-arms, demi-
 * bastions, and continuous inner skylight/terracotta courtyard block.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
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
  targetYOffset: 5,
  inspectOffset: [48, 30, 32],
  meshNames: ['castelo-do-queijo'],
};
