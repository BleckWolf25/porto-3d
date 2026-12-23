/**
 * @file mercadoDoBolhao.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Mercado do Bolhão.
 *
 * @description
 * Spatial exclusion data aligned with the 60 m x 112 m block between Rua Formosa, Rua de
 * Fernandes Tomás, Rua de Sá da Bandeira, and Rua de Alexandre Braga, plus the inspectable
 * catalog entry for Mercado do Bolhão.
 *
 * @since 09/12/2026
 * @updated 17/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS
export const mercadoDoBolhaoExclusions: LandmarkExclusion[] = [
  {
    id: 'bolhao',
    lon: -8.60685,
    lat: 41.14925,
    halfW: 34,
    halfD: 59,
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
  targetYOffset: 10,
  inspectOffset: [-110, 65, 118],
  meshNames: ['mercado-do-bolhao'],
};
