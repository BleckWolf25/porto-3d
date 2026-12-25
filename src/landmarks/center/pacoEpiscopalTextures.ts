/**
 * @file pacoEpiscopalTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Material palette for Paço Episcopal do Porto.
 *
 * @description
 * Clones shared granite, plaster, terracotta, and wrought iron materials into the landmark-scoped
palette and tints them to match the palace facade.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface PacoEpiscopalPalette {
  plasterWall: THREE.MeshStandardMaterial;
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
}

// ---------- PUBLIC API / EXPORTS

export function createPacoEpiscopalPalette(m: CityMaterials): PacoEpiscopalPalette {
  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f2ede4');
  plasterWall.roughness = 0.84;

  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#cec6b8');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#ded6c7');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#9c9387');
  graniteDark.roughness = 0.88;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#b8583d');
  roofClay.roughness = 0.8;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#2a3e4d');
  windowGlass.roughness = 0.25;
  windowGlass.metalness = 0.32;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#1e1b18',
    roughness: 0.92,
    metalness: 0.05,
  });

  return {
    plasterWall,
    graniteBody,
    graniteTrim,
    graniteDark,
    roofClay,
    windowGlass,
    recessDark,
    ironWork: m.wroughtIron,
  };
}
