/**
 * @file ponteDoInfanteTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Ponte do Infante.
 *
 * @description
 * Exposes the shared limestone, plaster, concrete, bridge steel, and asphalt materials used by the
concrete arch bridge builder.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface PonteDoInfantePalette {
  warmLimestone: THREE.MeshStandardMaterial;
  whitePlaster: THREE.MeshStandardMaterial;
  whiteConcrete: THREE.MeshStandardMaterial;
  bridgeSteelBlue: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
}

// ---------- PUBLIC API / EXPORTS

export function createPonteDoInfantePalette(m: CityMaterials): PonteDoInfantePalette {
  return {
    warmLimestone: m.warmLimestone,
    whitePlaster: m.whitePlaster,
    whiteConcrete: m.whiteConcrete,
    bridgeSteelBlue: m.bridgeSteelBlue,
    asphalt: m.asphalt
  };
}
