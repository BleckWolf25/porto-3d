/**
 * @file ponteDeSaoJoaoTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Ponte de São João.
 *
 * @description
 * Exposes the shared limestone, concrete, bridge steel, asphalt, and palm trunk materials used by
the railway bridge builder.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface PonteDeSaoJoaoPalette {
  warmLimestone: THREE.MeshStandardMaterial;
  whiteConcrete: THREE.MeshStandardMaterial;
  bridgeSteelBlue: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  palmTrunk: THREE.MeshStandardMaterial;
}

// ---------- PUBLIC API / EXPORTS

export function createPonteDeSaoJoaoPalette(m: CityMaterials): PonteDeSaoJoaoPalette {
  return {
    warmLimestone: m.warmLimestone,
    whiteConcrete: m.whiteConcrete,
    bridgeSteelBlue: m.bridgeSteelBlue,
    asphalt: m.asphalt,
    palmTrunk: m.palmTrunk
  };
}
