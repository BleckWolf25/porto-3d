/**
 * @file alfandegaNovaTextures.ts
 *
 * @version 1.0.3
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Alfândega Nova do Porto.
 *
 * @description
 * Generates rusticated and weathered granite ashlar maps, terracotta barrel roof tile maps,
 * slate-blue paneled portal doors, and the South pediment coat-of-arms relief, reusing
 * makeCanvas from canvasUtils.ts.
 *
 * @since 23/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { getPreferredAnisotropy, makeCanvas, mulberry32 } from '../../world/materials/canvasUtils.ts';
import { createBudgetedCanvasTexture } from '../../world/materials/canvasUtils.ts';
import type { CityMaterials } from '../../world/materials.ts';

// ---------- TYPES

export interface AlfandegaNovaPalette {
  graniteGround: THREE.MeshStandardMaterial;
  graniteUpper: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  blindInfill: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  skylightGlass: THREE.MeshPhysicalMaterial;
  frameWhite: THREE.MeshStandardMaterial;
  doorBlue: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  cobble: THREE.MeshStandardMaterial;
  coatOfArms: THREE.MeshStandardMaterial;
  clockDial: THREE.Material;
}

// ---------- HELPER FUNCTIONS & PALETTE BUILDER
function makeGraniteMaps(rusticated: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(rusticated ? 311 : 619);

  const cols = rusticated ? 6 : 8;
  const rows = rusticated ? 8 : 12;
  const cw = size / cols;
  const rh = size / rows;

  // Authentic Alfândega contrast (im2 & im4): cleaner cool-grey rusticated ground vs weathered darker upper tiers
  const baseR = rusticated ? 156 : 114;
  const baseG = rusticated ? 153 : 110;
  const baseB = rusticated ? 145 : 102;

  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + xOff;
      const y = r * rh;
      const delta = (rand() - 0.5) * (rusticated ? 20 : 28);
      const warm = (rand() - 0.5) * 9;
      const rr = Math.min(255, Math.max(0, Math.round(baseR + delta + warm)));
      const gg = Math.min(255, Math.max(0, Math.round(baseG + delta)));
      const bb = Math.min(255, Math.max(0, Math.round(baseB + delta - warm * 0.6)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x, y, cw + 0.5, rh + 0.5);

      const bv = Math.round(166 + (rand() - 0.5) * 30);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw + 0.5, rh + 0.5);
    }
  }

  // Subtle vertical rain patina streaks on upper granite walls (visible in im2 & im4)
  if (!rusticated) {
    for (let i = 0; i < 42; i++) {
      const sx = rand() * size;
      const sw = 3 + rand() * 14;
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, 'rgba(34, 31, 27, 0.16)');
      grad.addColorStop(0.5, 'rgba(38, 35, 30, 0.05)');
      grad.addColorStop(1, 'rgba(34, 31, 27, 0.15)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx, 0, sw, size);
    }
  }

  // Crystalline granite grain speckles
  for (let i = 0; i < 14000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    const dark = rand() > 0.46;
    ctx.fillStyle = dark ? 'rgba(28,26,23,0.16)' : 'rgba(228,225,216,0.12)';
    ctx.fillRect(px, py, 2, 2);
    bCtx.fillStyle = dark ? 'rgba(72,72,72,0.22)' : 'rgba(218,218,218,0.18)';
    bCtx.fillRect(px, py, 2, 2);
  }

  // Drafted ashlar joints
  const jointCol = rusticated ? 'rgba(54,52,48,0.85)' : 'rgba(56,53,48,0.75)';
  const jointH = rusticated ? 3 : 2;
  for (let r = 0; r < rows; r++) {
    const y = Math.round(r * rh);
    ctx.fillStyle = jointCol;
    ctx.fillRect(0, y, size, jointH);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, y, size, jointH);
    if (rusticated) {
      ctx.fillStyle = 'rgba(235,232,224,0.26)';
      ctx.fillRect(0, y + jointH, size, 2);
    }

    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = 0; c <= cols; c++) {
      const vx = Math.round(((c * cw + xOff) % size + size) % size);
      ctx.fillStyle = jointCol;
      ctx.fillRect(vx, y, 2, Math.ceil(rh));
      bCtx.fillStyle = '#282828';
      bCtx.fillRect(vx, y, 2, Math.ceil(rh));
    }
  }

  const map = createBudgetedCanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = createBudgetedCanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = getPreferredAnisotropy();

  return { map, bumpMap };
}

function makeTerracottaMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(909);

  const cols = 16;
  const rows = 12;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rh);
    const y1 = Math.round((r + 1) * rh);
    for (let c = 0; c < cols; c++) {
      const x0 = Math.round(c * cw);
      const x1 = Math.round((c + 1) * cw);
      const shift = (rand() - 0.5) * 24;
      const tr = Math.min(240, Math.max(100, Math.round(192 + shift)));
      const tg = Math.min(180, Math.max(58, Math.round(97 + shift * 0.6)));
      const tb = Math.min(140, Math.max(32, Math.round(57 + shift * 0.4)));

      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.72)},${Math.round(tg * 0.72)},${Math.round(tb * 0.72)})`);
      g.addColorStop(0.42, `rgb(${Math.min(255, Math.round(tr * 1.07))},${Math.min(255, Math.round(tg * 1.07))},${Math.min(255, Math.round(tb * 1.07))})`);
      g.addColorStop(1.0, `rgb(${Math.round(tr * 0.68)},${Math.round(tg * 0.68)},${Math.round(tb * 0.68)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);

      const bg = bCtx.createLinearGradient(x0, 0, x1, 0);
      bg.addColorStop(0.0, '#444');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1.0, '#3a3a3a');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }

    ctx.fillStyle = 'rgba(42,16,8,0.34)';
    ctx.fillRect(0, y0, size, 3);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(0, y0, size, 3);
  }

  // Organic pale lime-weathered patches matching im4 roof patina
  for (let i = 0; i < 16; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 28 + rand() * 54;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, pr);
    grad.addColorStop(0, 'rgba(208, 196, 182, 0.25)');
    grad.addColorStop(1, 'rgba(208, 196, 182, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = createBudgetedCanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = createBudgetedCanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = getPreferredAnisotropy();

  return { map, bumpMap };
}

function makeDoorBlueTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#5f7f91';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#2d3f4a';
  ctx.fillRect(126, 0, 4, 512);

  for (const lx of [18, 142]) {
    for (const [py, ph] of [
      [24, 128],
      [172, 168],
      [360, 120],
    ]) {
      ctx.fillStyle = '#496373';
      ctx.fillRect(lx, py, 96, ph);
      ctx.fillStyle = '#7596a9';
      ctx.fillRect(lx + 5, py + 5, 86, ph - 10);
      ctx.fillStyle = '#5a7889';
      ctx.fillRect(lx + 11, py + 11, 74, ph - 22);
    }
  }

  const tex = createBudgetedCanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = getPreferredAnisotropy();
  return tex;
}

function makeCoatOfArmsTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = '#6d6961';
  ctx.fillRect(0, 0, 512, 192);

  const rand = mulberry32(707);
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(30,28,25,0.16)' : 'rgba(195,190,180,0.12)';
    ctx.fillRect(rand() * 512, rand() * 192, 2, 2);
  }

  const cx = 256;
  const cy = 114;

  // Flanking sculptural laurel garlands & scrolls (im4)
  ctx.strokeStyle = '#3b3833';
  ctx.fillStyle = '#8b867d';
  ctx.lineWidth = 4;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 32, cy + 6);
    ctx.bezierCurveTo(cx + dir * 72, cy - 18, cx + dir * 108, cy + 32, cx + dir * 148, cy + 28);
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * (48 + k * 20), cy + 12 + Math.sin(k) * 8, 9, 5, dir * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Central Royal/Customs Shield & Crown relief
  ctx.fillStyle = '#8f8a80';
  ctx.strokeStyle = '#34312d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 28, cy - 28);
  ctx.lineTo(cx + 28, cy - 28);
  ctx.lineTo(cx + 26, cy + 12);
  ctx.quadraticCurveTo(cx, cy + 40, cx, cy + 40);
  ctx.quadraticCurveTo(cx, cy + 40, cx - 26, cy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy - 38, 17, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const tex = createBudgetedCanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = getPreferredAnisotropy();
  return tex;
}

export function createAlfandegaNovaPalette(m: CityMaterials): AlfandegaNovaPalette {
  const gGround = makeGraniteMaps(true);
  const gUpper = makeGraniteMaps(false);
  const roof = makeTerracottaMaps();
  const doorBlueTex = makeDoorBlueTexture();
  const coatTex = makeCoatOfArmsTexture();

  const graniteGround = new THREE.MeshStandardMaterial({
    map: gGround.map,
    bumpMap: gGround.bumpMap,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.03,
  });

  const graniteUpper = new THREE.MeshStandardMaterial({
    map: gUpper.map,
    bumpMap: gUpper.bumpMap,
    bumpScale: 0.035,
    roughness: 0.9,
    metalness: 0.03,
  });

  const graniteTrim = m.darkGranite.clone();
  graniteTrim.color.set('#7a756c');
  graniteTrim.roughness = 0.84;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#e5dfd3');
  plasterWall.roughness = 0.9;

  const blindInfill = new THREE.MeshStandardMaterial({
    color: '#8f7c66',
    roughness: 0.92,
    metalness: 0.0,
  });

  const roofClay = new THREE.MeshStandardMaterial({
    map: roof.map,
    bumpMap: roof.bumpMap,
    bumpScale: 0.05,
    roughness: 0.78,
    metalness: 0.04,
  });

  const roofRidge = new THREE.MeshStandardMaterial({
    color: '#b85b38',
    roughness: 0.76,
    metalness: 0.04,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2c36');
  windowGlass.roughness = 0.16;
  windowGlass.metalness = 0.36;

  const skylightGlass = m.stadiumTranslucent.clone();
  skylightGlass.color.set('#9ab4c4');
  skylightGlass.roughness = 0.22;
  skylightGlass.metalness = 0.16;
  skylightGlass.opacity = 0.74;

  const frameWhite = m.whitePlaster.clone();
  frameWhite.color.set('#ebe8df');
  frameWhite.roughness = 0.65;

  const doorBlue = new THREE.MeshStandardMaterial({
    map: doorBlueTex,
    roughness: 0.62,
    metalness: 0.06,
  });

  const cobble = m.calcada.clone();
  cobble.color.set('#9b958b');
  cobble.roughness = 0.9;

  const coatOfArms = new THREE.MeshStandardMaterial({
    map: coatTex,
    bumpMap: coatTex,
    bumpScale: 0.045,
    roughness: 0.86,
  });

  return {
    graniteGround,
    graniteUpper,
    graniteTrim,
    plasterWall,
    blindInfill,
    roofClay,
    roofRidge,
    windowGlass,
    skylightGlass,
    frameWhite,
    doorBlue,
    ironWork: m.wroughtIron,
    cobble,
    coatOfArms,
    clockDial: m.clockDial,
  };
}
