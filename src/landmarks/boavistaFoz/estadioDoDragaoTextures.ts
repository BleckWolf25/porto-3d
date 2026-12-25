/**
 * @file estadioDoDragaoTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Estádio do Dragão.
 *
 * @description
 * Creates the pitch turf, flat park turf, and Porto blue seat materials and exposes the shared plaster,
concrete, glass, interior glow, and translucent stadium materials used by the stadium builder.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createFootballPitchTexture } from '../../world/materials/landmarkTextures.ts';

// ---------- TYPES

export interface EstadioDoDragaoPalette {
  whitePlaster: THREE.MeshStandardMaterial;
  whiteConcrete: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  warmInteriorGlow: THREE.MeshStandardMaterial;
  stadiumTranslucent: THREE.MeshPhysicalMaterial;
  parkTurfFlat: THREE.MeshStandardMaterial;
  pitchGrass: THREE.MeshStandardMaterial;
  portoBlue: THREE.MeshStandardMaterial;
}

// ---------- PUBLIC API / EXPORTS

export function createEstadioDoDragaoPalette(m: CityMaterials): EstadioDoDragaoPalette {
  const pitchMap = createFootballPitchTexture();

  return {
    whitePlaster: m.whitePlaster,
    whiteConcrete: m.whiteConcrete,
    glass: m.glass,
    warmInteriorGlow: m.warmInteriorGlow,
    stadiumTranslucent: m.stadiumTranslucent,
    parkTurfFlat: new THREE.MeshStandardMaterial({
      color: '#486837',
      roughness: 0.94,
      metalness: 0.0
    }),
    pitchGrass: new THREE.MeshStandardMaterial({
      map: pitchMap,
      roughness: 0.88,
      metalness: 0.0
    }),
    portoBlue: new THREE.MeshStandardMaterial({
      color: '#16376b',
      roughness: 0.52,
      metalness: 0.12
    })
  };
}
