/**
 * @file rotundaDaBoavistaTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Rotunda da Boavista.
 *
 * @description
 * Synthesizes seamlessly tiled warm-limestone and fine cut-granite maps (zero streaks on the
 * 45 m column and plinth moldings), carved lower-drum relief band with generals and Roman
 * numerals MDCCCVIII / MDCCCIX, verdigris bronze patina for the Peninsular War sculpture groups
 * and lion/eagle crown, the radial Jardim da Rotunda aerial garden ground disc, multi-lane ring
 * road asphalt, and subtle fluted shaft maps. All textures remain non-shared for clean HMR disposal.
 *
 * @since 23/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface RotundaPalette {
  granitePlinth: THREE.MeshStandardMaterial;
  graniteGrooved: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  columnShaft: THREE.MeshStandardMaterial;
  columnRelief: THREE.MeshStandardMaterial;
  inscriptionTablet: THREE.MeshStandardMaterial;
  bronzePatina: THREE.MeshStandardMaterial;
  bronzeDark: THREE.MeshStandardMaterial;
  gardenGround: THREE.MeshStandardMaterial;
  ringRoadAsphalt: THREE.MeshStandardMaterial;
  lawnGreen: THREE.MeshStandardMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  treeCrown: THREE.MeshStandardMaterial;
  uplightStone: THREE.MeshStandardMaterial;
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
  grooved: boolean
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);

  const rows = grooved ? 16 : 10;
  const cols = grooved ? 4 : 6;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const shift = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const d = (rand() - 0.5) * 14;
      const rr = Math.min(255, Math.max(0, Math.round(rb + d)));
      const gg = Math.min(255, Math.max(0, Math.round(gb + d - 1)));
      const bbVal = Math.min(255, Math.max(0, Math.round(bb + d - 3)));
      ctx.fillStyle = `rgb(${rr},${gg},${bbVal})`;
      ctx.fillRect(c * cw + shift, r * rh, cw + 0.5, rh + 0.5);
    }
  }

  for (let i = 0; i < 28; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      36 + rand() * 64,
      rand() > 0.4 ? 'rgba(66,72,56,0.12)' : 'rgba(222,212,196,0.10)',
      'rgba(66,72,56,0)'
    );
  }

  for (let i = 0; i < 9000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(30,28,24,0.08)' : 'rgba(235,228,216,0.08)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Deep horizontal ribbed masonry grooves on the stepped dado plinth (visible in photo im24!)
  for (let r = 0; r < rows; r++) {
    const y = Math.round(r * rh);
    ctx.fillStyle = grooved ? 'rgba(42,38,32,0.72)' : 'rgba(54,48,42,0.34)';
    ctx.fillRect(0, y, size, grooved ? 4 : 1.5);
    bCtx.fillStyle = grooved ? '#1c1c1c' : '#585858';
    bCtx.fillRect(0, y, size, grooved ? 4 : 1.5);
    if (grooved) {
      ctx.fillStyle = 'rgba(230,224,210,0.22)';
      ctx.fillRect(0, y + 4, size, 2);
    } else {
      const shift = r % 2 === 1 ? cw * 0.5 : 0;
      for (let c = 0; c <= cols; c++) {
        const vx = Math.round(((c * cw + shift) % size + size) % size);
        ctx.fillStyle = 'rgba(54,48,42,0.28)';
        ctx.fillRect(vx, y, 1.5, Math.ceil(rh));
      }
    }
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeFineStoneMaps(baseHex: string, seed: number, fluted: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  if (fluted) {
    // Subtle vertical shaft fluting & horizontal stone drum courses matching photo im24
    const flutes = 24;
    const fw = size / flutes;
    for (let i = 0; i < flutes; i++) {
      const x0 = i * fw;
      const fg = ctx.createLinearGradient(x0, 0, x0 + fw, 0);
      fg.addColorStop(0.0, 'rgba(64,58,50,0.20)');
      fg.addColorStop(0.45, 'rgba(238,230,214,0.12)');
      fg.addColorStop(1.0, 'rgba(58,52,44,0.22)');
      ctx.fillStyle = fg;
      ctx.fillRect(x0, 0, fw, size);

      const bg = bCtx.createLinearGradient(x0, 0, x0 + fw, 0);
      bg.addColorStop(0.0, '#626262');
      bg.addColorStop(0.5, '#c6c6c6');
      bg.addColorStop(1.0, '#5a5a5a');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x0, 0, fw, size);
    }
    for (let y = 0; y < size; y += 64) {
      ctx.fillStyle = 'rgba(58,52,44,0.26)';
      ctx.fillRect(0, y, size, 2);
      bCtx.fillStyle = '#505050';
      bCtx.fillRect(0, y, size, 2);
    }
  }

  for (let i = 0; i < 24; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      30 + rand() * 56,
      rand() > 0.45 ? 'rgba(60,55,46,0.09)' : 'rgba(236,228,214,0.08)',
      'rgba(60,55,46,0)'
    );
  }
  for (let i = 0; i < 8000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(30,28,24,0.05)' : 'rgba(240,234,220,0.05)';
    ctx.fillRect(px, py, 2, 2);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeColumnReliefMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  // Lower drum carved stone reliefs: Generals Sepúlveda/Silveira, vertical niches & dentil band
  const w = 1024;
  const h = 512;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);

  ctx.fillStyle = '#bdb2a0';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, w, h);

  // Upper dentil frieze collar (prominent ring visible in im23 & im24)
  ctx.fillStyle = '#9d9280';
  ctx.fillRect(0, 0, w, 64);
  for (let x = 8; x < w; x += 28) {
    ctx.fillStyle = '#cfc5b4';
    ctx.fillRect(x, 12, 16, 40);
    ctx.fillStyle = '#5f574b';
    ctx.fillRect(x + 16, 12, 12, 40);
    bCtx.fillStyle = '#e0e0e0';
    bCtx.fillRect(x, 12, 16, 40);
    bCtx.fillStyle = '#3c3c3c';
    bCtx.fillRect(x + 16, 12, 12, 40);
  }

  // Carved lower standing generals & arched relief panels
  for (let i = 0; i < 8; i++) {
    const cx = (i + 0.5) * (w / 8);
    ctx.fillStyle = '#9e9381';
    ctx.fillRect(cx - 46, 86, 92, 396);
    bCtx.fillStyle = '#626262';
    bCtx.fillRect(cx - 46, 86, 92, 396);

    // Sculpted standing officer/figure relief silhouette
    ctx.fillStyle = '#d1c7b6';
    bCtx.fillStyle = '#ececec';
    ctx.beginPath();
    ctx.arc(cx, 154, 20, 0, Math.PI * 2);
    ctx.fill();
    bCtx.beginPath();
    bCtx.arc(cx, 154, 20, 0, Math.PI * 2);
    bCtx.fill();

    ctx.fillRect(cx - 24, 178, 48, 176);
    bCtx.fillRect(cx - 24, 178, 48, 176);
    ctx.fillStyle = '#aca190';
    ctx.fillRect(cx - 40, 368, 80, 102);

    ctx.fillStyle = '#6b6255';
    ctx.font = '700 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(i % 2 === 0 ? '1808' : '1809', cx, 418);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeInscriptionTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#bfb4a2';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#6e6557';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = '#474036';
  ctx.font = '700 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AOS HERÓIS DA', w * 0.5, 58);
  ctx.fillText('GUERRA PENINSULAR', w * 0.5, 106);
  return makeTexture(canvas, true, false);
}

function makeGardenGroundTexture(): THREE.CanvasTexture {
  // Top-down 141 m × 141 m Jardim da Rotunda ground map matching aerial photo im25!
  const size = 1024;
  const [canvas, ctx] = makeCanvas(size, size);
  const rand = mulberry32(557);
  const c = size * 0.5;
  const rMax = size * 0.5;

  // Base pale warm limestone / gravel calçada promenade
  ctx.fillStyle = '#d3cbbd';
  ctx.fillRect(0, 0, size, size);

  // Subtle gravel grain across walkways
  for (let i = 0; i < 18000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92,86,74,0.08)' : 'rgba(255,250,240,0.10)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Outer green grass belt ring framing the perimeter avenue trees (r = 56..70.3 m -> 0.80..1.0)
  ctx.fillStyle = '#4c6d39';
  ctx.beginPath();
  ctx.arc(c, c, rMax * 0.99, 0, Math.PI * 2);
  ctx.arc(c, c, rMax * 0.78, 0, Math.PI * 2, true);
  ctx.fill();

  // Organic curved garden lawn parterres between the 12 radial pedestrian walkways (im25!)
  const spokes = 12;
  for (let i = 0; i < spokes; i++) {
    const aMid = ((i + 0.5) / spokes) * Math.PI * 2;
    const bx = c + Math.cos(aMid) * rMax * 0.6;
    const by = c + Math.sin(aMid) * rMax * 0.6;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(aMid);
    ctx.fillStyle = i % 3 === 0 ? '#4d7039' : '#587c40';
    ctx.beginPath();
    ctx.ellipse(0, 0, rMax * 0.14, rMax * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c5bdb0';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Inner small circular flower/shrub bed
    const ix = c + Math.cos(aMid) * rMax * 0.4;
    const iy = c + Math.sin(aMid) * rMax * 0.4;
    ctx.fillStyle = '#53763c';
    ctx.beginPath();
    ctx.arc(ix, iy, rMax * 0.042, 0, Math.PI * 2);
    ctx.fill();
  }

  // 12 radial pale calçada pedestrian walkways connecting outer crosswalks to central lawn plaza
  ctx.strokeStyle = '#d6cec0';
  ctx.lineWidth = 30;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * rMax * 0.27, c + Math.sin(a) * rMax * 0.27);
    ctx.lineTo(c + Math.cos(a) * rMax * 1.0, c + Math.sin(a) * rMax * 1.0);
    ctx.stroke();
  }

  // Signature wide concentric gravel promenade ring around the central lawn
  ctx.strokeStyle = '#d9d1c3';
  ctx.lineWidth = 54;
  ctx.beginPath();
  ctx.arc(c, c, rMax * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  // Iconic bright green central circular lawn (r = 0..19.5 m -> 0.276 * rMax)
  const lawnGrad = ctx.createRadialGradient(c, c, rMax * 0.08, c, c, rMax * 0.28);
  lawnGrad.addColorStop(0.0, '#628a41');
  lawnGrad.addColorStop(0.75, '#537a3a');
  lawnGrad.addColorStop(1.0, '#446831');
  ctx.fillStyle = lawnGrad;
  ctx.beginPath();
  ctx.arc(c, c, rMax * 0.278, 0, Math.PI * 2);
  ctx.fill();

  return makeTexture(canvas, true, false);
}

function makeRingRoadTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  const c = size * 0.5;
  ctx.fillStyle = '#383d44';
  ctx.fillRect(0, 0, size, size);

  // Subtle circular dashed lane markings for the 3-lane Boavista roundabout
  ctx.strokeStyle = 'rgba(232, 228, 218, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 16]);
  for (const frac of [0.43, 0.46]) {
    ctx.beginPath();
    ctx.arc(c, c, size * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  return makeTexture(canvas, true, false);
}

// ---------- PUBLIC API / EXPORTS

export function createRotundaPalette(): RotundaPalette {
  const plinth = makeGraniteMaps('#beb3a0', 101, false);
  const grooved = makeGraniteMaps('#b2a794', 202, true);
  const fine = makeFineStoneMaps('#c2b7a5', 303, false);
  const fluted = makeFineStoneMaps('#c5ba9f', 404, true);
  const relief = makeColumnReliefMaps();

  return {
    granitePlinth: new THREE.MeshStandardMaterial({
      map: plinth.map,
      bumpMap: plinth.bumpMap,
      bumpScale: 0.035,
      roughness: 0.85,
      metalness: 0.03,
    }),
    graniteGrooved: new THREE.MeshStandardMaterial({
      map: grooved.map,
      bumpMap: grooved.bumpMap,
      bumpScale: 0.055,
      roughness: 0.86,
      metalness: 0.03,
    }),
    graniteTrim: new THREE.MeshStandardMaterial({
      map: fine.map,
      bumpMap: fine.bumpMap,
      bumpScale: 0.022,
      roughness: 0.82,
      metalness: 0.03,
    }),
    columnShaft: new THREE.MeshStandardMaterial({
      map: fluted.map,
      bumpMap: fluted.bumpMap,
      bumpScale: 0.03,
      roughness: 0.82,
      metalness: 0.03,
    }),
    columnRelief: new THREE.MeshStandardMaterial({
      map: relief.map,
      bumpMap: relief.bumpMap,
      bumpScale: 0.055,
      roughness: 0.84,
      metalness: 0.04,
    }),
    inscriptionTablet: new THREE.MeshStandardMaterial({
      map: makeInscriptionTexture(),
      roughness: 0.82,
      metalness: 0.02,
    }),
    // Authentic green-oxidized verdigris bronze patina sampled from im23 & im24!
    bronzePatina: new THREE.MeshStandardMaterial({
      color: '#465850',
      roughness: 0.42,
      metalness: 0.72,
    }),
    bronzeDark: new THREE.MeshStandardMaterial({
      color: '#2e3834',
      roughness: 0.38,
      metalness: 0.78,
    }),
    gardenGround: new THREE.MeshStandardMaterial({
      map: makeGardenGroundTexture(),
      roughness: 0.94,
      metalness: 0.0,
    }),
    ringRoadAsphalt: new THREE.MeshStandardMaterial({
      map: makeRingRoadTexture(),
      roughness: 0.92,
      metalness: 0.02,
    }),
    lawnGreen: new THREE.MeshStandardMaterial({
      color: '#4d7337',
      roughness: 0.95,
      metalness: 0.0,
    }),
    treeTrunk: new THREE.MeshStandardMaterial({
      color: '#4d3c2e',
      roughness: 0.94,
    }),
    treeCrown: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.88,
    }),
    uplightStone: new THREE.MeshStandardMaterial({
      color: '#dbd5ca',
      roughness: 0.76,
      metalness: 0.04,
    }),
  };
}
