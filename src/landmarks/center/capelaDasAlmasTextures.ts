/**
 * @file capelaDasAlmasTextures.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Capela das Almas.
 *
 * @description
 * Synthesizes dressed and plinth granite, terracotta barrel tiles, carved timber doors, stained glass,
 * stone coat-of-arms relief, and hand-painted cobalt azulejo panels for every facade bay. All
 * textures remain non-shared for clean HMR disposal.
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

export interface CapelaDasAlmasPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  cupolaPlaster: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  woodDoor: THREE.MeshStandardMaterial;
  stainedGlass: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  pavingApron: THREE.MeshStandardMaterial;
  coatOfArms: THREE.MeshStandardMaterial;
  bellYoke: THREE.MeshStandardMaterial;
  azFrontLeftCol: THREE.MeshStandardMaterial;
  azFrontRightCol: THREE.MeshStandardMaterial;
  azFrontLeftBay: THREE.MeshStandardMaterial;
  azFrontSpandrel: THREE.MeshStandardMaterial;
  azFrontCartouche: THREE.MeshStandardMaterial;
  azFrontTympanum: THREE.MeshStandardMaterial;
  azTowerFrieze: THREE.MeshStandardMaterial;
  azTowerBelfry: THREE.MeshStandardMaterial;
  azSouthNave: THREE.MeshStandardMaterial;
  azSouthChancel: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bronze: THREE.Material;
}

// ---------- HELPER FUNCTIONS

function makeCapelaGraniteMaps(isPlinth: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(isPlinth ? 1780 : 1801);

  const cols = isPlinth ? 6 : 8;
  const rows = isPlinth ? 4 : 12;
  const cw = size / cols;
  const rh = size / rows;

  const baseR = isPlinth ? 168 : 148;
  const baseG = isPlinth ? 161 : 140;
  const baseB = isPlinth ? 148 : 128;

  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + xOff;
      const y = r * rh;
      const delta = (rand() - 0.5) * 20;
      const warm = (rand() - 0.5) * 8;
      const rr = Math.min(255, Math.max(0, Math.round(baseR + delta + warm)));
      const gg = Math.min(255, Math.max(0, Math.round(baseG + delta)));
      const bb = Math.min(255, Math.max(0, Math.round(baseB + delta - warm * 0.5)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x, y, cw + 0.5, rh + 0.5);

      const bv = Math.round(166 + (rand() - 0.5) * 24);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw + 0.5, rh + 0.5);
    }
  }

  for (let i = 0; i < 38; i++) {
    const sx = rand() * size;
    const sw = 4 + rand() * 14;
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(38, 34, 29, 0.16)');
    grad.addColorStop(0.55, 'rgba(38, 34, 29, 0.04)');
    grad.addColorStop(1, 'rgba(38, 34, 29, 0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, sw, size);
  }

  for (let i = 0; i < 12000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.48 ? 'rgba(30,27,24,0.14)' : 'rgba(232,226,214,0.10)';
    ctx.fillRect(px, py, 2, 2);
  }

  ctx.fillStyle = 'rgba(54,49,42,0.72)';
  bCtx.fillStyle = '#2a2a2a';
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

function makeTerracottaTileMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1929);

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
      const tr = Math.min(225, Math.max(95, Math.round(168 + shift)));
      const tg = Math.min(155, Math.max(52, Math.round(78 + shift * 0.55)));
      const tb = Math.min(120, Math.max(30, Math.round(47 + shift * 0.35)));

      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.7)},${Math.round(tg * 0.7)},${Math.round(tb * 0.7)})`);
      g.addColorStop(0.45, `rgb(${Math.min(255, Math.round(tr * 1.08))},${Math.min(255, Math.round(tg * 1.08))},${Math.min(255, Math.round(tb * 1.08))})`);
      g.addColorStop(1.0, `rgb(${Math.round(tr * 0.66)},${Math.round(tg * 0.66)},${Math.round(tb * 0.66)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);

      const bg = bCtx.createLinearGradient(x0, 0, x1, 0);
      bg.addColorStop(0.0, '#404040');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1.0, '#363636');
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

function makeMainDoorMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 1024;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);

  ctx.fillStyle = '#252b29';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#181c1b';
  ctx.fillRect(251, 0, 10, h);
  bCtx.fillStyle = '#b8b8b8';
  bCtx.fillRect(250, 0, 12, h);

  ctx.fillStyle = '#333937';
  ctx.fillRect(10, 268, w - 20, 14);
  bCtx.fillStyle = '#dcdcdc';
  bCtx.fillRect(10, 268, w - 20, 14);

  for (const lx of [28, 276]) {
    const pw = 208;
    ctx.fillStyle = '#1d2221';
    ctx.fillRect(lx, 32, pw, 212);
    ctx.strokeStyle = '#3e4643';
    ctx.lineWidth = 6;
    ctx.strokeRect(lx + 10, 42, pw - 20, 192);
    bCtx.fillStyle = '#505050';
    bCtx.fillRect(lx + 10, 42, pw - 20, 192);

    const rcx = lx + pw * 0.5;
    const rcy = 138;
    for (let p = 0; p < 16; p++) {
      const ang = (p / 16) * Math.PI * 2;
      ctx.fillStyle = '#3d4542';
      bCtx.fillStyle = '#d4d4d4';
      ctx.beginPath();
      ctx.ellipse(rcx + Math.cos(ang) * 30, rcy + Math.sin(ang) * 30, 18, 7, ang, 0, Math.PI * 2);
      ctx.fill();
      bCtx.beginPath();
      bCtx.ellipse(rcx + Math.cos(ang) * 30, rcy + Math.sin(ang) * 30, 18, 7, ang, 0, Math.PI * 2);
      bCtx.fill();
    }
    ctx.fillStyle = '#48514e';
    ctx.beginPath();
    ctx.arc(rcx, rcy, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1c2120';
    ctx.fillRect(lx, 312, pw, 470);
    ctx.strokeStyle = '#39403e';
    ctx.lineWidth = 6;
    ctx.strokeRect(lx + 12, 324, pw - 24, 446);
    ctx.fillStyle = '#2d3331';
    ctx.fillRect(lx + 24, 338, pw - 48, 418);
    ctx.strokeStyle = '#444c4a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(rcx, 547, 26, 46, 0, 0, Math.PI * 2);
    ctx.stroke();

    bCtx.fillStyle = '#585858';
    bCtx.fillRect(lx + 12, 324, pw - 24, 446);
    bCtx.fillStyle = '#b4b4b4';
    bCtx.fillRect(lx + 24, 338, pw - 48, 418);
    bCtx.fillStyle = '#dcdcdc';
    bCtx.beginPath();
    bCtx.ellipse(rcx, 547, 24, 44, 0, 0, Math.PI * 2);
    bCtx.fill();

    ctx.fillStyle = '#1c2120';
    ctx.fillRect(lx, 808, pw, 186);
    ctx.strokeStyle = '#39403e';
    ctx.lineWidth = 6;
    ctx.strokeRect(lx + 12, 820, pw - 24, 162);
    ctx.fillStyle = '#38403d';
    ctx.beginPath();
    ctx.arc(rcx, 901, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = createBudgetedCanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = createBudgetedCanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = getPreferredAnisotropy();

  return { map, bumpMap };
}

function makeStainedGlassTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const [canvas, ctx] = makeCanvas(w, h);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#273440');
  bg.addColorStop(0.45, '#3b4a52');
  bg.addColorStop(0.75, '#47362f');
  bg.addColorStop(1.0, '#361612');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(195, 208, 190, 0.34)';
  ctx.lineWidth = 4;
  for (const r of [26, 48, 72]) {
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.28, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < 9; i++) {
    const fx = 16 + i * 28;
    const fh = 58 + ((i * 21) % 36);
    const fGrad = ctx.createLinearGradient(fx, h, fx, h - fh);
    fGrad.addColorStop(0.0, '#b0291c');
    fGrad.addColorStop(0.58, '#d45826');
    fGrad.addColorStop(1.0, 'rgba(220, 138, 52, 0.12)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(fx - 14, h);
    ctx.quadraticCurveTo(fx - 6, h - fh * 0.55, fx + (i % 2 === 0 ? 4 : -4), h - fh);
    ctx.quadraticCurveTo(fx + 10, h - fh * 0.5, fx + 14, h);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = '#14181a';
  ctx.lineWidth = 5;
  for (let c = 1; c < 3; c++) {
    const gx = (c / 3) * w;
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let r = 1; r < 5; r++) {
    const gy = (r / 5) * h;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  const tex = createBudgetedCanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = getPreferredAnisotropy();
  return tex;
}

function makeCoatOfArmsMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#aba294';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.fillStyle = '#b9b0a1';
  ctx.strokeStyle = '#756d61';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 86, 106, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  bCtx.fillStyle = '#cfcfcf';
  bCtx.strokeStyle = '#484848';
  bCtx.lineWidth = 9;
  bCtx.beginPath();
  bCtx.ellipse(cx, cy, 86, 106, 0, 0, Math.PI * 2);
  bCtx.fill();
  bCtx.stroke();

  // Subtle carved relief lines (soft granite contrast instead of stark black strokes)
  ctx.strokeStyle = '#7c7366';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 96);
  ctx.lineTo(cx, cy + 96);
  ctx.stroke();

  // Left half: St. Francis crossed arms
  ctx.strokeStyle = '#786f62';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx - 52, cy + 38);
  ctx.lineTo(cx - 16, cy - 36);
  ctx.moveTo(cx - 16, cy + 38);
  ctx.lineTo(cx - 52, cy - 36);
  ctx.stroke();

  // Right half: St. Catherine spoked wheel & sword
  ctx.strokeStyle = '#786f62';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx + 38, cy + 12, 28, 0, Math.PI * 2);
  ctx.stroke();
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + 38, cy + 12);
    ctx.lineTo(cx + 38 + Math.cos(a) * 28, cy + 12 + Math.sin(a) * 28);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx + 38, cy - 62);
  ctx.lineTo(cx + 38, cy + 56);
  ctx.stroke();

  const map = createBudgetedCanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = createBudgetedCanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = getPreferredAnisotropy();

  return { map, bumpMap };
}

// ---------- PAINTERLY EDUARDO LEITE 1929 AZULEJO TEXTURES

function paintPuttoWinged(ctx: CanvasRenderingContext2D, cx: number, cy: number, sc = 1.0): void {
  ctx.fillStyle = 'rgba(28, 69, 138, 0.58)';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + sgn * 8 * sc, cy);
    ctx.bezierCurveTo(cx + sgn * 24 * sc, cy - 22 * sc, cx + sgn * 48 * sc, cy - 12 * sc, cx + sgn * 42 * sc, cy + 4 * sc);
    ctx.bezierCurveTo(cx + sgn * 32 * sc, cy + 12 * sc, cx + sgn * 16 * sc, cy + 6 * sc, cx + sgn * 8 * sc, cy + 4 * sc);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#edf1f6';
  ctx.strokeStyle = 'rgba(23, 60, 126, 0.82)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 8.5 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function paintBaroqueOrnamentFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  withPutti = true
): void {
  // Rich outer cobalt scroll framing band without flat single-line outlines
  const pad = Math.min(28, w * 0.08);
  ctx.fillStyle = 'rgba(26, 67, 138, 0.16)';
  ctx.fillRect(x, y, w, pad);
  ctx.fillRect(x, y + h - pad, w, pad);
  ctx.fillRect(x, y + pad, pad, h - pad * 2);
  ctx.fillRect(x + w - pad, y + pad, pad, h - pad * 2);

  ctx.strokeStyle = '#184289';
  ctx.lineWidth = Math.max(4, w * 0.016);
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  ctx.strokeStyle = '#2f65b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + pad, y + pad, w - pad * 2, h - pad * 2);

  // Acanthus scroll garlands along border edges
  ctx.fillStyle = 'rgba(27, 68, 138, 0.56)';
  for (let yy = y + pad + 18; yy < y + h - pad - 12; yy += 30) {
    for (const sx of [x + pad * 0.5, x + w - pad * 0.5]) {
      ctx.beginPath();
      ctx.ellipse(sx, yy, pad * 0.34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let xx = x + pad + 18; xx < x + w - pad - 12; xx += 32) {
    for (const sy of [y + pad * 0.5, y + h - pad * 0.5]) {
      ctx.beginPath();
      ctx.ellipse(xx, sy, 12, pad * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (withPutti && w > 170) {
    paintPuttoWinged(ctx, x + w * 0.5, y + pad * 0.72, 0.85);
    paintPuttoWinged(ctx, x + pad * 1.15, y + h - pad * 0.85, 0.8);
    paintPuttoWinged(ctx, x + w - pad * 1.15, y + h - pad * 0.85, 0.8);
  }
}

function paintSoftAtmosphericWash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  visionX: number,
  visionY: number,
  rayTargetX?: number,
  rayTargetY?: number
): void {
  // Soft feathered radial sky/cloud atmosphere (zero sharp rectangular edges!)
  const rad = Math.max(w, h) * 0.55;
  const wash = ctx.createRadialGradient(visionX, visionY, 10, visionX, visionY, rad);
  wash.addColorStop(0.0, 'rgba(246, 249, 253, 0.96)');
  wash.addColorStop(0.45, 'rgba(78, 125, 188, 0.22)');
  wash.addColorStop(0.85, 'rgba(48, 92, 160, 0.14)');
  wash.addColorStop(1.0, 'rgba(48, 92, 160, 0.0)');
  ctx.fillStyle = wash;
  ctx.fillRect(x, y, w, h);

  // Delicate sunbeam washes
  ctx.strokeStyle = 'rgba(34, 78, 145, 0.18)';
  ctx.lineWidth = 2;
  if (rayTargetX !== undefined && rayTargetY !== undefined) {
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(visionX, visionY);
      ctx.lineTo(rayTargetX + k * 14, rayTargetY + k * 6);
      ctx.stroke();
    }
  } else {
    for (let a = -0.95; a <= 0.95; a += 0.18) {
      ctx.beginPath();
      ctx.moveTo(visionX, visionY);
      ctx.lineTo(visionX + Math.sin(a) * w * 0.36, visionY + Math.cos(a) * h * 0.36);
      ctx.stroke();
    }
  }

  // Fluffy layered Baroque clouds
  for (const [ox, oy, r] of [
    [-34, 10, 32],
    [34, 10, 32],
    [0, -8, 36],
  ]) {
    const cg = ctx.createRadialGradient(visionX + ox, visionY + oy, 4, visionX + ox, visionY + oy, r);
    cg.addColorStop(0.0, 'rgba(248, 251, 254, 0.96)');
    cg.addColorStop(0.75, 'rgba(68, 114, 178, 0.22)');
    cg.addColorStop(1.0, 'rgba(68, 114, 178, 0.0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(visionX + ox, visionY + oy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBaroqueCartouche(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number
): void {
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.58);
  g.addColorStop(0.0, '#f3f6fa');
  g.addColorStop(0.72, 'rgba(224, 232, 245, 0.92)');
  g.addColorStop(1.0, 'rgba(28, 70, 140, 0.42)');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#184289';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Scrolled C-volutes hugging cartouche ends
  ctx.strokeStyle = '#2d62b5';
  ctx.lineWidth = 2.5;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + sgn * (w * 0.44), cy, h * 0.28, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintDrapedSaint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sc: number,
  kneeling = false,
  withHalo = false
): void {
  // Naturalistic billowing robe folds (curved shoulders, sleeves, soft gradient shading)
  const rob = ctx.createLinearGradient(x - 20 * sc, y - 46 * sc, x + 20 * sc, y + 34 * sc);
  rob.addColorStop(0.0, 'rgba(34, 77, 148, 0.85)');
  rob.addColorStop(0.55, 'rgba(24, 59, 120, 0.72)');
  rob.addColorStop(1.0, 'rgba(65, 112, 178, 0.58)');
  ctx.fillStyle = rob;

  ctx.beginPath();
  if (kneeling) {
    ctx.moveTo(x - 26 * sc, y + 22 * sc);
    ctx.bezierCurveTo(x - 22 * sc, y - 4 * sc, x - 14 * sc, y - 28 * sc, x, y - 34 * sc);
    ctx.bezierCurveTo(x + 12 * sc, y - 28 * sc, x + 16 * sc, y - 4 * sc, x + 22 * sc, y + 22 * sc);
    ctx.quadraticCurveTo(x, y + 28 * sc, x - 26 * sc, y + 22 * sc);
  } else {
    ctx.moveTo(x - 16 * sc, y + 34 * sc);
    ctx.bezierCurveTo(x - 18 * sc, y + 4 * sc, x - 14 * sc, y - 26 * sc, x, y - 36 * sc);
    ctx.bezierCurveTo(x + 14 * sc, y - 26 * sc, x + 18 * sc, y + 4 * sc, x + 16 * sc, y + 34 * sc);
    ctx.quadraticCurveTo(x, y + 39 * sc, x - 16 * sc, y + 34 * sc);
  }
  ctx.closePath();
  ctx.fill();

  // Subtle highlight drapery folds
  ctx.strokeStyle = 'rgba(238, 243, 250, 0.55)';
  ctx.lineWidth = 2 * sc;
  ctx.beginPath();
  ctx.moveTo(x - 4 * sc, y - 22 * sc);
  ctx.quadraticCurveTo(x - 8 * sc, y + 4 * sc, x - 5 * sc, y + 22 * sc);
  ctx.moveTo(x + 5 * sc, y - 18 * sc);
  ctx.quadraticCurveTo(x + 9 * sc, y + 6 * sc, x + 7 * sc, y + 22 * sc);
  ctx.stroke();

  if (withHalo) {
    ctx.strokeStyle = 'rgba(28, 69, 138, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 44 * sc, 13 * sc, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#eff3f8';
  ctx.strokeStyle = '#184084';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y - 44 * sc, 7 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function paintRollingTerrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  yHorizon: number,
  w: number,
  yBot: number
): void {
  const g = ctx.createLinearGradient(0, yHorizon, 0, yBot);
  g.addColorStop(0.0, 'rgba(54, 98, 165, 0.24)');
  g.addColorStop(0.6, 'rgba(34, 74, 138, 0.32)');
  g.addColorStop(1.0, 'rgba(34, 74, 138, 0.08)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, yBot);
  ctx.lineTo(x, yHorizon + 22);
  ctx.bezierCurveTo(x + w * 0.3, yHorizon - 18, x + w * 0.65, yHorizon + 24, x + w, yHorizon);
  ctx.lineTo(x + w, yBot);
  ctx.closePath();
  ctx.fill();
}

function paintBaroqueWindowCollar(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const cx = 0.5 * (x0 + x1);
  const padX = (x1 - x0) * 0.58;
  const padTop = 64;
  const padBot = 68;

  // Feathered cobalt acanthus scroll halo around the window reveal
  const g = ctx.createRadialGradient(cx, 0.5 * (y0 + y1), (x1 - x0) * 0.35, cx, 0.5 * (y0 + y1), (x1 - x0) * 1.15);
  g.addColorStop(0.0, 'rgba(24, 65, 136, 0.34)');
  g.addColorStop(0.75, 'rgba(38, 84, 158, 0.16)');
  g.addColorStop(1.0, 'rgba(38, 84, 158, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(x0 - padX * 1.2, y0 - padTop * 1.2, (x1 - x0) + padX * 2.4, (y1 - y0) + padTop + padBot);

  ctx.strokeStyle = '#174086';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x0 - padX * 0.55, y0 - 10);
  ctx.bezierCurveTo(x0 - padX, y0 - padTop, cx - 30, y0 - padTop * 1.1, cx, y0 - padTop * 0.92);
  ctx.bezierCurveTo(cx + 30, y0 - padTop * 1.1, x1 + padX, y0 - padTop, x1 + padX * 0.55, y0 - 10);
  ctx.lineTo(x1 + padX * 0.68, y1 + 14);
  ctx.bezierCurveTo(x1 + padX * 0.85, y1 + padBot, cx + 22, y1 + padBot, cx, y1 + padBot * 0.82);
  ctx.bezierCurveTo(cx - 22, y1 + padBot, x0 - padX * 0.85, y1 + padBot, x0 - padX * 0.68, y1 + 14);
  ctx.closePath();
  ctx.stroke();

  paintPuttoWinged(ctx, cx, y0 - padTop * 0.58, 0.92);
  paintPuttoWinged(ctx, x0 - padX * 0.52, y0 + 16, 0.72);
  paintPuttoWinged(ctx, x1 + padX * 0.52, y0 + 16, 0.72);
  paintBaroqueCartouche(ctx, cx, y1 + padBot * 0.42, (x1 - x0) * 0.85, 32);
}

function finalizeAzulejoMaps(
  cCol: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tileCols: number,
  tileRows: number,
  seed: number
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);
  const rand = mulberry32(seed);

  bCtx.fillStyle = '#c4c4c4';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#323232';
  rCtx.fillRect(0, 0, w, h);

  const cellW = w / tileCols;
  const cellH = h / tileRows;

  for (let r = 0; r < tileRows; r++) {
    const ty = r * cellH;
    for (let c = 0; c < tileCols; c++) {
      const tx = c * cellW;
      const tint = (rand() - 0.5) * 14;
      ctx.fillStyle =
        tint > 0
          ? `rgba(255,255,255,${(tint / 255).toFixed(3)})`
          : `rgba(24,48,92,${(-tint / 255).toFixed(3)})`;
      ctx.fillRect(tx, ty, cellW + 0.5, cellH + 0.5);
    }
  }

  ctx.strokeStyle = 'rgba(60, 82, 114, 0.24)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#626262';
  bCtx.lineWidth = 1.2;
  rCtx.strokeStyle = '#888888';
  rCtx.lineWidth = 1.2;

  for (let c = 0; c <= tileCols; c++) {
    const gx = Math.round(c * cellW);
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    bCtx.beginPath(); bCtx.moveTo(gx, 0); bCtx.lineTo(gx, h); bCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(gx, 0); rCtx.lineTo(gx, h); rCtx.stroke();
  }
  for (let r = 0; r <= tileRows; r++) {
    const gy = Math.round(r * cellH);
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    bCtx.beginPath(); bCtx.moveTo(0, gy); bCtx.lineTo(w, gy); bCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(0, gy); rCtx.lineTo(w, gy); rCtx.stroke();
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

function makeAzulejoMaterialFromPainter(
  w: number,
  h: number,
  tileCols: number,
  tileRows: number,
  seed: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.MeshStandardMaterial {
  const [cCol, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#edf1f6';
  ctx.fillRect(0, 0, w, h);
  paint(ctx, w, h);
  const maps = finalizeAzulejoMaps(cCol, ctx, w, h, tileCols, tileRows, seed);
  return new THREE.MeshStandardMaterial({
    map: maps.map,
    bumpMap: maps.bumpMap,
    bumpScale: 0.018,
    roughnessMap: maps.roughnessMap,
    roughness: 0.25,
    metalness: 0.05,
  });
}

function paintFrontMainLeftPanel(ctx: CanvasRenderingContext2D, w: number): void {
  // Upper Half: Almas do Purgatório
  paintSoftAtmosphericWash(ctx, 20, 36, w - 40, 480, w * 0.5, 195);
  paintRollingTerrain(ctx, 28, 390, w - 56, 500);
  paintBaroqueOrnamentFrame(ctx, 10, 14, w - 20, 514, true);
  paintBaroqueCartouche(ctx, w * 0.5, 72, 175, 48);
  paintDrapedSaint(ctx, w * 0.5, 195, 0.92, false, true);
  for (const px of [w * 0.28, w * 0.5, w * 0.72]) {
    paintDrapedSaint(ctx, px, 390, 0.78, true, false);
  }

  // Lower Half: Stigmatization of St. Francis of Assisi
  paintSoftAtmosphericWash(ctx, 20, 560, w - 40, 680, w * 0.7, 650, w * 0.34, 860);
  paintRollingTerrain(ctx, 28, 920, w - 56, 1180);
  paintBaroqueOrnamentFrame(ctx, 10, 540, w - 20, 722, true);
  paintBaroqueCartouche(ctx, w * 0.5, 590, 165, 44);
  paintPuttoWinged(ctx, w * 0.7, 650, 1.32);
  paintDrapedSaint(ctx, w * 0.34, 920, 1.36, true, true);
  paintDrapedSaint(ctx, w * 0.68, 960, 1.05, true, false);
  paintBaroqueCartouche(ctx, w * 0.5, 1185, 155, 52);
}

function paintFrontMainRightPanel(ctx: CanvasRenderingContext2D, w: number): void {
  // Upper Half: Adoration of the Blessed Sacrament / Monstrance
  paintSoftAtmosphericWash(ctx, 20, 36, w - 40, 480, w * 0.5, 250);
  paintRollingTerrain(ctx, 28, 390, w - 56, 500);
  paintBaroqueOrnamentFrame(ctx, 10, 14, w - 20, 514, true);
  paintBaroqueCartouche(ctx, w * 0.5, 72, 165, 48);
  ctx.strokeStyle = '#173f84';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w * 0.5, 255, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#19458e';
  ctx.fillRect(w * 0.5 - 6, 295, 12, 74);
  ctx.fillRect(w * 0.5 - 24, 364, 48, 12);
  paintDrapedSaint(ctx, w * 0.27, 360, 0.94, true, false);
  paintDrapedSaint(ctx, w * 0.73, 360, 0.94, true, false);

  // Lower Half: Coronation of St. Catherine
  paintSoftAtmosphericWash(ctx, 20, 560, w - 40, 680, w * 0.5, 670);
  paintRollingTerrain(ctx, 28, 920, w - 56, 1180);
  paintBaroqueOrnamentFrame(ctx, 10, 540, w - 20, 722, true);
  paintBaroqueCartouche(ctx, w * 0.5, 590, 165, 44);
  paintDrapedSaint(ctx, w * 0.48, 920, 1.3, true, true);
  paintDrapedSaint(ctx, w * 0.28, 860, 0.92, false, false);
  paintDrapedSaint(ctx, w * 0.72, 860, 0.92, false, false);
  ctx.strokeStyle = '#173e82';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(w * 0.64, 1030, 32, 0, Math.PI * 2);
  ctx.stroke();
  paintBaroqueCartouche(ctx, w * 0.5, 1185, 155, 52);
}

function paintFrontLeftBayPanel(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  paintSoftAtmosphericWash(ctx, 20, 20, w - 40, 420, w * 0.5, 180);
  paintSoftAtmosphericWash(ctx, 20, 560, w - 40, 440, w * 0.5, 760);
  paintBaroqueOrnamentFrame(ctx, 10, 14, w - 20, h - 28, true);
  paintBaroqueCartouche(ctx, w * 0.5, 140, 215, 78);
  paintPuttoWinged(ctx, w * 0.3, 285, 1.1);
  paintPuttoWinged(ctx, w * 0.7, 285, 1.1);
  paintBaroqueCartouche(ctx, w * 0.5, 760, 255, 190);
  paintPuttoWinged(ctx, w * 0.5, 760, 1.35);
  paintPuttoWinged(ctx, w * 0.22, 865, 1.05);
  paintPuttoWinged(ctx, w * 0.78, 865, 1.05);
}

function paintSouthNaveWall(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Exact 3-bay layout aligned with buildSouthNaveAndChancelWalls (naveW = 13.90, naveH = 10.40):
  // Bay 1 (0..w/3): solid two-tier scenes; Bay 2 (w/3..2w/3): Window 1; Bay 3 (2w/3..w): Window 2.
  // Window holes span v = 0.606..0.837 from bottom -> canvas y = 0.163*h .. 0.394*h!
  const bayW = w / 3;
  const midY = h * 0.49;

  // Bay 1: Pope Honorius III above, Death of St. Francis classical colonnade below
  paintSoftAtmosphericWash(ctx, 20, 24, bayW - 40, midY - 40, bayW * 0.5, 150);
  paintRollingTerrain(ctx, 24, midY - 125, bayW - 48, midY - 16);
  paintBaroqueOrnamentFrame(ctx, 10, 12, bayW - 18, midY - 22, true);
  paintBaroqueCartouche(ctx, bayW * 0.5, 68, 165, 48);
  paintDrapedSaint(ctx, bayW * 0.44, 245, 1.12, false, true);
  paintDrapedSaint(ctx, bayW * 0.66, 275, 0.98, true, false);

  paintSoftAtmosphericWash(ctx, 20, midY + 18, bayW - 40, h - midY - 40, bayW * 0.5, midY + 130);
  paintRollingTerrain(ctx, 24, h - 190, bayW - 48, h - 18);
  paintBaroqueOrnamentFrame(ctx, 10, midY + 4, bayW - 18, h - midY - 16, true);
  // Classical arched pavilion columns in Death of St. Francis scene (soft painted arches, no wireframe boxes!)
  ctx.strokeStyle = 'rgba(26, 66, 136, 0.68)';
  ctx.lineWidth = 4;
  for (let c = 0; c < 3; c++) {
    const ax = 92 + c * ((bayW - 184) / 2);
    ctx.beginPath();
    ctx.arc(ax, midY + 185, 36, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(26, 66, 136, 0.25)';
    ctx.fillRect(ax - 38, midY + 185, 8, 110);
    ctx.fillRect(ax + 30, midY + 185, 8, 110);
  }
  paintDrapedSaint(ctx, bayW * 0.5, h - 135, 1.1, true, true);
  paintDrapedSaint(ctx, bayW * 0.3, h - 130, 0.92, true, false);
  paintDrapedSaint(ctx, bayW * 0.7, h - 130, 0.92, true, false);

  // Bays 2 & 3: Upper Window Baroque Collars + Lower Narrative Scenes
  const winY0 = h * 0.163;
  const winY1 = h * 0.394;
  const winHalfW = w * 0.049;

  for (let b = 1; b <= 2; b++) {
    const bx = b * bayW;
    const wcx = bx + bayW * 0.5;
    paintBaroqueOrnamentFrame(ctx, bx + 8, 12, bayW - 16, midY - 22, false);
    paintBaroqueWindowCollar(ctx, wcx - winHalfW, winY0, wcx + winHalfW, winY1);

    paintSoftAtmosphericWash(ctx, bx + 20, midY + 18, bayW - 40, h - midY - 40, wcx, midY + 145);
    paintRollingTerrain(ctx, bx + 24, h - 185, bayW - 48, h - 18);
    paintBaroqueOrnamentFrame(ctx, bx + 8, midY + 4, bayW - 16, h - midY - 16, true);
    paintBaroqueCartouche(ctx, wcx, midY + 62, 160, 62);
    for (const fx of [0.28, 0.46, 0.62, 0.76]) {
      paintDrapedSaint(ctx, bx + bayW * fx, h - 130, fx === 0.46 ? 1.15 : 0.92, fx === 0.62, fx === 0.46);
    }
  }
}

function paintSouthChancelWall(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Exact 3-bay layout aligned with Body 2 Chancel (chancW = 9.05, chancH = 8.40):
  // Left & Right bays: lower window (y = 0.536*h .. 0.827*h) with upper vertical medallion above
  // Center bay: upper window (y = 0.161*h .. 0.417*h) with lower arched narrative panel below
  const bW = w / 3;
  const winHalfW = w * 0.0685;

  for (const b of [0, 2]) {
    const bx = b * bW;
    const wcx = bx + bW * 0.5;
    paintSoftAtmosphericWash(ctx, bx + 18, 28, bW - 36, h * 0.44, wcx, 160);
    paintBaroqueOrnamentFrame(ctx, bx + 8, 12, bW - 16, h - 24, true);
    paintBaroqueCartouche(ctx, wcx, 84, 145, 50);
    paintDrapedSaint(ctx, wcx, h * 0.34, 1.05, false, true);
    paintBaroqueWindowCollar(ctx, wcx - winHalfW, h * 0.536, wcx + winHalfW, h * 0.827);
  }

  const cx = bW;
  const ccx = cx + bW * 0.5;
  paintSoftAtmosphericWash(ctx, cx + 18, h * 0.46, bW - 36, h * 0.48, ccx, h * 0.62);
  paintRollingTerrain(ctx, cx + 22, h * 0.78, bW - 44, h - 18);
  paintBaroqueOrnamentFrame(ctx, cx + 8, 12, bW - 16, h - 24, true);
  paintBaroqueWindowCollar(ctx, ccx - winHalfW, h * 0.161, ccx + winHalfW, h * 0.417);
  paintBaroqueCartouche(ctx, ccx, h * 0.52, 155, 48);
  paintDrapedSaint(ctx, cx + bW * 0.38, h * 0.8, 1.05, true, false);
  paintDrapedSaint(ctx, cx + bW * 0.64, h * 0.8, 1.05, false, true);
}

// ---------- PUBLIC API / EXPORTS

export function createCapelaDasAlmasPalette(m: CityMaterials): CapelaDasAlmasPalette {
  const gWall = makeCapelaGraniteMaps(false);
  const gPlinth = makeCapelaGraniteMaps(true);
  const roofMaps = makeTerracottaTileMaps();
  const doorMaps = makeMainDoorMaps();
  const coatMaps = makeCoatOfArmsMaps();
  const stainedTex = makeStainedGlassTexture();

  const graniteBody = new THREE.MeshStandardMaterial({
    map: gWall.map,
    bumpMap: gWall.bumpMap,
    bumpScale: 0.036,
    roughness: 0.87,
    metalness: 0.03,
  });

  const graniteTrim = new THREE.MeshStandardMaterial({
    map: gPlinth.map,
    bumpMap: gPlinth.bumpMap,
    bumpScale: 0.03,
    color: '#c2bab0',
    roughness: 0.82,
    metalness: 0.03,
  });

  const graniteDark = new THREE.MeshStandardMaterial({
    map: gPlinth.map,
    bumpMap: gPlinth.bumpMap,
    bumpScale: 0.04,
    color: '#9b9387',
    roughness: 0.9,
    metalness: 0.03,
  });

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#ebe5da');
  plasterWall.roughness = 0.86;

  const cupolaPlaster = m.whitePlaster.clone();
  cupolaPlaster.color.set('#dcd6ca');
  cupolaPlaster.roughness = 0.82;

  const roofClay = new THREE.MeshStandardMaterial({
    map: roofMaps.map,
    bumpMap: roofMaps.bumpMap,
    bumpScale: 0.048,
    roughness: 0.78,
    metalness: 0.03,
  });

  const roofRidge = new THREE.MeshStandardMaterial({
    color: '#a34a2e',
    roughness: 0.76,
    metalness: 0.04,
  });

  const woodDoor = new THREE.MeshStandardMaterial({
    map: doorMaps.map,
    bumpMap: doorMaps.bumpMap,
    bumpScale: 0.035,
    roughness: 0.62,
    metalness: 0.08,
  });

  const stainedGlass = new THREE.MeshStandardMaterial({
    map: stainedTex,
    emissiveMap: stainedTex,
    emissive: '#ffd2a8',
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.26,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2d38');
  windowGlass.roughness = 0.16;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#1b1917',
    roughness: 0.94,
    metalness: 0.03,
  });

  const pavingApron = m.calcada.clone();
  pavingApron.color.set('#9b958a');
  pavingApron.roughness = 0.9;

  const coatOfArms = new THREE.MeshStandardMaterial({
    map: coatMaps.map,
    bumpMap: coatMaps.bumpMap,
    bumpScale: 0.04,
    roughness: 0.82,
    metalness: 0.04,
  });

  const bellYoke = new THREE.MeshStandardMaterial({
    color: '#4c392b',
    roughness: 0.88,
    metalness: 0.06,
  });

  const azFrontLeftCol = makeAzulejoMaterialFromPainter(512, 1280, 18, 69, 19291, paintFrontMainLeftPanel);
  const azFrontRightCol = makeAzulejoMaterialFromPainter(512, 1280, 18, 69, 19292, paintFrontMainRightPanel);
  const azFrontLeftBay = makeAzulejoMaterialFromPainter(512, 1280, 24, 69, 19293, paintFrontLeftBayPanel);

  const azFrontSpandrel = makeAzulejoMaterialFromPainter(384, 256, 18, 14, 19294, (ctx, w, h) => {
    paintSoftAtmosphericWash(ctx, 12, 12, w - 24, h - 24, w * 0.5, h * 0.5);
    paintBaroqueOrnamentFrame(ctx, 8, 8, w - 16, h - 16, true);
    paintBaroqueCartouche(ctx, w * 0.5, h * 0.5, w * 0.62, h * 0.5);
  });

  const azFrontCartouche = makeAzulejoMaterialFromPainter(256, 128, 8, 5, 19295, (ctx, w, h) => {
    paintBaroqueOrnamentFrame(ctx, 4, 4, w - 8, h - 8, false);
    paintBaroqueCartouche(ctx, w * 0.5, h * 0.5, w * 0.68, h * 0.66);
  });

  const azFrontTympanum = makeAzulejoMaterialFromPainter(768, 320, 54, 21, 19296, (ctx, w, h) => {
    paintSoftAtmosphericWash(ctx, 20, 20, w * 0.5 - 20, h - 40, w * 0.26, h * 0.58);
    paintSoftAtmosphericWash(ctx, w * 0.5, 20, w * 0.5 - 20, h - 40, w * 0.74, h * 0.58);
    paintPuttoWinged(ctx, w * 0.25, h * 0.62, 1.55);
    paintPuttoWinged(ctx, w * 0.75, h * 0.62, 1.55);
    paintBaroqueCartouche(ctx, w * 0.34, h * 0.72, 115, 50);
    paintBaroqueCartouche(ctx, w * 0.66, h * 0.72, 115, 50);
  });

  const azTowerFrieze = makeAzulejoMaterialFromPainter(512, 256, 22, 14, 19297, (ctx, w, h) => {
    paintSoftAtmosphericWash(ctx, 16, 16, w - 32, h - 32, w * 0.5, h * 0.45);
    paintBaroqueOrnamentFrame(ctx, 8, 8, w - 16, h - 16, false);
    paintPuttoWinged(ctx, w * 0.22, h * 0.46, 1.2);
    paintPuttoWinged(ctx, w * 0.5, h * 0.42, 1.3);
    paintPuttoWinged(ctx, w * 0.78, h * 0.46, 1.2);
    paintBaroqueCartouche(ctx, w * 0.5, h * 0.76, 230, 42);
  });

  const azTowerBelfry = makeAzulejoMaterialFromPainter(512, 512, 22, 28, 19298, (ctx, w, h) => {
    paintBaroqueOrnamentFrame(ctx, 6, 6, w - 12, h - 12, false);
    paintDrapedSaint(ctx, w * 0.14, h * 0.68, 1.0, false, false);
    paintDrapedSaint(ctx, w * 0.86, h * 0.68, 1.0, false, false);
    paintPuttoWinged(ctx, w * 0.18, h * 0.18, 1.0);
    paintPuttoWinged(ctx, w * 0.82, h * 0.18, 1.0);
  });

  const azSouthNave = makeAzulejoMaterialFromPainter(1536, 1024, 92, 69, 19299, paintSouthNaveWall);
  const azSouthChancel = makeAzulejoMaterialFromPainter(1024, 896, 61, 56, 19300, paintSouthChancelWall);

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    cupolaPlaster,
    roofClay,
    roofRidge,
    woodDoor,
    stainedGlass,
    windowGlass,
    recessDark,
    pavingApron,
    coatOfArms,
    bellYoke,
    azFrontLeftCol,
    azFrontRightCol,
    azFrontLeftBay,
    azFrontSpandrel,
    azFrontCartouche,
    azFrontTympanum,
    azTowerFrieze,
    azTowerBelfry,
    azSouthNave,
    azSouthChancel,
    ironWork: m.wroughtIron,
    bronze: m.bronze,
  };
}

// ---------- PROCEDURAL 3D GEOMETRY HELPERS
