/**
 * @file igrejaDeSaoFranciscoTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Igreja de São Francisco.
 *
 * @description
 * Clones shared granite, plaster, terracotta, iron, and bronze materials into the landmark-scoped
palette and tints them to match the church facade.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface IgrejaDeSaoFranciscoPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  woodDoor: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bronze: THREE.Material;
}

// ---------- PUBLIC API / EXPORTS

export function createIgrejaDeSaoFranciscoPalette(m: CityMaterials): IgrejaDeSaoFranciscoPalette {
  const graniteBody = m.darkGranite.clone();
  graniteBody.color.set('#968f84');
  graniteBody.roughness = 0.88;

  const graniteTrim = m.clerigosGranite.clone();
  graniteTrim.color.set('#bab1a2');
  graniteTrim.roughness = 0.84;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#736c62');
  graniteDark.roughness = 0.9;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#ede8de');
  plasterWall.roughness = 0.84;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#b85538');
  roofClay.roughness = 0.82;

  const woodDoor = new THREE.MeshStandardMaterial({
    color: '#342318',
    roughness: 0.78,
    metalness: 0.08,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#222e39');
  windowGlass.roughness = 0.28;
  windowGlass.metalness = 0.34;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#191716',
    roughness: 0.94,
    metalness: 0.04,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    roofClay,
    woodDoor,
    windowGlass,
    recessDark,
    ironWork: m.wroughtIron,
    bronze: m.bronze,
  };
}
