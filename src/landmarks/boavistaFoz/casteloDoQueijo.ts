/**
 * @file casteloDoQueijo.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Castelo do Queijo.
 *
 * @description
 * Builds Castelo do Queijo as a named group.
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

export function buildCasteloQueijo(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const queijo = placeAtTerrain(-8.68990, 41.16840, terrain, 0.3);
  queijo.name = 'castelo-do-queijo';

  const bodyQ = new THREE.Mesh(new THREE.CylinderGeometry(28, 31, 11, 8), m.granite);
  bodyQ.position.set(0, 4.5, 0);
  bodyQ.castShadow = true;
  bodyQ.receiveShadow = true;
  queijo.add(bodyQ);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bastion = new THREE.Mesh(new THREE.BoxGeometry(10, 11.5, 10), m.darkGranite);
    bastion.position.set(Math.cos(a) * 26, 4.8, Math.sin(a) * 26);
    bastion.rotation.y = a;
    bastion.castShadow = true;
    bastion.receiveShadow = true;
    queijo.add(bastion);
  }

  const keepQ = new THREE.Mesh(new THREE.BoxGeometry(18, 7, 18), m.warmLimestone);
  keepQ.position.set(0, 12, 0);
  keepQ.castShadow = true;
  keepQ.receiveShadow = true;
  queijo.add(keepQ);

  return queijo;
}
