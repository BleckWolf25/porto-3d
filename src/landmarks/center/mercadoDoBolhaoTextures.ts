/**
 * @file mercadoDoBolhaoTextures.ts
 *
 * @version 1.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and material palette for Mercado do Bolhão.
 *
 * @description
 * Synthesizes slate shingle, granite base, courtyard paving, and zinc wing roof maps, and assembles
 * the plaster, metal, glazing, and awning palette. All textures remain non-shared for clean HMR disposal.
 *
 * @since 25/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { getPreferredAnisotropy, makeCanvas, mulberry32 } from '../../world/materials/canvasUtils.ts';
import { createBudgetedCanvasTexture } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES

export interface MercadoDoBolhaoPalette {
  plasterWall: THREE.MeshStandardMaterial;
  plasterTrim: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteBase: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  wingZincRoof: THREE.MeshStandardMaterial;
  copperPatina: THREE.MeshStandardMaterial;
  sculptureBronze: THREE.MeshStandardMaterial;
  stallZinc: THREE.MeshStandardMaterial;
  skylightGlass: THREE.MeshPhysicalMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  mullionWhite: THREE.MeshStandardMaterial;
  stallCounter: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  paving: THREE.MeshStandardMaterial;
  curtainGreen: THREE.MeshStandardMaterial;
  curtainBlue: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  awningOrange: THREE.MeshStandardMaterial;
  awningCream: THREE.MeshStandardMaterial;
}

// ---------- HELPER FUNCTIONS

function makeSlateShingleMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1914);

  ctx.fillStyle = '#333940';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rowH = 16;
  const colW = 24;
  for (let r = 0; r < size / rowH; r++) {
    const y = r * rowH;
    const shift = (r % 2) * (colW * 0.5);
    for (let x = -colW; x < size; x += colW) {
      const shade = Math.round(52 + (rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 9})`;
      ctx.fillRect(x + shift + 1, y + 1, colW - 2, rowH - 2);
      const bVal = Math.round(136 + (rand() - 0.5) * 26);
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.fillRect(x + shift + 1, y + 1, colW - 2, rowH - 2);
    }
    ctx.fillStyle = 'rgba(18, 21, 26, 0.45)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = '#343434';
    bCtx.fillRect(0, y, size, 2);
  }

  const map = createBudgetedCanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = createBudgetedCanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = getPreferredAnisotropy();

  return { map, bumpMap };
}

function makeGraniteBaseMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1916);

  ctx.fillStyle = '#a8a095';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#9c9c9c';
  bCtx.fillRect(0, 0, size, size);

  const rowH = 32;
  const colW = 64;
  for (let r = 0; r < size / rowH; r++) {
    const y = r * rowH;
    const shift = (r % 2) * (colW * 0.5);
    for (let x = -colW; x < size; x += colW) {
      const d = Math.round((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${168 + d}, ${160 + d}, ${149 + d})`;
      ctx.fillRect(x + shift + 2, y + 2, colW - 4, rowH - 4);
      bCtx.fillStyle = '#d4d4d4';
      bCtx.fillRect(x + shift + 2, y + 2, colW - 4, rowH - 4);
    }
    ctx.fillStyle = 'rgba(60, 56, 50, 0.3)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = '#484848';
    bCtx.fillRect(0, y, size, 2);
  }

  const map = createBudgetedCanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = createBudgetedCanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = getPreferredAnisotropy();

  return { map, bumpMap };
}

function makeCourtyardPavingMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(2022);

  ctx.fillStyle = '#cfcbc2';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#b4b4b4';
  bCtx.fillRect(0, 0, size, size);

  const cell = 64;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const d = Math.round((rand() - 0.5) * 8);
      ctx.fillStyle = `rgb(${206 + d}, ${202 + d}, ${193 + d})`;
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }
  ctx.strokeStyle = 'rgba(130, 126, 118, 0.32)';
  ctx.lineWidth = 2;
  bCtx.strokeStyle = '#7c7c7c';
  bCtx.lineWidth = 2;
  for (let i = 0; i <= size; i += cell) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    bCtx.beginPath(); bCtx.moveTo(i, 0); bCtx.lineTo(i, size); bCtx.stroke();
    bCtx.beginPath(); bCtx.moveTo(0, i); bCtx.lineTo(size, i); bCtx.stroke();
  }

  const map = createBudgetedCanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 20);
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = createBudgetedCanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 20);
  bumpMap.anisotropy = getPreferredAnisotropy();

  return { map, bumpMap };
}

function makeWingZincMaps(): THREE.CanvasTexture {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#8b8d8e';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 24) {
    ctx.fillStyle = 'rgba(42, 44, 48, 0.28)';
    ctx.fillRect(x, 0, 2, size);
    ctx.fillStyle = 'rgba(225, 228, 230, 0.2)';
    ctx.fillRect(x + 2, 0, 2, size);
  }
  const tex = createBudgetedCanvasTexture(cCol);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = getPreferredAnisotropy();
  return tex;
}

// ---------- PUBLIC API / EXPORTS

export function createMercadoDoBolhaoPalette(m: CityMaterials): MercadoDoBolhaoPalette {
  const slateMaps = makeSlateShingleMaps();
  const graniteMaps = makeGraniteBaseMaps();
  const pavingMaps = makeCourtyardPavingMaps();
  const wingZincTex = makeWingZincMaps();

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#e5e0d5');
  plasterWall.roughness = 0.86;

  const plasterTrim = m.whitePlaster.clone();
  plasterTrim.color.set('#ece7dd');
  plasterTrim.roughness = 0.8;

  // Smooth fine limestone trim (avoids stretched block UVs on moldings & balusters)
  const graniteTrim = new THREE.MeshStandardMaterial({
    color: '#d2cabd',
    roughness: 0.82,
    metalness: 0.03,
  });

  const graniteBase = new THREE.MeshStandardMaterial({
    map: graniteMaps.map,
    bumpMap: graniteMaps.bumpMap,
    bumpScale: 0.035,
    roughness: 0.88,
    metalness: 0.03,
  });

  const slateRoof = new THREE.MeshStandardMaterial({
    map: slateMaps.map,
    bumpMap: slateMaps.bumpMap,
    bumpScale: 0.04,
    roughness: 0.64,
    metalness: 0.14,
  });

  const wingZincRoof = new THREE.MeshStandardMaterial({
    map: wingZincTex,
    roughness: 0.6,
    metalness: 0.22,
  });

  const copperPatina = new THREE.MeshStandardMaterial({
    color: '#4e7c71',
    roughness: 0.48,
    metalness: 0.34,
  });

  const sculptureBronze = new THREE.MeshStandardMaterial({
    color: '#2d3b37',
    roughness: 0.44,
    metalness: 0.48,
  });

  const stallZinc = new THREE.MeshStandardMaterial({
    color: '#525860',
    roughness: 0.46,
    metalness: 0.36,
    side: THREE.DoubleSide,
  });

  const skylightGlass = m.stadiumTranslucent.clone();
  skylightGlass.color.set('#cadbe4');
  skylightGlass.roughness = 0.24;
  skylightGlass.metalness = 0.12;
  skylightGlass.opacity = 0.58;
  skylightGlass.side = THREE.DoubleSide;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2d38');
  windowGlass.roughness = 0.18;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#17171a',
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const mullionWhite = m.whitePlaster.clone();
  mullionWhite.color.set('#f4f1ea');
  mullionWhite.roughness = 0.65;

  const stallCounter = new THREE.MeshStandardMaterial({
    color: '#9ca09f',
    roughness: 0.56,
    metalness: 0.24,
  });

  const paving = new THREE.MeshStandardMaterial({
    map: pavingMaps.map,
    bumpMap: pavingMaps.bumpMap,
    bumpScale: 0.015,
    roughness: 0.92,
    metalness: 0.02,
  });

  const curtainGreen = m.whitePlaster.clone();
  curtainGreen.color.set('#89ad9b');
  curtainGreen.roughness = 0.92;

  const curtainBlue = m.whitePlaster.clone();
  curtainBlue.color.set('#7a9cb2');
  curtainBlue.roughness = 0.92;

  const lampGlow = new THREE.MeshStandardMaterial({
    color: '#ffe2b4',
    emissive: '#f2a84b',
    emissiveIntensity: 0.95,
    roughness: 0.55,
  });

  const awningOrange = new THREE.MeshStandardMaterial({
    color: '#cb7b3e',
    roughness: 0.88,
  });

  const awningCream = new THREE.MeshStandardMaterial({
    color: '#e5dfd3',
    roughness: 0.88,
  });

  return {
    plasterWall,
    plasterTrim,
    graniteTrim,
    graniteBase,
    slateRoof,
    wingZincRoof,
    copperPatina,
    sculptureBronze,
    stallZinc,
    skylightGlass,
    windowGlass,
    recessDark,
    mullionWhite,
    stallCounter,
    ironWork: m.wroughtIron,
    paving,
    curtainGreen,
    curtainBlue,
    lampGlow,
    awningOrange,
    awningCream,
  };
}
