/**
 * @file estacaoSaoBentoTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Estação de São Bento.
 *
 * @description
 * Clones shared granite, plaster, roof, iron, steel, glazing, clock, paving, asphalt, and palm
materials and tints them to match the station stonework and zinc roof.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface EstacaoSaoBentoPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  mansardZinc: THREE.MeshStandardMaterial;
  shedZinc: THREE.MeshStandardMaterial;
  shedGlass: THREE.MeshPhysicalMaterial;
  greenDoor: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ballast: THREE.MeshStandardMaterial;
  sleeperWood: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  bufferRed: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  clockDial: THREE.Material;
  paving: THREE.Material;
}

// ---------- PUBLIC API / EXPORTS

export function createEstacaoSaoBentoPalette(m: CityMaterials): EstacaoSaoBentoPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#c7beb0');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#dcd4c6');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#968e82');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f1ece3');
  plasterWall.roughness = 0.84;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#bf5636');
  roofClay.roughness = 0.78;

  const mansardZinc = m.saoBentoZinc.clone();
  mansardZinc.color.set('#acb5ba');
  mansardZinc.roughness = 0.48;
  mansardZinc.metalness = 0.28;

  const shedZinc = m.saoBentoZinc.clone();
  shedZinc.color.set('#646b70');
  shedZinc.roughness = 0.56;
  shedZinc.metalness = 0.34;
  shedZinc.side = THREE.DoubleSide;

  const shedGlass = m.stadiumTranslucent.clone();
  shedGlass.color.set('#a8bac6');
  shedGlass.roughness = 0.24;
  shedGlass.metalness = 0.14;
  shedGlass.opacity = 0.66;
  shedGlass.side = THREE.DoubleSide;

  const greenDoor = new THREE.MeshStandardMaterial({
    color: '#1d3a2d',
    roughness: 0.52,
    metalness: 0.15,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2f3b');
  windowGlass.roughness = 0.24;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#151414',
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const ballast = m.asphalt.clone();
  ballast.color.set('#55575b');
  ballast.roughness = 0.96;

  const sleeperWood = m.palmTrunk.clone();
  sleeperWood.color.set('#5e4d3f');
  sleeperWood.roughness = 0.92;

  const railSteel = m.bridgeSteelBlue.clone();
  railSteel.color.set('#b4bec8');
  railSteel.metalness = 0.86;
  railSteel.roughness = 0.28;

  const bufferRed = new THREE.MeshStandardMaterial({
    color: '#9c2f24',
    roughness: 0.58,
    metalness: 0.28,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    roofClay,
    mansardZinc,
    shedZinc,
    shedGlass,
    greenDoor,
    windowGlass,
    recessDark,
    ballast,
    sleeperWood,
    railSteel,
    bufferRed,
    ironWork: m.wroughtIron,
    clockDial: m.clockDial,
    paving: m.calcada,
  };
}
