/**
 * @file cameraPresets.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Primary camera presets for the Porto city view.
 *
 * @description
 * Fixed overview camera positions, independent of any single landmark.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { CameraPreset } from './types.ts';

// ---------- CONSTANTS

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'ribeira-luis-i',
    label: 'Ribeira & Luís I',
    targetLon: -8.6105,
    targetLat: 41.1401,
    targetYOffset: 28,
    offset: [-230, 105, 270],
  },
  {
    id: 'clerigos-aliados',
    label: 'Clérigos & Aliados',
    targetLon: -8.6126,
    targetLat: 41.1476,
    targetYOffset: 34,
    offset: [-175, 105, 195],
  },
  {
    id: 'se-sao-bento',
    label: 'Sé & São Bento',
    targetLon: -8.6107,
    targetLat: 41.1442,
    targetYOffset: 30,
    offset: [-185, 100, 165],
  },
  {
    id: 'serra-gaia',
    label: 'Serra do Pilar & Gaia',
    targetLon: -8.6108,
    targetLat: 41.1376,
    targetYOffset: 26,
    offset: [-220, 110, -190],
  },
  {
    id: 'boavista-musica',
    label: 'Casa da Música & Boavista',
    targetLon: -8.6298,
    targetLat: 41.1584,
    targetYOffset: 22,
    offset: [165, 95, 185],
  },
  {
    id: 'arrabida-foz',
    label: 'Arrábida & Foz',
    targetLon: -8.6500,
    targetLat: 41.1475,
    targetYOffset: 24,
    offset: [-620, 260, 480],
  },
  {
    id: 'estadio-dragao',
    label: 'Estádio do Dragão',
    targetLon: -8.5839,
    targetLat: 41.1618,
    targetYOffset: 22,
    offset: [-210, 125, 225],
  },
  {
    id: 'city-overview',
    label: 'Full Metro Overview',
    targetLon: -8.6220,
    targetLat: 41.1470,
    targetYOffset: 40,
    offset: [-1400, 1550, 2400],
  },
];
