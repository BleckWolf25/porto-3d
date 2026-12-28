/**
 * @file landmarkTextures.ts
 *
 * @version 1.1.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures for Porto monuments, stone paving, slate mansards, and water.
 *
 * @description
 * Builds neutral dressed monument granite, São Bento sandstone/zinc textures, Casa da Música
 * diagonal board-formed concrete and corrugated glass, limestone terrace grids, azulejo murals,
 * calçada portuguesa paving, clock dials, Estádio do Dragão turf, and seamless multi-scale water
 * wave normal and roughness maps.
 *
 * @since 09/12/2026
 * @updated 28/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import {
  createBudgetedCanvasTexture,
  finalizeTexture,
  getPreferredAnisotropy,
  makeCanvas,
  type PBRMaps
} from './canvasUtils.ts';

// ---------- PUBLIC API / EXPORTS

export function createMonumentGraniteMaps(baseHex = '#dcd7ce'): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  const base = new THREE.Color(baseHex);
  const rBase = Math.round(base.r * 255);
  const gBase = Math.round(base.g * 255);
  const bBase = Math.round(base.b * 255);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < 16; r++) {
    const y = r * 32;
    const shift = (r % 2) * 32;
    for (let x = -32; x < size; x += 64) {
      const delta = ((r * 23 + x * 11) % 24) - 12;
      ctx.fillStyle = `rgb(${Math.min(255, rBase + delta)}, ${Math.min(255, gBase + delta - 2)}, ${Math.min(255, bBase + delta - 5)})`;
      ctx.fillRect(x + shift + 2, y + 2, 60, 28);
      bCtx.fillStyle = '#cfcfcf';
      bCtx.fillRect(x + shift + 2, y + 2, 60, 28);
    }
    ctx.fillStyle = 'rgba(54, 50, 44, 0.24)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = '#484848';
    bCtx.fillRect(0, y, size, 2);
  }

  return {
    map: finalizeTexture(cCol, true, 2, 2),
    bumpMap: finalizeTexture(cBump, false, 2, 2),
  };
}

export function createSaoBentoMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#ddd6ca';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#929292';
  bCtx.fillRect(0, 0, size, size);

  const rowH = 32;
  const colW = 64;
  for (let row = 0; row < size / rowH; row++) {
    const y = row * rowH;
    const shift = (row % 2) * (colW * 0.5);
    for (let x = -colW; x < size; x += colW) {
      const delta = ((row * 29 + x * 13) % 22) - 11;
      const r = Math.min(255, 222 + delta);
      const g = Math.min(255, 214 + delta - 2);
      const b = Math.min(255, 200 + delta - 4);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(x + shift + 2, y + 2, colW - 4, rowH - 4);
      bCtx.fillStyle = '#cfcfcf';
      bCtx.fillRect(x + shift + 2, y + 2, colW - 4, rowH - 4);
    }
    ctx.fillStyle = 'rgba(64, 58, 50, 0.22)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = '#4e4e4e';
    bCtx.fillRect(0, y, size, 2);
  }

  for (let i = 0; i < 1800; i++) {
    const px = (i * 89) % size;
    const py = (i * 151) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(42, 38, 32, 0.045)' : 'rgba(255, 250, 242, 0.05)';
    ctx.fillRect(px, py, 3, 2);
  }

  return {
    map: finalizeTexture(cCol, true, 2, 2),
    bumpMap: finalizeTexture(cBump, false, 2, 2),
  };
}

export function createZincMansardMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#cfd7d5';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 24) {
    ctx.fillStyle = '#9fa8a6';
    ctx.fillRect(x, 0, 3, size);
    ctx.fillStyle = 'rgba(240, 245, 243, 0.32)';
    ctx.fillRect(x + 3, 0, 3, size);
    bCtx.fillStyle = '#efefef';
    bCtx.fillRect(x, 0, 4, size);
  }
  for (let y = 0; y < size; y += 32) {
    ctx.fillStyle = 'rgba(55, 62, 61, 0.16)';
    ctx.fillRect(0, y, size, 2);
  }

  return {
    map: finalizeTexture(cCol, true, 3, 2),
    bumpMap: finalizeTexture(cBump, false, 3, 2),
  };
}

export function createBoardConcreteDiagMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#e7e3db';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#b4b4b4';
  bCtx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(105, 98, 90, 0.26)';
  ctx.lineWidth = 2;
  bCtx.strokeStyle = '#606060';
  bCtx.lineWidth = 2;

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
  for (let i = -size; i < size * 2; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.5, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + size * 0.5, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  return {
    map: finalizeTexture(cCol, true, 2, 2),
    bumpMap: finalizeTexture(cBump, false, 2, 2),
  };
}

export function createTowerPerforatedMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 128;
  const h = 512;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);

  ctx.fillStyle = '#dedad2';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#d0d0d0';
  bCtx.fillRect(0, 0, w, h);

  for (let y = 16; y < h - 16; y += 14) {
    for (let x = 22; x < w - 22; x += 14) {
      ctx.fillStyle = '#5c636a';
      ctx.fillRect(x, y, 8, 8);
      bCtx.fillStyle = '#303030';
      bCtx.fillRect(x, y, 8, 8);
    }
  }

  return {
    map: finalizeTexture(cCol, true, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
  };
}

export function createTerraceGridMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#dedad2';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c4c4c4';
  bCtx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#a49e94';
  ctx.lineWidth = 3;
  bCtx.strokeStyle = '#686868';
  bCtx.lineWidth = 3;
  for (let i = -size; i < size * 2; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  return {
    map: finalizeTexture(cCol, true, 5, 4),
    bumpMap: finalizeTexture(cBump, false, 5, 4),
  };
}

export function createAzulejoMuralMaps(): PBRMaps {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#f2f3f5';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#b8b8b8';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#383838';
  rCtx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#1b4a8c';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, size - 36, size - 36);
  ctx.strokeStyle = '#2d62ab';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, size - 72, size - 72);

  for (let py = 0; py < 2; py++) {
    for (let px = 0; px < 2; px++) {
      const cx = 140 + px * 232;
      const cy = 140 + py * 232;
      ctx.strokeStyle = '#1d4d91';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(29, 77, 145, 0.55)';
      ctx.beginPath();
      ctx.arc(cx, cy + 16, 26, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(cx - 24, cy + 16, 48, 24);
      ctx.fillStyle = 'rgba(42, 98, 173, 0.35)';
      ctx.fillRect(cx - 42, cy - 28, 84, 34);
    }
  }

  ctx.strokeStyle = 'rgba(30, 50, 80, 0.22)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#686868';
  bCtx.lineWidth = 1;
  for (let i = 0; i < size; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i, size);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, i);
    bCtx.lineTo(size, i);
    bCtx.stroke();
  }

  return {
    map: finalizeTexture(cCol, true, 2, 2),
    bumpMap: finalizeTexture(cBump, false, 2, 2),
    roughnessMap: finalizeTexture(cRough, false, 2, 2),
  };
}

export function createCalcadaMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#ddd6ca';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#4c4e52';
  for (let y = 0; y < size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y + 20);
    for (let x = 0; x <= size; x += 8) {
      ctx.lineTo(x, y + 20 + Math.sin((x / size) * Math.PI * 4) * 14);
    }
    for (let x = size; x >= 0; x -= 8) {
      ctx.lineTo(x, y + 40 + Math.sin((x / size) * Math.PI * 4) * 14);
    }
    ctx.closePath();
    ctx.fill();
  }

  bCtx.strokeStyle = '#606060';
  bCtx.lineWidth = 1;
  for (let y = 0; y < size; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();
  }
  for (let x = 0; x < size; x += 8) {
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, size);
    bCtx.stroke();
  }

  return {
    map: finalizeTexture(cCol, true, 12, 12),
    bumpMap: finalizeTexture(cBump, false, 12, 12),
  };
}

export function createConcreteMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#e6e2da';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c0c0c0';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 32) {
    ctx.fillStyle = 'rgba(80, 76, 70, 0.14)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = '#656565';
    bCtx.fillRect(0, y, size, 2);
    for (let x = 32; x < size; x += 64) {
      ctx.fillStyle = 'rgba(70, 68, 64, 0.35)';
      ctx.beginPath();
      ctx.arc(x, y + 16, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return {
    map: finalizeTexture(cCol, true, 3, 3),
    bumpMap: finalizeTexture(cBump, false, 3, 3),
  };
}

export function createClockDialTexture(bgHex = '#f5f0e4', ringHex = '#8b6f38'): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  ctx.strokeStyle = '#332c22';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = ringHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.stroke();

  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    ctx.strokeStyle = '#1b1815';
    ctx.lineWidth = h % 3 === 0 ? 6 : 3.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80);
    ctx.lineTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
    ctx.stroke();
  }

  ctx.strokeStyle = '#1b1815';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + 38, cy + 40);
  ctx.stroke();

  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 72, cy - 12);
  ctx.stroke();

  const tex = createBudgetedCanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFootballPitchTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const [canvas, ctx] = makeCanvas(w, h);

  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3b7c39' : '#438940';
    ctx.fillRect(0, (i / 18) * h, w, h / 18 + 1);
  }

  ctx.strokeStyle = '#f2f4f0';
  ctx.lineWidth = 4;

  const padX = 24;
  const padY = 24;
  const pw = w - padX * 2;
  const ph = h - padY * 2;

  ctx.strokeRect(padX, padY, pw, ph);
  ctx.beginPath();
  ctx.moveTo(padX, h / 2);
  ctx.lineTo(w - padX, h / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 54, 0, Math.PI * 2);
  ctx.stroke();

  const boxW = pw * 0.58;
  const boxH = ph * 0.16;
  const sixW = pw * 0.26;
  const sixH = ph * 0.055;
  ctx.strokeRect((w - boxW) / 2, padY, boxW, boxH);
  ctx.strokeRect((w - sixW) / 2, padY, sixW, sixH);
  ctx.strokeRect((w - boxW) / 2, h - padY - boxH, boxW, boxH);
  ctx.strokeRect((w - sixW) / 2, h - padY - sixH, sixW, sixH);

  const tex = createBudgetedCanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = getPreferredAnisotropy();
  return tex;
}

export function createSlateMansardTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  // Light neutral slate shingle texture so material tint preserves readability under shadows
  ctx.fillStyle = '#c8cfd6';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 16) {
    const shift = ((y / 16) % 2) * 16;
    for (let x = -16; x < size; x += 32) {
      ctx.fillStyle = (x + y) % 64 === 0 ? '#d8dfe5' : '#b8c0c8';
      ctx.fillRect(x + shift + 1, y + 1, 30, 14);
    }
  }
  return finalizeTexture(canvas, true, 3, 2);
}

export function createCorrugatedGlassMaps(): PBRMaps {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  rCtx.fillStyle = '#1d1d1d';
  rCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x++) {
    const wave = Math.sin((x / size) * Math.PI * 16) * 0.5 + 0.5;
    const blue = Math.round(92 + wave * 52);
    const green = Math.round(76 + wave * 42);
    const red = Math.round(52 + wave * 34);
    ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
    ctx.fillRect(x, 0, 1, size);

    const bVal = Math.round(50 + wave * 195);
    bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    bCtx.fillRect(x, 0, 1, size);
  }

  for (let y = 0; y < size; y += 64) {
    ctx.fillStyle = 'rgba(218, 224, 228, 0.65)';
    ctx.fillRect(0, y, size, 4);
  }

  return {
    map: finalizeTexture(cCol, true, 3, 1),
    bumpMap: finalizeTexture(cBump, false, 3, 1),
    roughnessMap: finalizeTexture(cRough, false, 3, 1),
  };
}

function periodicGradient(ix: number, iy: number, period: number, seed: number): [number, number] {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177) >>> 0;
  const angle = ((h & 0xffff) / 0xffff) * Math.PI * 2;
  return [Math.cos(angle), Math.sin(angle)];
}

function periodicNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const fx1 = fx - 1;
  const fy1 = fy - 1;
  const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
  const uf = fade(fx);
  const vf = fade(fy);

  const g00 = periodicGradient(ix, iy, period, seed);
  const g10 = periodicGradient(ix + 1, iy, period, seed);
  const g01 = periodicGradient(ix, iy + 1, period, seed);
  const g11 = periodicGradient(ix + 1, iy + 1, period, seed);
  const n00 = g00[0] * fx + g00[1] * fy;
  const n10 = g10[0] * fx1 + g10[1] * fy;
  const n01 = g01[0] * fx + g01[1] * fy1;
  const n11 = g11[0] * fx1 + g11[1] * fy1;
  const nx0 = n00 + (n10 - n00) * uf;
  const nx1 = n01 + (n11 - n01) * uf;
  return nx0 + (nx1 - nx0) * vf;
}

export function createWaterMaps(): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 512;
  const [nCanvas, nCtx] = makeCanvas(size, size);
  const [rCanvas, rCtx] = makeCanvas(size, size);
  const heights = new Float32Array(size * size);

  // Periodic gradient noise octaves wrap on a torus, so the 30 m tile has no seam and
  // no regular stripe pattern. Shorter waves fade out as the tile shrinks on screen.
  const octaves: Array<[number, number, number]> = [
    [4, 1.0, 11],
    [8, 0.55, 23],
    [16, 0.32, 37],
    [32, 0.18, 53],
    [64, 0.1, 71],
    [128, 0.055, 97],
  ];
  let minH = Infinity;
  let maxH = -Infinity;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let h = 0;
      for (let i = 0; i < octaves.length; i++) {
        const [period, amp, seed] = octaves[i];
        h += periodicNoise(u, v, period, seed) * amp;
      }
      heights[y * size + x] = h;
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
  }

  const nImg = nCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const slope = 14;
  const span = Math.max(1e-6, maxH - minH);

  for (let y = 0; y < size; y++) {
    const row = y * size;
    const up = ((y - 1 + size) % size) * size;
    const down = ((y + 1) % size) * size;
    for (let x = 0; x < size; x++) {
      const left = (x - 1 + size) % size;
      const right = (x + 1) % size;
      let nx = (heights[row + left] - heights[row + right]) * slope;
      let ny = (heights[up + x] - heights[down + x]) * slope;
      const inv = 1 / Math.hypot(nx, ny, 1);
      nx *= inv;
      ny *= inv;

      const idx = (row + x) * 4;
      nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;

      // Calm troughs are slightly glossier, raised crests rougher and lighter. The whole
      // range stays high so grazing views of the river do not mirror the bright sky.
      const t = (heights[row + x] - minH) / span;
      const rough = Math.round((0.80 + t * 0.15) * 255);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    normalMap: finalizeTexture(nCanvas, false, 1, 1),
    roughnessMap: finalizeTexture(rCanvas, false, 1, 1),
  };
}
