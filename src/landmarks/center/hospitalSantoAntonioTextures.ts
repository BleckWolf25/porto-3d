/**
 * @file hospitalSantoAntonioTextures.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Hospital Geral de Santo António.
 *
 * @description
 * Synthesizes seamlessly tiled (toroidally wrapped) Porto granite ashlar for walls, a dedicated
 * fine uniform crystalline cut-granite texture for stretched cornices, stringcourses, balustrades,
 * and Doric columns (eliminating streak artifacts), mottled weathered terracotta roof tiles,
 * subtle courtyard cobblestone paving, recessed dark Georgian sash windows with muted warm
 * putty-grey mullions, circular oculus glazing, and paneled doors.
 *
 * @since 23/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface HospitalPalette {
  graniteSmooth: THREE.MeshStandardMaterial;
  graniteRusticated: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteColumn: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  graniteSteps: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  courtyardStone: THREE.MeshStandardMaterial;
  courtyardGrass: THREE.MeshStandardMaterial;
  windowTall: THREE.MeshStandardMaterial;
  windowArched: THREE.MeshStandardMaterial;
  windowSquare: THREE.MeshStandardMaterial;
  windowOculus: THREE.MeshStandardMaterial;
  panelDoor: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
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

function drawToroidalBlotch(
  ctx: CanvasRenderingContext2D,
  size: number,
  px: number,
  py: number,
  pr: number,
  innerRgba: string,
  outerRgba: string
): void {
  for (const ox of [-size, 0, size]) {
    for (const oy of [-size, 0, size]) {
      const cx = px + ox;
      const cy = py + oy;
      if (cx + pr < 0 || cx - pr > size || cy + pr < 0 || cy - pr > size) continue;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, pr);
      grad.addColorStop(0, innerRgba);
      grad.addColorStop(1, outerRgba);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function makeGraniteMaps(
  baseHex: string,
  seed: number,
  rusticated: boolean
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  const base = new THREE.Color(baseHex);
  const rb = Math.round(base.r * 255);
  const gb = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  const cols = rusticated ? 6 : 8;
  const rows = rusticated ? 8 : 12;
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
      const delta = (rand() - 0.5) * (rusticated ? 16 : 12);
      const warm = (rand() - 0.5) * 6;
      const rr = Math.min(255, Math.max(0, Math.round(rb + delta + warm)));
      const gg = Math.min(255, Math.max(0, Math.round(gb + delta)));
      const bVal = Math.min(255, Math.max(0, Math.round(bb + delta - warm * 0.4)));
      ctx.fillStyle = `rgb(${rr},${gg},${bVal})`;
      ctx.fillRect(x, y, cw + 0.5, rh + 0.5);
      const bv = Math.round(166 + (rand() - 0.5) * 20);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw + 0.5, rh + 0.5);
    }
  }

  for (let i = 0; i < 32; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      36 + rand() * 68,
      rand() > 0.38 ? 'rgba(34,32,27,0.13)' : 'rgba(218,214,204,0.10)',
      'rgba(34,32,27,0)'
    );
  }

  for (let i = 0; i < 10000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.48 ? 'rgba(24,22,19,0.09)' : 'rgba(232,228,218,0.07)';
    ctx.fillRect(px, py, 2, 2);
    bCtx.fillStyle = rand() > 0.5 ? '#7c7c7c' : '#c6c6c6';
    bCtx.fillRect(px, py, 2, 2);
  }

  const jointH = rusticated ? 3.0 : 1.5;
  const jointCol = rusticated ? 'rgba(38,35,30,0.78)' : 'rgba(54,50,45,0.40)';
  for (let r = 0; r < rows; r++) {
    const y = Math.round(r * rh);
    ctx.fillStyle = jointCol;
    ctx.fillRect(0, y, size, jointH);
    bCtx.fillStyle = rusticated ? '#1f1f1f' : '#4a4a4a';
    bCtx.fillRect(0, y, size, jointH);
    if (rusticated) {
      ctx.fillStyle = 'rgba(225,220,210,0.18)';
      ctx.fillRect(0, y + jointH, size, 1.5);
    }

    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = 0; c <= cols; c++) {
      const vx = Math.round(((c * cw + xOff) % size + size) % size);
      ctx.fillStyle = jointCol;
      ctx.fillRect(vx, y, rusticated ? 2.5 : 1.5, Math.ceil(rh));
      bCtx.fillStyle = rusticated ? '#242424' : '#505050';
      bCtx.fillRect(vx, y, rusticated ? 2.5 : 1.5, Math.ceil(rh));
    }
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

// Fine homogeneous cut-granite texture (no block joints!) so stretched cornices & columns never streak
function makeFineGraniteMaps(baseHex: string, seed: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 20; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      24 + rand() * 44,
      rand() > 0.45 ? 'rgba(38,35,30,0.08)' : 'rgba(232,228,218,0.08)',
      'rgba(38,35,30,0)'
    );
  }
  for (let i = 0; i < 5500; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(30,28,24,0.055)' : 'rgba(236,232,222,0.05)';
    ctx.fillRect(px, py, 1, 1);
    bCtx.fillStyle = rand() > 0.5 ? '#848484' : '#9c9c9c';
    bCtx.fillRect(px, py, 1, 1);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeCourtyardCobbleMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(617);

  ctx.fillStyle = '#8b877f';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, size, size);

  const step = 16;
  for (let r = 0; r < size / step; r++) {
    const shift = (r % 2) * (step * 0.5);
    for (let c = -1; c <= size / step; c++) {
      const x = c * step + shift;
      const y = r * step;
      const d = Math.round((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${156 + d},${151 + d},${143 + d})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      const bv = 168 + Math.round((rand() - 0.5) * 28);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  for (let i = 0; i < 16; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      28 + rand() * 44,
      'rgba(48,46,40,0.08)',
      'rgba(48,46,40,0)'
    );
  }

  const map = makeTexture(cCol, true, true);
  map.repeat.set(1, 1);
  const bumpMap = makeTexture(cBump, false, true);
  bumpMap.repeat.set(1, 1);
  return { map, bumpMap };
}

function makeTerracottaMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(811);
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
      const shift = (rand() - 0.5) * 34;
      const tr = Math.min(208, Math.max(82, Math.round(154 + shift)));
      const tg = Math.min(144, Math.max(46, Math.round(78 + shift * 0.55)));
      const tb = Math.min(112, Math.max(28, Math.round(49 + shift * 0.42)));
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.68)},${Math.round(tg * 0.68)},${Math.round(tb * 0.68)})`);
      g.addColorStop(0.45, `rgb(${Math.min(255, Math.round(tr * 1.07))},${Math.min(255, Math.round(tg * 1.07))},${Math.min(255, Math.round(tb * 1.07))})`);
      g.addColorStop(1.0, `rgb(${Math.round(tr * 0.62)},${Math.round(tg * 0.62)},${Math.round(tb * 0.62)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);

      const bg = bCtx.createLinearGradient(x0, 0, x1, 0);
      bg.addColorStop(0.0, '#3a3a3a');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1.0, '#343434');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }
    ctx.fillStyle = 'rgba(34,12,8,0.42)';
    ctx.fillRect(0, y0, size, 3.5);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(0, y0, size, 3.5);
  }

  // Aged mottled patina & pale lichen clouds wrapped toroidally so big roofs look organic
  for (let i = 0; i < 28; i++) {
    const pale = rand() > 0.55;
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      36 + rand() * 72,
      pale ? 'rgba(186,174,158,0.22)' : 'rgba(66,34,24,0.22)',
      'rgba(100,60,40,0)'
    );
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeGeorgianWindowTexture(
  w: number,
  h: number,
  cols: number,
  rows: number,
  arched: boolean
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  if (arched) {
    const r = w * 0.5;
    ctx.beginPath();
    ctx.arc(r, r, r - 4, Math.PI, 0);
    ctx.lineTo(w - 4, h - 4);
    ctx.lineTo(4, h - 4);
    ctx.closePath();
    ctx.clip();
  }

  // Deep slate-blue interior glazing with subtle recessed top shadow band
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#0d141b');
  grad.addColorStop(0.22, '#17232e');
  grad.addColorStop(0.65, '#20303f');
  grad.addColorStop(1.0, '#101820');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal daylight reflection sheen
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0.2, 'rgba(180,200,218,0.0)');
  sheen.addColorStop(0.45, 'rgba(180,200,218,0.09)');
  sheen.addColorStop(0.62, 'rgba(180,200,218,0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Muted warm putty-grey sash frames (no radioactive bright-white stickers!)
  ctx.strokeStyle = '#c4bfb5';
  ctx.lineWidth = 9;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  if (arched) {
    ctx.beginPath();
    ctx.arc(w * 0.5, w * 0.5, w * 0.5 - 6, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, w * 0.5);
    ctx.lineTo(w, w * 0.5);
    ctx.stroke();
    for (const deg of [45, 90, 135]) {
      const a = (deg * Math.PI) / 180;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, w * 0.5);
      ctx.lineTo(w * 0.5 + Math.cos(a) * w * 0.5, w * 0.5 - Math.sin(a) * w * 0.5);
      ctx.stroke();
    }
  }

  ctx.lineWidth = 4.5;
  const startY = arched ? w * 0.5 : 0;
  const bodyH = h - startY;
  for (let c = 1; c < cols; c++) {
    const x = (w * c) / cols;
    ctx.beginPath();
    ctx.moveTo(x, startY);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const y = startY + (bodyH * r) / rows;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Soft interior reveal AO shadow along top & sides
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = 10;
  ctx.strokeRect(0, 0, w, h);
  ctx.restore();

  return makeTexture(canvas, true, false);
}

function makeOculusWindowTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const c = size * 0.5;
  ctx.fillStyle = '#121b24';
  ctx.beginPath();
  ctx.arc(c, c, c - 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#c6c1b7';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(c, c, c - 10, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(14, c);
  ctx.lineTo(size - 14, c);
  ctx.moveTo(c, 14);
  ctx.lineTo(c, size - 14);
  ctx.stroke();

  return makeTexture(canvas, true, false);
}

function makePanelDoorTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#bab5ab';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#2d2925';
  ctx.fillRect(w * 0.5 - 3, 0, 6, h);

  for (const lx of [18, w * 0.5 + 14]) {
    const pw = w * 0.5 - 32;
    for (const [py, ph] of [
      [34, 130],
      [186, 150],
      [360, 120],
    ]) {
      ctx.fillStyle = '#a8a298';
      ctx.strokeStyle = '#6c665d';
      ctx.lineWidth = 5;
      ctx.fillRect(lx, py, pw, ph);
      ctx.strokeRect(lx, py, pw, ph);
    }
  }
  return makeTexture(canvas, true, false);
}

// ---------- PUBLIC API / EXPORTS

export function createHospitalPalette(): HospitalPalette {
  const smooth = makeGraniteMaps('#9e978b', 101, false);
  const rust = makeGraniteMaps('#888176', 202, true);
  const fine = makeFineGraniteMaps('#938c80', 303);
  const steps = makeFineGraniteMaps('#9f998e', 404);
  const cobble = makeCourtyardCobbleMaps();
  const roof = makeTerracottaMaps();

  return {
    graniteSmooth: new THREE.MeshStandardMaterial({
      map: smooth.map,
      bumpMap: smooth.bumpMap,
      bumpScale: 0.03,
      roughness: 0.88,
      metalness: 0.03,
    }),
    graniteRusticated: new THREE.MeshStandardMaterial({
      map: rust.map,
      bumpMap: rust.bumpMap,
      bumpScale: 0.05,
      roughness: 0.9,
      metalness: 0.03,
    }),
    graniteTrim: new THREE.MeshStandardMaterial({
      map: fine.map,
      bumpMap: fine.bumpMap,
      bumpScale: 0.02,
      roughness: 0.84,
      metalness: 0.02,
    }),
    graniteColumn: new THREE.MeshStandardMaterial({
      map: fine.map,
      bumpMap: fine.bumpMap,
      bumpScale: 0.022,
      roughness: 0.82,
      metalness: 0.03,
    }),
    graniteDark: new THREE.MeshStandardMaterial({
      color: '#524d47',
      roughness: 0.92,
      metalness: 0.02,
    }),
    graniteSteps: new THREE.MeshStandardMaterial({
      map: steps.map,
      bumpMap: steps.bumpMap,
      bumpScale: 0.022,
      roughness: 0.88,
      metalness: 0.02,
    }),
    roofClay: new THREE.MeshStandardMaterial({
      map: roof.map,
      bumpMap: roof.bumpMap,
      bumpScale: 0.05,
      roughness: 0.84,
      metalness: 0.02,
    }),
    roofRidge: new THREE.MeshStandardMaterial({
      color: '#8e442c',
      roughness: 0.82,
      metalness: 0.03,
    }),
    courtyardStone: new THREE.MeshStandardMaterial({
      map: cobble.map,
      bumpMap: cobble.bumpMap,
      bumpScale: 0.03,
      roughness: 0.92,
      metalness: 0.01,
    }),
    courtyardGrass: new THREE.MeshStandardMaterial({
      color: '#466434',
      roughness: 0.94,
      metalness: 0.0,
    }),
    windowTall: new THREE.MeshStandardMaterial({
      map: makeGeorgianWindowTexture(192, 320, 3, 5, false),
      roughness: 0.24,
      metalness: 0.12,
      envMapIntensity: 0.25,
    }),
    windowArched: new THREE.MeshStandardMaterial({
      map: makeGeorgianWindowTexture(192, 320, 3, 4, true),
      alphaTest: 0.5,
      roughness: 0.24,
      metalness: 0.12,
      envMapIntensity: 0.25,
    }),
    windowSquare: new THREE.MeshStandardMaterial({
      map: makeGeorgianWindowTexture(160, 160, 3, 2, false),
      roughness: 0.24,
      metalness: 0.12,
      envMapIntensity: 0.25,
    }),
    windowOculus: new THREE.MeshStandardMaterial({
      map: makeOculusWindowTexture(),
      roughness: 0.26,
      metalness: 0.12,
      envMapIntensity: 0.25,
    }),
    panelDoor: new THREE.MeshStandardMaterial({
      map: makePanelDoorTexture(),
      roughness: 0.72,
      metalness: 0.05,
    }),
    wroughtIron: new THREE.MeshStandardMaterial({
      color: '#2c3238',
      roughness: 0.46,
      metalness: 0.72,
    }),
  };
}
