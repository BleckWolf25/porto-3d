/**
 * @file casteloDoQueijoTextures.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Castelo do Queijo.
 *
 * @description
 * Synthesizes authentic Atlantic coastal granite ashlar with golden-orange maritime lichen
 * (Xanthoria parietina), coarse warm rubble parapet masonry, worn irregular flagstone paving,
 * weathered pale limewashed bartizan domes, ribbed translucent courtyard skylight glazing,
 * terracotta barrel tiles, timber plank drawbridge decking, studded mahogany gate doors with
 * iron strap hinges, Baroque Royal Portuguese Coat of Arms relief, bronze wall plaque, and
 * creeping olive/burgundy carpobrotus ice-plant mats. All textures remain non-shared for clean
 * HMR disposal.
 *
 * @since 23/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface QueijoPalette {
  fortWall: THREE.MeshStandardMaterial;
  fortRubble: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  bartizanDome: THREE.MeshStandardMaterial;
  terraplenoPaving: THREE.MeshStandardMaterial;
  ditchConcrete: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  skylightGlass: THREE.MeshStandardMaterial;
  drawbridgeWood: THREE.MeshStandardMaterial;
  gateDoor: THREE.MeshStandardMaterial;
  coatOfArms: THREE.MeshStandardMaterial;
  brassPlaque: THREE.MeshStandardMaterial;
  cannonIron: THREE.MeshStandardMaterial;
  carriageOak: THREE.MeshStandardMaterial;
  chainIron: THREE.MeshStandardMaterial;
  fenceWhite: THREE.MeshStandardMaterial;
  steelPole: THREE.MeshStandardMaterial;
  icePlantGreen: THREE.MeshStandardMaterial;
  icePlantRed: THREE.MeshStandardMaterial;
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

function makeCoastalGraniteMaps(
  baseHex: string,
  seed: number,
  rubble: boolean,
  lichenIntensity: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(seed);
  const base = new THREE.Color(baseHex);
  const rb = Math.round(base.r * 255);
  const gb = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  ctx.fillStyle = '#5e584f';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);

  const rows = rubble ? 11 : 9;
  const cols = rubble ? 8 : 6;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const shift = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + shift + 2;
      const y = r * rh + 2;
      const bw = cw - 4;
      const bh = rh - 4;
      const d = (rand() - 0.5) * (rubble ? 34 : 24);
      const warm = (rand() - 0.38) * (rubble ? 22 : 12);
      const rr = Math.min(255, Math.max(60, Math.round(rb + d + warm)));
      const gg = Math.min(255, Math.max(58, Math.round(gb + d + warm * 0.55)));
      const bVal = Math.min(255, Math.max(50, Math.round(bb + d - warm * 0.4)));
      ctx.fillStyle = `rgb(${rr},${gg},${bVal})`;
      ctx.fillRect(x, y, bw, bh);
      const bv = Math.round(166 + (rand() - 0.5) * 42);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, bw, bh);
    }
  }

  const lichenCount = Math.round(38 * lichenIntensity);
  for (let i = 0; i < lichenCount; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      14 + rand() * 34,
      `rgba(186,126,34,${(0.28 * lichenIntensity).toFixed(2)})`,
      'rgba(186,126,34,0)'
    );
  }
  for (let i = 0; i < 24; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      28 + rand() * 56,
      'rgba(46,42,34,0.16)',
      'rgba(46,42,34,0)'
    );
  }

  for (let i = 0; i < 14000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.48 ? 'rgba(24,22,18,0.12)' : 'rgba(232,224,208,0.11)';
    ctx.fillRect(px, py, 2, 2);
  }

  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeFineStoneMaps(baseHex: string, seed: number, withLichen = false): {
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

  for (let i = 0; i < 22; i++) {
    drawToroidalBlotch(
      ctx,
      size,
      rand() * size,
      rand() * size,
      22 + rand() * 44,
      rand() > 0.45 ? 'rgba(54,50,42,0.11)' : 'rgba(222,216,204,0.10)',
      'rgba(54,50,42,0)'
    );
  }
  if (withLichen) {
    for (let i = 0; i < 14; i++) {
      drawToroidalBlotch(
        ctx,
        size,
        rand() * size,
        rand() * size,
        10 + rand() * 24,
        'rgba(182,126,38,0.22)',
        'rgba(182,126,38,0)'
      );
    }
  }
  for (let i = 0; i < 5000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(26,24,20,0.06)' : 'rgba(236,232,222,0.05)';
    ctx.fillRect(px, py, 1, 1);
  }
  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeFlagstoneMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(319);

  ctx.fillStyle = '#7e7568';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, size, size);

  const rows = 9;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -((r * 43) % 72);
    while (x < size + 72) {
      const w = 46 + Math.floor(rand() * 48);
      const d = Math.round((rand() - 0.5) * 20);
      const warm = Math.round((rand() - 0.38) * 10);
      ctx.fillStyle = `rgb(${164 + d + warm},${155 + d + warm * 0.5},${142 + d})`;
      ctx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      const bv = 166 + Math.round((rand() - 0.5) * 26);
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
      36 + rand() * 68,
      'rgba(96,88,74,0.12)',
      'rgba(96,88,74,0)'
    );
  }
  return {
    map: makeTexture(cCol, true, true),
    bumpMap: makeTexture(cBump, false, true),
  };
}

function makeTerracottaMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(411);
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
      const shift = (rand() - 0.5) * 24;
      const tr = Math.min(220, Math.max(106, Math.round(182 + shift)));
      const tg = Math.min(160, Math.max(58, Math.round(98 + shift * 0.55)));
      const tb = Math.min(120, Math.max(36, Math.round(62 + shift * 0.4)));
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.72)},${Math.round(tg * 0.72)},${Math.round(tb * 0.72)})`);
      g.addColorStop(0.5, `rgb(${Math.min(255, Math.round(tr * 1.07))},${Math.min(255, Math.round(tg * 1.07))},${Math.min(255, Math.round(tb * 1.07))})`);
      g.addColorStop(1.0, `rgb(${Math.round(tr * 0.68)},${Math.round(tg * 0.68)},${Math.round(tb * 0.68)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      bCtx.fillStyle = '#c8c8c8';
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

function makeSkylightRoofTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0.0, '#7e8e9c');
  g.addColorStop(0.5, '#a8b7c4');
  g.addColorStop(1.0, '#758592');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#2d3338';
  ctx.lineWidth = 8;
  for (let x = 0; x <= size; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  ctx.lineWidth = 4;
  for (let y = 0; y <= size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  const tex = makeTexture(canvas, true, true);
  tex.repeat.set(2, 1);
  return tex;
}

function makeDrawbridgePlankTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const rand = mulberry32(612);
  ctx.fillStyle = '#6c5848';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 20) {
    const d = Math.round((rand() - 0.5) * 18);
    ctx.fillStyle = `rgb(${112 + d},${92 + d},${76 + d})`;
    ctx.fillRect(0, y + 1, size, 18);
    ctx.fillStyle = 'rgba(30,22,18,0.55)';
    ctx.fillRect(0, y, size, 2);
  }
  return makeTexture(canvas, true, true);
}

function makeGateDoorTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#4e2f23';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#24130e';
  ctx.fillRect(w * 0.5 - 3, 0, 6, h);

  ctx.fillStyle = '#18181a';
  for (const hy of [92, 198, 304]) {
    ctx.fillRect(0, hy, w, 12);
    for (let x = 22; x < w - 16; x += 42) {
      ctx.beginPath();
      ctx.arc(x, hy + 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = '#161618';
  ctx.lineWidth = 7;
  for (const rx of [w * 0.5 - 24, w * 0.5 + 24]) {
    ctx.beginPath();
    ctx.arc(rx, 242, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  return makeTexture(canvas, true, false);
}

function makeCoatOfArmsTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#9b9183';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#b4aa9a';
  ctx.strokeStyle = '#4f483e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(42, 66, 172, 166, 36);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#8b8274';
  ctx.strokeStyle = '#464038';
  ctx.lineWidth = 5;
  ctx.fillRect(74, 92, 108, 114);
  ctx.strokeRect(74, 92, 108, 114);

  ctx.fillStyle = '#625a4f';
  for (const [qx, qy] of [
    [128, 118],
    [128, 148],
    [128, 178],
    [104, 148],
    [152, 148],
  ]) {
    ctx.fillRect(qx - 8, qy - 10, 16, 20);
  }
  ctx.fillStyle = '#b8aea0';
  ctx.beginPath();
  ctx.arc(128, 64, 44, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  return makeTexture(canvas, true, false);
}

function makeBrassPlaqueTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 96;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#c4a464';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#5a4822';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.fillStyle = '#3a2e16';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASSOCIAÇÃO', w * 0.5, 36);
  ctx.fillText('COMANDOS', w * 0.5, 56);
  ctx.fillText('PORTO', w * 0.5, 74);
  return makeTexture(canvas, true, false);
}

// ---------- PUBLIC API / EXPORTS

export function createQueijoPalette(): QueijoPalette {
  const wall = makeCoastalGraniteMaps('#a49b8e', 101, false, 1.0);
  const rubble = makeCoastalGraniteMaps('#a8906e', 202, true, 0.85);
  const fine = makeFineStoneMaps('#9e9588', 303, true);
  const dome = makeFineStoneMaps('#cdc7bc', 404, false);
  const flag = makeFlagstoneMaps();
  const ditch = makeFineStoneMaps('#bdb6aa', 505, false);
  const roof = makeTerracottaMaps();

  return {
    fortWall: new THREE.MeshStandardMaterial({
      map: wall.map,
      bumpMap: wall.bumpMap,
      bumpScale: 0.055,
      roughness: 0.9,
      metalness: 0.02,
    }),
    fortRubble: new THREE.MeshStandardMaterial({
      map: rubble.map,
      bumpMap: rubble.bumpMap,
      bumpScale: 0.06,
      roughness: 0.92,
      metalness: 0.02,
    }),
    graniteTrim: new THREE.MeshStandardMaterial({
      map: fine.map,
      bumpMap: fine.bumpMap,
      bumpScale: 0.028,
      roughness: 0.85,
      metalness: 0.02,
    }),
    bartizanDome: new THREE.MeshStandardMaterial({
      map: dome.map,
      bumpMap: dome.bumpMap,
      bumpScale: 0.022,
      roughness: 0.82,
      metalness: 0.02,
    }),
    terraplenoPaving: new THREE.MeshStandardMaterial({
      map: flag.map,
      bumpMap: flag.bumpMap,
      bumpScale: 0.032,
      roughness: 0.92,
      metalness: 0.01,
    }),
    ditchConcrete: new THREE.MeshStandardMaterial({
      map: ditch.map,
      bumpMap: ditch.bumpMap,
      bumpScale: 0.02,
      roughness: 0.9,
      metalness: 0.01,
    }),
    roofTerracotta: new THREE.MeshStandardMaterial({
      map: roof.map,
      bumpMap: roof.bumpMap,
      bumpScale: 0.045,
      roughness: 0.82,
      metalness: 0.03,
    }),
    roofRidge: new THREE.MeshStandardMaterial({
      color: '#a34e32',
      roughness: 0.82,
    }),
    skylightGlass: new THREE.MeshStandardMaterial({
      map: makeSkylightRoofTexture(),
      roughness: 0.34,
      metalness: 0.32,
      envMapIntensity: 0.45,
    }),
    drawbridgeWood: new THREE.MeshStandardMaterial({
      map: makeDrawbridgePlankTexture(),
      roughness: 0.88,
      metalness: 0.03,
    }),
    gateDoor: new THREE.MeshStandardMaterial({
      map: makeGateDoorTexture(),
      roughness: 0.78,
      metalness: 0.08,
    }),
    coatOfArms: new THREE.MeshStandardMaterial({
      map: makeCoatOfArmsTexture(),
      roughness: 0.84,
      metalness: 0.02,
    }),
    brassPlaque: new THREE.MeshStandardMaterial({
      map: makeBrassPlaqueTexture(),
      roughness: 0.38,
      metalness: 0.72,
    }),
    cannonIron: new THREE.MeshStandardMaterial({
      color: '#1b1f24',
      roughness: 0.38,
      metalness: 0.82,
    }),
    carriageOak: new THREE.MeshStandardMaterial({
      color: '#5a422e',
      roughness: 0.84,
      metalness: 0.06,
    }),
    chainIron: new THREE.MeshStandardMaterial({
      color: '#2c2c2c',
      roughness: 0.56,
      metalness: 0.78,
    }),
    fenceWhite: new THREE.MeshStandardMaterial({
      color: '#dfdcd5',
      roughness: 0.58,
      metalness: 0.2,
    }),
    steelPole: new THREE.MeshStandardMaterial({
      color: '#b4bcc2',
      roughness: 0.36,
      metalness: 0.78,
    }),
    icePlantGreen: new THREE.MeshStandardMaterial({
      color: '#4f6232',
      roughness: 0.94,
    }),
    icePlantRed: new THREE.MeshStandardMaterial({
      color: '#6b4736',
      roughness: 0.94,
    }),
    darkVoid: new THREE.MeshStandardMaterial({
      color: '#161412',
      roughness: 0.98,
    }),
  };
}
