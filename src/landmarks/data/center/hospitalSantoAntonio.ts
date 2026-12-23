/**
 * @file hospitalSantoAntonio.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Hospital Geral de Santo António.
 *
 * @description
 * Spatial exclusion data aligned with the real 177.5 m × 108.0 m U-shaped John Carr
 * Neoclassical building facing Largo Prof. Abel Salazar / Jardim da Cordoaria (rotY = 0.16),
 * plus the SE hero inspection camera framing the East facade and South wing.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const hospitalSantoAntonioExclusions: LandmarkExclusion[] = [
  {
    id: 'hospital-santo-antonio',
    lon: -8.61889,
    lat: 41.14710,
    halfW: 60,
    halfD: 92,
    rotY: 0.16,
    namePatterns: ['hospital de santo antónio', 'hospital geral de santo antónio'],
  },
];

export const hospitalSantoAntonioCatalog: LandmarkCatalogEntry = {
  id: 'hospital-santo-antonio',
  name: 'Hospital de Santo António',
  zone: 'Historic Center',
  lon: -8.61889,
  lat: 41.14710,
  targetYOffset: 10,
  inspectOffset: [148, 56, 130],
  meshNames: ['hospital-santo-antonio'],
};
