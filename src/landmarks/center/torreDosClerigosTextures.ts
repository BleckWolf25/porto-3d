/**
 * @file torreDosClerigosTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Torre dos Clérigos.
 *
 * @description
 * Clones shared granite, plaster, iron, bronze, and clock dial materials into the landmark-scoped
palette and tints them to match the tower stonework.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface TorreDosClerigosPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bellBronze: THREE.Material;
  bellYoke: THREE.MeshStandardMaterial;
  clockDial: THREE.Material;
}

// ---------- PUBLIC API / EXPORTS

export function createTorreDosClerigosPalette(m: CityMaterials): TorreDosClerigosPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#cfc6b8');
  graniteBody.roughness = 0.84;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#e3dcd0');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#9b9286');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f1ece3');
  plasterWall.roughness = 0.84;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#b45439');
  roofClay.roughness = 0.8;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#26323d');
  windowGlass.roughness = 0.28;
  windowGlass.metalness = 0.35;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#211e1c',
    roughness: 0.92,
    metalness: 0.05,
  });

  const bellYoke = new THREE.MeshStandardMaterial({
    color: '#2c6b78',
    roughness: 0.55,
    metalness: 0.35,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    roofClay,
    windowGlass,
    recessDark,
    ironWork: m.wroughtIron,
    bellBronze: m.bronze,
    bellYoke,
    clockDial: m.clockDial,
  };
}
