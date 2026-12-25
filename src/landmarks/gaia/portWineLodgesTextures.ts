/**
 * @file portWineLodgesTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and signage palette for the Port wine lodges of Vila Nova de Gaia.
 *
 * @description
 * Synthesizes weathered granite ashlar, whitewashed lime plaster, warm ochre stucco, terracotta
 * barrel-tile roofs, grey zinc/slate roofs, Portuguese calçada and flagstone paving, dark cellar
 * timber, oak barrel staves, painted ironwork and crisp canvas signage textures for the main
 * Gaia lodges (Burmester, Cálem, Kopke, Espaço Porto Cruz, Sandeman, Ferreira, Ramos Pinto,
 * Graham's, Taylor's, Fonseca, Offley, Croft and Cockburn's).
 *
 * @since 24/12/2026
 * @updated 24/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES
export interface PortWinePalette {
  granite: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  whitePlaster: THREE.MeshStandardMaterial;
  creamPlaster: THREE.MeshStandardMaterial;
  ochrePlaster: THREE.MeshStandardMaterial;
  blackCladding: THREE.MeshStandardMaterial;
  terracottaRoof: THREE.MeshStandardMaterial;
  greyRoof: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  flagstone: THREE.MeshStandardMaterial;
  calcada: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  doorRed: THREE.MeshStandardMaterial;
  doorGreen: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  windowLit: THREE.MeshStandardMaterial;
  barrelWood: THREE.MeshStandardMaterial;
  steelFrame: THREE.MeshStandardMaterial;
  darkVoid: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageMid: THREE.MeshStandardMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  calemSign: THREE.MeshStandardMaterial;
  sandemanSign: THREE.MeshStandardMaterial;
  portoCruzSign: THREE.MeshStandardMaterial;
  burmesterSign: THREE.MeshStandardMaterial;
  kopkeSign: THREE.MeshStandardMaterial;
  ferreiraSign: THREE.MeshStandardMaterial;
  ramosPintoSign: THREE.MeshStandardMaterial;
  taylorsSign: THREE.MeshStandardMaterial;
  grahamsSign: THREE.MeshStandardMaterial;
  fonsecaSign: THREE.MeshStandardMaterial;
  offleySign: THREE.MeshStandardMaterial;
  croftSign: THREE.MeshStandardMaterial;
  cockburnsSign: THREE.MeshStandardMaterial;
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

function makeTexture(canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeMasonryMaps(
  baseHex: string,
  mortarHex: string,
  seed: number,
  rows = 10,
  weather = 1
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  const base = new THREE.Color(baseHex);
  const rb = Math.round(base.r * 255);
  const gb = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#3c3c3c';
  bCtx.fillRect(0, 0, size, size);

  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -((r * 43) % 70);
    while (x < size + 70) {
      const bw = 52 + Math.floor(rand() * 34);
      const y = r * rh + 2;
      const bh = rh - 4;
      const d = (rand() - 0.5) * 30;
      const warm = (rand() - 0.42) * 14;
      const rr = Math.min(255, Math.max(46, Math.round(rb + d + warm)));
      const gg = Math.min(255, Math.max(44, Math.round(gb + d + warm * 0.5)));
      const bl = Math.min(255, Math.max(40, Math.round(bb + d - warm * 0.35)));
      ctx.fillStyle = `rgb(${rr},${gg},${bl})`;
      ctx.fillRect(x + 2, y, bw - 4, bh);
      const bv = Math.round(160 + (rand() - 0.5) * 46);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, y, bw - 4, bh);
      x += bw;
    }
  }

  // Soft blotchy weathering (radial gradients drawn with stacked translucent ovals)
  const blotches = Math.round(26 * weather);
  for (let i = 0; i < blotches; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    const rad = 14 + rand() * 34;
    const tone = rand();
    ctx.fillStyle =
      tone < 0.45 ? 'rgba(42,42,36,0.10)' : tone < 0.78 ? 'rgba(160,122,58,0.10)' : 'rgba(84,92,62,0.09)';
    for (let k = 0; k < 5; k++) {
      const rk = rad * (1 - k * 0.18);
      ctx.beginPath();
      ctx.arc(px, py, rk, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 0; i < 7000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(22,20,18,0.10)' : 'rgba(236,230,218,0.08)';
    ctx.fillRect(px, py, 2, 2);
  }

  return { map: makeTexture(cCol, true), bumpMap: makeTexture(cBump, false) };
}

function makeFineMaps(
  baseHex: string,
  seed: number,
  speckle = 5200,
  weather = 0.08
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 22; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle =
      rand() > 0.45
        ? `rgba(70,72,68,${weather.toFixed(2)})`
        : `rgba(246,242,234,${(weather * 0.7).toFixed(2)})`;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(px, py, 22 - k * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 0; i < speckle; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(28,26,22,0.06)' : 'rgba(244,240,232,0.06)';
    ctx.fillRect(px, py, 1, 1);
  }
  return { map: makeTexture(cCol, true), bumpMap: makeTexture(cBump, false) };
}

function makeTileRoofMaps(baseR: number, baseG: number, baseB: number, seed: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  const cols = 12;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rh);
    const y1 = Math.round((r + 1) * rh);
    for (let c = 0; c < cols; c++) {
      const x0 = Math.round(c * cw);
      const x1 = Math.round((c + 1) * cw);
      const shift = (rand() - 0.5) * 28;
      const rr = Math.min(244, Math.max(74, Math.round(baseR + shift)));
      const gg = Math.min(204, Math.max(52, Math.round(baseG + shift * 0.55)));
      const bb = Math.min(160, Math.max(36, Math.round(baseB + shift * 0.4)));
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, `rgb(${Math.round(rr * 0.72)},${Math.round(gg * 0.72)},${Math.round(bb * 0.72)})`);
      g.addColorStop(0.45, `rgb(${rr},${gg},${bb})`);
      g.addColorStop(1, `rgb(${Math.round(rr * 0.68)},${Math.round(gg * 0.68)},${Math.round(bb * 0.68)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      bCtx.fillStyle = '#cfcfcf';
      bCtx.fillRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4);
    }
    ctx.fillStyle = 'rgba(40,16,8,0.32)';
    ctx.fillRect(0, y0, size, 3);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, y0, size, 3);
  }
  return { map: makeTexture(cCol, true), bumpMap: makeTexture(cBump, false) };
}

function makeFlagstoneMaps(seed: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  ctx.fillStyle = '#7d766b';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#4a4a4a';
  bCtx.fillRect(0, 0, size, size);
  const rows = 9;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -((r * 37) % 68);
    while (x < size + 68) {
      const w = 42 + Math.floor(rand() * 48);
      const d = Math.round((rand() - 0.5) * 24);
      ctx.fillStyle = `rgb(${172 + d},${166 + d},${154 + d})`;
      ctx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      const bv = 164 + Math.round((rand() - 0.5) * 30);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      x += w;
    }
  }
  return { map: makeTexture(cCol, true), bumpMap: makeTexture(cBump, false) };
}

function makeCalcadaMaps(seed: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  ctx.fillStyle = '#9d968a';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, size, size);
  const cell = 16;
  for (let gy = 0; gy < size; gy += cell) {
    for (let gx = 0; gx < size; gx += cell) {
      if (((gx / cell + gy / cell) & 1) === 0) continue;
      const v = 140 + Math.round((rand() - 0.5) * 34);
      ctx.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
      ctx.fillRect(gx + 2, gy + 2, cell - 4, cell - 4);
      const bv = 150 + Math.round((rand() - 0.5) * 24);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(gx + 2, gy + 2, cell - 4, cell - 4);
    }
  }
  return { map: makeTexture(cCol, true), bumpMap: makeTexture(cBump, false) };
}

function makeBarrelMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 128;
  const h = 128;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const rand = mulberry32(9901);
  ctx.fillStyle = '#8b5d33';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 10) {
    const d = (rand() - 0.5) * 26;
    ctx.fillStyle = `rgb(${139 + d},${93 + d * 0.7},${51 + d * 0.5})`;
    ctx.fillRect(x, 0, 9, h);
    ctx.fillStyle = 'rgba(30,18,8,0.45)';
    ctx.fillRect(x + 9, 0, 1, h);
    bCtx.fillStyle = rand() > 0.5 ? '#b4b4b4' : '#8a8a8a';
    bCtx.fillRect(x, 0, 9, h);
  }
  ctx.fillStyle = '#3c3f43';
  for (const hy of [14, 46, 82, 112]) {
    ctx.fillRect(0, hy, w, 5);
  }
  return { map: makeTexture(cCol, true), bumpMap: makeTexture(cBump, false) };
}

interface SignStyle {
  bg: string;
  fg: string;
  accent?: string;
  font?: string;
  weight?: string;
  border?: boolean;
  kind?: 'plain' | 'don' | 'cruz' | 'crest';
}

function makeSignMaterial(text: string, style: SignStyle): THREE.MeshStandardMaterial {
  const [canvas, ctx] = makeCanvas(1024, 192);
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, 1024, 192);

  if (style.border !== false) {
    ctx.strokeStyle = style.accent ?? style.fg;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 1004, 172);
  }

  let textWidth = 944;
  let textCenter = 512;

  if (style.kind === 'don') {
    // Stylised capped "Don" silhouette in white on the left of the panel
    ctx.fillStyle = style.fg;
    // Hat
    ctx.beginPath();
    ctx.moveTo(70, 66);
    ctx.lineTo(196, 66);
    ctx.lineTo(176, 84);
    ctx.lineTo(90, 84);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(133, 62, 34, Math.PI, 0, false);
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.arc(133, 102, 20, 0, Math.PI * 2);
    ctx.fill();
    // Cape / body
    ctx.beginPath();
    ctx.moveTo(105, 118);
    ctx.lineTo(160, 118);
    ctx.lineTo(186, 178);
    ctx.lineTo(78, 178);
    ctx.closePath();
    ctx.fill();
    // Raised arm with glass
    ctx.beginPath();
    ctx.moveTo(156, 122);
    ctx.lineTo(196, 100);
    ctx.lineTo(204, 110);
    ctx.lineTo(168, 132);
    ctx.closePath();
    ctx.fill();
    // Glass
    ctx.beginPath();
    ctx.arc(205, 92, 13, 0, Math.PI * 2);
    ctx.fill();
    textWidth = 752;
    textCenter = 616;
  } else if (style.kind === 'cruz') {
    ctx.strokeStyle = style.fg;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(118, 96, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(118, 38);
    ctx.lineTo(118, 154);
    ctx.moveTo(60, 96);
    ctx.lineTo(176, 96);
    ctx.stroke();
    textWidth = 770;
    textCenter = 606;
  } else if (style.kind === 'crest') {
    ctx.fillStyle = style.accent ?? style.fg;
    ctx.beginPath();
    ctx.moveTo(118, 40);
    ctx.lineTo(166, 60);
    ctx.lineTo(158, 128);
    ctx.lineTo(118, 158);
    ctx.lineTo(78, 128);
    ctx.lineTo(70, 60);
    ctx.closePath();
    ctx.fill();
    textWidth = 770;
    textCenter = 606;
  }

  ctx.fillStyle = style.fg;
  ctx.font = `${style.weight ?? '700'} 116px ${style.font ?? 'Georgia, serif'}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Fit long names by shrinking the font slightly
  const len = text.length;
  const fontSize = len > 10 ? 88 : len > 8 ? 98 : 116;
  ctx.font = `${style.weight ?? '700'} ${fontSize}px ${style.font ?? 'Georgia, serif'}`;
  ctx.fillText(text, textCenter + Math.round((textCenter - 512) * 0.0), 100, textWidth);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.58,
    metalness: 0.04,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: 0.08,
  });
}

// ---------- PUBLIC API / EXPORTS

export function createPortWinePalette(): PortWinePalette {
  const granite = makeMasonryMaps('#98938a', '#5d5953', 5101, 10, 1.1);
  const graniteDark = makeMasonryMaps('#7b766e', '#4a4640', 5102, 11, 1.2);
  const trim = makeFineMaps('#b3ada1', 5103, 7000, 0.07);
  const white = makeFineMaps('#efeae0', 5104, 4200, 0.06);
  const cream = makeFineMaps('#e6d9bf', 5105, 4600, 0.08);
  const ochre = makeFineMaps('#d8b97f', 5106, 4800, 0.09);
  const black = makeFineMaps('#232529', 5107, 3600, 0.05);
  const tile = makeTileRoofMaps(201, 106, 64, 5108);
  const grey = makeTileRoofMaps(132, 138, 140, 5109);
  const slate = makeTileRoofMaps(84, 94, 104, 5110);
  const flag = makeFlagstoneMaps(5111);
  const calc = makeCalcadaMaps(5112);
  const barrel = makeBarrelMaps();

  return {
    granite: new THREE.MeshStandardMaterial({
      map: granite.map,
      bumpMap: granite.bumpMap,
      bumpScale: 0.06,
      roughness: 0.9,
      metalness: 0.03,
    }),
    graniteDark: new THREE.MeshStandardMaterial({
      map: graniteDark.map,
      bumpMap: graniteDark.bumpMap,
      bumpScale: 0.065,
      roughness: 0.92,
      metalness: 0.03,
    }),
    graniteTrim: new THREE.MeshStandardMaterial({
      map: trim.map,
      bumpMap: trim.bumpMap,
      bumpScale: 0.03,
      roughness: 0.86,
      metalness: 0.02,
    }),
    whitePlaster: new THREE.MeshStandardMaterial({
      map: white.map,
      bumpMap: white.bumpMap,
      bumpScale: 0.02,
      roughness: 0.86,
      metalness: 0.01,
    }),
    creamPlaster: new THREE.MeshStandardMaterial({
      map: cream.map,
      bumpMap: cream.bumpMap,
      bumpScale: 0.022,
      roughness: 0.87,
      metalness: 0.01,
    }),
    ochrePlaster: new THREE.MeshStandardMaterial({
      map: ochre.map,
      bumpMap: ochre.bumpMap,
      bumpScale: 0.024,
      roughness: 0.88,
      metalness: 0.01,
    }),
    blackCladding: new THREE.MeshStandardMaterial({
      map: black.map,
      bumpMap: black.bumpMap,
      bumpScale: 0.025,
      roughness: 0.48,
      metalness: 0.35,
    }),
    terracottaRoof: new THREE.MeshStandardMaterial({
      map: tile.map,
      bumpMap: tile.bumpMap,
      bumpScale: 0.05,
      roughness: 0.82,
      metalness: 0.02,
    }),
    greyRoof: new THREE.MeshStandardMaterial({
      map: grey.map,
      bumpMap: grey.bumpMap,
      bumpScale: 0.04,
      roughness: 0.72,
      metalness: 0.1,
    }),
    slateRoof: new THREE.MeshStandardMaterial({
      map: slate.map,
      bumpMap: slate.bumpMap,
      bumpScale: 0.045,
      roughness: 0.62,
      metalness: 0.14,
    }),
    flagstone: new THREE.MeshStandardMaterial({
      map: flag.map,
      bumpMap: flag.bumpMap,
      bumpScale: 0.035,
      roughness: 0.92,
      metalness: 0.01,
    }),
    calcada: new THREE.MeshStandardMaterial({
      map: calc.map,
      bumpMap: calc.bumpMap,
      bumpScale: 0.035,
      roughness: 0.9,
      metalness: 0.01,
    }),
    darkWood: new THREE.MeshStandardMaterial({
      color: '#4a3524',
      roughness: 0.88,
      metalness: 0.03,
    }),
    doorRed: new THREE.MeshStandardMaterial({
      color: '#7c2824',
      roughness: 0.74,
      metalness: 0.04,
    }),
    doorGreen: new THREE.MeshStandardMaterial({
      color: '#27452f',
      roughness: 0.74,
      metalness: 0.04,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: '#2a2c30',
      roughness: 0.44,
      metalness: 0.72,
    }),
    windowGlass: new THREE.MeshStandardMaterial({
      color: '#1f2830',
      roughness: 0.2,
      metalness: 0.3,
      envMapIntensity: 0.35,
    }),
    windowLit: new THREE.MeshStandardMaterial({
      color: '#d8c6a2',
      emissive: '#c39a5a',
      emissiveIntensity: 0.55,
      roughness: 0.4,
    }),
    barrelWood: new THREE.MeshStandardMaterial({
      map: barrel.map,
      bumpMap: barrel.bumpMap,
      bumpScale: 0.05,
      roughness: 0.82,
      metalness: 0.02,
    }),
    steelFrame: new THREE.MeshStandardMaterial({
      color: '#9aa2a8',
      roughness: 0.36,
      metalness: 0.8,
    }),
    darkVoid: new THREE.MeshStandardMaterial({
      color: '#161513',
      roughness: 0.98,
      side: THREE.DoubleSide,
    }),
    foliageDark: new THREE.MeshStandardMaterial({
      color: '#2d4a26',
      roughness: 0.92,
    }),
    foliageMid: new THREE.MeshStandardMaterial({
      color: '#3f6030',
      roughness: 0.92,
    }),
    treeTrunk: new THREE.MeshStandardMaterial({
      color: '#4c3b2c',
      roughness: 0.94,
    }),
    calemSign: makeSignMaterial('CALÉM', {
      bg: '#f2ebdd',
      fg: '#7a1f24',
      accent: '#7a1f24',
      kind: 'crest',
    }),
    sandemanSign: makeSignMaterial('SANDEMAN', {
      bg: '#141416',
      fg: '#f2ede2',
      accent: '#f2ede2',
      kind: 'don',
    }),
    portoCruzSign: makeSignMaterial('PORTO CRUZ', {
      bg: '#16171a',
      fg: '#f4f1ea',
      accent: '#f4f1ea',
      kind: 'cruz',
      font: 'Helvetica, Arial, sans-serif',
    }),
    burmesterSign: makeSignMaterial('BURMESTER', {
      bg: '#1b1e22',
      fg: '#d9b25f',
      accent: '#d9b25f',
    }),
    kopkeSign: makeSignMaterial('KOPKE 1638', {
      bg: '#202b22',
      fg: '#e9e2d2',
      accent: '#b89a5a',
    }),
    ferreiraSign: makeSignMaterial('FERREIRA', {
      bg: '#f1ece2',
      fg: '#232a36',
      accent: '#232a36',
    }),
    ramosPintoSign: makeSignMaterial('RAMOS PINTO', {
      bg: '#f1e8d4',
      fg: '#6c1f22',
      accent: '#6c1f22',
    }),
    taylorsSign: makeSignMaterial("TAYLOR'S", {
      bg: '#1d1e20',
      fg: '#f4efe4',
      accent: '#c9a35a',
    }),
    grahamsSign: makeSignMaterial("GRAHAM'S", {
      bg: '#f2ede1',
      fg: '#1f2d22',
      accent: '#1f2d22',
    }),
    fonsecaSign: makeSignMaterial('FONSECA', {
      bg: '#f2ecdf',
      fg: '#22402c',
      accent: '#22402c',
      kind: 'crest',
    }),
    offleySign: makeSignMaterial('OFFLEY', {
      bg: '#efe8d8',
      fg: '#2c241c',
      accent: '#2c241c',
    }),
    croftSign: makeSignMaterial('CROFT', {
      bg: '#f2ebdd',
      fg: '#66202a',
      accent: '#66202a',
    }),
    cockburnsSign: makeSignMaterial("COCKBURN'S", {
      bg: '#f2ede2',
      fg: '#1f2226',
      accent: '#1f2226',
    }),
  };
}
