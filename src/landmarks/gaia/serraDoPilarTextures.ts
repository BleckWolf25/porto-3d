/**
 * @file serraDoPilarTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Mosteiro da Serra do Pilar.
 *
 * @description
 * Synthesizes toroidally tiled weathered lime plaster, Porto grey granite ashlar, fine uniform
 * cut-granite trim (zero streaks on pilasters/cornices/balustrades), terracotta barrel roof
 * tiles, pale grey-green standing-seam zinc/copper cloister roofing, warm ochre-terracotta
 * cloister ambulatory plaster, pale limestone miradouro slab paving, gravel parade ground,
 * mullioned sash windows, and antique bronze bells. All resources remain non-shared for clean
 * Vite HMR disposal via disposeObject3D.
 *
 * @since 24/12/2026
 * @updated 24/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface SerraDoPilarPalette {
  whitePlaster: THREE.MeshStandardMaterial;
  cloisterOchre: THREE.MeshStandardMaterial;
  graniteAshlar: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  domeRibWhite: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  zincCloisterRoof: THREE.MeshStandardMaterial;
  miradouroPaving: THREE.MeshStandardMaterial;
  paradeGround: THREE.MeshStandardMaterial;
  cloisterFloor: THREE.MeshStandardMaterial;
  gardenGrass: THREE.MeshStandardMaterial;
  windowMullioned: THREE.MeshStandardMaterial;
  windowTall: THREE.MeshStandardMaterial;
  doorTeal: THREE.MeshStandardMaterial;
  doorWood: THREE.MeshStandardMaterial;
  bronzeBell: THREE.MeshStandardMaterial;
  ironCross: THREE.MeshStandardMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  treeCanopy: THREE.MeshStandardMaterial;
  darkVoid: THREE.MeshStandardMaterial;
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
  repeat = true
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

function makePlasterMaps(
  baseHex: string,
  seed: number,
  weatheredStrength = 0.08
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 28; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      30 + rand() * 72,
      rand() > 0.45
        ? `rgba(74,76,82,${weatheredStrength.toFixed(2)})`
        : `rgba(255,252,246,${(weatheredStrength * 0.7).toFixed(2)})`,
      'rgba(74,76,82,0)'
    );
  }
  for (let i = 0; i < 8000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(20,20,22,0.03)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(px, py, 2, 2);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeGraniteMaps(
  baseHex: string,
  mortarHex: string,
  seed: number,
  coarse = false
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
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);

  const rows = coarse ? 11 : 9;
  const cols = coarse ? 7 : 6;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const d = (rand() - 0.5) * (coarse ? 30 : 20);
      const warm = (rand() - 0.42) * 14;
      ctx.fillStyle = `rgb(${Math.max(44, Math.min(220, Math.round(rb + d + warm)))},${Math.max(42, Math.min(216, Math.round(gb + d + warm * 0.45)))},${Math.max(38, Math.min(210, Math.round(bb + d - warm * 0.35)))})`;
      ctx.fillRect(c * cw + shift + 2, r * rh + 2, cw - 4, rh - 4);
      const bv = Math.round(166 + (rand() - 0.5) * 32);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(c * cw + shift + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  for (let i = 0; i < 24; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      24 + rand() * 54,
      rand() > 0.4 ? 'rgba(34,34,30,0.18)' : 'rgba(96,92,66,0.14)',
      'rgba(34,34,30,0)'
    );
  }
  for (let i = 0; i < 11000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(20,18,16,0.11)' : 'rgba(232,228,218,0.09)';
    ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 2, 2);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeTerracottaTileMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1598);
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
      const shift = (rand() - 0.5) * 26;
      const tr = Math.min(228, Math.max(118, Math.round(196 + shift)));
      const tg = Math.min(162, Math.max(62, Math.round(102 + shift * 0.55)));
      const tb = Math.min(120, Math.max(38, Math.round(62 + shift * 0.4)));
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.72)},${Math.round(tg * 0.72)},${Math.round(tb * 0.72)})`);
      g.addColorStop(0.45, `rgb(${Math.min(255, Math.round(tr * 1.07))},${Math.min(255, Math.round(tg * 1.07))},${Math.min(255, Math.round(tb * 1.07))})`);
      g.addColorStop(1.0, `rgb(${Math.round(tr * 0.68)},${Math.round(tg * 0.68)},${Math.round(tb * 0.68)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      bCtx.fillStyle = '#cfcfcf';
      bCtx.fillRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4);
    }
    ctx.fillStyle = 'rgba(42,16,8,0.34)';
    ctx.fillRect(0, y0, size, 3);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, y0, size, 3);
  }
  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeZincCloisterRoofMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  // Authentic weathered pale sea-green/slate standing-seam metal roof of Claustro Redondo (input_file_23!)
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1692);

  ctx.fillStyle = '#7e8e8a';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, size, size);

  const panels = 24;
  const pw = size / panels;
  for (let i = 0; i < panels; i++) {
    const x = i * pw;
    const d = Math.round((rand() - 0.5) * 14);
    ctx.fillStyle = `rgb(${124 + d},${142 + d},${137 + d})`;
    ctx.fillRect(x, 0, pw, size);
    // Standing seam rib
    ctx.fillStyle = 'rgba(48,58,55,0.62)';
    ctx.fillRect(x, 0, 2.5, size);
    ctx.fillStyle = 'rgba(205,218,214,0.35)';
    ctx.fillRect(x + 2.5, 0, 2, size);
    bCtx.fillStyle = '#e0e0e0';
    bCtx.fillRect(x, 0, 3, size);
  }
  // Subtle concentric panel lap joints
  for (let y = 0; y < size; y += 128) {
    ctx.fillStyle = 'rgba(42,50,48,0.28)';
    ctx.fillRect(0, y, size, 2);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeSlabPavingMaps(
  baseR: number,
  baseG: number,
  baseB: number,
  jointHex: string,
  seed: number,
  gridStep = 64
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);

  ctx.fillStyle = jointHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#5a5a5a';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += gridStep) {
    for (let x = 0; x < size; x += gridStep) {
      const d = Math.round((rand() - 0.5) * 16);
      ctx.fillStyle = `rgb(${baseR + d},${baseG + d},${baseB + d - 2})`;
      ctx.fillRect(x + 2, y + 2, gridStep - 4, gridStep - 4);
      const bv = 166 + Math.round((rand() - 0.5) * 20);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, y + 2, gridStep - 4, gridStep - 4);
    }
  }
  for (let i = 0; i < 20; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      34 + rand() * 72,
      'rgba(92,86,74,0.10)',
      'rgba(92,86,74,0)'
    );
  }
  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeMullionedWindowTexture(cols: number, rows: number, frameHex = '#dcd7ce'): THREE.CanvasTexture {
  const w = 160;
  const h = 224;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#202930';
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#162028');
  grad.addColorStop(0.5, '#2b3b47');
  grad.addColorStop(1.0, '#141c24');
  ctx.fillStyle = grad;
  ctx.fillRect(8, 8, w - 16, h - 16);

  ctx.strokeStyle = frameHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.lineWidth = 5;
  for (let c = 1; c < cols; c++) {
    const x = (w * c) / cols;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const y = (h * r) / rows;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  return makeTexture(canvas, true, false);
}

// ---------- PUBLIC API / EXPORTS

export function createSerraDoPilarPalette(): SerraDoPilarPalette {
  const plaster = makePlasterMaps('#eceae4', 1538, 0.09);
  const ochre = makePlasterMaps('#cf925b', 1672, 0.07);
  const granite = makeGraniteMaps('#827d75', '#4b4842', 1548, true);
  const graniteDark = makeGraniteMaps('#66625b', '#3a3833', 1552, true);
  const trim = makePlasterMaps('#9d978c', 1690, 0.06);
  const domeRoof = makeTerracottaTileMaps();
  const zinc = makeZincCloisterRoofMaps();
  const miradouro = makeSlabPavingMaps(204, 198, 184, '#b8b1a2', 201, 64);
  const cloisterFloor = makeSlabPavingMaps(186, 178, 162, '#9b9384', 309, 48);
  const parade = makePlasterMaps('#9f9d98', 411, 0.08);

  const zincMap = zinc.map;
  zincMap.repeat.set(8, 1);
  const zincBump = zinc.bumpMap;
  zincBump.repeat.set(8, 1);

  return {
    whitePlaster: new THREE.MeshStandardMaterial({
      map: plaster.map,
      bumpMap: plaster.bumpMap,
      bumpScale: 0.025,
      roughness: 0.86,
      metalness: 0.01,
    }),
    cloisterOchre: new THREE.MeshStandardMaterial({
      map: ochre.map,
      bumpMap: ochre.bumpMap,
      bumpScale: 0.022,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.DoubleSide,
    }),
    graniteAshlar: new THREE.MeshStandardMaterial({
      map: granite.map,
      bumpMap: granite.bumpMap,
      bumpScale: 0.06,
      roughness: 0.91,
      metalness: 0.02,
    }),
    graniteDark: new THREE.MeshStandardMaterial({
      map: graniteDark.map,
      bumpMap: graniteDark.bumpMap,
      bumpScale: 0.065,
      roughness: 0.93,
      metalness: 0.02,
    }),
    graniteTrim: new THREE.MeshStandardMaterial({
      map: trim.map,
      bumpMap: trim.bumpMap,
      bumpScale: 0.022,
      roughness: 0.86,
      metalness: 0.02,
    }),
    domeRibWhite: new THREE.MeshStandardMaterial({
      color: '#dedad2',
      roughness: 0.82,
      metalness: 0.02,
    }),
    roofTerracotta: new THREE.MeshStandardMaterial({
      map: domeRoof.map,
      bumpMap: domeRoof.bumpMap,
      bumpScale: 0.05,
      roughness: 0.81,
      metalness: 0.03,
    }),
    roofRidge: new THREE.MeshStandardMaterial({
      color: '#a34e30',
      roughness: 0.8,
    }),
    zincCloisterRoof: new THREE.MeshStandardMaterial({
      map: zincMap,
      bumpMap: zincBump,
      bumpScale: 0.045,
      roughness: 0.56,
      metalness: 0.28,
      side: THREE.DoubleSide,
    }),
    miradouroPaving: new THREE.MeshStandardMaterial({
      map: miradouro.map,
      bumpMap: miradouro.bumpMap,
      bumpScale: 0.028,
      roughness: 0.88,
      metalness: 0.01,
    }),
    paradeGround: new THREE.MeshStandardMaterial({
      map: parade.map,
      roughness: 0.93,
      metalness: 0.01,
    }),
    cloisterFloor: new THREE.MeshStandardMaterial({
      map: cloisterFloor.map,
      bumpMap: cloisterFloor.bumpMap,
      bumpScale: 0.026,
      roughness: 0.88,
      metalness: 0.01,
    }),
    gardenGrass: new THREE.MeshStandardMaterial({
      color: '#4c6d36',
      roughness: 0.95,
      metalness: 0.0,
    }),
    windowMullioned: new THREE.MeshStandardMaterial({
      map: makeMullionedWindowTexture(2, 3, '#dedad2'),
      roughness: 0.34,
      metalness: 0.16,
    }),
    windowTall: new THREE.MeshStandardMaterial({
      map: makeMullionedWindowTexture(3, 5, '#e2ddd4'),
      roughness: 0.32,
      metalness: 0.18,
    }),
    doorTeal: new THREE.MeshStandardMaterial({
      color: '#2e5854',
      roughness: 0.72,
      metalness: 0.06,
    }),
    doorWood: new THREE.MeshStandardMaterial({
      color: '#4d3a2c',
      roughness: 0.78,
      metalness: 0.04,
    }),
    bronzeBell: new THREE.MeshStandardMaterial({
      color: '#5a5038',
      roughness: 0.38,
      metalness: 0.78,
    }),
    ironCross: new THREE.MeshStandardMaterial({
      color: '#24272b',
      roughness: 0.45,
      metalness: 0.76,
    }),
    treeTrunk: new THREE.MeshStandardMaterial({
      color: '#4c3d2e',
      roughness: 0.94,
    }),
    treeCanopy: new THREE.MeshStandardMaterial({
      color: '#3f622f',
      roughness: 0.9,
    }),
    darkVoid: new THREE.MeshStandardMaterial({
      color: '#1b1a18',
      roughness: 0.98,
    }),
  };
}
