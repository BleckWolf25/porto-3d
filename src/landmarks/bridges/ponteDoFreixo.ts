/**
 * @file ponteDoFreixo.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Ponte do Freixo over the Douro.
 *
 * @description
 * Builds Ponte do Freixo anchored to its WGS84 span.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createPonteDoFreixoPalette } from './ponteDoFreixoTextures.ts';
import { StrutBatch } from '../helpers.ts';
import { createSpanFrame, addMasonryBox, buildVariableBoxGirderGeometry, buildCamberedStripGeometry, buildSculptedPierShaftGeometry } from './bridgeHelpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildPonteDoFreixo(m: CityMaterials): THREE.Group {
  const pal = createPonteDoFreixoPalette(m);

  const group = createSpanFrame([-8.5812, 41.1434], [-8.5805, 41.1400]);
  group.name = 'ponte-freixo';

  const concrete = pal.whiteConcrete;
  const concreteTrim = pal.warmLimestone.clone();
  concreteTrim.color.set('#cfcbc2');
  const roadSurface = pal.asphalt.clone();
  roadSurface.color.set('#68645e');
  const stripeMat = pal.whitePlaster;
  const poleSteel = pal.bridgeSteelBlue.clone();
  poleSteel.color.set('#b0b8c1');

  const struts = new StrutBatch();
  const zNorthEnd = -235.0;
  const zSouthEnd = 305.0;
  const segs = 64;

  // Gentle vertical camber peaking near the center of the 150 m Douro navigation span
  const deckTopYAtZ = (z: number): number => 35.8 - 2.5 * Math.pow(z / 280, 2);

  // Sweeping variable-depth trapezoidal box girders (3.2 m mid-span -> 7.0 m at z = ±75 m)
  const depthAtZ = (z: number): number => {
    const az = Math.abs(z);
    if (az <= 75) {
      return 3.2 + 3.8 * Math.pow(az / 75, 2.1);
    }
    if (az <= 130) {
      return 3.2 + 3.8 * Math.pow((130 - az) / 55, 2.0);
    }
    if (az <= 185) {
      return 3.2 + 1.2 * Math.pow((az - 130) / 55, 2.0);
    }
    return 3.2 + 1.2 * Math.pow(Math.max(0, 1 - (az - 185) / 55), 2.0);
  };

  const dashMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  // 1. Twin Parallel Highway Decks (16.2 m wide each, separated by a narrow 1.0 m center gap)
  for (const xOffset of [-8.6, 8.6]) {
    const girderGeom = buildVariableBoxGirderGeometry(
      zNorthEnd,
      zSouthEnd,
      segs,
      deckTopYAtZ,
      depthAtZ,
      8.1,
      5.2,
      3.8,
      xOffset
    );
    const girder = new THREE.Mesh(girderGeom, concrete);
    girder.castShadow = true;
    girder.receiveShadow = true;
    group.add(girder);

    // 4-lane asphalt carriageway
    const roadMesh = new THREE.Mesh(
      buildCamberedStripGeometry(xOffset, 14.0, 0.0, 0.16, zNorthEnd, zSouthEnd, segs, deckTopYAtZ),
      roadSurface
    );
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    // Outer raised curb & inner New Jersey barrier bordering the 1.0 m median gap
    const sideSign = Math.sign(xOffset);
    const outerCurb = new THREE.Mesh(
      buildCamberedStripGeometry(
        xOffset + sideSign * 7.5,
        1.1,
        0.0,
        0.48,
        zNorthEnd,
        zSouthEnd,
        segs,
        deckTopYAtZ
      ),
      concreteTrim
    );
    outerCurb.receiveShadow = true;
    group.add(outerCurb);

    const innerBarrier = new THREE.Mesh(
      buildCamberedStripGeometry(
        xOffset - sideSign * 7.65,
        0.72,
        0.0,
        0.78,
        zNorthEnd,
        zSouthEnd,
        segs,
        deckTopYAtZ
      ),
      concreteTrim
    );
    innerBarrier.castShadow = true;
    innerBarrier.receiveShadow = true;
    group.add(innerBarrier);

    // Solid outer & inner lane edge lines
    for (const edgeOff of [-6.7, 6.7]) {
      const edgeLine = new THREE.Mesh(
        buildCamberedStripGeometry(
          xOffset + edgeOff,
          0.16,
          0.15,
          0.19,
          zNorthEnd,
          zSouthEnd,
          segs,
          deckTopYAtZ
        ),
        stripeMat
      );
      group.add(edgeLine);
    }

    // Dashed white lane dividers for 4 traffic lanes per deck
    for (const laneOff of [-3.35, 0, 3.35]) {
      for (let z = zNorthEnd + 5; z <= zSouthEnd - 5; z += 11) {
        const yC = deckTopYAtZ(z);
        const slope = Math.atan2(deckTopYAtZ(z + 1) - deckTopYAtZ(z - 1), 2);
        dummy.position.set(xOffset + laneOff, yC + 0.18, z);
        dummy.rotation.set(-slope, 0, 0);
        dummy.scale.set(0.14, 0.04, 4.0);
        dummy.updateMatrix();
        dashMatrices.push(dummy.matrix.clone());
      }
    }

    // Open outer steel guardrails & highway light poles
    const railX = xOffset + sideSign * 7.95;
    const poleX = xOffset + sideSign * 7.75;
    for (let i = 0; i < segs; i++) {
      const z0 = zNorthEnd + ((zSouthEnd - zNorthEnd) * i) / segs;
      const z1 = zNorthEnd + ((zSouthEnd - zNorthEnd) * (i + 1)) / segs;
      const y0 = deckTopYAtZ(z0);
      const y1 = deckTopYAtZ(z1);
      struts.addCoords(railX, y0 + 1.55, z0, railX, y1 + 1.55, z1, 0.055);
      struts.addCoords(railX, y0 + 1.05, z0, railX, y1 + 1.05, z1, 0.04);
      struts.addCoords(railX, y0 + 0.45, z0, railX, y0 + 1.55, z0, 0.04);
    }
    for (let z = zNorthEnd + 16; z <= zSouthEnd - 16; z += 32) {
      const yBase = deckTopYAtZ(z);
      struts.addCoords(poleX, yBase + 0.45, z, poleX, yBase + 9.4, z, 0.08);
      struts.addCoords(poleX, yBase + 9.4, z, poleX - sideSign * 2.3, yBase + 9.9, z, 0.055);
    }
  }

  const dashInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stripeMat, dashMatrices.length);
  dashMatrices.forEach((m4, idx) => dashInst.setMatrixAt(idx, m4));
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.receiveShadow = true;
  group.add(dashInst);

  // 2. Twin Cylindrical Concrete Columns on Rounded Stadium Pile-Caps Under Each Deck
  for (const zPier of [-185, -75, 75, 185, 248]) {
    const soffitY = deckTopYAtZ(zPier) - depthAtZ(zPier) + 0.55;
    for (const xOffset of [-8.6, 8.6]) {
      const pileCap = new THREE.Mesh(
        buildSculptedPierShaftGeometry(-3.0, 1.85, 4, 24, () => 2.75, () => 6.4),
        concreteTrim
      );
      pileCap.position.set(xOffset, 0, zPier);
      pileCap.castShadow = true;
      pileCap.receiveShadow = true;
      group.add(pileCap);

      for (const dzCol of [-3.25, 3.25]) {
        const colH = Math.max(4, soffitY - 1.5);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.5, colH, 24), concrete);
        col.position.set(xOffset, 1.5 + colH * 0.5, zPier + dzCol);
        col.castShadow = true;
        col.receiveShadow = true;
        group.add(col);
      }
    }
  }

  // 3. Porto & Gaia Concrete End Abutments Anchored Into Both Riverbanks
  addMasonryBox(group, 34.0, 31.0, 12.0, 0, deckTopYAtZ(zNorthEnd) - 15.8, zNorthEnd + 2.0, concreteTrim);
  addMasonryBox(group, 34.0, 31.0, 12.0, 0, deckTopYAtZ(zSouthEnd) - 15.8, zSouthEnd - 2.0, concreteTrim);

  group.add(struts.build(poleSteel));
  return group;
}
