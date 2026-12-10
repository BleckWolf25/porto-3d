/**
 * @file buildingTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures for Porto foundations, granite plinths, facades, and roofs.
 *
 * @description
 * Synthesizes high-contrast neutral albedo, bump, and roughness textures designed for vertex-
 * color modulation across granite masonry skirts (preventing pitch-black skirts), historic
 * balconies, glazed azulejo tiles, contemporary curtain walls, and clay barrel tile roofs.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { finalizeTexture, makeCanvas, type PBRMaps } from './canvasUtils.ts';

// ---------- PUBLIC API / EXPORTS

export function createFoundationGraniteMaps(): PBRMaps {
  const w = 512;
  const h = 512;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);

  // Neutral dressed stone base so vertexColors modulate cleanly without blackening
  ctx.fillStyle = '#dbd6cc';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#9c9c9c';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, w, h);

  const rowH = 32;
  const colW = 64;
  for (let row = 0; row < h / rowH; row++) {
    const y = row * rowH;
    const shift = (row % 2) * (colW * 0.5);
    for (let x = -colW; x < w; x += colW) {
      const shade = 216 + ((row * 19 + x * 11) % 24);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      ctx.fillRect(x + shift + 2, y + 2, colW - 4, rowH - 4);
      bCtx.fillStyle = '#d4d4d4';
      bCtx.fillRect(x + shift + 2, y + 2, colW - 4, rowH - 4);
    }
    ctx.fillStyle = 'rgba(72, 68, 62, 0.24)';
    ctx.fillRect(0, y, w, 2);
    bCtx.fillStyle = '#565656';
    bCtx.fillRect(0, y, w, 2);
  }

  return {
    map: finalizeTexture(cCol, true),
    bumpMap: finalizeTexture(cBump, false),
    roughnessMap: finalizeTexture(cRough, false),
  };
}

export function createGranitePlinthMaps(): PBRMaps {
  const w = 512;
  const h = 256;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);

  // Bright ashlar base avoids double-multiplying darkness with stone vertex colors
  ctx.fillStyle = '#e0dbd1';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#a8a8a8';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#dadada';
  rCtx.fillRect(0, 0, w, h);

  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = (row % 2) * 32;
    for (let x = -32; x < w; x += 64) {
      const shade = 216 + ((row * 17 + x * 7) % 20);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      ctx.fillRect(x + offset + 2, y + 2, 60, 28);
      bCtx.fillStyle = '#cfcfcf';
      bCtx.fillRect(x + offset + 2, y + 2, 60, 28);
    }
    ctx.fillStyle = 'rgba(65, 62, 56, 0.22)';
    ctx.fillRect(0, y, w, 2);
    bCtx.fillStyle = '#5a5a5a';
    bCtx.fillRect(0, y, w, 2);
  }

  ctx.fillStyle = '#ebe6dc';
  ctx.fillRect(0, 0, w, 14);
  ctx.fillStyle = 'rgba(60, 56, 50, 0.2)';
  ctx.fillRect(0, 14, w, 4);
  bCtx.fillStyle = '#ececec';
  bCtx.fillRect(0, 0, w, 14);

  const bays = 4;
  const bayW = w / bays;
  for (let i = 0; i < bays; i++) {
    const bx = i * bayW + bayW * 0.22;
    const bw = bayW * 0.56;
    const by = 40;
    const bh = h - by - 10;

    ctx.fillStyle = '#e2ddd3';
    ctx.fillRect(bx - 6, by - 8, bw + 12, bh + 8);
    bCtx.fillStyle = '#e8e8e8';
    bCtx.fillRect(bx - 6, by - 8, bw + 12, bh + 8);

    const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
    grad.addColorStop(0, '#3a4b58');
    grad.addColorStop(0.55, '#465a68');
    grad.addColorStop(1, '#28333c');
    ctx.fillStyle = grad;
    ctx.fillRect(bx, by, bw, bh);

    ctx.fillStyle = '#5a4e40';
    ctx.fillRect(bx, by + bh * 0.25, bw, 4);
    ctx.fillStyle = 'rgba(232, 198, 142, 0.22)';
    ctx.fillRect(bx + 4, by + bh * 0.3, bw - 8, bh * 0.64);
    ctx.fillStyle = '#4c463f';
    ctx.fillRect(bx + bw * 0.48, by, 3, bh);

    bCtx.fillStyle = '#2c2c2c';
    bCtx.fillRect(bx, by, bw, bh);
    rCtx.fillStyle = '#262626';
    rCtx.fillRect(bx, by, bw, bh);
  }

  return {
    map: finalizeTexture(cCol, true),
    bumpMap: finalizeTexture(cBump, false),
    roughnessMap: finalizeTexture(cRough, false),
  };
}

export function createHistoricFacadeMaps(): PBRMaps {
  const w = 512;
  const h = 512;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);

  ctx.fillStyle = '#f2eee6';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#9c9c9c';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#dadada';
  rCtx.fillRect(0, 0, w, h);

  for (let i = 0; i < 800; i++) {
    const px = (i * 97) % w;
    const py = (i * 53) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.035)';
    ctx.fillRect(px, py, 9, 5);
  }

  const cols = 4;
  const rows = 2;
  const bayW = w / cols;
  const floorH = h / rows;

  for (let r = 0; r < rows; r++) {
    const fy = r * floorH;
    ctx.fillStyle = '#dcd5c9';
    ctx.fillRect(0, fy, w, 10);
    ctx.fillStyle = 'rgba(45, 38, 30, 0.14)';
    ctx.fillRect(0, fy + 10, w, 3);
    bCtx.fillStyle = '#e0e0e0';
    bCtx.fillRect(0, fy, w, 10);

    for (let c = 0; c < cols; c++) {
      const wx = c * bayW + bayW * 0.28;
      const wy = fy + floorH * 0.17;
      const ww = bayW * 0.44;
      const wh = floorH * 0.65;

      ctx.fillStyle = '#d8d2c6';
      ctx.fillRect(wx - 7, wy - 9, ww + 14, wh + 13);
      ctx.fillStyle = 'rgba(40, 35, 30, 0.22)';
      ctx.fillRect(wx - 4, wy, ww + 8, 5);
      bCtx.fillStyle = '#e6e6e6';
      bCtx.fillRect(wx - 7, wy - 9, ww + 14, wh + 13);

      const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      grad.addColorStop(0, '#4a6476');
      grad.addColorStop(0.55, '#2b3d4a');
      grad.addColorStop(1, '#192229');
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy, ww, wh);
      bCtx.fillStyle = '#222222';
      bCtx.fillRect(wx, wy, ww, wh);
      rCtx.fillStyle = '#161616';
      rCtx.fillRect(wx, wy, ww, wh);

      ctx.fillStyle = '#efeae0';
      ctx.fillRect(wx + ww * 0.48, wy, 3, wh);
      ctx.fillRect(wx, wy + wh * 0.34, ww, 3);
      ctx.fillRect(wx, wy + wh * 0.67, ww, 3);
      rCtx.fillStyle = '#c8c8c8';
      rCtx.fillRect(wx + ww * 0.48, wy, 3, wh);

      ctx.fillStyle = '#cec7ba';
      ctx.fillRect(wx - 9, wy + wh + 1, ww + 18, 6);
      bCtx.fillStyle = '#f2f2f2';
      bCtx.fillRect(wx - 9, wy + wh + 1, ww + 18, 6);

      const railY = wy + wh * 0.68;
      const railH = wh * 0.32;
      ctx.fillStyle = '#22262a';
      ctx.fillRect(wx - 6, railY, ww + 12, 3);
      ctx.fillRect(wx - 6, railY + railH - 3, ww + 12, 2.5);
      for (let rx = wx - 4; rx <= wx + ww + 4; rx += 6) {
        ctx.fillRect(rx, railY, 1.8, railH);
      }
      bCtx.fillStyle = '#ffffff';
      bCtx.fillRect(wx - 6, railY, ww + 12, 3);
    }
  }

  return {
    map: finalizeTexture(cCol, true),
    bumpMap: finalizeTexture(cBump, false),
    roughnessMap: finalizeTexture(cRough, false),
  };
}

export function createOsmAzulejoFacadeMaps(): PBRMaps {
  const w = 512;
  const h = 512;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);

  ctx.fillStyle = '#edf2f5';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#b4b4b4';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#404040';
  rCtx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 16) {
    for (let x = 0; x < w; x += 16) {
      const tint = ((x * 13 + y * 7) % 10) - 5;
      ctx.fillStyle = `rgb(${236 + tint}, ${242 + tint}, ${245 + tint})`;
      ctx.fillRect(x + 1, y + 1, 14, 14);
      ctx.fillStyle = 'rgba(48, 86, 128, 0.13)';
      ctx.fillRect(x + 6, y + 6, 4, 4);
    }
  }

  ctx.strokeStyle = 'rgba(65, 85, 102, 0.24)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#6c6c6c';
  bCtx.lineWidth = 1;
  for (let x = 0; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, h);
    bCtx.stroke();
  }
  for (let y = 0; y < h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(w, y);
    bCtx.stroke();
  }

  const cols = 4;
  const rows = 2;
  const bayW = w / cols;
  const floorH = h / rows;

  for (let r = 0; r < rows; r++) {
    const fy = r * floorH;
    ctx.fillStyle = '#d4cfc4';
    ctx.fillRect(0, fy, w, 10);
    rCtx.fillStyle = '#c8c8c8';
    rCtx.fillRect(0, fy, w, 10);

    for (let c = 0; c < cols; c++) {
      const wx = c * bayW + bayW * 0.28;
      const wy = fy + floorH * 0.18;
      const ww = bayW * 0.44;
      const wh = floorH * 0.62;

      ctx.fillStyle = '#eae5dc';
      ctx.fillRect(wx - 7, wy - 7, ww + 14, wh + 12);
      bCtx.fillStyle = '#ebebeb';
      bCtx.fillRect(wx - 7, wy - 7, ww + 14, wh + 12);
      rCtx.fillStyle = '#d4d4d4';
      rCtx.fillRect(wx - 7, wy - 7, ww + 14, wh + 12);

      const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      grad.addColorStop(0, '#3e586b');
      grad.addColorStop(1, '#1c2832');
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy, ww, wh);
      bCtx.fillStyle = '#202020';
      bCtx.fillRect(wx, wy, ww, wh);
      rCtx.fillStyle = '#141414';
      rCtx.fillRect(wx, wy, ww, wh);

      ctx.fillStyle = '#ece8df';
      ctx.fillRect(wx + ww * 0.48, wy, 3, wh);
      ctx.fillRect(wx, wy + wh * 0.48, ww, 3);

      const railY = wy + wh * 0.72;
      const railH = wh * 0.28;
      ctx.fillStyle = '#202428';
      ctx.fillRect(wx - 5, railY, ww + 10, 2.5);
      for (let rx = wx - 4; rx <= wx + ww + 4; rx += 6) {
        ctx.fillRect(rx, railY, 1.8, railH);
      }
    }
  }

  return {
    map: finalizeTexture(cCol, true),
    bumpMap: finalizeTexture(cBump, false),
    roughnessMap: finalizeTexture(cRough, false),
  };
}

export function createModernFacadeMaps(): PBRMaps {
  const w = 512;
  const h = 512;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);

  ctx.fillStyle = '#dadce0';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#bdbdbd';
  rCtx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 2;
  const bayW = w / cols;
  const floorH = h / rows;

  for (let r = 0; r < rows; r++) {
    const fy = r * floorH;
    const gy = fy + floorH * 0.22;
    const gh = floorH * 0.6;

    ctx.fillStyle = 'rgba(60, 65, 72, 0.22)';
    ctx.fillRect(0, fy + 2, w, 3);

    for (let c = 0; c < cols; c++) {
      const bx = c * bayW;
      const gx = bx + 8;
      const gw = bayW - 16;

      const grad = ctx.createLinearGradient(0, gy, 0, gy + gh);
      grad.addColorStop(0, '#4a687c');
      grad.addColorStop(0.6, '#2b3e4c');
      grad.addColorStop(1, '#1d2b36');
      ctx.fillStyle = grad;
      ctx.fillRect(gx, gy, gw, gh);

      ctx.fillStyle = 'rgba(215, 228, 238, 0.16)';
      ctx.fillRect(gx + 2, gy + 2, gw - 4, gh * 0.22);

      ctx.fillStyle = '#2d333a';
      ctx.fillRect(gx - 3, gy, 3, gh);
      ctx.fillRect(gx + gw, gy, 3, gh);
      ctx.fillRect(gx, gy + gh * 0.68, gw, 2.5);

      bCtx.fillStyle = '#363636';
      bCtx.fillRect(gx, gy, gw, gh);
      bCtx.fillStyle = '#b4b4b4';
      bCtx.fillRect(gx - 3, gy, 3, gh);
      bCtx.fillRect(gx + gw, gy, 3, gh);

      rCtx.fillStyle = '#121212';
      rCtx.fillRect(gx, gy, gw, gh);
      rCtx.fillStyle = '#686868';
      rCtx.fillRect(gx - 3, gy, 3, gh);
      rCtx.fillRect(gx + gw, gy, 3, gh);
    }
  }

  return {
    map: finalizeTexture(cCol, true),
    bumpMap: finalizeTexture(cBump, false),
    roughnessMap: finalizeTexture(cRough, false),
  };
}

export function createTerracottaMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#e6ddd4';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 16) {
    ctx.fillStyle = 'rgba(42, 22, 14, 0.20)';
    ctx.fillRect(x, 0, 3, size);
    ctx.fillStyle = 'rgba(255, 244, 232, 0.16)';
    ctx.fillRect(x + 5, 0, 5, size);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(x, 0, 3, size);
    bCtx.fillStyle = '#dedede';
    bCtx.fillRect(x + 4, 0, 8, size);
  }

  for (let y = 0; y < size; y += 24) {
    ctx.fillStyle = y % 48 === 0 ? 'rgba(55, 28, 18, 0.24)' : 'rgba(55, 28, 18, 0.14)';
    ctx.fillRect(0, y, size, 4);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, y, size, 4);
  }

  return {
    map: finalizeTexture(cCol, true),
    bumpMap: finalizeTexture(cBump, false),
  };
}
