/**
 * @file ponteDaArrabida.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Ponte da Arrábida over the Douro.
 *
 * @description
 * Builds Ponte da Arrábida anchored to its WGS84 span.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createPonteDaArrabidaPalette } from './ponteDaArrabidaTextures.ts';
import { StrutBatch } from '../helpers.ts';
import { createSpanFrame, addMasonryBox, buildCurvedArchRibGeometry } from './bridgeHelpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildPonteDaArrabida(m: CityMaterials): THREE.Group {
  const pal = createPonteDaArrabidaPalette(m);

  const group = createSpanFrame([-8.6398, 41.1496], [-8.6408, 41.1455]);
  group.name = 'ponte-arrabida';

  const concrete = pal.whiteConcrete;
  const concreteTrim = pal.warmLimestone.clone();
  concreteTrim.color.set('#d2cdc4');
  const roadSurface = pal.asphalt.clone();
  roadSurface.color.set('#6f6b64');
  const sidewalkMat = pal.warmLimestone.clone();
  sidewalkMat.color.set('#c7c2b9');
  const laneStripeMat = pal.whitePlaster;
  const poleSteel = pal.bridgeSteelBlue.clone();
  poleSteel.color.set('#aeb6be');

  const struts = new StrutBatch();
  const archSpan = 270;
  const halfArch = archSpan * 0.5;
  const zTower = 137.0;
  const deckY = 70.0;
  const deckW = 26.5;
  const totalDeckLen = 496;
  const halfDeck = totalDeckLen * 0.5;

  addMasonryBox(group, deckW, 1.3, totalDeckLen, 0, deckY - 0.55, 0, concrete);

  const colXs = [-10.2, -4.4, 4.4, 10.2];
  for (const gx of colXs) {
    addMasonryBox(group, 1.15, 2.1, totalDeckLen, gx, deckY - 1.9, 0, concrete);
  }

  const roadW = 21.4;
  addMasonryBox(group, roadW, 0.22, totalDeckLen, 0, deckY + 0.2, 0, roadSurface);
  addMasonryBox(group, 0.72, 0.68, totalDeckLen, 0, deckY + 0.64, 0, concreteTrim);

  for (const xSide of [-1, 1]) {
    addMasonryBox(group, 0.22, 0.04, totalDeckLen, xSide * 10.1, deckY + 0.33, 0, laneStripeMat);
  }

  const laneXs = [-6.8, -3.5, 3.5, 6.8];
  const dashGeoms: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  for (const lx of laneXs) {
    for (let z = -halfDeck + 4; z <= halfDeck - 4; z += 11) {
      dummy.position.set(lx, deckY + 0.33, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.16, 0.04, 4.2);
      dummy.updateMatrix();
      dashGeoms.push(dummy.matrix.clone());
    }
  }
  const dashInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), laneStripeMat, dashGeoms.length);
  dashGeoms.forEach((mat4, idx) => dashInst.setMatrixAt(idx, mat4));
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.receiveShadow = true;
  group.add(dashInst);

  for (const xSide of [-1, 1]) {
    addMasonryBox(group, 2.35, 0.42, totalDeckLen, xSide * 11.98, deckY + 0.31, 0, sidewalkMat);
    const rx = xSide * 13.05;
    struts.addCoords(rx, deckY + 1.6, -halfDeck, rx, deckY + 1.6, halfDeck, 0.07);
    struts.addCoords(rx, deckY + 1.05, -halfDeck, rx, deckY + 1.05, halfDeck, 0.045);
    for (let z = -halfDeck; z <= halfDeck; z += 5.5) {
      struts.addCoords(rx, deckY + 0.5, z, rx, deckY + 1.6, z, 0.045);
    }
  }

  for (let z = -halfDeck + 10; z <= halfDeck - 10; z += 22) {
    for (const xSide of [-1, 1]) {
      const px = xSide * 12.9;
      struts.addCoords(px, deckY + 0.5, z, px, deckY + 9.4, z, 0.085);
      struts.addCoords(px, deckY + 9.4, z, px - xSide * 2.5, deckY + 10.1, z, 0.06);
    }
  }

  const crownExtY = 67.2;
  const crownIntY = 62.6;
  const springExtY = 9.5;
  const springIntY = 1.5;

  const archYExt = (t: number): number => crownExtY - (crownExtY - springExtY) * (t * t);
  const archYInt = (t: number): number => crownIntY - (crownIntY - springIntY) * (t * t);

  const archSegs = 36;
  for (const xSide of [-1, 1]) {
    const xInner = xSide > 0 ? 3.8 : -11.0;
    const xOuter = xSide > 0 ? 11.0 : -3.8;
    const ribGeom = buildCurvedArchRibGeometry(xInner, xOuter, halfArch, archSegs, archYExt, archYInt);
    const ribMesh = new THREE.Mesh(ribGeom, concrete);
    ribMesh.castShadow = true;
    ribMesh.receiveShadow = true;
    group.add(ribMesh);
  }

  const braceSegs = 28;
  for (let i = 0; i < braceSegs; i++) {
    const t0 = (i / braceSegs) * 2 - 1;
    const t1 = ((i + 1) / braceSegs) * 2 - 1;
    const z0 = t0 * halfArch;
    const z1 = t1 * halfArch;
    const ym0 = (archYExt(t0) + archYInt(t0)) * 0.5;
    const ym1 = (archYExt(t1) + archYInt(t1)) * 0.5;

    struts.addCoords(-3.8, ym0, z0, 3.8, ym0, z0, 0.34);
    struts.addCoords(-3.8, ym0, z0, 3.8, ym1, z1, 0.42);
    struts.addCoords(3.8, ym0, z0, -3.8, ym1, z1, 0.42);
  }

  for (const zSign of [-1, 1]) {
    addMasonryBox(group, 25.0, 14.0, 16.0, 0, 4.0, zSign * (halfArch + 4.0), concreteTrim);
  }

  const spandrelZs = [-112, -90, -68, -46, -24, 24, 46, 68, 90, 112];
  for (const zBent of spandrelZs) {
    const t = zBent / halfArch;
    const ribTopY = archYExt(t);
    const colTopY = deckY - 1.8;
    const colH = Math.max(0.6, colTopY - ribTopY + 0.6);

    for (const cx of colXs) {
      addMasonryBox(group, 1.15, colH, 1.85, cx, ribTopY - 0.5 + colH * 0.5, zBent, concrete);
    }
    addMasonryBox(group, 22.8, 1.65, 2.1, 0, deckY - 2.0, zBent, concrete);
  }

  const approachZs = [-225, -203, -181, -159, 159, 181, 203, 225];
  for (const zBent of approachZs) {
    const baseY = -2.0;
    const topY = deckY - 1.8;
    const colH = topY - baseY;
    for (const cx of colXs) {
      addMasonryBox(group, 1.25, colH, 1.95, cx, baseY + colH * 0.5, zBent, concrete);
    }
    addMasonryBox(group, 22.8, 1.8, 2.2, 0, deckY - 2.0, zBent, concrete);
    addMasonryBox(group, 23.8, 3.2, 4.4, 0, -0.4, zBent, concreteTrim);
  }

  for (const zSign of [-1, 1]) {
    addMasonryBox(group, deckW + 1.2, 42.0, 14.0, 0, deckY - 21.0, zSign * (halfDeck + 2.0), concreteTrim);
    addMasonryBox(group, deckW + 2.0, 2.0, 15.2, 0, deckY - 0.5, zSign * (halfDeck + 2.0), concrete);
  }

  for (const zSign of [-1, 1]) {
    const zT = zSign * zTower;
    const towerBaseY = -2.0;
    const towerTopY = deckY + 12.2;
    const towerH = towerTopY - towerBaseY;

    for (const xSign of [-1, 1]) {
      const tx = xSign * 14.4;
      addMasonryBox(group, 2.6, towerH, 4.8, tx, towerBaseY + towerH * 0.5, zT, pal.towerPerforatedConcrete);
      addMasonryBox(group, 1.5, towerH, 4.8, xSign * 12.35, towerBaseY + towerH * 0.5, zT, concrete);
      addMasonryBox(group, 4.3, 0.7, 5.2, xSign * 13.65, towerTopY + 0.35, zT, concreteTrim);
      addMasonryBox(group, 0.28, 4.6, 2.2, xSign * 11.55, deckY + 7.0, zT, pal.bronze);

      const balcY = deckY - 0.6;
      const balcZ = zT - zSign * 3.6;
      addMasonryBox(group, 3.2, 0.55, 4.0, xSign * 14.8, balcY, balcZ, concreteTrim);
      const bxOut = xSign * 16.3;
      const bxIn = xSign * 13.3;
      const bzEnd = balcZ - zSign * 1.9;
      struts.addCoords(bxIn, balcY + 1.35, bzEnd, bxOut, balcY + 1.35, bzEnd, 0.045);
      struts.addCoords(bxOut, balcY + 1.35, bzEnd, bxOut, balcY + 1.35, zT - zSign * 1.6, 0.045);
      struts.addCoords(bxOut, balcY + 0.25, bzEnd, bxOut, balcY + 1.35, bzEnd, 0.045);
    }

    const portalSegs = 12;
    const portalHalfW = 11.6;
    for (let i = 0; i < portalSegs; i++) {
      const u0 = (i / portalSegs) * 2 - 1;
      const u1 = ((i + 1) / portalSegs) * 2 - 1;
      const x0 = u0 * portalHalfW;
      const x1 = u1 * portalHalfW;
      const xm = (x0 + x1) * 0.5;
      const um = (u0 + u1) * 0.5;
      const soffitY = 66.0 - 9.0 * Math.pow(Math.abs(um), 2.4);
      const hBeam = Math.max(1.8, deckY - 1.2 - soffitY);
      addMasonryBox(group, Math.abs(x1 - x0) + 0.15, hBeam, 3.2, xm, soffitY + hBeam * 0.5, zT, concrete);
    }
  }

  group.add(struts.build(poleSteel));
  return group;
}
