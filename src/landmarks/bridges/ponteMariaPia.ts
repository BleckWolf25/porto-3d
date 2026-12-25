/**
 * @file ponteMariaPia.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Ponte Maria Pia over the Douro.
 *
 * @description
 * Builds Ponte Maria Pia anchored to its WGS84 span.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createPonteMariaPiaPalette } from './ponteMariaPiaTextures.ts';
import { StrutBatch } from '../helpers.ts';
import { createSpanFrame, addEiffelTaperedPier, addMasonryBox } from './bridgeHelpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildPonteMariaPia(m: CityMaterials): THREE.Group {
  const pal = createPonteMariaPiaPalette(m);

  const group = createSpanFrame([-8.5975, 41.1411], [-8.5969, 41.1384]);
  group.name = 'ponte-maria-pia';

  const iron = pal.bridgeSteelBlue;
  const graniteStone = pal.warmLimestone.clone();
  graniteStone.color.set('#c8c0b2');
  const graniteTrim = pal.warmLimestone.clone();
  graniteTrim.color.set('#a59c8e');
  const trackGrate = pal.bridgeSteelBlue.clone();
  trackGrate.color.set('#586572');
  const sleeperWood = pal.palmTrunk.clone();
  sleeperWood.color.set('#6a5848');
  const railSteel = pal.bridgeSteelBlue.clone();
  railSteel.color.set('#b8c2cc');
  railSteel.metalness = 0.86;
  railSteel.roughness = 0.28;

  const struts = new StrutBatch();
  const archSpan = 160;
  const halfArch = archSpan * 0.5;
  const zNorthEnd = -158.3;
  const zSouthEnd = 195.7;
  const deckLen = zSouthEnd - zNorthEnd;
  const deckMidZ = (zNorthEnd + zSouthEnd) * 0.5;
  const deckBotY = 57.0;
  const deckTopY = 60.8;
  const deckHalfW = 2.25;

  const deckPanels = 96;
  const panelLen = deckLen / deckPanels;
  for (const xSide of [-deckHalfW, deckHalfW]) {
    struts.addCoords(xSide, deckTopY, zNorthEnd, xSide, deckTopY, zSouthEnd, 0.19);
    struts.addCoords(xSide, deckBotY, zNorthEnd, xSide, deckBotY, zSouthEnd, 0.19);
    for (let i = 0; i < deckPanels; i++) {
      const z0 = zNorthEnd + i * panelLen;
      const z1 = z0 + panelLen;
      struts.addCoords(xSide, deckBotY, z0, xSide, deckTopY, z0, 0.11);
      struts.addCoords(xSide, deckBotY, z0, xSide, deckTopY, z1, 0.1);
      struts.addCoords(xSide, deckTopY, z0, xSide, deckBotY, z1, 0.1);
    }
    struts.addCoords(xSide, deckBotY, zSouthEnd, xSide, deckTopY, zSouthEnd, 0.11);
  }

  for (let i = 0; i <= deckPanels; i++) {
    const z0 = zNorthEnd + i * panelLen;
    struts.addCoords(-deckHalfW, deckBotY, z0, deckHalfW, deckBotY, z0, 0.1);
    struts.addCoords(-deckHalfW, deckTopY, z0, deckHalfW, deckTopY, z0, 0.11);
    if (i < deckPanels) {
      const z1 = z0 + panelLen;
      struts.addCoords(-deckHalfW, deckBotY, z0, deckHalfW, deckBotY, z1, 0.075);
      struts.addCoords(deckHalfW, deckBotY, z0, -deckHalfW, deckBotY, z1, 0.075);
    }
  }

  for (const xSide of [-1, 1]) {
    addMasonryBox(group, 0.65, 0.14, deckLen, xSide * 1.85, deckTopY + 0.07, deckMidZ, trackGrate);
    const rx = xSide * (deckHalfW + 0.06);
    struts.addCoords(rx, deckTopY + 1.18, zNorthEnd, rx, deckTopY + 1.18, zSouthEnd, 0.055);
    struts.addCoords(rx, deckTopY + 0.62, zNorthEnd, rx, deckTopY + 0.62, zSouthEnd, 0.038);
    for (let z = zNorthEnd; z <= zSouthEnd; z += panelLen * 0.5) {
      struts.addCoords(rx, deckTopY + 0.05, z, rx, deckTopY + 1.18, z, 0.038);
    }
  }
  for (const rx of [-0.83, 0.83]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, deckLen), railSteel);
    rail.position.set(rx, deckTopY + 0.24, deckMidZ);
    group.add(rail);
  }

  const sleeperMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  for (let z = zNorthEnd + 0.5; z <= zSouthEnd - 0.5; z += 0.9) {
    dummy.position.set(0, deckTopY + 0.08, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(2.65, 0.16, 0.24);
    dummy.updateMatrix();
    sleeperMatrices.push(dummy.matrix.clone());
  }
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sleeperWood, sleeperMatrices.length);
  sleeperMatrices.forEach((m4, idx) => sleepers.setMatrixAt(idx, m4));
  sleepers.instanceMatrix.needsUpdate = true;
  sleepers.receiveShadow = true;
  group.add(sleepers);

  for (const zRef of [-120.9, -83.5, -54.75, 54.75, 83.5, 120.9, 158.3]) {
    for (const xSide of [-1, 1]) {
      const bxIn = xSide * (deckHalfW + 0.06);
      const bxOut = xSide * (deckHalfW + 0.95);
      addMasonryBox(group, 0.95, 0.16, 3.6, xSide * (deckHalfW + 0.45), deckTopY + 0.06, zRef, trackGrate);
      struts.addCoords(bxIn, deckTopY + 1.18, zRef - 1.8, bxOut, deckTopY + 1.18, zRef - 1.8, 0.04);
      struts.addCoords(bxOut, deckTopY + 1.18, zRef - 1.8, bxOut, deckTopY + 1.18, zRef + 1.8, 0.04);
      struts.addCoords(bxOut, deckTopY + 1.18, zRef + 1.8, bxIn, deckTopY + 1.18, zRef + 1.8, 0.04);
      struts.addCoords(bxOut, deckTopY + 0.06, zRef - 1.8, bxOut, deckTopY + 1.18, zRef - 1.8, 0.04);
      struts.addCoords(bxOut, deckTopY + 0.06, zRef + 1.8, bxOut, deckTopY + 1.18, zRef + 1.8, 0.04);
    }
  }

  const archSegments = 32;
  const archDepth = (t: number): number => 10.0 - 5.8 * (t * t) - 3.3 * Math.pow(t, 6);
  const archYExt = (t: number): number => 59.5 - (59.5 - 13.7) * Math.pow(Math.abs(t), 1.92);
  const archYInt = (t: number): number => archYExt(t) - archDepth(t);
  const archRibX = (t: number): number => 2.0 + 5.5 * (t * t);

  for (let i = 0; i < archSegments; i++) {
    const t0 = (i / archSegments) * 2 - 1;
    const t1 = ((i + 1) / archSegments) * 2 - 1;
    const z0 = t0 * halfArch;
    const z1 = t1 * halfArch;

    const yExt0 = archYExt(t0);
    const yExt1 = archYExt(t1);
    const yInt0 = archYInt(t0);
    const yInt1 = archYInt(t1);
    const rx0 = archRibX(t0);
    const rx1 = archRibX(t1);

    for (const side of [-1, 1]) {
      const x0 = side * rx0;
      const x1 = side * rx1;
      struts.addCoords(x0, yExt0, z0, x1, yExt1, z1, 0.34);
      struts.addCoords(x0, yInt0, z0, x1, yInt1, z1, 0.34);
      struts.addCoords(x0, yInt0, z0, x0, yExt0, z0, 0.18);
      struts.addCoords(x0, yInt0, z0, x1, yExt1, z1, 0.13);
      struts.addCoords(x0, yExt0, z0, x1, yInt1, z1, 0.13);
    }

    struts.addCoords(-rx0, yExt0, z0, rx0, yExt0, z0, 0.14);
    struts.addCoords(-rx0, yExt0, z0, rx1, yExt1, z1, 0.095);
    struts.addCoords(rx0, yExt0, z0, -rx1, yExt1, z1, 0.095);

    struts.addCoords(-rx0, yInt0, z0, rx0, yInt0, z0, 0.14);
    struts.addCoords(-rx0, yInt0, z0, rx1, yInt1, z1, 0.095);
    struts.addCoords(rx0, yInt0, z0, -rx1, yInt1, z1, 0.095);

    if (i % 2 === 0 && i > 0) {
      struts.addCoords(-rx0, yInt0, z0, rx0, yExt0, z0, 0.09);
      struts.addCoords(rx0, yInt0, z0, -rx0, yExt0, z0, 0.09);
    }
  }

  for (let z = -24; z <= 24; z += 6) {
    const t = z / halfArch;
    const ye = archYExt(t);
    const rx = archRibX(t);
    if (ye < deckBotY - 0.3) {
      for (const side of [-1, 1]) {
        struts.addCoords(side * rx, ye, z, side * deckHalfW, deckBotY, z, 0.12);
      }
    }
  }

  for (const zPalee of [-54.75, 54.75]) {
    const t = zPalee / halfArch;
    const baseY = archYExt(t) - 0.15;
    const baseHalfW = archRibX(t);
    addEiffelTaperedPier(struts, zPalee, baseY, deckBotY, baseHalfW, deckHalfW, 1.85, 1.35, 5, 0.19, 0.095);
  }

  for (const zSign of [-1, 1]) {
    const zP = zSign * 83.5;
    addMasonryBox(group, 18.4, 16.0, 12.6, 0, 6.0, zP, graniteStone);
    addMasonryBox(group, 19.0, 1.1, 13.2, 0, 13.8, zP, graniteTrim);
    addEiffelTaperedPier(struts, zP, 14.3, deckBotY, 5.2, deckHalfW, 3.6, 1.8, 9, 0.23, 0.105);
  }

  for (const zSign of [-1, 1]) {
    const zP = zSign * 120.9;
    addMasonryBox(group, 14.4, 21.5, 10.6, 0, 10.25, zP, graniteStone);
    addMasonryBox(group, 15.0, 1.0, 11.2, 0, 21.0, zP, graniteTrim);
    addEiffelTaperedPier(struts, zP, 21.5, deckBotY, 4.4, deckHalfW, 3.1, 1.7, 7, 0.21, 0.1);
  }

  addMasonryBox(group, 11.6, 28.0, 9.2, 0, 28.0, 158.3, graniteStone);
  addMasonryBox(group, 12.2, 0.9, 9.8, 0, 42.0, 158.3, graniteTrim);
  addEiffelTaperedPier(struts, 158.3, 42.4, deckBotY, 3.2, deckHalfW, 2.4, 1.6, 4, 0.19, 0.09);

  addMasonryBox(group, 7.6, 37.5, 9.2, 0, 42.5, zNorthEnd - 4.4, graniteStone);
  addMasonryBox(group, 8.2, 1.2, 9.8, 0, 61.2, zNorthEnd - 4.4, graniteTrim);

  addMasonryBox(group, 7.6, 37.5, 9.2, 0, 42.5, zSouthEnd + 4.4, graniteStone);
  addMasonryBox(group, 8.2, 1.2, 9.8, 0, 61.2, zSouthEnd + 4.4, graniteTrim);

  group.add(struts.build(iron));
  return group;
}
