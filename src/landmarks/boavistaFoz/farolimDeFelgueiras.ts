/**
 * @file farolimDeFelgueiras.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Farolim de Felgueiras.
 *
 * @description
 * Builds Farolim de Felgueiras as a named group.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { lonLatToXZ } from '../../geo/projection.ts';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- PUBLIC API / EXPORTS

export function buildFarolimFelgueiras(m: CityMaterials): THREE.Group {
  const farolPos = lonLatToXZ(-8.67729, 41.14674);
  const farolim = new THREE.Group();
  farolim.name = 'farolim-de-felgueiras';
  farolim.position.set(farolPos.x, 4.8, farolPos.z);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.1, 12.5, 6), m.granite);
  tower.position.set(0, 6.2, 0);
  tower.castShadow = true;
  tower.receiveShadow = true;

  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.8, 0.8, 8), m.warmLimestone);
  balcony.position.set(0, 12.5, 0);
  balcony.castShadow = true;

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.5, 8), m.glass);
  lantern.position.set(0, 14.0, 0);

  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.8, 8), m.terracotta);
  dome.position.set(0, 16.0, 0);
  dome.castShadow = true;

  farolim.add(tower, balcony, lantern, dome);
  return farolim;
}
