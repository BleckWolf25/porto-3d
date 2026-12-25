/**
 * @file seCatedralTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for the Porto Cathedral (Sé).
 *
 * @description
 * Clones shared granite, plaster, terrace grid, roof tile, iron, bronze, and clock dial materials
and tints them to match the cathedral stonework.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface SeCatedralPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  naveRoof: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  plazaPaving: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bronze: THREE.Material;
  clockDial: THREE.Material;
}

// ---------- PUBLIC API / EXPORTS

export function createSeCatedralPalette(m: CityMaterials): SeCatedralPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#ccc5ba');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#e1dbd0');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#978f85');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f1ece3');
  plasterWall.roughness = 0.84;

  const naveRoof = m.terracotta.clone();
  naveRoof.color.set('#967a58');
  naveRoof.roughness = 0.88;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#b4553a');
  roofClay.roughness = 0.82;

  const plazaPaving = m.terraceStoneGrid.clone();
  plazaPaving.color.set('#c7c0b4');
  plazaPaving.roughness = 0.86;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#222e39');
  windowGlass.roughness = 0.28;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#1e1c1a',
    roughness: 0.92,
    metalness: 0.05,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    naveRoof,
    roofClay,
    plazaPaving,
    windowGlass,
    recessDark,
    ironWork: m.wroughtIron,
    bronze: m.bronze,
    clockDial: m.clockDial,
  };
}
