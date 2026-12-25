/**
 * @file ponteDoInfante.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Ponte do Infante over the Douro.
 *
 * @description
 * Builds Ponte do Infante anchored to its WGS84 span.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createPonteDoInfantePalette } from './ponteDoInfanteTextures.ts';
import { StrutBatch } from '../helpers.ts';
import { createSpanFrame, addMasonryBox, buildCurvedArchRibGeometry, buildTaperedWallGeometry } from './bridgeHelpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildPonteDoInfante(m: CityMaterials): THREE.Group {
  const pal = createPonteDoInfantePalette(m);

  const group = createSpanFrame([-8.6019, 41.1422], [-8.6014, 41.1399]);
  group.name = 'ponte-infante';

  const concrete = pal.whiteConcrete;
  const concreteTrim = pal.warmLimestone.clone();
  concreteTrim.color.set('#d4cfc6');
  const roadSurface = pal.asphalt.clone();
  roadSurface.color.set('#64625e');
  const sidewalkMat = pal.warmLimestone.clone();
  sidewalkMat.color.set('#c9c4bb');
  const stripeMat = pal.whitePlaster;
  const poleSteel = pal.bridgeSteelBlue.clone();
  poleSteel.color.set('#b2bac2');

  const struts = new StrutBatch();
  const archSpan = 280;
  const halfArch = archSpan * 0.5;
  const deckY = 74.0;
  const deckW = 20.0;
  const totalLen = 372;
  const halfLen = totalLen * 0.5;

  addMasonryBox(group, deckW, 1.15, totalLen, 0, deckY - 0.35, 0, concrete);
  const boxSpineGeom = buildTaperedWallGeometry(11.4, 14.6, 2.6, totalLen, totalLen);
  const boxSpine = new THREE.Mesh(boxSpineGeom, concrete);
  boxSpine.position.set(0, deckY - 3.5, 0);
  boxSpine.castShadow = true;
  boxSpine.receiveShadow = true;
  group.add(boxSpine);

  addMasonryBox(group, 14.8, 0.2, totalLen, 0, deckY + 0.3, 0, roadSurface);
  addMasonryBox(group, 2.5, 0.36, totalLen, -8.7, deckY + 0.38, 0, sidewalkMat);
  addMasonryBox(group, 2.5, 0.36, totalLen, 8.7, deckY + 0.38, 0, sidewalkMat);

  for (const cx of [-0.22, 0.22, -7.1, 7.1]) {
    addMasonryBox(group, 0.16, 0.04, totalLen, cx, deckY + 0.41, 0, stripeMat);
  }
  const dashMats: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  for (const lx of [-3.65, 3.65]) {
    for (let z = -halfLen + 5; z <= halfLen - 5; z += 11) {
      dummy.position.set(lx, deckY + 0.41, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.14, 0.04, 4.0);
      dummy.updateMatrix();
      dashMats.push(dummy.matrix.clone());
    }
  }
  const dashMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stripeMat, dashMats.length);
  dashMats.forEach((m4, idx) => dashMesh.setMatrixAt(idx, m4));
  dashMesh.instanceMatrix.needsUpdate = true;
  dashMesh.receiveShadow = true;
  group.add(dashMesh);

  for (const xSide of [-1, 1]) {
    const rx = xSide * 9.85;
    struts.addCoords(rx, deckY + 1.55, -halfLen, rx, deckY + 1.55, halfLen, 0.06);
    struts.addCoords(rx, deckY + 1.05, -halfLen, rx, deckY + 1.05, halfLen, 0.04);
    for (let z = -halfLen; z <= halfLen; z += 5.5) {
      struts.addCoords(rx, deckY + 0.55, z, rx, deckY + 1.55, z, 0.04);
    }
  }
  for (let z = -halfLen + 14; z <= halfLen - 14; z += 32) {
    for (const xSide of [-1, 1]) {
      const px = xSide * 9.6;
      struts.addCoords(px, deckY + 0.55, z, px, deckY + 8.6, z, 0.075);
      struts.addCoords(px, deckY + 8.6, z, px - xSide * 2.1, deckY + 9.2, z, 0.055);
    }
  }

  const crownExtY = 71.2;
  const crownIntY = 69.2;
  const springExtY = 50.5;
  const springIntY = 47.2;

  const archYExt = (t: number): number => crownExtY - (crownExtY - springExtY) * (t * t);
  const archYInt = (t: number): number => crownIntY - (crownIntY - springIntY) * (t * t);

  const archGeom = buildCurvedArchRibGeometry(-7.8, 7.8, halfArch, 44, archYExt, archYInt);
  const archMesh = new THREE.Mesh(archGeom, concrete);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  group.add(archMesh);

  for (const zSpandrel of [-105, 105]) {
    const t = zSpandrel / halfArch;
    const baseY = archYExt(t) - 0.5;
    const topY = deckY - 3.3;
    const hWall = topY - baseY;
    const wallGeom = buildTaperedWallGeometry(14.8, 14.2, hWall, 2.0, 1.7);
    const wall = new THREE.Mesh(wallGeom, concrete);
    wall.position.set(0, baseY, zSpandrel);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
  }

  for (const zSign of [-1, 1]) {
    const zSpring = zSign * halfArch;
    const pierBaseY = 48.0;
    const pierTopY = deckY - 3.3;
    const pierH = pierTopY - pierBaseY;

    const springWallGeom = buildTaperedWallGeometry(15.6, 14.6, pierH, 6.8, 2.8);
    const springWall = new THREE.Mesh(springWallGeom, concrete);
    springWall.position.set(0, pierBaseY, zSpring);
    springWall.castShadow = true;
    springWall.receiveShadow = true;
    group.add(springWall);

    addMasonryBox(group, 16.4, 28.5, 11.5, 0, 36.2, zSpring + zSign * 2.0, concreteTrim);
  }

  for (const zSign of [-1, 1]) {
    const zApp = zSign * 166;
    const appBaseY = 34.0;
    const appH = deckY - 3.3 - appBaseY;
    const appGeom = buildTaperedWallGeometry(15.2, 14.4, appH, 2.6, 2.0);
    const appWall = new THREE.Mesh(appGeom, concrete);
    appWall.position.set(0, appBaseY, zApp);
    appWall.castShadow = true;
    appWall.receiveShadow = true;
    group.add(appWall);

    addMasonryBox(group, deckW + 0.6, 32.0, 10.0, 0, deckY - 16.0, zSign * (halfLen - 2.0), concreteTrim);
  }

  group.add(struts.build(poleSteel));
  return group;
}
