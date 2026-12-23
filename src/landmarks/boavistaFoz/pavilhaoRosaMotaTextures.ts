/**
 * @file pavilhaoRosaMotaTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Pavilhão Rosa Mota (Super Bock Arena).
 *
 * @description
 * Synthesizes seamlessly tiled muted olive/sage-green ribbed dome cladding, homogeneous fine
 * architectural white concrete for the 32 splayed buttresses and ring beam, warm granite plaza
 * paving, terracotta-red apex oculus collar membrane, wrapped glazed lobby curtain wall with
 * subtle golden interior glow, and alpha-tested bold white curved SUPER BOCK ARENA lettering.
 * All textures stay non-shared so HMR district swaps dispose them cleanly.
 *
 * @since 23/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface RosaMotaPalette {
  domeShell: THREE.MeshStandardMaterial;
  domeRib: THREE.MeshStandardMaterial;
  blisterShell: THREE.MeshStandardMaterial;
  blisterLens: THREE.MeshStandardMaterial;
  whiteConcrete: THREE.MeshStandardMaterial;
  oculusTerracotta: THREE.MeshStandardMaterial;
  cupolaCap: THREE.MeshStandardMaterial;
  plazaStone: THREE.MeshStandardMaterial;
  lobbyGlass: THREE.MeshStandardMaterial;
  interiorCore: THREE.MeshStandardMaterial;
  arenaSign: THREE.MeshStandardMaterial;
  steelTrack: THREE.MeshStandardMaterial;
  planterSoil: THREE.MeshStandardMaterial;
  planterFoliage: THREE.MeshStandardMaterial;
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

function makeDomeCladdingMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1956);

  // Authentic sage-olive dome shell matching sunlit im27 & overcast im28/29
  ctx.fillStyle = '#9ea588';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Subtle concentric sheet seams & panel tone variation
  for (let y = 0; y < size; y += 32) {
    const shade = Math.round((rand() - 0.5) * 10);
    ctx.fillStyle = `rgb(${158 + shade},${165 + shade},${136 + shade})`;
    ctx.fillRect(0, y, size, 32);
    ctx.fillStyle = 'rgba(54, 62, 48, 0.22)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = '#5a5a5a';
    bCtx.fillRect(0, y, size, 2);
  }

  for (let i = 0; i < 28; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      36 + rand() * 68,
      rand() > 0.45 ? 'rgba(84,92,72,0.12)' : 'rgba(214,218,186,0.12)',
      'rgba(84,92,72,0)'
    );
  }

  for (let x = 0; x < size; x += 16) {
    ctx.fillStyle = 'rgba(58, 66, 52, 0.14)';
    ctx.fillRect(x, 0, 1.5, size);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(x, 0, 1.5, size);
  }

  const map = makeTexture(cCol, true, true);
  map.repeat.set(8, 2);
  const bumpMap = makeTexture(cBump, false, true);
  bumpMap.repeat.set(8, 2);
  return { map, bumpMap };
}

function makeFineConcreteMaps(baseHex: string, seed: number): {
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

  for (let i = 0; i < 18; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      24 + rand() * 44,
      rand() > 0.45 ? 'rgba(42,40,36,0.06)' : 'rgba(255,252,245,0.07)',
      'rgba(42,40,36,0)'
    );
  }
  for (let i = 0; i < 4500; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(30,28,26,0.04)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(px, py, 1, 1);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makePlazaStoneMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(711);

  ctx.fillStyle = '#b4ac9e';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const d = Math.round((rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${182 + d},${174 + d},${160 + d})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      const bv = 158 + Math.round((rand() - 0.5) * 20);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  for (let i = 0; i < 24; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      40 + rand() * 72,
      rand() > 0.5 ? 'rgba(72,66,58,0.10)' : 'rgba(232,226,214,0.08)',
      'rgba(72,66,58,0)'
    );
  }

  const map = makeTexture(cCol, true, true);
  map.repeat.set(6, 6);
  const bumpMap = makeTexture(cBump, false, true);
  bumpMap.repeat.set(6, 6);
  return { map, bumpMap };
}

function makeLobbyCurtainTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);

  // Cool sky-reflective upper glazing transitioning to subtle warm golden lobby interior below
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#1e303c');
  grad.addColorStop(0.45, '#3b5668');
  grad.addColorStop(0.75, '#4c6066');
  grad.addColorStop(1.0, '#8d7850');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Vertical glass curtain mullions & double entry door rhythm
  ctx.fillStyle = '#c8c6bf';
  for (let x = 0; x < w; x += 32) {
    ctx.fillRect(x, 0, x % 128 === 0 ? 5 : 2.5, h);
  }
  ctx.fillRect(0, 68, w, 4);
  ctx.fillRect(0, 148, w, 4);
  ctx.fillRect(0, h - 8, w, 8);

  // Subtle warm interior stair diagonal highlight seen through lobby glass in im27
  ctx.strokeStyle = 'rgba(235, 210, 160, 0.25)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(180, h);
  ctx.lineTo(310, 72);
  ctx.moveTo(680, h);
  ctx.lineTo(810, 72);
  ctx.stroke();

  const tex = makeTexture(canvas, true, true);
  tex.repeat.set(6, 1);
  return tex;
}

function makeArenaSignTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 160;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  ctx.font = '700 84px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(28, 34, 30, 0.55)';
  ctx.strokeText('SUPER BOCK ARENA', w * 0.5, h * 0.55);
  ctx.fillStyle = '#f2efe8';
  ctx.fillText('SUPER BOCK ARENA', w * 0.5, h * 0.55);

  return makeTexture(canvas, true, false);
}

// ---------- PUBLIC API / EXPORTS

export function createRosaMotaPalette(): RosaMotaPalette {
  const dome = makeDomeCladdingMaps();
  const white = makeFineConcreteMaps('#dedad1', 101);
  const plaza = makePlazaStoneMaps();

  return {
    domeShell: new THREE.MeshStandardMaterial({
      map: dome.map,
      bumpMap: dome.bumpMap,
      bumpScale: 0.04,
      roughness: 0.72,
      metalness: 0.14,
    }),
    domeRib: new THREE.MeshStandardMaterial({
      color: '#a9ae96',
      roughness: 0.68,
      metalness: 0.12,
    }),
    blisterShell: new THREE.MeshStandardMaterial({
      color: '#c4c7b4',
      roughness: 0.66,
      metalness: 0.1,
    }),
    blisterLens: new THREE.MeshStandardMaterial({
      color: '#344448',
      roughness: 0.25,
      metalness: 0.35,
    }),
    whiteConcrete: new THREE.MeshStandardMaterial({
      map: white.map,
      bumpMap: white.bumpMap,
      bumpScale: 0.02,
      roughness: 0.78,
      metalness: 0.04,
    }),
    oculusTerracotta: new THREE.MeshStandardMaterial({
      color: '#a35e4a',
      roughness: 0.84,
      metalness: 0.04,
    }),
    cupolaCap: new THREE.MeshStandardMaterial({
      color: '#7d746c',
      roughness: 0.86,
      metalness: 0.05,
    }),
    plazaStone: new THREE.MeshStandardMaterial({
      map: plaza.map,
      bumpMap: plaza.bumpMap,
      bumpScale: 0.025,
      roughness: 0.9,
      metalness: 0.02,
    }),
    lobbyGlass: new THREE.MeshStandardMaterial({
      map: makeLobbyCurtainTexture(),
      roughness: 0.24,
      metalness: 0.22,
      envMapIntensity: 0.42,
    }),
    interiorCore: new THREE.MeshStandardMaterial({
      color: '#2c3033',
      roughness: 0.95,
      metalness: 0.0,
    }),
    arenaSign: new THREE.MeshStandardMaterial({
      map: makeArenaSignTexture(),
      transparent: true,
      alphaTest: 0.2,
      roughness: 0.55,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    steelTrack: new THREE.MeshStandardMaterial({
      color: '#cbd1d4',
      roughness: 0.42,
      metalness: 0.65,
    }),
    planterSoil: new THREE.MeshStandardMaterial({
      color: '#4e4135',
      roughness: 0.96,
    }),
    planterFoliage: new THREE.MeshStandardMaterial({
      color: '#4d6139',
      roughness: 0.9,
    }),
  };
}
