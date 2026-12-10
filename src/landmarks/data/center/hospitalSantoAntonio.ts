/**
 * @file hospitalSantoAntonio.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Hospital de Santo António.
 *
 * @description
 * Spatial exclusion data and the inspectable catalog entry for Hospital de Santo António.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const hospitalSantoAntonioExclusions: LandmarkExclusion[] = [
  {
    id: 'hospital-santo-antonio',
    lon: -8.61940,
    lat: 41.14650,
    halfW: 65,
    halfD: 60,
    rotY: 0.16,
    namePatterns: ['hospital de santo antónio', 'hospital geral de santo antónio'],
  },
];

export const hospitalSantoAntonioCatalog: LandmarkCatalogEntry = {
  id: 'hospital-santo-antonio',
  name: 'Hospital de Santo António',
  zone: 'Historic Center',
  lon: -8.6194,
  lat: 41.1465,
  targetYOffset: 12,
  inspectOffset: [-130, 80, -145],
  meshNames: ['hospital-santo-antonio'],
};
