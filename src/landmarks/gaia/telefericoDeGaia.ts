/**
 * @file telefericoDeGaia.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Teleférico de Gaia.
 *
 * @description
 * Builds both station pavilions, pylons, dual cables and suspended gondolas.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { lonLatToXZ } from '../../geo/projection.ts';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';

// ---------- HELPER FUNCTIONS

function buildCableCarStationPavilion(
  x: number,
  y: number,
  z: number,
  rotY: number,
  m: CityMaterials
): THREE.Group {
  const station = new THREE.Group();
  station.position.set(x, y, z);
  station.rotation.y = rotY;

  // Stepped granite foundation plinth extending safely below slope
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(17.2, 4.2, 13.0), m.granite);
  plinth.position.set(0, 0.4, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  station.add(plinth);

  // Warm limestone ground concourse body
  const concourse = new THREE.Mesh(new THREE.BoxGeometry(15.2, 3.8, 11.2), m.warmLimestone);
  concourse.position.set(0, 4.2, 0);
  concourse.castShadow = true;
  concourse.receiveShadow = true;
  station.add(concourse);

  // Glazed upper boarding hall with corner steel columns
  const glazedHall = new THREE.Mesh(new THREE.BoxGeometry(14.4, 3.4, 10.4), m.glass);
  glazedHall.position.set(0, 7.6, 0);
  glazedHall.receiveShadow = true;
  station.add(glazedHall);

  for (const sx of [-7.1, 7.1]) {
    for (const sz of [-5.1, 5.1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.0, 0.45), m.wroughtIron);
      col.position.set(sx, 7.6, sz);
      col.castShadow = true;
      station.add(col);
    }
  }

  // Architectural overhanging zinc canopy roof (never pitch-black unlit box)
  const roofCanopy = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.75, 14.0), m.saoBentoZinc);
  roofCanopy.position.set(0, 9.75, 0);
  roofCanopy.castShadow = true;
  roofCanopy.receiveShadow = true;
  station.add(roofCanopy);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(18.3, 0.35, 14.3), m.warmLimestone);
  roofTrim.position.set(0, 9.3, 0);
  station.add(roofTrim);

  return station;
}

// ---------- PUBLIC API / EXPORTS

export function buildTelefericoGaia(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'teleferico-de-gaia';

  const lowXZ = lonLatToXZ(-8.61300, 41.13825);
  const highXZ = lonLatToXZ(-8.60855, 41.13755);
  const lowY = terrain.sampleElevation(lowXZ.x, lowXZ.z);
  const highY = terrain.sampleElevation(highXZ.x, highXZ.z);

  const lineYaw = -Math.atan2(highXZ.z - lowXZ.z, highXZ.x - lowXZ.x);
  g.add(
    buildCableCarStationPavilion(lowXZ.x, lowY, lowXZ.z, lineYaw, m),
    buildCableCarStationPavilion(highXZ.x, highY, highXZ.z, lineYaw, m)
  );

  const mid1 = new THREE.Vector3().lerpVectors(
    new THREE.Vector3(lowXZ.x, lowY + 9, lowXZ.z),
    new THREE.Vector3(highXZ.x, highY + 9, highXZ.z),
    0.38
  );
  const mid2 = new THREE.Vector3().lerpVectors(
    new THREE.Vector3(lowXZ.x, lowY + 9, lowXZ.z),
    new THREE.Vector3(highXZ.x, highY + 9, highXZ.z),
    0.72
  );

  for (const p of [mid1, mid2]) {
    const groundY = terrain.sampleElevation(p.x, p.z);
    const pylonH = Math.max(12, p.y - groundY + 3);
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, pylonH, 8), m.wroughtIron);
    pylon.position.set(p.x, groundY + pylonH * 0.5, p.z);
    pylon.castShadow = true;
    g.add(pylon);
  }

  for (const offset of [-1.4, 1.4]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lowXZ.x, lowY + 6.5, lowXZ.z + offset),
      new THREE.Vector3(mid1.x, mid1.y + 1.5, mid1.z + offset),
      new THREE.Vector3(mid2.x, mid2.y + 1.5, mid2.z + offset),
      new THREE.Vector3(highXZ.x, highY + 6.5, highXZ.z + offset),
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.14, 4, false), m.wroughtIron);
    g.add(cable);

    for (const u of [0.22, 0.55, 0.85]) {
      const pt = curve.getPoint(u);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 5), m.wroughtIron);
      arm.position.set(pt.x, pt.y - 0.9, pt.z);
      const pod = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 10), m.glass);
      pod.scale.set(1.05, 1.15, 0.92);
      pod.position.set(pt.x, pt.y - 2.4, pt.z);
      pod.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.5, 10), m.wroughtIron);
      cap.position.set(pt.x, pt.y - 1.25, pt.z);
      g.add(arm, pod, cap);
    }
  }

  return g;
}
