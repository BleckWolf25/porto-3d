/**
 * @file livrariaLelloTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Livraria Lello (Porto).
 *
 * @description
 * Generates seamlessly tiled stucco and plaster maps (toroidal blotch wrapping), standing-seam
 * zinc terrace metal, terracotta roof tiles, Art Nouveau LELLO & IRMÃO and botanical vine
 * friezes, Arte & Ciência panels, softened rose leaded triple window glass, glowing shopfront
 * displays, recessed dark rear windows, and Samuel van Krieken's Decus in Labore skylight.
 *
 * @since 23/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface LivrariaLelloPalette {
  facadeStone: THREE.MeshStandardMaterial;
  facadeTrim: THREE.MeshStandardMaterial;
  facadeShadow: THREE.MeshStandardMaterial;
  plasterSide: THREE.MeshStandardMaterial;
  plasterRear: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  roofTerrace: THREE.MeshStandardMaterial;
  skylightCurb: THREE.MeshStandardMaterial;
  lelloFrieze: THREE.MeshStandardMaterial;
  floralFrieze: THREE.MeshStandardMaterial;
  chardronTransom: THREE.MeshStandardMaterial;
  shopWindowLeft: THREE.MeshStandardMaterial;
  shopWindowRight: THREE.MeshStandardMaterial;
  portalDoor: THREE.MeshStandardMaterial;
  tripleWindowUpper: THREE.MeshStandardMaterial;
  tripleWindowLower: THREE.MeshStandardMaterial;
  panelArte: THREE.MeshStandardMaterial;
  panelCiencia: THREE.MeshStandardMaterial;
  skylightGlass: THREE.MeshStandardMaterial;
  rearWindowGlass: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  flagRed: THREE.MeshStandardMaterial;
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

function makeStuccoMaps(baseHex: string, seed: number, subtleJoints: boolean): {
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

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Draw radial weathering blotches toroidally across all 9 edge wraps to eliminate seam grids
  for (let i = 0; i < 36; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 34 + rand() * 72;
    const d = (rand() - 0.5) * 14;
    const r = Math.min(255, Math.max(0, Math.round(rb + d)));
    const g = Math.min(255, Math.max(0, Math.round(gb + d)));
    const b = Math.min(255, Math.max(0, Math.round(bb + d)));

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const cx = px + ox;
        const cy = py + oy;
        if (cx + pr < 0 || cx - pr > size || cy + pr < 0 || cy - pr > size) continue;
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, pr);
        grad.addColorStop(0, `rgba(${r},${g},${b},0.28)`);
        grad.addColorStop(1, `rgba(${rb},${gb},${bb},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  for (let i = 0; i < 8000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(35,32,28,0.045)' : 'rgba(255,252,246,0.045)';
    ctx.fillRect(px, py, 2, 2);
    bCtx.fillStyle = rand() > 0.5 ? '#9f9f9f' : '#818181';
    bCtx.fillRect(px, py, 2, 2);
  }

  if (subtleJoints) {
    ctx.strokeStyle = 'rgba(72,66,60,0.09)';
    ctx.lineWidth = 1.5;
    bCtx.strokeStyle = '#686868';
    bCtx.lineWidth = 1.5;
    for (let y = 0; y < size; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
    }
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeZincSeamTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#8b9296';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = '#6f767b';
    ctx.fillRect(x, 0, 2, size);
    ctx.fillStyle = 'rgba(235, 240, 244, 0.24)';
    ctx.fillRect(x + 2, 0, 2, size);
  }
  for (let y = 0; y < size; y += 64) {
    ctx.fillStyle = 'rgba(54, 58, 62, 0.14)';
    ctx.fillRect(0, y, size, 2);
  }

  const tex = makeTexture(canvas, true, true);
  tex.repeat.set(3, 2);
  return tex;
}

function makeTerracottaMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(411);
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
      const shift = (rand() - 0.5) * 22;
      const tr = Math.min(215, Math.max(92, Math.round(160 + shift)));
      const tg = Math.min(150, Math.max(48, Math.round(78 + shift * 0.55)));
      const tb = Math.min(115, Math.max(28, Math.round(48 + shift * 0.4)));
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.7)},${Math.round(tg * 0.7)},${Math.round(tb * 0.7)})`);
      g.addColorStop(0.45, `rgb(${Math.min(255, Math.round(tr * 1.06))},${Math.min(255, Math.round(tg * 1.06))},${Math.min(255, Math.round(tb * 1.06))})`);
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

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeLelloFriezeTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#adb4bc';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#c9c4bb';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 24, w, 24);
  ctx.strokeStyle = '#6c727a';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 24, w - 8, h - 48);

  ctx.strokeStyle = 'rgba(65, 80, 98, 0.35)';
  ctx.lineWidth = 3;
  for (let x = 24; x < w; x += 46) {
    ctx.beginPath();
    ctx.arc(x, h * 0.5, 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  const shields = [208, 512, 816];
  for (const sx of shields) {
    ctx.fillStyle = '#c9a482';
    ctx.strokeStyle = '#7c4c38';
    ctx.lineWidth = 4;
    ctx.fillRect(sx - 28, 38, 56, h - 76);
    ctx.strokeRect(sx - 28, 38, 56, h - 76);
    ctx.strokeStyle = '#e7d5b5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, h * 0.5, 15, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#9c3b34';
  ctx.strokeStyle = '#f0ebe2';
  ctx.lineWidth = 5;
  ctx.font = '700 66px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('LELLO', 358, h * 0.52);
  ctx.fillText('LELLO', 358, h * 0.52);
  ctx.strokeText('IRMÃO', 666, h * 0.52);
  ctx.fillText('IRMÃO', 666, h * 0.52);

  ctx.fillStyle = '#b98842';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('&', 512, h * 0.52);

  for (const fx of [72, 136, 888, 952]) {
    ctx.fillStyle = '#939ba6';
    ctx.beginPath();
    ctx.arc(fx, h * 0.5, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8d3c9';
    ctx.beginPath();
    ctx.arc(fx, h * 0.5, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  return makeTexture(canvas, true, false);
}

function makeFloralFriezeTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 220;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#d7d1c7';
  ctx.fillRect(0, 0, w, h);

  const px0 = 152;
  const pw = w - px0 * 2;
  ctx.fillStyle = '#c8a58e';
  ctx.fillRect(px0, 20, pw, h - 40);
  ctx.strokeStyle = '#96725e';
  ctx.lineWidth = 5;
  ctx.strokeRect(px0, 20, pw, h - 40);

  // Flowing Art Nouveau intertwining vine stems & carved leaf bas-relief
  ctx.strokeStyle = '#eee4d7';
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let x = px0 + 18; x <= px0 + pw - 18; x += 6) {
    const t = ((x - px0) / pw) * Math.PI * 6;
    const y = h * 0.5 + Math.sin(t) * 44;
    if (x === px0 + 18) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.beginPath();
  for (let x = px0 + 18; x <= px0 + pw - 18; x += 6) {
    const t = ((x - px0) / pw) * Math.PI * 6 + Math.PI;
    const y = h * 0.5 + Math.sin(t) * 44;
    if (x === px0 + 18) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Central Art Nouveau stem motif + symmetrical side blossoms
  for (let i = 0; i < 6; i++) {
    const cx = px0 + 62 + i * ((pw - 124) / 5);
    ctx.strokeStyle = '#f2eadf';
    ctx.lineWidth = 4;
    for (let p = 0; p < 4; p++) {
      const a = (p / 4) * Math.PI * 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 18, h * 0.5 + Math.sin(a) * 18, 12, 7, a, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#a86b54';
    ctx.beginPath();
    ctx.arc(cx, h * 0.5, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft decorative side scroll brackets
  for (const sx of [0, w - 152]) {
    ctx.fillStyle = '#cfc8bc';
    ctx.fillRect(sx, 20, 152, h - 40);
    ctx.strokeStyle = '#8b8178';
    ctx.lineWidth = 4;
    ctx.strokeRect(sx + 16, 34, 120, h - 68);
    ctx.strokeStyle = '#a16b55';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx + 34, h - 54);
    ctx.bezierCurveTo(sx + 48, 60, sx + 104, 160, sx + 118, 54);
    ctx.stroke();
  }

  return makeTexture(canvas, true, false);
}

function makeAllegoryPanelTexture(kind: 'art' | 'science'): THREE.CanvasTexture {
  const w = 256;
  const h = 640;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#dcd6cd';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#536278';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  for (const cx of [74, 182]) {
    ctx.fillStyle = '#6c788b';
    ctx.beginPath();
    ctx.arc(cx, 54, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dcd6cd';
    ctx.beginPath();
    ctx.arc(cx, 54, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ebe5d9';
  ctx.strokeStyle = '#6e7682';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(28, h - 30);
  ctx.lineTo(28, 175);
  ctx.quadraticCurveTo(28, 92, w * 0.5, 82);
  ctx.quadraticCurveTo(w - 28, 92, w - 28, 175);
  ctx.lineTo(w - 28, h - 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(w * 0.5, 345);
  ctx.fillStyle = kind === 'art' ? '#cfa97a' : '#c9b38a';
  ctx.beginPath();
  ctx.moveTo(-22, -96);
  ctx.quadraticCurveTo(-56, 40, -52, 232);
  ctx.lineTo(48, 232);
  ctx.quadraticCurveTo(52, 36, 20, -96);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = kind === 'art' ? '#8c614c' : '#647991';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-20, -78);
  ctx.quadraticCurveTo(18, -10, -28, 118);
  ctx.stroke();
  ctx.fillStyle = '#8b684e';
  ctx.beginPath();
  ctx.arc(0, -138, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e6cfb6';
  ctx.beginPath();
  ctx.arc(4, -132, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kind === 'art' ? '#9c5244' : '#5f768c';
  ctx.beginPath();
  if (kind === 'art') {
    ctx.ellipse(-36, -68, 22, 14, -0.4, 0, Math.PI * 2);
  } else {
    ctx.arc(36, -66, 18, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();

  return makeTexture(canvas, true, false);
}

function makeChardronTransomTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.55, 40, w * 0.5, h * 0.55, w * 0.52);
  grad.addColorStop(0.0, '#f3b74f');
  grad.addColorStop(0.45, '#b85b2c');
  grad.addColorStop(1.0, '#3a2a24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(32, 22, 16, 0.58)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(42, 24, 16, 0.78)';
  ctx.strokeStyle = '#e5b857';
  ctx.lineWidth = 6;
  ctx.fillRect(320, 48, 384, 148);
  ctx.strokeRect(320, 48, 384, 148);

  ctx.fillStyle = '#f2cc6b';
  ctx.font = '700 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVRARIA', w * 0.5, 96);
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('CHARDRON', w * 0.5, 148);

  return makeTexture(canvas, true, false);
}

function makeShopWindowTexture(side: 'left' | 'right'): THREE.CanvasTexture {
  const w = 320;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);
  const rand = mulberry32(side === 'left' ? 301 : 402);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#362115');
  bg.addColorStop(0.45, '#8a5526');
  bg.addColorStop(1.0, '#c78c3a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const colors = ['#b63b32', '#2f5d8f', '#d9a43d', '#4f7a44', '#e6dfd1', '#7c4c6b'];
  for (let sy = 56; sy < 410; sy += 58) {
    ctx.fillStyle = '#3b2418';
    ctx.fillRect(16, sy + 42, w - 32, 10);
    for (let bx = 22; bx < w - 34; bx += 14 + Math.floor(rand() * 10)) {
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
      ctx.fillRect(bx, sy + 6 + Math.floor(rand() * 8), 11, 36);
    }
  }

  if (side === 'right') {
    ctx.fillStyle = '#e7edf5';
    ctx.fillRect(88, 250, 144, 196);
    ctx.fillStyle = '#2c5a99';
    ctx.fillRect(102, 268, 116, 110);
    ctx.fillStyle = '#d98a38';
    ctx.fillRect(102, 386, 116, 40);
  } else {
    ctx.fillStyle = '#f2be4c';
    ctx.fillRect(48, 300, 224, 130);
    ctx.fillStyle = '#3870a8';
    ctx.fillRect(68, 322, 82, 84);
    ctx.fillStyle = '#cc523f';
    ctx.fillRect(168, 336, 78, 70);
  }

  ctx.strokeStyle = '#35261e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  return makeTexture(canvas, true, false);
}

function makeLelloDoorTexture(): THREE.CanvasTexture {
  const w = 320;
  const h = 600;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#3e2920';
  ctx.fillRect(0, 0, w, h);

  for (const lx of [22, 174]) {
    ctx.fillStyle = '#c28b42';
    ctx.globalAlpha = 0.72;
    ctx.fillRect(lx, 36, 124, 340);
    ctx.globalAlpha = 1.0;

    ctx.strokeStyle = '#2c1c15';
    ctx.lineWidth = 8;
    ctx.strokeRect(lx, 36, 124, 340);
    ctx.beginPath();
    ctx.moveTo(lx, 206);
    ctx.lineTo(lx + 124, 206);
    ctx.stroke();

    ctx.fillStyle = '#4e352a';
    ctx.fillRect(lx, 398, 124, 168);
    ctx.strokeStyle = '#2a1b14';
    ctx.lineWidth = 6;
    ctx.strokeRect(lx + 12, 412, 100, 140);
  }

  ctx.fillStyle = '#261812';
  ctx.fillRect(w * 0.5 - 6, 0, 12, h);

  return makeTexture(canvas, true, false);
}

function makeTripleWindowUpperTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const [canvas, ctx] = makeCanvas(w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#785a68');
  grad.addColorStop(0.5, '#b697a4');
  grad.addColorStop(1.0, '#cbb2ba');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(76, 62, 68, 0.45)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(84, 68, 72, 0.18)';
  ctx.lineWidth = 1.5;
  for (let i = -h; i < w + h; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + h, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
  }

  return makeTexture(canvas, true, false);
}

function makeTripleWindowLowerTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#362314');
  grad.addColorStop(0.35, '#8f622c');
  grad.addColorStop(1.0, '#e3be68');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#3b9eb0';
  ctx.fillRect(54, 88, 148, 86);
  ctx.fillStyle = '#cf3f36';
  ctx.fillRect(92, 102, 72, 58);
  ctx.fillStyle = '#f2d36b';
  ctx.fillRect(108, 114, 40, 34);

  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 6;
  for (let y = 64; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0);
  ctx.lineTo(w * 0.5, h);
  ctx.stroke();

  return makeTexture(canvas, true, false);
}

function makeDecusSkylightTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#1b47b8';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ba262b';
  ctx.fillRect(36, 36, w - 72, h - 72);
  ctx.strokeStyle = '#f2c744';
  ctx.lineWidth = 12;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  ctx.fillStyle = '#e6eef7';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 86);
  ctx.lineTo(w - 92, h * 0.5);
  ctx.lineTo(w * 0.5, h - 86);
  ctx.lineTo(92, h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d93730';
  ctx.lineWidth = 14;
  ctx.stroke();

  for (const [rx, ry] of [
    [118, 175],
    [w - 118, 175],
    [118, h - 175],
    [w - 118, h - 175],
  ]) {
    ctx.fillStyle = '#2599a8';
    ctx.beginPath();
    ctx.arc(rx, ry, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5c742';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = '#f0ebe2';
    ctx.beginPath();
    ctx.arc(rx, ry, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#c2292e';
  ctx.strokeStyle = '#f4cb4c';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e50ba';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 82, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5d259';
  ctx.font = '700 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('L & I', w * 0.5, h * 0.5 - 16);
  ctx.fillStyle = '#f5f2ea';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('DECUS IN LABORE', w * 0.5, h * 0.5 + 24);

  ctx.strokeStyle = '#1d1b1e';
  ctx.lineWidth = 4;
  for (let x = 0; x <= w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  return makeTexture(canvas, true, false);
}

// ---------- PUBLIC API / EXPORTS

export function createLivrariaLelloPalette(): LivrariaLelloPalette {
  const main = makeStuccoMaps('#d5d0c7', 101, true);
  const trim = makeStuccoMaps('#e2ddd4', 102, false);
  const side = makeStuccoMaps('#cfc7b8', 103, true);
  const rear = makeStuccoMaps('#d8cfc0', 104, true);
  const roof = makeTerracottaMaps();
  const skylightTex = makeDecusSkylightTexture();
  const shopL = makeShopWindowTexture('left');
  const shopR = makeShopWindowTexture('right');
  const trans = makeChardronTransomTexture();
  const winLow = makeTripleWindowLowerTexture();

  return {
    facadeStone: new THREE.MeshStandardMaterial({
      map: main.map,
      bumpMap: main.bumpMap,
      bumpScale: 0.03,
      roughness: 0.84,
      metalness: 0.02,
    }),
    facadeTrim: new THREE.MeshStandardMaterial({
      map: trim.map,
      bumpMap: trim.bumpMap,
      bumpScale: 0.025,
      roughness: 0.8,
      metalness: 0.02,
    }),
    facadeShadow: new THREE.MeshStandardMaterial({
      color: '#9e978e',
      roughness: 0.88,
      metalness: 0.02,
    }),
    plasterSide: new THREE.MeshStandardMaterial({
      map: side.map,
      bumpMap: side.bumpMap,
      bumpScale: 0.025,
      roughness: 0.9,
      metalness: 0.01,
    }),
    plasterRear: new THREE.MeshStandardMaterial({
      map: rear.map,
      bumpMap: rear.bumpMap,
      bumpScale: 0.025,
      roughness: 0.88,
      metalness: 0.01,
    }),
    roofClay: new THREE.MeshStandardMaterial({
      map: roof.map,
      bumpMap: roof.bumpMap,
      bumpScale: 0.05,
      roughness: 0.84,
      metalness: 0.02,
    }),
    roofRidge: new THREE.MeshStandardMaterial({
      color: '#9c4a30',
      roughness: 0.8,
      metalness: 0.03,
    }),
    roofTerrace: new THREE.MeshStandardMaterial({
      map: makeZincSeamTexture(),
      roughness: 0.72,
      metalness: 0.14,
    }),
    skylightCurb: new THREE.MeshStandardMaterial({
      color: '#6e757a',
      roughness: 0.64,
      metalness: 0.25,
    }),
    lelloFrieze: new THREE.MeshStandardMaterial({
      map: makeLelloFriezeTexture(),
      roughness: 0.72,
      metalness: 0.04,
    }),
    floralFrieze: new THREE.MeshStandardMaterial({
      map: makeFloralFriezeTexture(),
      roughness: 0.78,
      metalness: 0.02,
    }),
    chardronTransom: new THREE.MeshStandardMaterial({
      map: trans,
      emissiveMap: trans,
      emissive: '#ffffff',
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.12,
    }),
    shopWindowLeft: new THREE.MeshStandardMaterial({
      map: shopL,
      emissiveMap: shopL,
      emissive: '#ffdca4',
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.22,
    }),
    shopWindowRight: new THREE.MeshStandardMaterial({
      map: shopR,
      emissiveMap: shopR,
      emissive: '#ffdca4',
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.22,
    }),
    portalDoor: new THREE.MeshStandardMaterial({
      map: makeLelloDoorTexture(),
      roughness: 0.52,
      metalness: 0.18,
    }),
    tripleWindowUpper: new THREE.MeshStandardMaterial({
      map: makeTripleWindowUpperTexture(),
      roughness: 0.22,
      metalness: 0.22,
    }),
    tripleWindowLower: new THREE.MeshStandardMaterial({
      map: winLow,
      emissiveMap: winLow,
      emissive: '#ffd28a',
      emissiveIntensity: 0.32,
      roughness: 0.2,
      metalness: 0.22,
    }),
    panelArte: new THREE.MeshStandardMaterial({
      map: makeAllegoryPanelTexture('art'),
      roughness: 0.76,
      metalness: 0.02,
    }),
    panelCiencia: new THREE.MeshStandardMaterial({
      map: makeAllegoryPanelTexture('science'),
      roughness: 0.76,
      metalness: 0.02,
    }),
    skylightGlass: new THREE.MeshStandardMaterial({
      map: skylightTex,
      emissiveMap: skylightTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.45,
      roughness: 0.42,
      metalness: 0.06,
      envMapIntensity: 0.3,
    }),
    rearWindowGlass: new THREE.MeshStandardMaterial({
      color: '#1b2630',
      roughness: 0.18,
      metalness: 0.12,
      envMapIntensity: 0.4,
    }),
    darkWood: new THREE.MeshStandardMaterial({
      color: '#3f2b22',
      roughness: 0.72,
      metalness: 0.08,
    }),
    wroughtIron: new THREE.MeshStandardMaterial({
      color: '#2c3238',
      roughness: 0.46,
      metalness: 0.72,
    }),
    flagRed: new THREE.MeshStandardMaterial({
      color: '#ba2b35',
      roughness: 0.8,
      side: THREE.DoubleSide,
    }),
  };
}
