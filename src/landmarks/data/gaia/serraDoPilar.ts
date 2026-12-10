/**
 * @file serraDoPilar.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Mosteiro da Serra do Pilar.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Mosteiro da Serra do Pilar.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const serraDoPilarExclusions: LandmarkExclusion[] = [
  {
    id: 'serra-do-pilar',
    lon: -8.60755,
    lat: 41.13815,
    radius: 68,
    groundY: 96,
    namePatterns: ['serra do pilar'],
  },
  {
    id: 'serra-do-pilar-quartel',
    lon: -8.60660,
    lat: 41.13796,
    halfW: 83,
    halfD: 14,
    rotY: -0.18,
    groundY: 96,
    namePatterns: ['quartel da serra do pilar', 'regimento de artilharia'],
  },
];

export const serraDoPilarCatalog: LandmarkCatalogEntry = {
  id: 'serra-do-pilar',
  name: 'Mosteiro da Serra do Pilar',
  zone: 'Vila Nova de Gaia',
  lon: -8.60755,
  lat: 41.13815,
  targetYOffset: 18,
  inspectOffset: [-145, 78, -145],
  meshNames: ['serra-do-pilar'],
};
