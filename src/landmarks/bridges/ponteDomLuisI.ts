/**
 * @file ponteDomLuisI.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Ponte Dom Luís I over the Douro.
 *
 * @description
 * Builds Ponte Dom Luís I anchored to its WGS84 span.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createPonteDomLuisIPalette } from './ponteDomLuisITextures.ts';
import { StrutBatch } from '../helpers.ts';
import { createSpanFrame, addLatticeColumnLegs, addOpenPortalPylon, addMasonryBox } from './bridgeHelpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildPonteDomLuisI(m: CityMaterials): THREE.Group {
  const pal = createPonteDomLuisIPalette(m);

  const group = createSpanFrame([-8.6096, 41.1407], [-8.6091, 41.1389]);
  group.name = 'ponte-dom-luis-i';

  const iron = pal.bridgeSteelBlue;
  const graniteStone = pal.warmLimestone.clone();
  graniteStone.color.set('#cfc7b8');
  const graniteTrim = pal.warmLimestone.clone();
  graniteTrim.color.set('#aba293');
  const walkwayStone = pal.warmLimestone.clone();
  walkwayStone.color.set('#c4beb4');
  const ballastMat = pal.asphalt.clone();
  ballastMat.color.set('#565c63');
  const roadAsphalt = pal.asphalt.clone();
  roadAsphalt.color.set('#474c52');
  const railSteel = pal.bridgeSteelBlue.clone();
  railSteel.color.set('#b9c3cd');
  railSteel.metalness = 0.86;
  railSteel.roughness = 0.28;

  const struts = new StrutBatch();
  const archSpan = 172;
  const halfArch = archSpan * 0.5;
  const zGaiaPylon = 146.0;
  const zNorthEnd = -152.0;
  const zSouthEnd = 214.0;
  const upperLen = zSouthEnd - zNorthEnd;
  const upperMidZ = (zNorthEnd + zSouthEnd) * 0.5;

  const crownExtY = 41.6;
  const crownDepth = 7.2;
  const springExtY = 13.8;
  const springIntY = 2.0;
  const upperTrussBotY = 41.6;
  const upperTrussTopY = 46.2;
  const lowerDeckY = 10.4;
  const lowerLen = 192.0;
  const upperDeckW = 9.2;
  const lowerDeckW = 8.4;

  for (const zSign of [-1, 1]) {
    const zP = zSign * 91.5;
    addMasonryBox(group, 13.8, 6.5, 14.4, 0, -0.75, zP, graniteTrim);
    addMasonryBox(group, 12.6, 8.0, 13.0, 0, 6.3, zP, graniteStone);
    addMasonryBox(group, 13.4, 1.15, 13.8, 0, 10.85, zP, graniteStone);
    for (const xSide of [-1, 1]) {
      addMasonryBox(group, 0.35, 1.9, 5.2, xSide * 6.35, 7.6, zP, graniteTrim);
    }
    addMasonryBox(group, 10.6, 14.2, 11.0, 0, 3.2, zP + zSign * 10.5, graniteStone);
    addOpenPortalPylon(struts, zP, 11.4, upperTrussBotY, 17.6, 4.05, 0.65, 4.4, 2.2);
  }

  addMasonryBox(group, 11.2, 20.5, 9.8, 0, 8.25, zGaiaPylon, graniteStone);
  addMasonryBox(group, 11.8, 1.1, 10.4, 0, 18.95, zGaiaPylon, graniteTrim);
  addOpenPortalPylon(struts, zGaiaPylon, 19.4, upperTrussBotY, 19.4, 3.85, 0.55, 3.4, 2.0);

  addMasonryBox(group, 11.4, 34.8, 12.0, 0, 29.4, zNorthEnd - 5.5, graniteStone);
  addMasonryBox(group, 12.2, 1.4, 12.8, 0, 46.6, zNorthEnd - 5.5, graniteTrim);
  for (const xSide of [-1, 1]) {
    addMasonryBox(group, 0.6, 22.0, 5.6, xSide * 5.75, 31.0, zNorthEnd - 5.5, graniteTrim);
  }

  addMasonryBox(group, 11.4, 26.8, 12.0, 0, 33.4, zSouthEnd + 5.5, graniteStone);
  addMasonryBox(group, 12.2, 1.4, 12.8, 0, 46.6, zSouthEnd + 5.5, graniteTrim);
  for (const xSide of [-1, 1]) {
    addMasonryBox(group, 0.6, 16.0, 5.6, xSide * 5.75, 35.0, zSouthEnd + 5.5, graniteTrim);
  }

  addMasonryBox(group, 11.5, 8.2, 12.0, -20.5, 1.6, -98.5, graniteTrim);
  for (const dz of [-4.2, 4.2]) {
    addMasonryBox(group, 3.2, 2.0, 3.2, -20.5, 6.7, -98.5 + dz, graniteStone);
    addMasonryBox(group, 2.4, 11.5, 2.4, -20.5, 13.4, -98.5 + dz, graniteStone);
    addMasonryBox(group, 2.8, 0.8, 2.8, -20.5, 19.4, -98.5 + dz, graniteTrim);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.5, 4), graniteStone);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(-20.5, 21.05, -98.5 + dz);
    cap.castShadow = true;
    group.add(cap);
  }

  const upperSlab = new THREE.Mesh(new THREE.BoxGeometry(upperDeckW, 0.5, upperLen), iron);
  upperSlab.position.set(0, upperTrussTopY - 0.15, upperMidZ);
  upperSlab.castShadow = true;
  upperSlab.receiveShadow = true;
  group.add(upperSlab);

  const upperTrackbed = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.35, upperLen), ballastMat);
  upperTrackbed.position.set(0, upperTrussTopY + 0.28, upperMidZ);
  upperTrackbed.receiveShadow = true;
  group.add(upperTrackbed);

  for (const xSide of [-1, 1]) {
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, upperLen), walkwayStone);
    sidewalk.position.set(xSide * 3.82, upperTrussTopY + 0.36, upperMidZ);
    sidewalk.receiveShadow = true;
    group.add(sidewalk);
  }

  for (const rx of [-1.9, -0.45, 0.45, 1.9]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, upperLen), railSteel);
    rail.position.set(rx, upperTrussTopY + 0.53, upperMidZ);
    group.add(rail);
  }

  const upperPanels = 68;
  const panelLen = upperLen / upperPanels;
  const trussX = 3.7;
  for (const xSide of [-trussX, trussX]) {
    struts.addCoords(xSide, upperTrussTopY, zNorthEnd, xSide, upperTrussTopY, zSouthEnd, 0.24);
    struts.addCoords(xSide, upperTrussBotY, zNorthEnd, xSide, upperTrussBotY, zSouthEnd, 0.24);

    for (let i = 0; i < upperPanels; i++) {
      const z0 = zNorthEnd + i * panelLen;
      const z1 = z0 + panelLen;
      const zMid = (z0 + z1) * 0.5;
      struts.addCoords(xSide, upperTrussBotY, z0, xSide, upperTrussTopY, z0, 0.14);
      struts.addCoords(xSide, upperTrussBotY, z0, xSide, upperTrussTopY, z1, 0.13);
      struts.addCoords(xSide, upperTrussTopY, z0, xSide, upperTrussBotY, z1, 0.13);
      struts.addCoords(xSide, upperTrussBotY, zMid, xSide, upperTrussTopY, zMid, 0.08);

      const xOut = Math.sign(xSide) * (upperDeckW * 0.5 - 0.1);
      struts.addCoords(xSide, upperTrussTopY - 1.35, z0, xOut, upperTrussTopY - 0.1, z0, 0.09);
    }
    struts.addCoords(xSide, upperTrussBotY, zSouthEnd, xSide, upperTrussTopY, zSouthEnd, 0.14);
  }

  for (let i = 0; i <= upperPanels; i++) {
    const z0 = zNorthEnd + i * panelLen;
    struts.addCoords(-trussX, upperTrussBotY, z0, trussX, upperTrussBotY, z0, 0.13);
    struts.addCoords(-trussX, upperTrussTopY - 0.15, z0, trussX, upperTrussTopY - 0.15, z0, 0.12);
    if (i < upperPanels) {
      const z1 = z0 + panelLen;
      struts.addCoords(-trussX, upperTrussBotY, z0, trussX, upperTrussBotY, z1, 0.09);
      struts.addCoords(trussX, upperTrussBotY, z0, -trussX, upperTrussBotY, z1, 0.09);
    }
  }

  const railBaseY = upperTrussTopY + 0.6;
  const railTopY = railBaseY + 1.25;
  const railMidY = railBaseY + 0.65;
  for (const side of [-1, 1]) {
    const rx = side * (upperDeckW * 0.5 - 0.12);
    struts.addCoords(rx, railTopY, zNorthEnd, rx, railTopY, zSouthEnd, 0.065);
    struts.addCoords(rx, railMidY, zNorthEnd, rx, railMidY, zSouthEnd, 0.045);
    for (let z = zNorthEnd; z <= zSouthEnd; z += panelLen * 0.5) {
      struts.addCoords(rx, railBaseY, z, rx, railTopY, z, 0.045);
    }
  }

  const gantryStep = 26.5;
  const gantryTopY = upperTrussTopY + 5.7;
  for (let z = zNorthEnd + 14; z <= zSouthEnd - 12; z += gantryStep) {
    const gx = 4.32;
    struts.addCoords(-gx, railBaseY, z, -gx, gantryTopY, z, 0.11);
    struts.addCoords(gx, railBaseY, z, gx, gantryTopY, z, 0.11);
    struts.addCoords(-gx, gantryTopY, z, gx, gantryTopY, z, 0.1);
    struts.addCoords(-gx, gantryTopY - 1.1, z, -gx + 1.1, gantryTopY, z, 0.065);
    struts.addCoords(gx, gantryTopY - 1.1, z, gx - 1.1, gantryTopY, z, 0.065);
  }
  for (const wx of [-1.18, 1.18]) {
    struts.addCoords(wx, gantryTopY - 0.55, zNorthEnd, wx, gantryTopY - 0.55, zSouthEnd, 0.035);
    struts.addCoords(wx, gantryTopY - 0.1, zNorthEnd, wx, gantryTopY - 0.1, zSouthEnd, 0.03);
  }

  const lowerSlab = new THREE.Mesh(new THREE.BoxGeometry(lowerDeckW, 0.45, lowerLen), iron);
  lowerSlab.position.set(0, lowerDeckY, 0);
  lowerSlab.castShadow = true;
  lowerSlab.receiveShadow = true;
  group.add(lowerSlab);

  const lowerRoad = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.18, lowerLen), roadAsphalt);
  lowerRoad.position.set(0, lowerDeckY + 0.3, 0);
  lowerRoad.receiveShadow = true;
  group.add(lowerRoad);

  for (const xSide of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, lowerLen), walkwayStone);
    walk.position.set(xSide * 3.6, lowerDeckY + 0.38, 0);
    walk.receiveShadow = true;
    group.add(walk);
  }

  const lowerPanels = 36;
  const lowerPanelLen = lowerLen / lowerPanels;
  const lowerGirderTopY = lowerDeckY + 0.25;
  const lowerGirderBotY = lowerDeckY - 1.85;
  const lowerRailTopY = lowerDeckY + 1.7;
  for (const xSide of [-4.15, 4.15]) {
    struts.addCoords(xSide, lowerGirderTopY, -lowerLen * 0.5, xSide, lowerGirderTopY, lowerLen * 0.5, 0.14);
    struts.addCoords(xSide, lowerGirderBotY, -lowerLen * 0.5, xSide, lowerGirderBotY, lowerLen * 0.5, 0.14);
    struts.addCoords(xSide, lowerRailTopY, -lowerLen * 0.5, xSide, lowerRailTopY, lowerLen * 0.5, 0.055);
    struts.addCoords(xSide, lowerDeckY + 1.1, -lowerLen * 0.5, xSide, lowerDeckY + 1.1, lowerLen * 0.5, 0.04);

    for (let i = 0; i < lowerPanels; i++) {
      const z0 = -lowerLen * 0.5 + i * lowerPanelLen;
      const z1 = z0 + lowerPanelLen;
      struts.addCoords(xSide, lowerGirderBotY, z0, xSide, lowerRailTopY, z0, 0.065);
      struts.addCoords(xSide, lowerGirderBotY, z0, xSide, lowerGirderTopY, z1, 0.08);
      struts.addCoords(xSide, lowerGirderTopY, z0, xSide, lowerGirderBotY, z1, 0.08);
    }
  }
  for (let i = 0; i <= lowerPanels; i++) {
    const z0 = -lowerLen * 0.5 + i * lowerPanelLen;
    struts.addCoords(-4.15, lowerGirderBotY, z0, 4.15, lowerGirderBotY, z0, 0.1);
  }

  const archSegments = 32;
  const archYExt = (t: number): number => crownExtY - (crownExtY - springExtY) * Math.pow(Math.abs(t), 1.98);
  const archYInt = (t: number): number =>
    crownExtY - crownDepth - (crownExtY - crownDepth - springIntY) * Math.pow(Math.abs(t), 1.78);
  const archRibX = (t: number): number => 3.7 + 0.75 * (t * t);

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
      struts.addCoords(x0, yExt0, z0, x1, yExt1, z1, 0.36);
      struts.addCoords(x0, yInt0, z0, x1, yInt1, z1, 0.36);
      struts.addCoords(x0, yInt0, z0, x0, yExt0, z0, 0.2);
      struts.addCoords(x0, yInt0, z0, x1, yExt1, z1, 0.14);
      struts.addCoords(x0, yExt0, z0, x1, yInt1, z1, 0.14);
    }

    if (yExt0 > 16.5 && yExt1 > 16.5) {
      struts.addCoords(-rx0, yExt0, z0, rx0, yExt0, z0, 0.14);
      struts.addCoords(-rx0, yExt0, z0, rx1, yExt1, z1, 0.09);
      struts.addCoords(rx0, yExt0, z0, -rx1, yExt1, z1, 0.09);
    }
    if (yInt0 > 16.5 && yInt1 > 16.5) {
      struts.addCoords(-rx0, yInt0, z0, rx0, yInt0, z0, 0.14);
      struts.addCoords(-rx0, yInt0, z0, rx1, yInt1, z1, 0.09);
      struts.addCoords(rx0, yInt0, z0, -rx1, yInt1, z1, 0.09);
    }
  }

  for (const zTie of [-10, -5, 5, 10]) {
    const t = zTie / halfArch;
    const ye = archYExt(t);
    const rx = archRibX(t);
    for (const side of [-1, 1]) {
      struts.addCoords(side * rx, ye, zTie, side * trussX, upperTrussBotY, zTie, 0.14);
    }
  }

  for (const zSpandrel of [-46.0, 46.0]) {
    const t = zSpandrel / halfArch;
    const rx = archRibX(t);
    for (const side of [-1, 1]) {
      addLatticeColumnLegs(
        struts,
        side * rx,
        zSpandrel,
        lowerDeckY + 0.3,
        upperTrussBotY,
        0.38,
        0.95,
        0.95,
        8,
        0.15,
        0.08
      );
    }
    for (const yBrace of [17.8, 24.5, 31.5, 38.5]) {
      struts.addCoords(-rx, yBrace, zSpandrel - 0.85, rx, yBrace, zSpandrel - 0.85, 0.1);
      struts.addCoords(-rx, yBrace, zSpandrel + 0.85, rx, yBrace, zSpandrel + 0.85, 0.1);
    }
    for (let b = 0; b < 3; b++) {
      const yb0 = 17.8 + b * 6.9;
      const yb1 = yb0 + 6.9;
      struts.addCoords(-rx, yb0, zSpandrel, rx, yb1, zSpandrel, 0.08);
      struts.addCoords(rx, yb0, zSpandrel, -rx, yb1, zSpandrel, 0.08);
    }
  }

  for (const zHanger of [-19.5, 19.5]) {
    const t = zHanger / halfArch;
    const yTop = archYExt(t);
    const rx = archRibX(t);
    for (const side of [-1, 1]) {
      addLatticeColumnLegs(
        struts,
        side * rx,
        zHanger,
        lowerDeckY + 0.3,
        yTop,
        0.32,
        0.72,
        0.72,
        7,
        0.13,
        0.07
      );
    }
    for (const yBrace of [17.8, 25.0, 32.5]) {
      if (yBrace < yTop - 1.5) {
        struts.addCoords(-rx, yBrace, zHanger, rx, yBrace, zHanger, 0.09);
      }
    }
    for (let b = 0; b < 2; b++) {
      const yb0 = 17.8 + b * 7.2;
      const yb1 = yb0 + 7.2;
      if (yb1 < yTop - 1.0) {
        struts.addCoords(-rx, yb0, zHanger, rx, yb1, zHanger, 0.07);
        struts.addCoords(rx, yb0, zHanger, -rx, yb1, zHanger, 0.07);
      }
    }
  }

  group.add(struts.build(iron));
  return group;
}
