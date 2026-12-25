/**
 * @file ponteDluisTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Ponte Dom Luís I.
 *
 * @description
 * Exposes the shared limestone, bridge steel, and asphalt materials used by the double-deck iron
bridge builder.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface PonteDluisPalette {
  warmLimestone: THREE.MeshStandardMaterial;
  bridgeSteelBlue: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
}

// ---------- PUBLIC API / EXPORTS

export function createPonteDluisPalette(m: CityMaterials): PonteDluisPalette {
  return {
    warmLimestone: m.warmLimestone,
    bridgeSteelBlue: m.bridgeSteelBlue,
    asphalt: m.asphalt
  };
}
