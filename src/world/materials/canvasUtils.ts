/**
 * @file canvasUtils.ts
 *
 * @version 1.3.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Canvas 2D procedural texture creation and signage material helpers.
 *
 * @description
 * Generates HTML5 canvas textures wrapped for Three.js PBR map pipelines (albedo, bump,
 * roughness), seeds deterministic noise, paints seam-free toroidal blotches, and produces
 * crisp signage materials for Gaia port wine lodges. A texture budget can downscale every
 * canvas texture for mobile devices to cut GPU and process memory use.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';

// ---------- TYPES

export interface PBRMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

// ---------- STATE

let preferredAnisotropy = 4;
let anisotropyCap = 8;
let textureScale = 1;
let maxTextureSize = 4096;

// ---------- PUBLIC API / EXPORTS

export function configureTextureBudget(scale: number, maxSize: number, maxAnisotropy: number): void {
  textureScale = Math.max(0.25, Math.min(1, scale));
  maxTextureSize = Math.max(64, Math.min(4096, Math.floor(maxSize)));
  anisotropyCap = Math.max(1, Math.min(8, Math.floor(maxAnisotropy)));
  preferredAnisotropy = Math.min(preferredAnisotropy, anisotropyCap);
}

export function setPreferredAnisotropy(maxAnisotropy: number): void {
  preferredAnisotropy = Math.max(1, Math.min(8, anisotropyCap, Math.floor(maxAnisotropy)));
}

export function getPreferredAnisotropy(): number {
  return preferredAnisotropy;
}

function budgetCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const width = canvas.width;
  const height = canvas.height;
  if (width <= 0 || height <= 0) return canvas;
  const maxDim = Math.max(width, height);
  const factor = Math.min(1, textureScale, maxTextureSize / maxDim);
  if (factor >= 1) return canvas;
  const w = Math.max(1, Math.round(width * factor));
  const h = Math.max(1, Math.round(height * factor));
  if (w === width && h === height) return canvas;
  try {
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    if (!ctx) return canvas;
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) {
      ctx.imageSmoothingQuality = 'medium';
    }
    ctx.drawImage(canvas, 0, 0, w, h);
    return out;
  } catch {
    return canvas;
  }
}

export function createBudgetedCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  return new THREE.CanvasTexture(budgetCanvas(canvas));
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create 2D context');
  return [canvas, ctx];
}

export function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repX = 1,
  repY = 1
): THREE.CanvasTexture {
  const tex = createBudgetedCanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = preferredAnisotropy;
  return tex;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCanvasTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeat: boolean
): THREE.CanvasTexture {
  const tex = createBudgetedCanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = preferredAnisotropy;
  return tex;
}

export function drawToroidalBlotch(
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

export function createSignMaterial(text: string, bgHex: string, fgHex: string): THREE.MeshStandardMaterial {
  const [canvas, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 84);
  ctx.fillStyle = fgHex;
  ctx.font = '700 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);

  const tex = createBudgetedCanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = preferredAnisotropy;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.55,
    metalness: 0.05,
  });
}
