/**
 * @file igrejaDoCarmoTextures.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Igreja do Carmo and Carmelitas.
 *
 * @description
 * Synthesizes Porto granite, 1912 azulejo nave and rear murals, tower tile patterns, terracotta roof
 * tiles, and carved timber doors, and assembles the shared stone and glazing palette. All textures
 * remain non-shared for clean HMR disposal.
 *
 * @since 25/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { getPreferredAnisotropy, makeCanvas, mulberry32 } from '../../world/materials/canvasUtils.ts';
import { createBudgetedCanvasTexture } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface IgrejaDoCarmoPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  statueStone: THREE.MeshStandardMaterial;
  nicheMarble: THREE.MeshStandardMaterial;
  azulejoNave: THREE.MeshStandardMaterial;
  azulejoRear: THREE.MeshStandardMaterial;
  azulejoPattern: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  woodDoor: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  sanctuaryGlass: THREE.MeshPhysicalMaterial;
  recessDark: THREE.MeshStandardMaterial;
  pavingApron: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bronze: THREE.Material;
}

// ---------- HELPER FUNCTIONS

function makePortoGraniteMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1756);

  const cols = 8;
  const rows = 12;
  const cw = size / cols;
  const rh = size / rows;

  // Calibrated weathered Porto granite so walls retain crisp stone block contrast under ACESFilmic daylight
  const baseR = 160;
  const baseG = 152;
  const baseB = 138;

  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + xOff;
      const y = r * rh;
      const delta = (rand() - 0.5) * 22;
      const warm = (rand() - 0.5) * 8;
      const rr = Math.min(255, Math.max(0, Math.round(baseR + delta + warm)));
      const gg = Math.min(255, Math.max(0, Math.round(baseG + delta)));
      const bb = Math.min(255, Math.max(0, Math.round(baseB + delta - warm * 0.6)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x, y, cw + 0.5, rh + 0.5);

      const bv = Math.round(166 + (rand() - 0.5) * 26);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw + 0.5, rh + 0.5);
    }
  }

  for (let i = 0; i < 36; i++) {
    const sx = rand() * size;
    const sw = 4 + rand() * 12;
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(42, 38, 32, 0.14)');
    grad.addColorStop(0.5, 'rgba(42, 38, 32, 0.04)');
    grad.addColorStop(1, 'rgba(42, 38, 32, 0.13)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, sw, size);
  }

  for (let i = 0; i < 12000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    const dark = rand() > 0.48;
    ctx.fillStyle = dark ? 'rgba(34,31,27,0.14)' : 'rgba(222,216,204,0.11)';
    ctx.fillRect(px, py, 2, 2);
  }

  ctx.fillStyle = 'rgba(54,49,43,0.72)';
  bCtx.fillStyle = '#2c2c2c';
  for (let r = 0; r < rows; r++) {
    const y = Math.round(r * rh);
    ctx.fillRect(0, y, size, 2);
    bCtx.fillRect(0, y, size, 2);
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = 0; c <= cols; c++) {
      const vx = Math.round(((c * cw + xOff) % size + size) % size);
      ctx.fillRect(vx, y, 2, Math.ceil(rh));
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

function paintAzulejoScenePanel(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  h: number,
  includeApparition: boolean
): void {
  const pw = x1 - x0;
  const cx = 0.5 * (x0 + x1);

  // Soft cobalt sky washes and cloud wisps
  const skyGrad = ctx.createRadialGradient(cx, h * 0.25, 10, cx, h * 0.28, pw * 0.48);
  skyGrad.addColorStop(0, 'rgba(246, 249, 253, 0.96)');
  skyGrad.addColorStop(0.55, 'rgba(66, 114, 178, 0.16)');
  skyGrad.addColorStop(1, 'rgba(242, 246, 251, 0.04)');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(x0 + 18, 18, pw - 36, h * 0.52);

  if (includeApparition) {
    ctx.strokeStyle = 'rgba(42, 88, 156, 0.16)';
    ctx.lineWidth = 2.5;
    for (let a = -0.95; a <= 0.95; a += 0.14) {
      ctx.beginPath();
      ctx.moveTo(cx, h * 0.19);
      ctx.lineTo(cx + Math.sin(a) * pw * 0.42, h * 0.19 + Math.cos(a) * h * 0.3);
      ctx.stroke();
    }

    // Layered cloud banks around heavenly vision
    ctx.fillStyle = 'rgba(246, 249, 252, 0.92)';
    ctx.strokeStyle = 'rgba(38, 82, 148, 0.36)';
    ctx.lineWidth = 2;
    for (const [ox, oy, rx, ry] of [
      [-54, 18, 44, 20],
      [54, 18, 46, 20],
      [0, -8, 50, 26],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox, h * 0.22 + oy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Virgin of Mount Carmel figure with flowing cobalt cloak
    ctx.fillStyle = 'rgba(28, 68, 134, 0.85)';
    ctx.beginPath();
    ctx.moveTo(cx - 18, h * 0.3);
    ctx.bezierCurveTo(cx - 12, h * 0.22, cx - 5, h * 0.19, cx, h * 0.18);
    ctx.bezierCurveTo(cx + 5, h * 0.19, cx + 12, h * 0.22, cx + 18, h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#edf1f7';
    ctx.beginPath();
    ctx.arc(cx, h * 0.165, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft painterly Mount Carmel slopes (no harsh unblended flat blocks)
  ctx.fillStyle = 'rgba(64, 110, 174, 0.24)';
  ctx.strokeStyle = 'rgba(32, 74, 138, 0.56)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0 + 18, h - 18);
  for (let x = x0 + 18; x <= x1 - 18; x += 20) {
    const hy = h * 0.56 - 28 * Math.sin((x - x0) / 110) - 14 * Math.cos((x - x0) / 52);
    ctx.lineTo(x, hy);
  }
  ctx.lineTo(x1 - 18, h - 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Softly shaded foliage & olive tree crowns rather than sharp dark spikes
  for (let t = 0; t < 4; t++) {
    const tx = x0 + pw * (0.14 + t * 0.24);
    const ty = h * 0.54 - 18 * Math.sin((tx - x0) / 110);
    const treeGrad = ctx.createRadialGradient(tx, ty - 14, 3, tx, ty - 10, 26);
    treeGrad.addColorStop(0, 'rgba(30, 72, 138, 0.65)');
    treeGrad.addColorStop(1, 'rgba(30, 72, 138, 0.08)');
    ctx.fillStyle = treeGrad;
    ctx.beginPath();
    ctx.ellipse(tx, ty - 12, 18, 28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Naturalistic draped Carmelite figure groups in foreground (varied stances, soft folds)
  const groupCenters = [x0 + pw * 0.22, x0 + pw * 0.52, x0 + pw * 0.8];
  for (const gx of groupCenters) {
    for (const [dx, dy, sc] of [
      [-16, 8, 0.88],
      [0, 0, 1.04],
      [15, 6, 0.92],
    ]) {
      const fx = gx + dx;
      const fy = h * 0.72 + dy;
      const fgGrad = ctx.createLinearGradient(fx - 10, fy, fx + 10, fy + 48 * sc);
      fgGrad.addColorStop(0, 'rgba(32, 74, 140, 0.82)');
      fgGrad.addColorStop(1, 'rgba(24, 58, 114, 0.62)');
      ctx.fillStyle = fgGrad;
      ctx.beginPath();
      ctx.moveTo(fx - 12 * sc, fy + 48 * sc);
      ctx.quadraticCurveTo(fx - 8 * sc, fy + 14 * sc, fx, fy + 8 * sc);
      ctx.quadraticCurveTo(fx + 8 * sc, fy + 14 * sc, fx + 12 * sc, fy + 48 * sc);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#eaeff6';
      ctx.strokeStyle = 'rgba(26, 62, 122, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(fx, fy + 3 * sc, 5.5 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Ornate Rococo Cobalt-Blue Panel Frame & Scrollwork Border
  ctx.strokeStyle = '#1d498f';
  ctx.lineWidth = 8;
  ctx.strokeRect(x0 + 8, 8, pw - 16, h - 16);
  ctx.strokeStyle = '#3165b5';
  ctx.lineWidth = 2.8;
  ctx.strokeRect(x0 + 18, 18, pw - 36, h - 36);

  // Subtle decorative scroll scallops along border
  ctx.strokeStyle = 'rgba(29, 73, 143, 0.78)';
  ctx.lineWidth = 2;
  for (let sx = x0 + 32; sx <= x1 - 32; sx += 32) {
    ctx.beginPath();
    ctx.arc(sx, 14, 7, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, h - 14, 7, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
}

function finalizeAzulejoCanvas(
  cCol: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);
  const rand = mulberry32(seed);

  bCtx.fillStyle = '#c0c0c0';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#383838';
  rCtx.fillRect(0, 0, w, h);

  const tile = 16;
  for (let ty = 0; ty < h; ty += tile) {
    for (let tx = 0; tx < w; tx += tile) {
      const tint = (rand() - 0.5) * 9;
      ctx.fillStyle =
        tint > 0
          ? `rgba(255,255,255,${(tint / 255).toFixed(3)})`
          : `rgba(28,48,88,${(-tint / 255).toFixed(3)})`;
      ctx.fillRect(tx, ty, tile, tile);
    }
  }

  ctx.strokeStyle = 'rgba(48, 66, 94, 0.22)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#686868';
  bCtx.lineWidth = 1;
  for (let x = 0; x < w; x += tile) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, h);
    bCtx.stroke();
  }
  for (let y = 0; y < h; y += tile) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(w, y);
    bCtx.stroke();
  }

  const map = createBudgetedCanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = createBudgetedCanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = getPreferredAnisotropy();

  const roughnessMap = createBudgetedCanvasTexture(cRough);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = getPreferredAnisotropy();

  return { map, bumpMap, roughnessMap };
}

function makeCarmoAzulejoNaveMaps() {
  const w = 1024;
  const h = 512;
  const [cCol, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(0, 0, w, h);

  // 3 distinct framed mural panels matching East nave bays (portal bay + 2 great nave panels)
  paintAzulejoScenePanel(ctx, 4, 210, h, false);
  paintAzulejoScenePanel(ctx, 218, 610, h, true);
  paintAzulejoScenePanel(ctx, 618, 1020, h, true);

  return finalizeAzulejoCanvas(cCol, ctx, w, h, 1912);
}

function makeCarmoAzulejoRearMaps() {
  const w = 512;
  const h = 256;
  const [cCol, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(0, 0, w, h);

  // 2 matching sacristy/chancel azulejo panels without squished extra borders
  paintAzulejoScenePanel(ctx, 4, 252, h, false);
  paintAzulejoScenePanel(ctx, 260, 508, h, false);

  return finalizeAzulejoCanvas(cCol, ctx, w, h, 1913);
}

function makeTowerPatternAzulejoMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#eceff3';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c0c0c0';
  bCtx.fillRect(0, 0, size, size);

  const cell = 32;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const cx = x + cell * 0.5;
      const cy = y + cell * 0.5;
      ctx.fillStyle = '#3868aa';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      for (const [dx, dy] of [
        [8, 0],
        [-8, 0],
        [0, 8],
        [0, -8],
      ]) {
        ctx.fillStyle = 'rgba(56, 104, 170, 0.45)';
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(42, 82, 144, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
    }
  }

  ctx.strokeStyle = 'rgba(65, 75, 92, 0.25)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#686868';
  bCtx.lineWidth = 1;
  for (let i = 0; i < size; i += cell) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i, size);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, i);
    bCtx.lineTo(size, i);
    bCtx.stroke();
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

function makeTerracottaTileMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1628);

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
      const shift = (rand() - 0.5) * 20;
      const tr = Math.min(220, Math.max(85, Math.round(156 + shift)));
      const tg = Math.min(155, Math.max(45, Math.round(70 + shift * 0.55)));
      const tb = Math.min(120, Math.max(25, Math.round(42 + shift * 0.35)));

      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.72)},${Math.round(tg * 0.72)},${Math.round(tb * 0.72)})`);
      g.addColorStop(0.45, `rgb(${Math.min(255, Math.round(tr * 1.07))},${Math.min(255, Math.round(tg * 1.07))},${Math.min(255, Math.round(tb * 1.07))})`);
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

function makeCarvedWoodDoorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#472a18';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#25140b';
  ctx.fillRect(126, 0, 4, 512);

  for (const lx of [16, 140]) {
    for (const [py, ph] of [
      [26, 132],
      [182, 168],
      [374, 112],
    ]) {
      ctx.fillStyle = '#311b0f';
      ctx.fillRect(lx, py, 100, ph);
      ctx.fillStyle = '#5c3822';
      ctx.fillRect(lx + 6, py + 6, 88, ph - 12);
      ctx.fillStyle = '#432717';
      ctx.fillRect(lx + 14, py + 14, 72, ph - 28);
    }
  }

  const tex = createBudgetedCanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = getPreferredAnisotropy();
  return tex;
}

// ---------- PUBLIC API / EXPORTS

export function createIgrejaDoCarmoPalette(m: CityMaterials): IgrejaDoCarmoPalette {
  const gMaps = makePortoGraniteMaps();
  const naveAzMaps = makeCarmoAzulejoNaveMaps();
  const rearAzMaps = makeCarmoAzulejoRearMaps();
  const towerAzMaps = makeTowerPatternAzulejoMaps();
  const roofMaps = makeTerracottaTileMaps();
  const woodDoorTex = makeCarvedWoodDoorTexture();

  const graniteBody = new THREE.MeshStandardMaterial({
    map: gMaps.map,
    bumpMap: gMaps.bumpMap,
    bumpScale: 0.04,
    roughness: 0.87,
    metalness: 0.03,
  });

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#b4ab9c');
  graniteTrim.roughness = 0.82;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#7a7267');
  graniteDark.roughness = 0.9;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#eae5da');
  plasterWall.roughness = 0.86;

  // Evangelist statues: carved weathered granite matching im7
  const statueStone = m.granite.clone();
  statueStone.color.set('#b5ada0');
  statueStone.roughness = 0.78;

  // Shaded ground-floor prophet statues & Santa Ana: pale marble/limestone
  const nicheMarble = m.whitePlaster.clone();
  nicheMarble.color.set('#dcd6ca');
  nicheMarble.roughness = 0.72;

  const azulejoNave = new THREE.MeshStandardMaterial({
    map: naveAzMaps.map,
    bumpMap: naveAzMaps.bumpMap,
    bumpScale: 0.02,
    roughnessMap: naveAzMaps.roughnessMap,
    roughness: 0.28,
    metalness: 0.06,
  });

  const azulejoRear = new THREE.MeshStandardMaterial({
    map: rearAzMaps.map,
    bumpMap: rearAzMaps.bumpMap,
    bumpScale: 0.02,
    roughnessMap: rearAzMaps.roughnessMap,
    roughness: 0.28,
    metalness: 0.06,
  });

  const azulejoPattern = new THREE.MeshStandardMaterial({
    map: towerAzMaps.map,
    bumpMap: towerAzMaps.bumpMap,
    bumpScale: 0.02,
    roughness: 0.3,
    metalness: 0.06,
  });

  const roofClay = new THREE.MeshStandardMaterial({
    map: roofMaps.map,
    bumpMap: roofMaps.bumpMap,
    bumpScale: 0.045,
    roughness: 0.78,
    metalness: 0.03,
  });

  const roofRidge = new THREE.MeshStandardMaterial({
    color: '#9c462a',
    roughness: 0.76,
    metalness: 0.04,
  });

  const woodDoor = new THREE.MeshStandardMaterial({
    map: woodDoorTex,
    roughness: 0.72,
    metalness: 0.06,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#22303c');
  windowGlass.roughness = 0.18;
  windowGlass.metalness = 0.36;

  const sanctuaryGlass = m.stadiumTranslucent.clone();
  sanctuaryGlass.color.set('#9ec2d8');
  sanctuaryGlass.roughness = 0.14;
  sanctuaryGlass.metalness = 0.12;
  sanctuaryGlass.opacity = 0.62;

  // Warm shadowed stone niche interior rather than pitch-black cavities
  const recessDark = new THREE.MeshStandardMaterial({
    color: '#342f2a',
    roughness: 0.94,
    metalness: 0.03,
  });

  const pavingApron = m.calcada.clone();
  pavingApron.color.set('#969086');
  pavingApron.roughness = 0.9;

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    statueStone,
    nicheMarble,
    azulejoNave,
    azulejoRear,
    azulejoPattern,
    roofClay,
    roofRidge,
    woodDoor,
    windowGlass,
    sanctuaryGlass,
    recessDark,
    pavingApron,
    ironWork: m.wroughtIron,
    bronze: m.bronze,
  };
}
