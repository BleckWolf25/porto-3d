/**
 * @file palacioDaBolsaTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Palácio da Bolsa.
 *
 * @description
 * Clones shared granite, plaster, roof tile, iron, bronze, glazing, and clock dial materials and tints
them to match the palace stonework.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface PalacioDaBolsaPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  domeGlass: THREE.MeshPhysicalMaterial;
  domeZinc: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  bronze: THREE.Material;
  ironWork: THREE.Material;
  clockDial: THREE.Material;
}

// ---------- PUBLIC API / EXPORTS

export function createPalacioDaBolsaPalette(m: CityMaterials): PalacioDaBolsaPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#c9c1b4');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#ded7c9');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#968e82');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f1ece3');
  plasterWall.roughness = 0.82;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#be5738');
  roofClay.roughness = 0.8;

  const domeGlass = m.stadiumTranslucent.clone();
  domeGlass.color.set('#a7c1d1');
  domeGlass.roughness = 0.2;
  domeGlass.metalness = 0.16;
  domeGlass.opacity = 0.72;
  domeGlass.side = THREE.DoubleSide;

  const domeZinc = m.saoBentoZinc.clone();
  domeZinc.color.set('#9baaa5');
  domeZinc.roughness = 0.48;
  domeZinc.metalness = 0.3;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2d38');
  windowGlass.roughness = 0.24;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#171615',
    roughness: 0.94,
    metalness: 0.04,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    roofClay,
    domeGlass,
    domeZinc,
    windowGlass,
    recessDark,
    bronze: m.bronze,
    ironWork: m.wroughtIron,
    clockDial: m.clockDial,
  };
}
