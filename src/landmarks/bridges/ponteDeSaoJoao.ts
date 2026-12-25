/**
 * @file ponteDeSaoJoao.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Ponte de São João over the Douro.
 *
 * @description
 * Builds Ponte de São João anchored to its WGS84 span.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createPonteDeSaoJoaoPalette } from './ponteDeSaoJoaoTextures.ts';
import { StrutBatch } from '../helpers.ts';
import { createSpanFrame, addMasonryBox, buildTaperedWallGeometry, buildVariableBoxGirderGeometry, buildSculptedPierShaftGeometry } from './bridgeHelpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildPonteDeSaoJoao(m: CityMaterials): THREE.Group {
  const pal = createPonteDeSaoJoaoPalette(m);

  const group = createSpanFrame([-8.5956, 41.1408], [-8.5948, 41.1370]);
  group.name = 'ponte-sao-joao';

  const concrete = pal.whiteConcrete;
  const concreteTrim = pal.warmLimestone.clone();
  concreteTrim.color.set('#cfcbc2');
  const ballastMat = pal.asphalt.clone();
  ballastMat.color.set('#585d63');
  const sleeperWood = pal.palmTrunk.clone();
  sleeperWood.color.set('#6b5a4b');
  const railSteel = pal.bridgeSteelBlue.clone();
  railSteel.color.set('#bac4ce');
  railSteel.metalness = 0.86;
  railSteel.roughness = 0.28;
  const poleSteel = pal.bridgeSteelBlue.clone();
  poleSteel.color.set('#aeb7c0');

  const struts = new StrutBatch();
  const zNorthEnd = -310.0;
  const zSouthEnd = 330.0;
  const totalLen = zSouthEnd - zNorthEnd;
  const midZ = (zNorthEnd + zSouthEnd) * 0.5;
  const deckTopY = 68.2;

  const depthAtZ = (z: number): number => {
    const az = Math.abs(z);
    if (az <= 125) {
      const u = az / 125;
      return 6.8 + 7.2 * Math.pow(u, 2.2);
    }
    if (az <= 250) {
      const v = (az - 125) / 125;
      return 4.2 + 9.8 * Math.pow(1 - v, 2.2);
    }
    return 4.2;
  };

  const girderGeom = buildVariableBoxGirderGeometry(zNorthEnd, zSouthEnd, 72, deckTopY, depthAtZ);
  const girderMesh = new THREE.Mesh(girderGeom, concrete);
  girderMesh.castShadow = true;
  girderMesh.receiveShadow = true;
  group.add(girderMesh);

  for (const xTrack of [-2.05, 2.05]) {
    addMasonryBox(group, 3.0, 0.16, totalLen, xTrack, deckTopY + 0.08, midZ, ballastMat);
    for (const rOff of [-0.83, 0.83]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, totalLen), railSteel);
      rail.position.set(xTrack + rOff, deckTopY + 0.24, midZ);
      group.add(rail);
    }
  }
  addMasonryBox(group, 1.0, 0.2, totalLen, 0, deckTopY + 0.1, midZ, concreteTrim);

  const sleeperMats: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  for (let z = zNorthEnd + 1; z <= zSouthEnd - 1; z += 1.2) {
    for (const xTrack of [-2.05, 2.05]) {
      dummy.position.set(xTrack, deckTopY + 0.13, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(2.45, 0.12, 0.24);
      dummy.updateMatrix();
      sleeperMats.push(dummy.matrix.clone());
    }
  }
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sleeperWood, sleeperMats.length);
  sleeperMats.forEach((m4, idx) => sleepers.setMatrixAt(idx, m4));
  sleepers.instanceMatrix.needsUpdate = true;
  sleepers.receiveShadow = true;
  group.add(sleepers);

  for (const xSide of [-1, 1]) {
    const rx = xSide * 5.9;
    struts.addCoords(rx, deckTopY + 1.25, zNorthEnd, rx, deckTopY + 1.25, zSouthEnd, 0.055);
    struts.addCoords(rx, deckTopY + 0.7, zNorthEnd, rx, deckTopY + 0.7, zSouthEnd, 0.04);
    for (let z = zNorthEnd; z <= zSouthEnd; z += 6.0) {
      struts.addCoords(rx, deckTopY + 0.05, z, rx, deckTopY + 1.25, z, 0.04);
    }
  }
  for (let z = zNorthEnd + 16; z <= zSouthEnd - 16; z += 34) {
    for (const xSide of [-1, 1]) {
      const mx = xSide * 5.75;
      struts.addCoords(mx, deckTopY + 0.05, z, mx, deckTopY + 6.9, z, 0.085);
      struts.addCoords(mx, deckTopY + 6.5, z, xSide * 1.9, deckTopY + 6.5, z, 0.055);
      struts.addCoords(mx, deckTopY + 5.2, z, xSide * 2.1, deckTopY + 6.5, z, 0.045);
    }
  }
  for (const wx of [-2.05, 2.05]) {
    struts.addCoords(wx, deckTopY + 5.9, zNorthEnd, wx, deckTopY + 5.9, zSouthEnd, 0.032);
    struts.addCoords(wx, deckTopY + 6.45, zNorthEnd, wx, deckTopY + 6.45, zSouthEnd, 0.028);
  }

  for (const zPier of [-125, 125]) {
    const caisson = new THREE.Mesh(
      buildSculptedPierShaftGeometry(-3.0, 2.8, 4, 24, () => 5.3, () => 3.7),
      concreteTrim
    );
    caisson.position.set(0, 0, zPier);
    caisson.castShadow = true;
    caisson.receiveShadow = true;
    group.add(caisson);

    for (const xShaft of [-2.25, 2.25]) {
      const shaftGeom = buildSculptedPierShaftGeometry(
        2.6,
        55.8,
        14,
        18,
        (t) => 1.38 - 0.16 * t + (t > 0.82 ? 0.35 * Math.pow((t - 0.82) / 0.18, 2) : 0),
        (t) => 2.95 - 1.0 * t + (t > 0.82 ? 1.85 * Math.pow((t - 0.82) / 0.18, 2) : 0)
      );
      const shaft = new THREE.Mesh(shaftGeom, concrete);
      shaft.position.set(xShaft, 0, zPier);
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      group.add(shaft);
    }

    addMasonryBox(group, 7.6, 5.2, 6.2, 0, 53.6, zPier, concrete);
  }

  for (const zViad of [-250, 250, 295]) {
    const soffitY = deckTopY - depthAtZ(zViad) + 0.5;
    for (const xLeg of [-2.15, 2.15]) {
      const legGeom = buildTaperedWallGeometry(1.75, 1.45, soffitY, 3.3, 2.4);
      const leg = new THREE.Mesh(legGeom, concrete);
      leg.position.set(xLeg, 0, zViad);
      leg.castShadow = true;
      leg.receiveShadow = true;
      group.add(leg);
    }
    addMasonryBox(group, 7.2, 2.5, 4.4, 0, 1.0, zViad, concreteTrim);
  }

  addMasonryBox(group, 12.6, 44.0, 14.0, 0, deckTopY - 22.0, zNorthEnd + 2.0, concreteTrim);
  addMasonryBox(group, 12.6, 44.0, 14.0, 0, deckTopY - 22.0, zSouthEnd - 2.0, concreteTrim);

  group.add(struts.build(poleSteel));
  return group;
}
