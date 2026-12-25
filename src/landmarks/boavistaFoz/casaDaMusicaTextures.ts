/**
 * @file casaDaMusicaTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Casa da Música.
 *
 * @description
 * Creates the board-formed diagonal concrete and corrugated glass materials and exposes the shared
limestone, concrete, terrace grid, iron, glass, and interior glow materials used by the concert hall
builder.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import {
  createBoardConcreteDiagMaps,
  createCorrugatedGlassMaps
} from '../../world/materials/landmarkTextures.ts';

// ---------- TYPES

export interface CasaDaMusicaPalette {
  warmLimestone: THREE.MeshStandardMaterial;
  whiteConcrete: THREE.MeshStandardMaterial;
  boardConcreteDiag: THREE.MeshStandardMaterial;
  terraceStoneGrid: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  corrugatedGlass: THREE.MeshPhysicalMaterial;
  warmInteriorGlow: THREE.MeshStandardMaterial;
}

// ---------- PUBLIC API / EXPORTS

export function createCasaDaMusicaPalette(m: CityMaterials): CasaDaMusicaPalette {
  const diagConcMaps = createBoardConcreteDiagMaps();
  const corrugatedMaps = createCorrugatedGlassMaps();

  return {
    warmLimestone: m.warmLimestone,
    whiteConcrete: m.whiteConcrete,
    boardConcreteDiag: new THREE.MeshStandardMaterial({
      color: '#ebe7df',
      map: diagConcMaps.map,
      bumpMap: diagConcMaps.bumpMap,
      bumpScale: 0.42,
      roughness: 0.72,
      metalness: 0.05
    }),
    terraceStoneGrid: m.terraceStoneGrid,
    wroughtIron: m.wroughtIron,
    glass: m.glass,
    corrugatedGlass: new THREE.MeshPhysicalMaterial({
      map: corrugatedMaps.map,
      bumpMap: corrugatedMaps.bumpMap,
      bumpScale: 0.75,
      roughnessMap: corrugatedMaps.roughnessMap,
      roughness: 0.14,
      metalness: 0.22,
      transparent: true,
      opacity: 0.9
    }),
    warmInteriorGlow: m.warmInteriorGlow
  };
}
