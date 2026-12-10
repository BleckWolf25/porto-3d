/**
 * @file pavilhaoRosaMota.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Pavilhão Rosa Mota.
 *
 * @description
 * Builds Pavilhão Rosa Mota as a named group.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { placeAtTerrain } from '../helpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildRosaMota(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.62590, 41.14790, terrain, 0);
  g.name = 'pavilhao-rosa-mota';

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(38, 39, 10.5, 32), m.warmLimestone);
  drum.position.set(0, 5.2, 0);
  drum.castShadow = true;
  drum.receiveShadow = true;
  g.add(drum);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.8, 1.4), m.granite);
    pil.position.set(Math.cos(a) * 38.6, 5.3, Math.sin(a) * 38.6);
    pil.rotation.y = -a;
    g.add(pil);
  }

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(38, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.34),
    m.whiteConcrete
  );
  dome.position.set(0, -14, 0);
  dome.scale.set(1, 0.85, 1);
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  const oculus = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8.2, 2.2, 16), m.glass);
  oculus.position.set(0, 18.8, 0);
  g.add(oculus);

  return g;
}
