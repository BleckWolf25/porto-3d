/**
 * @file ponteMariaPiaTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Ponte Maria Pia.
 *
 * @description
 * Exposes the shared limestone, bridge steel, and palm trunk materials used by the iron railway
bridge builder.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface PonteMariaPiaPalette {
  warmLimestone: THREE.MeshStandardMaterial;
  bridgeSteelBlue: THREE.MeshStandardMaterial;
  palmTrunk: THREE.MeshStandardMaterial;
}

// ---------- PUBLIC API / EXPORTS

export function createPonteMariaPiaPalette(m: CityMaterials): PonteMariaPiaPalette {
  return {
    warmLimestone: m.warmLimestone,
    bridgeSteelBlue: m.bridgeSteelBlue,
    palmTrunk: m.palmTrunk
  };
}
