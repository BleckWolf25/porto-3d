/**
 * @file rotundaDaBoavista.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Rotunda da Boavista.
 *
 * @description
 * Builds Rotunda da Boavista as a named group.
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

export function buildRotundaBoavista(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.62910, 41.15795, terrain, 0);
  g.name = 'rotunda-da-boavista';

  // Keep inner park top (y = 0.24) strictly below the surrounding ring road (y = 0.46)
  const park = new THREE.Mesh(new THREE.CylinderGeometry(70.5, 70.5, 0.48, 44), m.parkTurfFlat);
  park.position.set(0, 0.0, 0);
  park.receiveShadow = true;
  g.add(park);

  const centerPlaza = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 0.56, 32), m.calcada);
  centerPlaza.position.set(0, 0.06, 0);
  centerPlaza.receiveShadow = true;
  g.add(centerPlaza);

  const innerCurb = new THREE.Mesh(new THREE.RingGeometry(70.3, 71.5, 48), m.warmLimestone);
  innerCurb.rotation.x = -Math.PI / 2;
  innerCurb.position.set(0, 0.47, 0);
  innerCurb.receiveShadow = true;
  g.add(innerCurb);

  const ringRoad = new THREE.Mesh(new THREE.RingGeometry(71.5, 86.0, 48), m.asphalt);
  ringRoad.rotation.x = -Math.PI / 2;
  ringRoad.position.set(0, 0.45, 0);
  ringRoad.receiveShadow = true;
  g.add(ringRoad);

  const outerCurb = new THREE.Mesh(new THREE.RingGeometry(86.0, 87.2, 48), m.warmLimestone);
  outerCurb.rotation.x = -Math.PI / 2;
  outerCurb.position.set(0, 0.46, 0);
  outerCurb.receiveShadow = true;
  g.add(outerCurb);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 11.4, 7.5, 12), m.granite);
  plinth.position.set(0, 4.0, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.9, 34, 16), m.warmLimestone);
  col.position.set(0, 24.5, 0);
  col.castShadow = true;
  g.add(col);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.4, 5.8), m.warmLimestone);
  cap.position.set(0, 42, 0);
  g.add(cap);

  const lionEagle = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 0), m.bronze);
  lionEagle.position.set(0, 45.2, 0);
  lionEagle.castShadow = true;
  g.add(lionEagle);

  return g;
}
