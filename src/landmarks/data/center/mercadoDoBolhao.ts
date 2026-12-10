/**
 * @file mercadoDoBolhao.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Mercado do Bolhão.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Mercado do Bolhão.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const mercadoDoBolhaoExclusions: LandmarkExclusion[] = [
  {
    id: 'bolhao',
    lon: -8.60685,
    lat: 41.14925,
    halfW: 38,
    halfD: 32,
    rotY: 0.12,
    namePatterns: ['mercado do bolhão', 'mercado do bolhao'],
  },
];

export const mercadoDoBolhaoCatalog: LandmarkCatalogEntry = {
  id: 'mercado-do-bolhao',
  name: 'Mercado do Bolhão',
  zone: 'Historic Center',
  lon: -8.60685,
  lat: 41.14925,
  targetYOffset: 8,
  inspectOffset: [-95, 58, 95],
  meshNames: ['mercado-do-bolhao'],
};
