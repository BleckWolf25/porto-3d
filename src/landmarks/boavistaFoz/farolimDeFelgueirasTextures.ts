/**
 * @file farolimDeFelgueirasTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Farolim de Felgueiras.
 *
 * @description
 * Synthesizes toroidally tiled weathered coastal granite ashlar for the hexagonal tower,
 * three-zone vertical Atlantic seawall masonry (dark olive intertidal seaweed band, golden-
 * ochre wet algae mid-wall, weathered grey granite above splash zone), wet irregular dark
 * granite flagstone deck paving with rain sheen, bright limewashed annex plaster, crisp
 * signal-red lighthouse enamel, dark mullioned window panes, and weathered cast iron. All
 * textures stay non-shared for clean Vite HMR disposal via disposeObject3D.
 *
 * @since 24/12/2026
 * @updated 24/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface FarolimPalette {
  towerGranite: THREE.MeshStandardMaterial;
  towerTrim: THREE.MeshStandardMaterial;
  pierDrumWall: THREE.MeshStandardMaterial;
  parapetGranite: THREE.MeshStandardMaterial;
  deckFlagstone: THREE.MeshStandardMaterial;
  annexPlaster: THREE.MeshStandardMaterial;
  signalRed: THREE.MeshStandardMaterial;
  redDoor: THREE.MeshStandardMaterial;
  windowRedFrame: THREE.MeshStandardMaterial;
  windowPaleFrame: THREE.MeshStandardMaterial;
  lanternGlass: THREE.MeshPhysicalMaterial;
  beaconCore: THREE.MeshStandardMaterial;
  steelSilver: THREE.MeshStandardMaterial;
  ironRailDark: THREE.MeshStandardMaterial;
  brassKnob: THREE.MeshStandardMaterial;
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

function makeTowerGraniteMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1886);

  // Authentic weathered cool-grey Porto coastal granite with warm ochre salt patches (input_file_10 & 11)
  ctx.fillStyle = '#625f5a';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#3a3a3a';
  bCtx.fillRect(0, 0, size, size);

  const rows = 12;
  const cols = 6;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + shift + 2;
      const y = r * rh + 2;
      const d = (rand() - 0.5) * 26;
      const warm = (rand() - 0.42) * 18;
      const rr = Math.min(220, Math.max(82, Math.round(156 + d + warm)));
      const gg = Math.min(216, Math.max(80, Math.round(152 + d + warm * 0.45)));
      const bb = Math.min(210, Math.max(74, Math.round(145 + d - warm * 0.35)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x, y, cw - 4, rh - 4);
      const bv = Math.round(166 + (rand() - 0.5) * 34);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw - 4, rh - 4);
    }
  }

  for (let i = 0; i < 24; i++) {
    const rust = rand() > 0.58;
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      18 + rand() * 44,
      rust ? 'rgba(154,96,58,0.20)' : 'rgba(54,56,54,0.16)',
      'rgba(54,56,54,0)'
    );
  }

  for (let i = 0; i < 12000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.48 ? 'rgba(22,22,20,0.11)' : 'rgba(235,232,224,0.10)';
    ctx.fillRect(px, py, 2, 2);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makePierDrumMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  // Non-repeating vertically (wrapS = repeat, wrapT = clamp) matching real tide zones (input_file_10 & 13)
  // canvas y=0 -> v=1 (top deck/coping edge), canvas y=512 -> v=0 (underwater base)
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);
  const rand = mulberry32(1790);

  // Base granite ashlar blocks
  ctx.fillStyle = '#48453f';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#cfcfcf';
  rCtx.fillRect(0, 0, size, size);

  const rows = 14;
  const cols = 7;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + shift + 2;
      const y = r * rh + 2;
      const d = (rand() - 0.5) * 24;
      ctx.fillStyle = `rgb(${150 + d},${143 + d},${128 + d})`;
      ctx.fillRect(x, y, cw - 4, rh - 4);
      const bv = Math.round(168 + (rand() - 0.5) * 32);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw - 4, rh - 4);
    }
  }

  // Distinct vertical Atlantic tide patina overlay:
  // Top (0..0.16): dark weathered sea-spray grey under coping
  // Mid (0.16..0.58): iconic warm golden-ochre wet algae zone (input_file_10!)
  // Low (0.58..1.0): dark olive-green/black seaweed & wet barnacle waterline
  const zoneGrad = ctx.createLinearGradient(0, 0, 0, size);
  zoneGrad.addColorStop(0.0, 'rgba(34,34,32,0.48)');
  zoneGrad.addColorStop(0.14, 'rgba(72,68,58,0.20)');
  zoneGrad.addColorStop(0.28, 'rgba(176,118,22,0.46)');
  zoneGrad.addColorStop(0.46, 'rgba(182,114,16,0.52)');
  zoneGrad.addColorStop(0.58, 'rgba(78,72,22,0.55)');
  zoneGrad.addColorStop(0.72, 'rgba(30,42,20,0.78)');
  zoneGrad.addColorStop(1.0, 'rgba(14,22,12,0.92)');
  ctx.fillStyle = zoneGrad;
  ctx.fillRect(0, 0, size, size);

  // Lower wet stone glossiness gradient (lower wall gleams slightly from wave splash)
  const rGrad = rCtx.createLinearGradient(0, 0, 0, size);
  rGrad.addColorStop(0.0, '#dcdcdc');
  rGrad.addColorStop(0.42, '#9a9a9a');
  rGrad.addColorStop(0.68, '#545454');
  rGrad.addColorStop(1.0, '#303030');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const px = rand() * size;
    const py = 50 + rand() * 380;
    const isOchre = py < 280;
    drawToroidalBlotch(
      ctx,
      size,
      px,
      py,
      14 + rand() * 36,
      isOchre ? 'rgba(168,108,20,0.24)' : 'rgba(26,38,16,0.34)',
      'rgba(26,38,16,0)'
    );
  }

  for (let i = 0; i < 14000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(18,16,12,0.14)' : 'rgba(232,216,178,0.08)';
    ctx.fillRect(px, py, 2, 2);
  }

  const map = new THREE.CanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = 4;

  return { map, bumpMap, roughnessMap };
}

function makeParapetGraniteMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(411);

  ctx.fillStyle = '#4c4842';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);

  const rows = 5;
  const cols = 6;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + shift + 2;
      const y = r * rh + 2;
      const d = (rand() - 0.5) * 28;
      const warm = (rand() - 0.45) * 16;
      const rr = Math.round(134 + d + warm);
      const gg = Math.round(126 + d + warm * 0.45);
      const bb = Math.round(112 + d);
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x, y, cw - 4, rh - 4);
      const bv = Math.round(170 + (rand() - 0.5) * 32);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw - 4, rh - 4);
    }
  }
  // Blackish weathered salt-moss mottling along coping crest (input_file_10!)
  for (let i = 0; i < 32; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      20 + rand() * 52,
      rand() > 0.35 ? 'rgba(32,32,28,0.28)' : 'rgba(138,108,58,0.22)',
      'rgba(32,32,28,0)'
    );
  }
  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeFlagstoneDeckMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);
  const rand = mulberry32(991);

  ctx.fillStyle = '#3a3630';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -((r * 43) % 80);
    while (x < size + 80) {
      const w = 54 + Math.floor(rand() * 58);
      const d = Math.round((rand() - 0.5) * 32);
      const warm = Math.round((rand() - 0.35) * 14);
      ctx.fillStyle = `rgb(${124 + d + warm},${114 + d + warm * 0.45},${98 + d})`;
      ctx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      const bv = 166 + Math.round((rand() - 0.5) * 30);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      // Damp puddle specular patches (matching input_file_12!)
      const rv = rand() > 0.7 ? 96 : 196;
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      x += w;
    }
  }
  for (let i = 0; i < 24; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      26 + rand() * 58,
      'rgba(48,44,36,0.18)',
      'rgba(48,44,36,0)'
    );
  }
  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
    roughnessMap: makeTexture(cRough, false, true),
  };
}

function makeFinePlasterMap(baseHex: string, seed: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 20; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      18 + rand() * 38,
      'rgba(180,176,168,0.08)',
      'rgba(180,176,168,0)'
    );
  }
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.02)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 1, 1);
  }
  return makeTexture(canvas, true, true);
}

function makeTowerWindowTexture(frameHex: string): THREE.CanvasTexture {
  const w = 160;
  const h = 224;
  const [canvas, ctx] = makeCanvas(w, h);

  // Outer painted granite jamb/lintel frame (bright red on East face, pale stone on West/SW!)
  ctx.fillStyle = frameHex;
  ctx.fillRect(0, 0, w, h);

  // Dark slate-blue mullioned window recess (2 cols × 3 rows matching input_file_10 & 11!)
  const pad = 22;
  const gw = w - pad * 2;
  const gh = h - pad * 2;
  const grad = ctx.createLinearGradient(0, pad, 0, pad + gh);
  grad.addColorStop(0, '#2a333b');
  grad.addColorStop(0.5, '#3b454d');
  grad.addColorStop(1, '#22282d');
  ctx.fillStyle = grad;
  ctx.fillRect(pad, pad, gw, gh);

  // Subtle daylight reflection sheen
  ctx.fillStyle = 'rgba(215,228,238,0.16)';
  ctx.fillRect(pad + 6, pad + 6, gw * 0.42, gh * 0.25);

  // 2×3 mullion bars
  ctx.fillStyle = frameHex === '#be2426' ? '#683032' : '#d2cec6';
  ctx.fillRect(pad + gw * 0.5 - 3, pad, 6, gh);
  ctx.fillRect(pad, pad + gh / 3 - 3, gw, 6);
  ctx.fillRect(pad, pad + (gh * 2) / 3 - 3, gw, 6);

  return makeTexture(canvas, true, false);
}

function makeRedDoorTexture(): THREE.CanvasTexture {
  const w = 192;
  const h = 384;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#cf2024';
  ctx.fillRect(0, 0, w, h);

  // Center double-door seam
  ctx.fillStyle = '#730f12';
  ctx.fillRect(w * 0.5 - 2.5, 0, 5, h);

  // Subtle vertical raised stiles & weather strip
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(0, h - 10, w, 10);
  ctx.fillStyle = '#e03538';
  ctx.fillRect(14, 18, w * 0.5 - 28, h - 42);
  ctx.fillRect(w * 0.5 + 14, 18, w * 0.5 - 28, h - 42);

  ctx.fillStyle = '#c21b1e';
  ctx.fillRect(20, 24, w * 0.5 - 40, h - 54);
  ctx.fillRect(w * 0.5 + 20, 24, w * 0.5 - 40, h - 54);

  return makeTexture(canvas, true, false);
}

// ---------- PUBLIC API / EXPORTS

export function createFarolimPalette(): FarolimPalette {
  const tower = makeTowerGraniteMaps();
  const trim = makeFinePlasterMap('#9c9890', 211);
  const drum = makePierDrumMaps();
  const parapet = makeParapetGraniteMaps();
  const deck = makeFlagstoneDeckMaps();

  return {
    towerGranite: new THREE.MeshStandardMaterial({
      map: tower.map,
      bumpMap: tower.bumpMap,
      bumpScale: 0.045,
      roughness: 0.88,
      metalness: 0.03,
    }),
    towerTrim: new THREE.MeshStandardMaterial({
      map: trim,
      roughness: 0.85,
      metalness: 0.03,
    }),
    pierDrumWall: new THREE.MeshStandardMaterial({
      map: drum.map,
      bumpMap: drum.bumpMap,
      bumpScale: 0.06,
      roughnessMap: drum.roughnessMap,
      roughness: 0.82,
      metalness: 0.04,
    }),
    parapetGranite: new THREE.MeshStandardMaterial({
      map: parapet.map,
      bumpMap: parapet.bumpMap,
      bumpScale: 0.055,
      roughness: 0.9,
      metalness: 0.02,
    }),
    deckFlagstone: new THREE.MeshStandardMaterial({
      map: deck.map,
      bumpMap: deck.bumpMap,
      bumpScale: 0.042,
      roughnessMap: deck.roughnessMap,
      roughness: 0.78,
      metalness: 0.04,
    }),
    annexPlaster: new THREE.MeshStandardMaterial({
      map: makeFinePlasterMap('#f0eee8', 313),
      roughness: 0.82,
      metalness: 0.01,
    }),
    signalRed: new THREE.MeshStandardMaterial({
      color: '#cf2426',
      roughness: 0.42,
      metalness: 0.24,
    }),
    redDoor: new THREE.MeshStandardMaterial({
      map: makeRedDoorTexture(),
      roughness: 0.56,
      metalness: 0.08,
    }),
    windowRedFrame: new THREE.MeshStandardMaterial({
      map: makeTowerWindowTexture('#be2426'),
      roughness: 0.52,
      metalness: 0.14,
    }),
    windowPaleFrame: new THREE.MeshStandardMaterial({
      map: makeTowerWindowTexture('#dcd8ce'),
      roughness: 0.58,
      metalness: 0.12,
    }),
    lanternGlass: new THREE.MeshPhysicalMaterial({
      color: '#d4ebf2',
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.36,
      envMapIntensity: 1.25,
      side: THREE.DoubleSide,
    }),
    beaconCore: new THREE.MeshStandardMaterial({
      color: '#b81a1c',
      emissive: '#ff2b24',
      emissiveIntensity: 0.48,
      roughness: 0.22,
      metalness: 0.35,
    }),
    steelSilver: new THREE.MeshStandardMaterial({
      color: '#bfc7cc',
      roughness: 0.36,
      metalness: 0.78,
    }),
    ironRailDark: new THREE.MeshStandardMaterial({
      color: '#3c2c25',
      roughness: 0.58,
      metalness: 0.65,
    }),
    brassKnob: new THREE.MeshStandardMaterial({
      color: '#caa456',
      roughness: 0.3,
      metalness: 0.86,
    }),
    darkVoid: new THREE.MeshStandardMaterial({
      color: '#1b1a18',
      roughness: 0.96,
    }),
  };
}
