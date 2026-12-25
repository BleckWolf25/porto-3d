/**
 * @file camaraMunicipalDoPorto.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Câmara Municipal do Porto (Paços do Concelho).
 *
 * @description
 * Spatial exclusion data for the city hall plus its esplanade and Praça da Liberdade D. Pedro IV
 * statue clearance, and the inspectable catalog entry. Avenida dos Aliados is the shared context.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const camaraMunicipalDoPortoExclusions: LandmarkExclusion[] = [
  {
    id: 'camara-municipal-do-porto',
    lon: -8.61086,
    lat: 41.14998,
    halfW: 40,
    halfD: 22,
    rotY: -0.05,
    namePatterns: ['câmara municipal do porto', 'camara municipal do porto', 'paços do concelho'],
  },
  {
    id: 'aliados-esplanade',
    lon: -8.61094,
    lat: 41.14879,
    halfW: 22,
    halfD: 116,
    rotY: -0.05,
    pad: false,
  },
  {
    id: 'praca-liberdade-pedro-iv',
    lon: -8.61140,
    lat: 41.14646,
    radius: 10,
    pad: false,
    namePatterns: ['d. pedro iv', 'dom pedro iv', 'pedro iv'],
  },
];

export const camaraMunicipalDoPortoCatalog: LandmarkCatalogEntry = {
  id: 'camara-municipal-do-porto',
  name: 'Câmara Municipal do Porto',
  zone: 'Historic Center',
  lon: -8.61086,
  lat: 41.1492,
  targetYOffset: 22,
  inspectOffset: [-135, 85, 165],
  meshNames: ['camara-municipal-do-porto'],
};
