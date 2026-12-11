/**
 * @file camaraAliados.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Exclusion footprints and catalog entry for Câmara Municipal & Avenida dos Aliados.
 *
 * @description
 * Spatial exclusion data (including Praça da Liberdade D. Pedro IV statue clearance) and the
 * inspectable catalog entry for Câmara Municipal & Aliados.
 *
 * @since 09/12/2026
 * @updated 10/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../../types.ts';

// ---------- CONSTANTS

export const camaraAliadosExclusions: LandmarkExclusion[] = [
  {
    id: 'camara-aliados',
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

export const camaraAliadosCatalog: LandmarkCatalogEntry = {
  id: 'camara-municipal-aliados',
  name: 'Câmara Municipal & Aliados',
  zone: 'Historic Center',
  lon: -8.61086,
  lat: 41.1492,
  targetYOffset: 22,
  inspectOffset: [-135, 85, 165],
  meshNames: ['camara-municipal-aliados'],
};
