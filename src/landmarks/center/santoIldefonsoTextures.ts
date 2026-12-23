/**
 * @file santoIldefonsoTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Igreja de Santo Ildefonso.
 *
 * @description
 * Synthesizes weathered Porto granite ashlar, crimson-red nave plaster, barrel terracotta roof
 * tiles, Jorge Colaço cobalt-and-white azulejo panels (figurative tower scenes, Latin medallion
 * strips, belfry diamond borders), the carved sunburst double portal door, Latin frieze
 * inscription, Patriarchal-cross stained glass, and mosaic leaded side windows. All textures stay
 * non-shared so HMR district swaps dispose them cleanly.
 *
 * @since 23/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface SantoIldefonsoPalette {
  graniteWall: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  graniteSteps: THREE.MeshStandardMaterial;
  cobble: THREE.MeshStandardMaterial;
  redPlaster: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  azulejoTowerLeft: THREE.MeshStandardMaterial;
  azulejoTowerRight: THREE.MeshStandardMaterial;
  azulejoTowerSide: THREE.MeshStandardMaterial;
  azulejoCenterLeft: THREE.MeshStandardMaterial;
  azulejoCenterRight: THREE.MeshStandardMaterial;
  azulejoBelfryStrip: THREE.MeshStandardMaterial;
  portalDoor: THREE.MeshStandardMaterial;
  inscriptionFrieze: THREE.MeshStandardMaterial;
  centerWindowGlass: THREE.MeshStandardMaterial;
  sideWindowGlass: THREE.MeshStandardMaterial;
  naveWindowGlass: THREE.MeshStandardMaterial;
  nicheBack: THREE.MeshStandardMaterial;
  statueTerracotta: THREE.MeshStandardMaterial;
  bronzeBell: THREE.MeshStandardMaterial;
  goldTrim: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  foliageGreen: THREE.MeshStandardMaterial;
  terracottaPot: THREE.MeshStandardMaterial;
}

// ---------- HELPER FUNCTIONS

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeat = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  return tex;
}

function drawTileGrid(ctx: CanvasRenderingContext2D, w: number, h: number, step: number): void {
  ctx.strokeStyle = 'rgba(72, 92, 118, 0.24)';
  ctx.lineWidth = 1;
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }
}

function drawScrollCorner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sx: number,
  sy: number,
  r: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sx, sy);
  ctx.strokeStyle = '#1e4d96';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.2);
  ctx.quadraticCurveTo(r * 0.7, 0, r * 0.9, r * 0.9);
  ctx.moveTo(r * 0.2, 0);
  ctx.quadraticCurveTo(r * 0.15, r * 0.7, r * 0.75, r * 0.55);
  ctx.stroke();
  ctx.fillStyle = '#3d6fb8';
  ctx.beginPath();
  ctx.arc(r * 0.35, r * 0.35, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function makeGraniteMaps(baseHex: string, seed: number, heavyPatina: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  const base = new THREE.Color(baseHex);
  const rb = Math.round(base.r * 255);
  const gb = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  const cols = 6;
  const rows = 10;
  const cw = size / cols;
  const rh = size / rows;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + xOff;
      const y = r * rh;
      const delta = (rand() - 0.5) * 26;
      const warm = (rand() - 0.5) * 10;
      const rr = Math.min(255, Math.max(0, Math.round(rb + delta + warm)));
      const gg = Math.min(255, Math.max(0, Math.round(gb + delta)));
      const bVal = Math.min(255, Math.max(0, Math.round(bb + delta - warm * 0.5)));
      ctx.fillStyle = `rgb(${rr},${gg},${bVal})`;
      ctx.fillRect(x, y, cw + 0.5, rh + 0.5);
      const bv = Math.round(160 + (rand() - 0.5) * 32);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw + 0.5, rh + 0.5);
    }
  }

  // Authentic dark Porto granite rain patina & subtle moss/lichen streaks
  if (heavyPatina) {
    for (let i = 0; i < 48; i++) {
      const sx = rand() * size;
      const sw = 4 + rand() * 18;
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, 'rgba(38, 35, 30, 0.28)');
      grad.addColorStop(0.55, 'rgba(42, 39, 32, 0.08)');
      grad.addColorStop(1, 'rgba(34, 31, 26, 0.24)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx, 0, sw, size);
    }
    for (let i = 0; i < 18; i++) {
      const mx = rand() * size;
      const my = rand() * size;
      const mr = 10 + rand() * 24;
      const grad = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
      grad.addColorStop(0, 'rgba(92, 98, 72, 0.16)');
      grad.addColorStop(1, 'rgba(92, 98, 72, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crystalline granite mica speckles
  for (let i = 0; i < 15000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.45 ? 'rgba(26,24,20,0.18)' : 'rgba(232,228,218,0.14)';
    ctx.fillRect(px, py, 2, 2);
    bCtx.fillStyle = rand() > 0.5 ? 'rgba(68,68,68,0.2)' : 'rgba(220,220,220,0.18)';
    bCtx.fillRect(px, py, 2, 2);
  }

  for (let r = 0; r < rows; r++) {
    const y = Math.round(r * rh);
    ctx.fillStyle = 'rgba(48, 44, 38, 0.72)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = '#252525';
    bCtx.fillRect(0, y, size, 2);
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = 0; c <= cols; c++) {
      const vx = Math.round(((c * cw + xOff) % size + size) % size);
      ctx.fillStyle = 'rgba(48, 44, 38, 0.65)';
      ctx.fillRect(vx, y, 2, Math.ceil(rh));
      bCtx.fillStyle = '#282828';
      bCtx.fillRect(vx, y, 2, Math.ceil(rh));
    }
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeRedPlasterMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(419);

  // Venetian / oxide crimson plaster visible on east nave & annexes in aerial & front-right photos
  ctx.fillStyle = '#8b3a36';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 60; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 24 + rand() * 72;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, pr);
    const dark = rand() > 0.45;
    grad.addColorStop(0, dark ? 'rgba(66, 20, 18, 0.14)' : 'rgba(176, 86, 76, 0.12)');
    grad.addColorStop(1, 'rgba(139, 58, 54, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 9000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    const v = rand() > 0.5 ? 'rgba(255,220,210,0.06)' : 'rgba(40,12,12,0.08)';
    ctx.fillStyle = v;
    ctx.fillRect(px, py, 2, 2);
    bCtx.fillStyle = rand() > 0.5 ? '#a2a2a2' : '#7e7e7e';
    bCtx.fillRect(px, py, 2, 2);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeTerracottaMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(991);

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
      const shift = (rand() - 0.5) * 26;
      const tr = Math.min(230, Math.max(96, Math.round(176 + shift)));
      const tg = Math.min(165, Math.max(52, Math.round(86 + shift * 0.55)));
      const tb = Math.min(125, Math.max(30, Math.round(54 + shift * 0.4)));

      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.7)},${Math.round(tg * 0.7)},${Math.round(tb * 0.7)})`);
      g.addColorStop(0.45, `rgb(${Math.min(255, Math.round(tr * 1.08))},${Math.min(255, Math.round(tg * 1.08))},${Math.min(255, Math.round(tb * 1.08))})`);
      g.addColorStop(1.0, `rgb(${Math.round(tr * 0.65)},${Math.round(tg * 0.65)},${Math.round(tb * 0.65)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);

      const bg = bCtx.createLinearGradient(x0, 0, x1, 0);
      bg.addColorStop(0.0, '#3e3e3e');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1.0, '#383838');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }
    ctx.fillStyle = 'rgba(38,14,8,0.34)';
    ctx.fillRect(0, y0, size, 3);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(0, y0, size, 3);
  }

  for (let i = 0; i < 18; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 26 + rand() * 52;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, pr);
    grad.addColorStop(0, 'rgba(196, 184, 170, 0.22)');
    grad.addColorStop(1, 'rgba(196, 184, 170, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeTowerAzulejoTexture(variant: 'left' | 'right' | 'side'): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const [canvas, ctx] = makeCanvas(w, h);
  const rand = mulberry32(variant === 'left' ? 101 : variant === 'right' ? 202 : 303);

  // Tin-glazed warm ceramic white background
  ctx.fillStyle = '#eef2f5';
  ctx.fillRect(0, 0, w, h);

  // Yellow-ochre & cobalt floral bottom frieze (distinctive in close-up photo)
  ctx.fillStyle = '#c89e47';
  ctx.fillRect(0, h - 42, w, 42);
  ctx.fillStyle = '#245299';
  ctx.fillRect(0, h - 48, w, 6);
  ctx.fillRect(0, h - 10, w, 10);
  for (let x = 24; x < w; x += 48) {
    ctx.fillStyle = '#f2ede0';
    ctx.beginPath();
    ctx.arc(x, h - 24, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d478a';
    ctx.beginPath();
    ctx.arc(x, h - 24, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer cobalt double ribbon frame
  ctx.strokeStyle = '#1c4d99';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 68);
  ctx.strokeStyle = '#4e7cc2';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, w - 56, h - 96);

  // Decorative scroll corners around top and bottom
  drawScrollCorner(ctx, 32, 32, 1, 1, 72);
  drawScrollCorner(ctx, w - 32, 32, -1, 1, 72);
  drawScrollCorner(ctx, 32, h - 76, 1, -1, 72);
  drawScrollCorner(ctx, w - 32, h - 76, -1, -1, 72);

  // Middle Jorge Colaço figurative mural panel (sits between lower pediment and upper window)
  const my0 = 330;
  const my1 = 690;
  const mh = my1 - my0;
  const gradSky = ctx.createLinearGradient(0, my0, 0, my1);
  gradSky.addColorStop(0.0, '#2a5daa');
  gradSky.addColorStop(0.32, '#5c8dd0');
  gradSky.addColorStop(0.65, '#8cb1df');
  gradSky.addColorStop(1.0, '#d9e5f2');
  ctx.fillStyle = gradSky;
  ctx.fillRect(36, my0, w - 72, mh);

  // Soft billowing baroque clouds & heavenly rays
  for (let i = 0; i < 26; i++) {
    const cx = 60 + rand() * (w - 120);
    const cy = my0 + 30 + rand() * (mh * 0.65);
    const cr = 26 + rand() * 58;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, cr);
    cg.addColorStop(0, 'rgba(244, 248, 253, 0.72)');
    cg.addColorStop(1, 'rgba(244, 248, 253, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunburst beams radiating from upper apparition
  const sunX = variant === 'left' ? w * 0.62 : w * 0.42;
  const sunY = my0 + mh * 0.3;
  ctx.save();
  ctx.strokeStyle = 'rgba(246, 250, 255, 0.48)';
  ctx.lineWidth = 4;
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(sunX + Math.cos(ang) * 190, sunY + Math.sin(ang) * 190);
    ctx.stroke();
  }
  ctx.restore();

  // Robed haloed figure silhouettes painted in deep cobalt-indigo
  const drawFigure = (fx: number, fy: number, scale: number, kneeling: boolean): void => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(scale, scale);
    // Halo
    ctx.strokeStyle = '#eef4fa';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -108, 26, 0, Math.PI * 2);
    ctx.stroke();
    // Mantle & flowing robe
    ctx.fillStyle = '#183f82';
    ctx.beginPath();
    if (kneeling) {
      ctx.moveTo(-22, -88);
      ctx.quadraticCurveTo(-56, -24, -68, 42);
      ctx.lineTo(52, 42);
      ctx.quadraticCurveTo(34, -22, 18, -88);
    } else {
      ctx.moveTo(-18, -94);
      ctx.quadraticCurveTo(-48, -10, -40, 88);
      ctx.lineTo(42, 88);
      ctx.quadraticCurveTo(46, -12, 18, -94);
    }
    ctx.closePath();
    ctx.fill();
    // Highlight drapery folds
    ctx.strokeStyle = '#6f9ad6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -78);
    ctx.quadraticCurveTo(-24, 0, -18, kneeling ? 38 : 80);
    ctx.moveTo(8, -76);
    ctx.quadraticCurveTo(22, -4, 16, kneeling ? 38 : 80);
    ctx.stroke();
    // Head
    ctx.fillStyle = '#214d94';
    ctx.beginPath();
    ctx.arc(0, -108, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (variant === 'left') {
    drawFigure(w * 0.64, my0 + mh * 0.44, 0.92, false);
    drawFigure(w * 0.34, my0 + mh * 0.72, 1.05, true);
  } else if (variant === 'right') {
    drawFigure(w * 0.5, my0 + mh * 0.46, 1.02, false);
    drawFigure(w * 0.25, my0 + mh * 0.68, 0.78, true);
    drawFigure(w * 0.76, my0 + mh * 0.68, 0.78, true);
  } else {
    drawFigure(w * 0.48, my0 + mh * 0.52, 0.95, false);
  }

  // Ornate blue framing around the mural panel
  ctx.strokeStyle = '#184487';
  ctx.lineWidth = 8;
  ctx.strokeRect(36, my0, w - 72, mh);
  ctx.strokeStyle = '#2f63b0';
  ctx.lineWidth = 3;
  ctx.strokeRect(46, my0 + 10, w - 92, mh - 20);

  // Lower cartouche scroll & Latin inscription below lower window (FIDES / SPES)
  const word = variant === 'left' ? 'FIDES' : variant === 'right' ? 'SPES' : 'GLORIA';
  ctx.fillStyle = '#f2f5f8';
  ctx.strokeStyle = '#1c4d99';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(118, h - 146, w - 236, 62, 18);
  ctx.fill();
  ctx.stroke();

  // Flanking scroll flourishes around bottom cartouche
  ctx.strokeStyle = '#2d5fab';
  ctx.lineWidth = 4;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(w * 0.5 + dir * 165, h - 115, 22, 0, Math.PI * 1.4);
    ctx.stroke();
  }
  ctx.fillStyle = '#19458a';
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, w * 0.5, h - 114);

  // Subtle vertical azulejo garlands flanking upper window zone
  for (const xSide of [68, w - 68]) {
    ctx.strokeStyle = '#2b5ea8';
    ctx.lineWidth = 6;
    for (let y = 78; y < my0 - 20; y += 54) {
      ctx.beginPath();
      ctx.arc(xSide, y, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#6c99d4';
      ctx.beginPath();
      ctx.arc(xSide, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTileGrid(ctx, w, h, 32);
  return makeTexture(canvas, true, false);
}

function makeCenterMedallionAzulejoTexture(side: 'left' | 'right'): THREE.CanvasTexture {
  const w = 256;
  const h = 1024;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#eef2f5';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#1b4b96';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = '#5382c6';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Upper stacked sunburst medallions bearing UNUS/DEUS (left) and TRINUS/CARITAS (right)
  const words = side === 'left' ? ['UNUS', 'DEUS'] : ['TRINUS', 'CARITAS'];
  const medYs = [165, 395];

  for (let i = 0; i < 2; i++) {
    const cx = w * 0.5;
    const cy = medYs[i];
    // Radiant cobalt rays around medallion
    ctx.strokeStyle = '#2c61b0';
    ctx.lineWidth = 3;
    for (let a = 0; a < 20; a++) {
      const ang = (a / 20) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 58, cy + Math.sin(ang) * 58);
      ctx.lineTo(cx + Math.cos(ang) * 86, cy + Math.sin(ang) * 86);
      ctx.stroke();
    }
    ctx.fillStyle = '#3f73bf';
    ctx.beginPath();
    ctx.arc(cx, cy, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eef2f5';
    ctx.strokeStyle = '#173f7f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#163c7a';
    ctx.font = words[i].length > 5 ? '700 20px Georgia, serif' : '700 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(words[i], cx, cy);
  }

  // Lower vertical floral/chalice arabesque flanking the main portal door
  ctx.strokeStyle = '#2455a1';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 515);
  ctx.bezierCurveTo(w * 0.2, 610, w * 0.8, 740, w * 0.5, 920);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 515);
  ctx.bezierCurveTo(w * 0.8, 610, w * 0.2, 740, w * 0.5, 920);
  ctx.stroke();

  for (let y = 550; y <= 920; y += 74) {
    ctx.fillStyle = '#3e71bc';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, y, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eef2f5';
    ctx.beginPath();
    ctx.arc(w * 0.5, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTileGrid(ctx, w, h, 32);
  return makeTexture(canvas, true, false);
}

function makeBelfryAzulejoStripTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#eef2f5';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#1b4a94';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#2a5ca8';
  for (let y = 26; y < h - 18; y += 44) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y);
    ctx.lineTo(w * 0.5 + 24, y + 18);
    ctx.lineTo(w * 0.5, y + 36);
    ctx.lineTo(w * 0.5 - 24, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eef2f5';
    ctx.beginPath();
    ctx.arc(w * 0.5, y + 18, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a5ca8';
  }

  drawTileGrid(ctx, w, h, 24);
  return makeTexture(canvas, true, false);
}

function makePortalDoorTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const [canvas, ctx] = makeCanvas(w, h);

  // Deep mahogany/burgundy-brown carved timber sampled from front elevation photo
  ctx.fillStyle = '#5c3431';
  ctx.fillRect(0, 0, w, h);

  // Dark carved top sunburst/radial fan transom panel (signature feature of Santo Ildefonso portal!)
  ctx.fillStyle = '#472522';
  ctx.fillRect(20, 20, w - 40, 340);
  const fanX = w * 0.5;
  const fanY = 345;
  for (let i = 0; i <= 14; i++) {
    const ang = Math.PI + (i / 14) * Math.PI;
    ctx.strokeStyle = i % 2 === 0 ? '#784742' : '#2d1514';
    ctx.lineWidth = i % 2 === 0 ? 10 : 6;
    ctx.beginPath();
    ctx.moveTo(fanX, fanY);
    ctx.lineTo(fanX + Math.cos(ang) * 235, fanY + Math.sin(ang) * 315);
    ctx.stroke();
  }
  ctx.strokeStyle = '#331a18';
  ctx.lineWidth = 14;
  ctx.strokeRect(22, 22, w - 44, 336);

  // Center leaf seam
  ctx.fillStyle = '#241210';
  ctx.fillRect(w * 0.5 - 4, 358, 8, h - 358);

  // Lower carved double-door leaves with concentric octagonal/rosette medallions
  for (const lx of [34, w * 0.5 + 18]) {
    const pw = w * 0.5 - 52;
    for (const [py, ph] of [
      [392, 260],
      [682, 298],
    ]) {
      ctx.fillStyle = '#462422';
      ctx.strokeStyle = '#281312';
      ctx.lineWidth = 8;
      ctx.fillRect(lx, py, pw, ph);
      ctx.strokeRect(lx, py, pw, ph);

      ctx.strokeStyle = '#754440';
      ctx.lineWidth = 6;
      ctx.strokeRect(lx + 18, py + 18, pw - 36, ph - 36);

      const mcx = lx + pw * 0.5;
      const mcy = py + ph * 0.5;
      ctx.strokeStyle = '#814d48';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(mcx, mcy, Math.min(pw, ph) * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#683b37';
      ctx.beginPath();
      ctx.arc(mcx, mcy, Math.min(pw, ph) * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2c1514';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(mcx, mcy, Math.min(pw, ph) * 0.1, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return makeTexture(canvas, true, false);
}

function makeInscriptionTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 160;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#a89f92';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#5a534a';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = '#332f29';
  ctx.font = '600 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('• ILDEFONSE • PER • TE • VIVIT •', w * 0.5, 58);
  ctx.fillText('• DOMINA • MEA • MDCCXXX •', w * 0.5, 108);

  return makeTexture(canvas, true, false);
}

function makeCenterWindowTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);
  const rand = mulberry32(551);

  const cols = 10;
  const rows = 20;
  const cw = w / cols;
  const rh = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Iconic purple/indigo Patriarchal double-barred Cross (Cross of Lorraine)
      const isSpine = c === 4 || c === 5;
      const inVert = isSpine && r >= 3 && r <= 16;
      const inUpperBar = (r === 6 || r === 7) && c >= 2 && c <= 7;
      const inLowerBar = (r === 10 || r === 11) && c >= 1 && c <= 8;
      if (inVert || inUpperBar || inLowerBar) {
        const shade = Math.round((rand() - 0.5) * 18);
        ctx.fillStyle = `rgb(${56 + shade}, ${50 + shade}, ${96 + shade})`;
      } else {
        const tint = Math.round((rand() - 0.5) * 28);
        ctx.fillStyle = `rgb(${156 + tint}, ${152 + tint}, ${158 + tint})`;
      }
      ctx.fillRect(c * cw, r * rh, cw, rh);
    }
  }

  ctx.strokeStyle = '#2d282c';
  ctx.lineWidth = 3;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cw, 0);
    ctx.lineTo(c * cw, h);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(w, r * rh);
    ctx.stroke();
  }

  return makeTexture(canvas, true, false);
}

function makeSideWindowTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const rand = mulberry32(773);
  const n = 7;
  const step = size / n;
  const swatches = ['#c9ced4', '#9aa9b8', '#687e91', '#8e574e', '#a9895b', '#b9b4ab'];

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      ctx.fillStyle = swatches[Math.floor(rand() * swatches.length)];
      ctx.fillRect(c * step, r * step, step, step);
    }
  }
  ctx.strokeStyle = '#2c2725';
  ctx.lineWidth = 4;
  for (let i = 0; i <= n; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(size, i * step);
    ctx.stroke();
  }

  return makeTexture(canvas, true, false);
}

// ---------- PUBLIC API / EXPORTS

export function createSantoIldefonsoPalette(): SantoIldefonsoPalette {
  const gWall = makeGraniteMaps('#9d9589', 11, true);
  const gTrim = makeGraniteMaps('#888074', 22, true);
  const gSteps = makeGraniteMaps('#918b82', 33, false);
  const red = makeRedPlasterMaps();
  const roof = makeTerracottaMaps();

  return {
    graniteWall: new THREE.MeshStandardMaterial({
      map: gWall.map,
      bumpMap: gWall.bumpMap,
      bumpScale: 0.045,
      roughness: 0.88,
      metalness: 0.03,
    }),
    graniteTrim: new THREE.MeshStandardMaterial({
      map: gTrim.map,
      bumpMap: gTrim.bumpMap,
      bumpScale: 0.04,
      roughness: 0.85,
      metalness: 0.03,
    }),
    graniteDark: new THREE.MeshStandardMaterial({
      color: '#5f5951',
      roughness: 0.9,
      metalness: 0.03,
    }),
    graniteSteps: new THREE.MeshStandardMaterial({
      map: gSteps.map,
      bumpMap: gSteps.bumpMap,
      bumpScale: 0.035,
      roughness: 0.88,
      metalness: 0.02,
    }),
    cobble: new THREE.MeshStandardMaterial({
      map: gSteps.map,
      color: '#b4afa7',
      roughness: 0.92,
      metalness: 0.01,
    }),
    redPlaster: new THREE.MeshStandardMaterial({
      map: red.map,
      bumpMap: red.bumpMap,
      bumpScale: 0.025,
      roughness: 0.9,
      metalness: 0.02,
    }),
    roofClay: new THREE.MeshStandardMaterial({
      map: roof.map,
      bumpMap: roof.bumpMap,
      bumpScale: 0.05,
      roughness: 0.8,
      metalness: 0.03,
    }),
    roofRidge: new THREE.MeshStandardMaterial({
      color: '#a34e32',
      roughness: 0.78,
      metalness: 0.04,
    }),
    azulejoTowerLeft: new THREE.MeshStandardMaterial({
      map: makeTowerAzulejoTexture('left'),
      roughness: 0.28,
      metalness: 0.08,
    }),
    azulejoTowerRight: new THREE.MeshStandardMaterial({
      map: makeTowerAzulejoTexture('right'),
      roughness: 0.28,
      metalness: 0.08,
    }),
    azulejoTowerSide: new THREE.MeshStandardMaterial({
      map: makeTowerAzulejoTexture('side'),
      roughness: 0.28,
      metalness: 0.08,
    }),
    azulejoCenterLeft: new THREE.MeshStandardMaterial({
      map: makeCenterMedallionAzulejoTexture('left'),
      roughness: 0.28,
      metalness: 0.08,
    }),
    azulejoCenterRight: new THREE.MeshStandardMaterial({
      map: makeCenterMedallionAzulejoTexture('right'),
      roughness: 0.28,
      metalness: 0.08,
    }),
    azulejoBelfryStrip: new THREE.MeshStandardMaterial({
      map: makeBelfryAzulejoStripTexture(),
      roughness: 0.28,
      metalness: 0.08,
    }),
    portalDoor: new THREE.MeshStandardMaterial({
      map: makePortalDoorTexture(),
      roughness: 0.66,
      metalness: 0.08,
    }),
    inscriptionFrieze: new THREE.MeshStandardMaterial({
      map: makeInscriptionTexture(),
      roughness: 0.84,
      metalness: 0.02,
    }),
    centerWindowGlass: new THREE.MeshStandardMaterial({
      map: makeCenterWindowTexture(),
      roughness: 0.22,
      metalness: 0.28,
    }),
    sideWindowGlass: new THREE.MeshStandardMaterial({
      map: makeSideWindowTexture(),
      roughness: 0.24,
      metalness: 0.25,
    }),
    naveWindowGlass: new THREE.MeshStandardMaterial({
      color: '#2c3540',
      roughness: 0.2,
      metalness: 0.35,
    }),
    nicheBack: new THREE.MeshStandardMaterial({
      color: '#342f2a',
      roughness: 0.94,
      metalness: 0.0,
    }),
    statueTerracotta: new THREE.MeshStandardMaterial({
      color: '#9c623d',
      roughness: 0.72,
      metalness: 0.06,
    }),
    bronzeBell: new THREE.MeshStandardMaterial({
      color: '#4f463c',
      roughness: 0.42,
      metalness: 0.8,
    }),
    goldTrim: new THREE.MeshStandardMaterial({
      color: '#c7a246',
      roughness: 0.32,
      metalness: 0.82,
    }),
    wroughtIron: new THREE.MeshStandardMaterial({
      color: '#252a30',
      roughness: 0.46,
      metalness: 0.75,
    }),
    foliageGreen: new THREE.MeshStandardMaterial({
      color: '#3a572c',
      roughness: 0.9,
      metalness: 0.0,
    }),
    terracottaPot: new THREE.MeshStandardMaterial({
      color: '#9c5a3d',
      roughness: 0.86,
      metalness: 0.02,
    }),
  };
}
