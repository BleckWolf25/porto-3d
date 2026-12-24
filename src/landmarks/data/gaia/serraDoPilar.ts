/**
 * @file serraDoPilar.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Mosteiro da Serra do Pilar.
 *
 * @description
 * Preserves the exact groundY: 96 plateau anchored to terrain.ts GROUND_CONTROL_POINTS, expands
 * the East barracks/garden/South L-wing exclusion footprint to match the full 182 m Quartel and
 * Far-East wing extension, and frames a NW aerial hero inspection view showcasing the 3-tier
 * arched Miradouro retaining wall, circular ribbed terracotta dome, bell tower, and cloister.
 *
 * @since 09/12/2026
 * @updated 24/12/2026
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
    lon: -8.60640,
    lat: 41.13792,
    halfW: 112,
    halfD: 28,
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
  targetYOffset: 16,
  inspectOffset: [-125, 58, -118],
  meshNames: ['serra-do-pilar'],
};
