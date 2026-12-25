/**
 * @file camaraMunicipalDoPortoTextures.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Câmara Municipal do Porto and Aliados.
 *
 * @description
 * Clones shared granite, plaster, slate roof, iron, bronze, clock dial, paving, palm, and river water
materials and tints them to match the city hall and square.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface CamaraMunicipalDoPortoPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  slateMansard: THREE.MeshStandardMaterial;
  copperDome: THREE.MeshStandardMaterial;
  copperRib: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  bronze: THREE.Material;
  ironWork: THREE.Material;
  clockDial: THREE.Material;
  paving: THREE.Material;
  poolWater: THREE.MeshStandardMaterial;
  weirStone: THREE.MeshStandardMaterial;
  trunk: THREE.Material;
  leaf: THREE.Material;
}

// ---------- PUBLIC API / EXPORTS

export function createCamaraMunicipalDoPortoPalette(m: CityMaterials): CamaraMunicipalDoPortoPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#ccc4b6');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#dfd8ca');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#968e82');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#eae4d9');
  plasterWall.roughness = 0.84;

  const slateMansard = m.slateRoof.clone();
  slateMansard.color.set('#55606b');
  slateMansard.roughness = 0.64;
  slateMansard.side = THREE.DoubleSide;

  const copperDome = new THREE.MeshStandardMaterial({
    color: '#73ab9a',
    roughness: 0.44,
    metalness: 0.28,
  });

  const copperRib = new THREE.MeshStandardMaterial({
    color: '#5a8c7d',
    roughness: 0.48,
    metalness: 0.34,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2c37');
  windowGlass.roughness = 0.24;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#171615',
    roughness: 0.94,
    metalness: 0.04,
  });

  const poolWater = m.riverWater.clone();
  poolWater.color.set('#265e68');
  poolWater.roughness = 0.26;
  poolWater.metalness = 0.08;
  poolWater.envMapIntensity = 0.38;

  const weirStone = m.darkGranite.clone();
  weirStone.color.set('#4c4a46');
  weirStone.roughness = 0.62;
  weirStone.metalness = 0.12;

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    slateMansard,
    copperDome,
    copperRib,
    windowGlass,
    recessDark,
    bronze: m.bronze,
    ironWork: m.wroughtIron,
    clockDial: m.clockDial,
    paving: m.calcada,
    poolWater,
    weirStone,
    trunk: m.palmTrunk,
    leaf: m.palmLeaf,
  };
}
