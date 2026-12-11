/**
 * @file estacaoSaoBento.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Estação de São Bento.
 *
 * @description
 * Spatial exclusion data (including non-padding East shed/tunnel portal suppression) and the
 * inspectable catalog entry for Estação de São Bento.
 *
 * @since 09/12/2026
 * @updated 10/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS
export const estacaoSaoBentoExclusions: LandmarkExclusion[] = [
  {
    id: 'sao-bento',
    lon: -8.61015,
    lat: 41.14560,
    halfW: 76,
    halfD: 43,
    rotY: 0.16,
    namePatterns: ['são bento', 'sao bento'],
  },
  {
    id: 'sao-bento-east-yard',
    lon: -8.609174,
    lat: 41.145719,
    halfW: 10,
    halfD: 35,
    rotY: 0.16,
    pad: false,
    namePatterns: ['são bento', 'sao bento'],
  },
];

export const estacaoSaoBentoCatalog: LandmarkCatalogEntry = {
  id: 'estacao-sao-bento',
  name: 'Estação de São Bento',
  zone: 'Historic Center',
  lon: -8.61015,
  lat: 41.1456,
  targetYOffset: 14,
  inspectOffset: [-125, 70, 105],
  meshNames: ['estacao-sao-bento'],
};
