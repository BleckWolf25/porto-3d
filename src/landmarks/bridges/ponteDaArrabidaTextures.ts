/**
 * @file ponteDaArrabidaTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Ponte da Arrábida.
 *
 * @description
 * Creates the perforated concrete tower material and exposes the shared limestone, plaster, concrete,
steel, bronze, and asphalt materials used by the arch bridge builder.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createTowerPerforatedMaps } from '../../world/materials/landmarkTextures.ts';

// ---------- TYPES

export interface PonteDaArrabidaPalette {
  warmLimestone: THREE.MeshStandardMaterial;
  whitePlaster: THREE.MeshStandardMaterial;
  whiteConcrete: THREE.MeshStandardMaterial;
  towerPerforatedConcrete: THREE.MeshStandardMaterial;
  bridgeSteelBlue: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
}

// ---------- PUBLIC API / EXPORTS

export function createPonteDaArrabidaPalette(m: CityMaterials): PonteDaArrabidaPalette {
  const towerPerfMaps = createTowerPerforatedMaps();

  return {
    warmLimestone: m.warmLimestone,
    whitePlaster: m.whitePlaster,
    whiteConcrete: m.whiteConcrete,
    towerPerforatedConcrete: new THREE.MeshStandardMaterial({
      color: '#e3dfd7',
      map: towerPerfMaps.map,
      bumpMap: towerPerfMaps.bumpMap,
      bumpScale: 0.45,
      roughness: 0.75,
      metalness: 0.04
    }),
    bridgeSteelBlue: m.bridgeSteelBlue,
    bronze: m.bronze,
    asphalt: m.asphalt
  };
}
