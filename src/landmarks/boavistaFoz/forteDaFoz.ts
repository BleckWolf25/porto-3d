/**
 * @file forteDaFoz.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Forte da Foz.
 *
 * @description
 * Builds Forte da Foz as a named group.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { lonLatToXZ } from '../../geo/projection.ts';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { placeAtTerrain } from '../helpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildForteFoz(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const foz = placeAtTerrain(-8.67490, 41.14830, terrain, -0.2);
  foz.name = 'forte-da-foz';

  const bodyF = new THREE.Mesh(new THREE.BoxGeometry(48, 10, 42), m.granite);
  bodyF.position.set(0, 4.5, 0);
  bodyF.castShadow = true;
  bodyF.receiveShadow = true;
  foz.add(bodyF);

  for (let i = 0; i < 18; i++) {
    const lon = -8.6655 - i * 0.00042;
    const lat = 41.1476 + Math.sin(i * 0.2) * 0.0001;
    const xz = lonLatToXZ(lon, lat);
    const y = terrain.sampleElevation(xz.x, xz.z);
    if (y < 0.8) continue;

    const lx = xz.x - foz.position.x;
    const lz = xz.z - foz.position.z;
    const cosR = Math.cos(-foz.rotation.y);
    const sinR = Math.sin(-foz.rotation.y);
    const localX = lx * cosR - lz * sinR;
    const localZ = lx * sinR + lz * cosR;
    const localY = y - foz.position.y;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 7.5, 7), m.palmTrunk);
    trunk.position.set(localX, localY + 3.75, localZ);
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(2.8, 8, 6), m.palmLeaf);
    crown.scale.set(1.2, 0.65, 1.2);
    crown.position.set(localX, localY + 7.8, localZ);
    crown.castShadow = true;
    foz.add(trunk, crown);
  }

  return foz;
}
