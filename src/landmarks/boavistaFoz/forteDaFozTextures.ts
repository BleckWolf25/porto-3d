/**
 * @file forteDaFozTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Forte de São João Baptista da Foz.
 *
 * @description
 * Synthesizes toroidally seamless Atlantic weathered grey-granite ashlar for the inner bastioned
 * citadel, warmer ochre-buff rubble masonry for the outer falsa-braga star ramparts, fine
 * homogeneous cut granite for moldings/guarita/church drum, chalk-white rain-streaked lime
 * plaster for the octagonal Renaissance dome, warm Portuguese cream stucco for the barracks,
 * terracotta barrel roof tiles, irregular flagstone paving, Portuguese flag canvas texture,
 * red-painted timber doors/shutters, and olive/burgundy trailing ivy foliage. All resources
 * remain non-shared so Vite HMR district swaps dispose them cleanly via disposeObject3D.
 *
 * @since 24/12/2026
 * @updated 24/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES
export interface ForteDaFozPalette {
  innerGranite: THREE.MeshStandardMaterial;
  outerRubble: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  churchDrum: THREE.MeshStandardMaterial;
  churchDome: THREE.MeshStandardMaterial;
  churchInterior: THREE.MeshStandardMaterial;
  creamPlaster: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  flagstonePaving: THREE.MeshStandardMaterial;
  eastPlazaStone: THREE.MeshStandardMaterial;
  rubbleDeck: THREE.MeshStandardMaterial;
  moatGrass: THREE.MeshStandardMaterial;
  dryEarth: THREE.MeshStandardMaterial;
  doorRed: THREE.MeshStandardMaterial;
  gateWoodDark: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  windowLit: THREE.MeshStandardMaterial;
  crossWood: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  steelPole: THREE.MeshStandardMaterial;
  portugueseFlag: THREE.MeshStandardMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  treeCanopyDark: THREE.MeshStandardMaterial;
  treeCanopyMid: THREE.MeshStandardMaterial;
  ivyGreen: THREE.MeshStandardMaterial;
  ivyRusset: THREE.MeshStandardMaterial;
  flowerRed: THREE.MeshStandardMaterial;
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
      const grad = ctx.createRadialGradient(cx, cy, 3, cx, cy, pr);
      grad.addColorStop(0, innerRgba);
      grad.addColorStop(1, outerRgba);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function makeGraniteMasonryMaps(
  baseHex: string,
  mortarHex: string,
  seed: number,
  rubble: boolean,
  weatherStrength: number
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
  bCtx.fillStyle = '#363636';
  bCtx.fillRect(0, 0, size, size);

  const rows = rubble ? 12 : 10;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -((r * (rubble ? 37 : 48)) % 68);
    while (x < size + 68) {
      const bw = rubble ? 38 + Math.floor(rand() * 44) : 58 + Math.floor(rand() * 28);
      const y = r * rh + 2;
      const bh = rh - 4;
      const d = (rand() - 0.5) * (rubble ? 36 : 26);
      const warm = (rand() - 0.36) * (rubble ? 24 : 12);
      const rr = Math.min(255, Math.max(48, Math.round(rb + d + warm)));
      const gg = Math.min(255, Math.max(46, Math.round(gb + d + warm * 0.5)));
      const bVal = Math.min(255, Math.max(42, Math.round(bb + d - warm * 0.35)));
      ctx.fillStyle = `rgb(${rr},${gg},${bVal})`;
      ctx.fillRect(x + 2, y, bw - 4, bh);

      const bv = Math.round(162 + (rand() - 0.5) * 44);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, y, bw - 4, bh);
      x += bw;
    }
  }

  // Atlantic salt/rain streaks & subtle moss/lichen weathering
  const blotches = Math.round(32 * weatherStrength);
  for (let i = 0; i < blotches; i++) {
    const tone = rand();
    if (tone < 0.45) {
      drawToroidalBlotch(
        ctx,
        size,
        rand() * size,
        rand() * size,
        24 + rand() * 52,
        'rgba(38,40,36,0.20)',
        'rgba(38,40,36,0)'
      );
    } else if (tone < 0.78) {
      drawToroidalBlotch(
        ctx,
        size,
        rand() * size,
        rand() * size,
        16 + rand() * 34,
        'rgba(168,122,48,0.20)',
        'rgba(168,122,48,0)'
      );
    } else {
      drawToroidalBlotch(
        ctx,
        size,
        rand() * size,
        rand() * size,
        20 + rand() * 38,
        'rgba(78,88,54,0.18)',
        'rgba(78,88,54,0)'
      );
    }
  }

  // Vertical rain-wash streaks typical of sea-facing bastions
  for (let i = 0; i < 28; i++) {
    const sx = rand() * size;
    const sw = 4 + rand() * 14;
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, 'rgba(30,32,28,0.20)');
    grad.addColorStop(0.45, 'rgba(30,32,28,0.04)');
    grad.addColorStop(1.0, 'rgba(26,28,24,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, sw, size);
  }

  for (let i = 0; i < 14000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.48 ? 'rgba(20,18,16,0.13)' : 'rgba(232,226,214,0.10)';
    ctx.fillRect(px, py, 2, 2);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeFineSurfaceMaps(
  baseHex: string,
  seed: number,
  streakAmount = 0.08,
  speckleCount = 6500
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 24; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      20 + rand() * 44,
      rand() > 0.45
        ? `rgba(60,64,66,${streakAmount.toFixed(2)})`
        : `rgba(242,238,230,${(streakAmount * 0.8).toFixed(2)})`,
      'rgba(60,64,66,0)'
    );
  }
  if (streakAmount > 0.09) {
    for (let i = 0; i < 16; i++) {
      const sx = rand() * size;
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0.0, 'rgba(68,78,88,0.18)');
      grad.addColorStop(0.6, 'rgba(68,78,88,0.05)');
      grad.addColorStop(1.0, 'rgba(56,64,72,0.16)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx, 0, 3 + rand() * 9, size);
    }
  }
  for (let i = 0; i < speckleCount; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(26,24,22,0.06)' : 'rgba(244,240,232,0.06)';
    ctx.fillRect(px, py, 1, 1);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeFlagstoneMaps(
  baseR: number,
  baseG: number,
  baseB: number,
  mortarHex: string,
  seed: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#4c4c4c';
  bCtx.fillRect(0, 0, size, size);

  const rows = 9;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -((r * 41) % 72);
    while (x < size + 72) {
      const w = 44 + Math.floor(rand() * 52);
      const d = Math.round((rand() - 0.5) * 22);
      const warm = Math.round((rand() - 0.4) * 10);
      ctx.fillStyle = `rgb(${baseR + d + warm},${baseG + d + warm * 0.45},${baseB + d})`;
      ctx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      const bv = 166 + Math.round((rand() - 0.5) * 30);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      x += w;
    }
  }
  for (let i = 0; i < 24; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      34 + rand() * 68,
      'rgba(82,76,66,0.12)',
      'rgba(82,76,66,0)'
    );
  }
  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeTerracottaTileMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(552);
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
      const tr = Math.min(232, Math.max(122, Math.round(201 + shift)));
      const tg = Math.min(168, Math.max(66, Math.round(106 + shift * 0.55)));
      const tb = Math.min(126, Math.max(40, Math.round(64 + shift * 0.4)));
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.72)},${Math.round(tg * 0.72)},${Math.round(tb * 0.72)})`);
      g.addColorStop(0.45, `rgb(${Math.min(255, Math.round(tr * 1.08))},${Math.min(255, Math.round(tg * 1.08))},${Math.min(255, Math.round(tb * 1.08))})`);
      g.addColorStop(1.0, `rgb(${Math.round(tr * 0.68)},${Math.round(tg * 0.68)},${Math.round(tb * 0.68)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      bCtx.fillStyle = '#cfcfcf';
      bCtx.fillRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4);
    }
    ctx.fillStyle = 'rgba(46,16,8,0.34)';
    ctx.fillRect(0, y0, size, 3);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, y0, size, 3);
  }
  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeMoatTurfMaps(baseHex: string, seed: number, dryMix: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const isDry = rand() < dryMix;
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      18 + rand() * 44,
      isDry ? 'rgba(136,112,78,0.30)' : 'rgba(66,86,44,0.26)',
      'rgba(66,86,44,0)'
    );
  }
  for (let i = 0; i < 5500; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(34,42,22,0.14)' : 'rgba(148,142,100,0.12)';
    ctx.fillRect(px, py, 2, 2);
  }
  return makeTexture(canvas, true, true);
}

function makePortugueseFlagTexture(): THREE.CanvasTexture {
  const w = 320;
  const h = 212;
  const [canvas, ctx] = makeCanvas(w, h);
  const split = Math.round(w * 0.4);

  // Deep forest green hoist (2/5) & crimson fly (3/5)
  ctx.fillStyle = '#046a38';
  ctx.fillRect(0, 0, split, h);
  ctx.fillStyle = '#da291c';
  ctx.fillRect(split, 0, w - split, h);

  // Golden armillary sphere centered on vertical split
  const r = h * 0.25;
  ctx.strokeStyle = '#ffdf00';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(split, h * 0.5, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(split, h * 0.5, r, r * 0.36, -0.38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(split, h * 0.5, r * 0.36, r, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Outer red border shield
  const sw = r * 0.86;
  const sh = r * 1.04;
  ctx.fillStyle = '#da291c';
  ctx.strokeStyle = '#241812';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(split - sw * 0.5, h * 0.5 - sh * 0.46);
  ctx.lineTo(split + sw * 0.5, h * 0.5 - sh * 0.46);
  ctx.lineTo(split + sw * 0.5, h * 0.5 + sh * 0.12);
  ctx.arc(split, h * 0.5 + sh * 0.12, sw * 0.5, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner white shield + 5 blue quinas
  const iw = sw * 0.58;
  const ih = sh * 0.62;
  ctx.fillStyle = '#f8f6f0';
  ctx.fillRect(split - iw * 0.5, h * 0.5 - ih * 0.48, iw, ih * 0.72);
  ctx.fillStyle = '#0038a8';
  for (const [qx, qy] of [
    [0, -0.22],
    [0, -0.02],
    [0, 0.18],
    [-0.24, -0.02],
    [0.24, -0.02],
  ]) {
    ctx.fillRect(split + qx * iw - 3, h * 0.5 + qy * ih - 4, 6, 8);
  }

  return makeTexture(canvas, true, false);
}

function makeGateDoorTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#3d281f';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#1d120e';
  ctx.fillRect(w * 0.5 - 3, 0, 6, h);

  for (let x = 20; x < w; x += 28) {
    ctx.fillStyle = 'rgba(20,14,10,0.45)';
    ctx.fillRect(x, 0, 2, h);
  }
  ctx.fillStyle = '#181a1c';
  for (const hy of [90, 200, 310]) {
    ctx.fillRect(0, hy, w, 12);
    for (let x = 18; x < w - 12; x += 40) {
      ctx.beginPath();
      ctx.arc(x, hy + 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeTexture(canvas, true, false);
}

// ---------- PUBLIC API / EXPORTS

export function createForteDaFozPalette(): ForteDaFozPalette {
  const inner = makeGraniteMasonryMaps('#7b7a74', '#4d4c47', 1570, false, 1.15);
  const outer = makeGraniteMasonryMaps('#9d866c', '#635648', 1646, true, 1.1);
  const trim = makeFineSurfaceMaps('#a69e92', 1798, 0.08, 7000);
  const drum = makeFineSurfaceMaps('#9a968e', 1527, 0.11, 8000);
  const dome = makeFineSurfaceMaps('#d8d5ce', 1530, 0.14, 5200);
  const interior = makeGraniteMasonryMaps('#8d7356', '#4a3d2f', 1535, true, 0.9);
  const plaster = makeFineSurfaceMaps('#e8dec6', 1708, 0.06, 4200);
  const roof = makeTerracottaTileMaps();
  const flagstone = makeFlagstoneMaps(176, 170, 158, '#8a8275', 221);
  const eastPlaza = makeFlagstoneMaps(186, 184, 178, '#a4a099', 309);
  const rubbleDeck = makeGraniteMasonryMaps('#a39784', '#6d6253', 441, true, 1.25);

  return {
    innerGranite: new THREE.MeshStandardMaterial({
      map: inner.map,
      bumpMap: inner.bumpMap,
      bumpScale: 0.065,
      roughness: 0.91,
      metalness: 0.03,
    }),
    outerRubble: new THREE.MeshStandardMaterial({
      map: outer.map,
      bumpMap: outer.bumpMap,
      bumpScale: 0.07,
      roughness: 0.93,
      metalness: 0.02,
    }),
    graniteTrim: new THREE.MeshStandardMaterial({
      map: trim.map,
      bumpMap: trim.bumpMap,
      bumpScale: 0.03,
      roughness: 0.86,
      metalness: 0.02,
    }),
    churchDrum: new THREE.MeshStandardMaterial({
      map: drum.map,
      bumpMap: drum.bumpMap,
      bumpScale: 0.045,
      roughness: 0.88,
      metalness: 0.02,
    }),
    churchDome: new THREE.MeshStandardMaterial({
      map: dome.map,
      bumpMap: dome.bumpMap,
      bumpScale: 0.024,
      roughness: 0.84,
      metalness: 0.01,
    }),
    churchInterior: new THREE.MeshStandardMaterial({
      map: interior.map,
      bumpMap: interior.bumpMap,
      bumpScale: 0.05,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    creamPlaster: new THREE.MeshStandardMaterial({
      map: plaster.map,
      bumpMap: plaster.bumpMap,
      bumpScale: 0.02,
      roughness: 0.86,
      metalness: 0.01,
    }),
    roofTerracotta: new THREE.MeshStandardMaterial({
      map: roof.map,
      bumpMap: roof.bumpMap,
      bumpScale: 0.05,
      roughness: 0.8,
      metalness: 0.03,
    }),
    roofRidge: new THREE.MeshStandardMaterial({
      color: '#aa5231',
      roughness: 0.8,
    }),
    flagstonePaving: new THREE.MeshStandardMaterial({
      map: flagstone.map,
      bumpMap: flagstone.bumpMap,
      bumpScale: 0.035,
      roughness: 0.92,
      metalness: 0.01,
    }),
    eastPlazaStone: new THREE.MeshStandardMaterial({
      map: eastPlaza.map,
      bumpMap: eastPlaza.bumpMap,
      bumpScale: 0.022,
      roughness: 0.92,
      metalness: 0.01,
    }),
    rubbleDeck: new THREE.MeshStandardMaterial({
      map: rubbleDeck.map,
      bumpMap: rubbleDeck.bumpMap,
      bumpScale: 0.08,
      roughness: 0.95,
      metalness: 0.02,
    }),
    moatGrass: new THREE.MeshStandardMaterial({
      map: makeMoatTurfMaps('#516438', 701, 0.32),
      roughness: 0.96,
      metalness: 0.0,
    }),
    dryEarth: new THREE.MeshStandardMaterial({
      map: makeMoatTurfMaps('#8e7558', 819, 0.78),
      roughness: 0.96,
      metalness: 0.0,
    }),
    doorRed: new THREE.MeshStandardMaterial({
      color: '#6b2522',
      roughness: 0.72,
      metalness: 0.04,
    }),
    gateWoodDark: new THREE.MeshStandardMaterial({
      map: makeGateDoorTexture(),
      roughness: 0.8,
      metalness: 0.08,
    }),
    windowGlass: new THREE.MeshStandardMaterial({
      color: '#202b35',
      roughness: 0.22,
      metalness: 0.28,
      envMapIntensity: 0.35,
    }),
    windowLit: new THREE.MeshStandardMaterial({
      color: '#c8dce8',
      emissive: '#8faec0',
      emissiveIntensity: 0.55,
      roughness: 0.35,
      side: THREE.DoubleSide,
    }),
    crossWood: new THREE.MeshStandardMaterial({
      color: '#2d2219',
      roughness: 0.86,
      metalness: 0.04,
    }),
    wroughtIron: new THREE.MeshStandardMaterial({
      color: '#24272b',
      roughness: 0.45,
      metalness: 0.76,
    }),
    steelPole: new THREE.MeshStandardMaterial({
      color: '#c4ccd2',
      roughness: 0.34,
      metalness: 0.82,
    }),
    portugueseFlag: new THREE.MeshStandardMaterial({
      map: makePortugueseFlagTexture(),
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    treeTrunk: new THREE.MeshStandardMaterial({
      color: '#4c3e30',
      roughness: 0.94,
    }),
    treeCanopyDark: new THREE.MeshStandardMaterial({
      color: '#2d4b27',
      roughness: 0.9,
    }),
    treeCanopyMid: new THREE.MeshStandardMaterial({
      color: '#3f5f30',
      roughness: 0.9,
    }),
    ivyGreen: new THREE.MeshStandardMaterial({
      color: '#3f5228',
      roughness: 0.94,
    }),
    ivyRusset: new THREE.MeshStandardMaterial({
      color: '#5f3b2e',
      roughness: 0.94,
    }),
    flowerRed: new THREE.MeshStandardMaterial({
      color: '#6e3430',
      roughness: 0.92,
    }),
    darkVoid: new THREE.MeshStandardMaterial({
      color: '#171614',
      roughness: 0.98,
      side: THREE.DoubleSide,
    }),
  };
}
