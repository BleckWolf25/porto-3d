/**
 * @file telefericoDeGaiaTextures.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Procedural PBR textures and signage palette for the Teleférico de Gaia cable car.
 *
 * @description
 * Synthesizes board-formed concrete, galvanized steel, corrugated metal decking, dark platform
 * tiles, solar panel, hazard stripes, timber slats, cabin livery bands, station signs and
 * departure screens for the lower station (Cais de Gaia), upper station (Jardim do Morro),
 * pylons, cables and the twelve CWA Omega cabins.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { makeCanvas } from '../../world/materials/canvasUtils.ts';

// ---------- TYPES
export interface TelefericoPalette {
  concrete: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  concreteSmooth: THREE.MeshStandardMaterial;
  roofDeck: THREE.MeshStandardMaterial;
  steelWhite: THREE.MeshStandardMaterial;
  steelGalv: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  steelRed: THREE.MeshStandardMaterial;
  steelBlue: THREE.MeshStandardMaterial;
  aluminum: THREE.MeshStandardMaterial;
  cable: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  glassCabin: THREE.MeshPhysicalMaterial;
  glassRail: THREE.MeshPhysicalMaterial;
  floorPlatform: THREE.MeshStandardMaterial;
  floorHall: THREE.MeshStandardMaterial;
  ceilingDeck: THREE.MeshStandardMaterial;
  solar: THREE.MeshStandardMaterial;
  yellow: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  light: THREE.MeshStandardMaterial;
  warmWindow: THREE.MeshStandardMaterial;
  screen: THREE.MeshStandardMaterial;
  cabinSilver: THREE.MeshStandardMaterial;
  cabinDark: THREE.MeshStandardMaterial;
  cabinInner: THREE.MeshStandardMaterial;
  cabinBand: THREE.MeshStandardMaterial;
  cabinNumbers: THREE.MeshStandardMaterial[];
  logoSign: THREE.MeshStandardMaterial;
  signLower: THREE.MeshStandardMaterial;
  signUpper: THREE.MeshStandardMaterial;
  signTickets: THREE.MeshStandardMaterial;
  signInfo: THREE.MeshStandardMaterial;
  infoBoard: THREE.MeshStandardMaterial;
  ticketScreen: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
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

function canvasTexture(canvas: HTMLCanvasElement, isColor: boolean, repeat = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = 4;
  return tex;
}

function makeBoardConcreteMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(7301);
  ctx.fillStyle = '#b9b7b1';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Horizontal board-forming strips
  const rows = 12;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const tone = Math.round(178 + (rand() - 0.5) * 20);
    ctx.fillStyle = `rgb(${tone + 4},${tone + 2},${tone - 3})`;
    ctx.fillRect(0, r * rh + 1, size, rh - 3);
    ctx.fillStyle = 'rgba(70,68,62,0.42)';
    ctx.fillRect(0, r * rh, size, 2);
    bCtx.fillStyle = '#3c3c3c';
    bCtx.fillRect(0, r * rh, size, 3);
    bCtx.fillStyle = `rgb(${148 + Math.round((rand() - 0.5) * 30)},${148},${148})`;
    bCtx.fillRect(0, r * rh + 3, size, rh - 4);
  }
  // Formwork panel joints
  for (let c = 0; c < 4; c++) {
    const x = c * (size / 4);
    ctx.fillStyle = 'rgba(58,56,52,0.5)';
    ctx.fillRect(x, 0, 2, size);
    bCtx.fillStyle = '#343434';
    bCtx.fillRect(x, 0, 3, size);
    // Tie holes
    for (let r = 1; r < rows; r += 3) {
      const y = r * rh + rh * 0.5;
      ctx.fillStyle = 'rgba(60,58,54,0.75)';
      ctx.beginPath();
      ctx.arc(x + size / 8, y, 4, 0, Math.PI * 2);
      ctx.fill();
      bCtx.fillStyle = '#2a2a2a';
      bCtx.beginPath();
      bCtx.arc(x + size / 8, y, 5, 0, Math.PI * 2);
      bCtx.fill();
    }
  }
  // Weathering streaks and speckles
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rand() * size);
    const w = 3 + Math.floor(rand() * 9);
    ctx.fillStyle = `rgba(88,86,78,${(0.04 + rand() * 0.06).toFixed(2)})`;
    ctx.fillRect(x, Math.floor(rand() * size * 0.4), w, 80 + rand() * 240);
  }
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(60,58,54,0.08)' : 'rgba(244,242,236,0.09)';
    ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 2, 2);
  }
  return { map: canvasTexture(cCol, true), bumpMap: canvasTexture(cBump, false) };
}

function makeGalvMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(7302);
  ctx.fillStyle = '#9da3a8';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#8c8c8c';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i++) {
    const s = 6 + Math.floor(rand() * 18);
    const v = 140 + Math.round((rand() - 0.5) * 44);
    ctx.fillStyle = `rgba(${v},${v + 4},${v + 8},0.55)`;
    ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), s, s);
  }
  for (let i = 0; i < 1400; i++) {
    const v = rand() > 0.5 ? 'rgba(50,54,58,0.14)' : 'rgba(236,240,244,0.14)';
    ctx.fillStyle = v;
    ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 2, 2);
  }
  return { map: canvasTexture(cCol, true), bumpMap: canvasTexture(cBump, false) };
}

function makeDeckMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 256;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  ctx.fillStyle = '#b3b7ba';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#8e8e8e';
  bCtx.fillRect(0, 0, w, h);
  const ribs = 8;
  const rw = w / ribs;
  for (let i = 0; i < ribs; i++) {
    const g = ctx.createLinearGradient(i * rw, 0, (i + 1) * rw, 0);
    g.addColorStop(0, '#7f8488');
    g.addColorStop(0.32, '#c3c7ca');
    g.addColorStop(0.62, '#d3d6d8');
    g.addColorStop(1, '#7a7f83');
    ctx.fillStyle = g;
    ctx.fillRect(i * rw, 0, rw, h);
    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(i * rw + 4, 0, rw - 8, h);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(i * rw, 0, 3, h);
  }
  return { map: canvasTexture(cCol, true), bumpMap: canvasTexture(cBump, false) };
}

function makeFloorMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(7303);
  ctx.fillStyle = '#4b4e51';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#5a5a5a';
  bCtx.fillRect(0, 0, size, size);
  const cells = 4;
  const cs = size / cells;
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const v = 84 + Math.round((rand() - 0.5) * 16);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(cx * cs + 3, cy * cs + 3, cs - 6, cs - 6);
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(30,30,32,0.16)' : 'rgba(160,162,166,0.10)';
        ctx.fillRect(cx * cs + 4 + Math.floor(rand() * (cs - 8)), cy * cs + 4 + Math.floor(rand() * (cs - 8)), 3, 3);
      }
      const bv = 148 + Math.round((rand() - 0.5) * 22);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(cx * cs + 4, cy * cs + 4, cs - 8, cs - 8);
    }
  }
  return { map: canvasTexture(cCol, true), bumpMap: canvasTexture(cBump, false) };
}

function makeSolarMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 192;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  ctx.fillStyle = '#101e38';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);
  const cols = 8;
  const rows = 6;
  const cw = w / cols;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#172a4c' : '#13233f';
      ctx.fillRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
      ctx.fillStyle = 'rgba(120,160,220,0.18)';
      ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, 2);
      bCtx.fillStyle = '#c0c0c0';
      bCtx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  ctx.fillStyle = '#8a9098';
  ctx.fillRect(0, 0, w, 4);
  ctx.fillRect(0, h - 4, w, 4);
  ctx.fillRect(0, 0, 4, h);
  ctx.fillRect(w - 4, 0, 4, h);
  return { map: canvasTexture(cCol, true), bumpMap: canvasTexture(cBump, false) };
}

function makeHazardTexture(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#e3b112';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#17181a';
  for (let i = -size; i < size * 2; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 24, 0);
    ctx.lineTo(i + 24 + size, size);
    ctx.lineTo(i + size, size);
    ctx.closePath();
    ctx.fill();
  }
  return canvasTexture(canvas, true);
}

function makeWoodMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 128;
  const h = 128;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const rand = mulberry32(7304);
  ctx.fillStyle = '#7a4d29';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#a0a0a0';
  bCtx.fillRect(0, 0, w, h);
  for (let i = 0; i < 42; i++) {
    const x = Math.floor(rand() * w);
    const d = Math.round((rand() - 0.5) * 34);
    ctx.fillStyle = `rgba(${108 + d},${66 + d * 0.6},${32 + d * 0.4},0.55)`;
    ctx.fillRect(x, 0, 2 + Math.floor(rand() * 3), h);
    bCtx.fillStyle = rand() > 0.5 ? '#c4c4c4' : '#7c7c7c';
    bCtx.fillRect(x, 0, 2, h);
  }
  ctx.fillStyle = 'rgba(28,16,8,0.5)';
  for (let y = 0; y < h; y += 32) ctx.fillRect(0, y, w, 2);
  return { map: canvasTexture(cCol, true), bumpMap: canvasTexture(cBump, false) };
}

interface SignStyle {
  width?: number;
  height?: number;
  bg: string;
  fg: string;
  accent?: string;
  font?: string;
  weight?: string;
  border?: boolean;
  sub?: string;
  subColor?: string;
  logo?: boolean;
}

function makeSignMaterial(text: string, style: SignStyle): THREE.MeshStandardMaterial {
  const w = style.width ?? 1024;
  const h = style.height ?? 192;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, w, h);

  if (style.border !== false) {
    ctx.strokeStyle = style.accent ?? style.fg;
    ctx.lineWidth = Math.max(4, Math.round(h * 0.04));
    ctx.strokeRect(10, 10, w - 20, h - 20);
  }

  let textX = w / 2;
  let textW = w - 120;
  if (style.logo) {
    const cx = Math.round(h * 0.62);
    const cy = Math.round(h * 0.5);
    const r = Math.round(h * 0.3);
    ctx.strokeStyle = '#f2c21a';
    ctx.lineWidth = Math.max(6, Math.round(h * 0.055));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f2c21a';
    ctx.font = `800 ${Math.round(h * 0.4)}px Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('T', cx, cy + 2);
    textX = Math.round(w * 0.6);
    textW = w - textX - 70;
  }

  ctx.fillStyle = style.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = Math.round(h * (style.sub ? 0.4 : 0.56) * (text.length > 13 ? 0.76 : text.length > 10 ? 0.86 : 1));
  ctx.font = `${style.weight ?? '700'} ${fontSize}px ${style.font ?? 'Helvetica, Arial, sans-serif'}`;
  ctx.fillText(text, textX, style.sub ? Math.round(h * 0.42) : Math.round(h * 0.53), textW);

  if (style.sub) {
    ctx.fillStyle = style.subColor ?? style.accent ?? style.fg;
    ctx.font = `600 ${Math.round(h * 0.2)}px ${style.font ?? 'Helvetica, Arial, sans-serif'}`;
    ctx.fillText(style.sub, textX, Math.round(h * 0.78), textW);
  }

  const tex = canvasTexture(canvas, true, false);
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.55,
    metalness: 0.06,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: 0.06,
    side: THREE.DoubleSide,
  });
}

function makeCabinBandMaterial(): THREE.MeshStandardMaterial {
  const w = 1024;
  const h = 144;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#0b0d0f';
  ctx.fillRect(0, 0, w, h);
  // Yellow T roundel
  ctx.strokeStyle = '#f2c21a';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(132, 72, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f2c21a';
  ctx.font = '800 62px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', 132, 74);
  // Wordmark
  ctx.fillStyle = '#f5f5f2';
  ctx.font = '700 66px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TELEFÉRICO DE GAIA', 214, 78, 780);
  const tex = canvasTexture(canvas, true, false);
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.5,
    metalness: 0.1,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: 0.07,
    side: THREE.DoubleSide,
  });
}

function makeCabinNumberMaterials(): THREE.MeshStandardMaterial[] {
  const mats: THREE.MeshStandardMaterial[] = [];
  for (let n = 1; n <= 12; n++) {
    const [canvas, ctx] = makeCanvas(96, 96);
    ctx.fillStyle = '#101214';
    ctx.fillRect(0, 0, 96, 96);
    ctx.fillStyle = '#f4f5f3';
    ctx.font = '800 64px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), 48, 52);
    const tex = canvasTexture(canvas, true, false);
    mats.push(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.5,
        metalness: 0.1,
        side: THREE.DoubleSide,
      })
    );
  }
  return mats;
}

function makeLogoMaterial(): THREE.MeshStandardMaterial {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#131518';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#f2c21a';
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#131518';
  ctx.font = '800 132px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', 128, 136);
  const tex = canvasTexture(canvas, true, false);
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.5,
    metalness: 0.05,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: 0.1,
    side: THREE.DoubleSide,
  });
}

function makeInfoBoardMaterial(): THREE.MeshStandardMaterial {
  const w = 640;
  const h = 400;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#0d1c33';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#f2c21a';
  ctx.fillRect(0, 0, w, 64);
  ctx.fillStyle = '#131518';
  ctx.font = '800 36px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PARTIDAS  ·  DEPARTURES', 18, 34);
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const y = 88 + r * 60;
    ctx.fillStyle = r % 2 === 0 ? 'rgba(40,66,104,0.75)' : 'rgba(22,42,72,0.75)';
    ctx.fillRect(12, y, w - 24, 48);
    ctx.fillStyle = '#eef2f6';
    ctx.font = '600 24px Helvetica, Arial, sans-serif';
    ctx.fillText(`TELEFÉRICO DE GAIA   ${String(10 + Math.floor(r * 0.75))}:${r % 2 === 0 ? '00' : '30'}`, 28, y + 25, 360);
    ctx.fillStyle = r % 2 === 0 ? '#7fd08a' : '#f2c21a';
    ctx.fillText(r % 2 === 0 ? 'EMBARQUE' : 'A EMBARCAR', 410, y + 25, 190);
  }
  ctx.fillStyle = '#f2c21a';
  ctx.fillRect(0, h - 18, w, 18);
  const tex = canvasTexture(canvas, true, false);
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.35,
    metalness: 0.1,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: 0.5,
  });
}

// ---------- PUBLIC API / EXPORTS

export function createTelefericoPalette(): TelefericoPalette {
  const conc = makeBoardConcreteMaps();
  const galv = makeGalvMaps();
  const deck = makeDeckMaps();
  const floor = makeFloorMaps();
  const solar = makeSolarMaps();
  const wood = makeWoodMaps();
  const hazardTex = makeHazardTexture();

  const band = makeCabinBandMaterial();

  return {
    concrete: new THREE.MeshStandardMaterial({
      map: conc.map,
      bumpMap: conc.bumpMap,
      bumpScale: 0.05,
      roughness: 0.88,
      metalness: 0.03,
    }),
    concreteDark: new THREE.MeshStandardMaterial({
      color: '#807e79',
      map: conc.map,
      bumpMap: conc.bumpMap,
      bumpScale: 0.06,
      roughness: 0.92,
      metalness: 0.02,
    }),
    concreteSmooth: new THREE.MeshStandardMaterial({
      map: conc.map,
      bumpMap: conc.bumpMap,
      bumpScale: 0.025,
      roughness: 0.82,
      metalness: 0.03,
    }),
    roofDeck: new THREE.MeshStandardMaterial({
      color: '#b9b8b4',
      map: floor.map,
      roughness: 0.86,
      metalness: 0.04,
    }),
    steelWhite: new THREE.MeshStandardMaterial({
      color: '#e9ecee',
      roughness: 0.42,
      metalness: 0.35,
    }),
    steelGalv: new THREE.MeshStandardMaterial({
      map: galv.map,
      bumpMap: galv.bumpMap,
      bumpScale: 0.025,
      roughness: 0.5,
      metalness: 0.55,
    }),
    steelDark: new THREE.MeshStandardMaterial({
      color: '#41474d',
      roughness: 0.48,
      metalness: 0.6,
    }),
    steelRed: new THREE.MeshStandardMaterial({
      color: '#b3242d',
      roughness: 0.4,
      metalness: 0.35,
    }),
    steelBlue: new THREE.MeshStandardMaterial({
      color: '#3c5670',
      roughness: 0.46,
      metalness: 0.5,
    }),
    aluminum: new THREE.MeshStandardMaterial({
      color: '#b6bbbf',
      roughness: 0.34,
      metalness: 0.72,
    }),
    cable: new THREE.MeshStandardMaterial({
      color: '#2c3034',
      roughness: 0.38,
      metalness: 0.75,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: '#18191b',
      roughness: 0.94,
      metalness: 0.02,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#8fb3c4',
      roughness: 0.06,
      metalness: 0.1,
      reflectivity: 0.85,
      envMapIntensity: 0.9,
      transparent: true,
      opacity: 0.19,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    glassCabin: new THREE.MeshPhysicalMaterial({
      color: '#6c8b9c',
      roughness: 0.05,
      metalness: 0.22,
      reflectivity: 0.9,
      envMapIntensity: 1.2,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    glassRail: new THREE.MeshPhysicalMaterial({
      color: '#a9c6d4',
      roughness: 0.05,
      metalness: 0.08,
      reflectivity: 0.8,
      envMapIntensity: 1.0,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    floorPlatform: new THREE.MeshStandardMaterial({
      map: floor.map,
      bumpMap: floor.bumpMap,
      bumpScale: 0.02,
      roughness: 0.78,
      metalness: 0.06,
    }),
    floorHall: new THREE.MeshStandardMaterial({
      map: conc.map,
      bumpMap: conc.bumpMap,
      bumpScale: 0.03,
      roughness: 0.86,
      metalness: 0.02,
    }),
    ceilingDeck: new THREE.MeshStandardMaterial({
      map: deck.map,
      bumpMap: deck.bumpMap,
      bumpScale: 0.04,
      roughness: 0.52,
      metalness: 0.5,
    }),
    solar: new THREE.MeshStandardMaterial({
      map: solar.map,
      bumpMap: solar.bumpMap,
      bumpScale: 0.02,
      roughness: 0.24,
      metalness: 0.55,
    }),
    yellow: new THREE.MeshStandardMaterial({
      color: '#e7b417',
      roughness: 0.62,
      metalness: 0.08,
    }),
    hazard: new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.62,
      metalness: 0.08,
    }),
    wood: new THREE.MeshStandardMaterial({
      map: wood.map,
      bumpMap: wood.bumpMap,
      bumpScale: 0.02,
      roughness: 0.72,
      metalness: 0.03,
    }),
    light: new THREE.MeshStandardMaterial({
      color: '#fff6e2',
      emissive: '#ffe9bf',
      emissiveIntensity: 0.95,
      roughness: 0.5,
    }),
    warmWindow: new THREE.MeshStandardMaterial({
      color: '#f2d8a4',
      emissive: '#e0ad5c',
      emissiveIntensity: 0.72,
      roughness: 0.5,
    }),
    screen: new THREE.MeshStandardMaterial({
      color: '#10233d',
      emissive: '#2d7fc4',
      emissiveIntensity: 0.8,
      roughness: 0.3,
      metalness: 0.1,
    }),
    cabinSilver: new THREE.MeshStandardMaterial({
      color: '#c2c6ca',
      roughness: 0.36,
      metalness: 0.68,
    }),
    cabinDark: new THREE.MeshStandardMaterial({
      color: '#23262a',
      roughness: 0.5,
      metalness: 0.42,
    }),
    cabinInner: new THREE.MeshStandardMaterial({
      color: '#3b3f43',
      roughness: 0.82,
      metalness: 0.1,
    }),
    cabinBand: band,
    cabinNumbers: makeCabinNumberMaterials(),
    logoSign: makeLogoMaterial(),
    signLower: makeSignMaterial('CAIS DE GAIA', {
      bg: '#1a1d21',
      fg: '#f4f3ee',
      accent: '#f2c21a',
      sub: 'ESTAÇÃO BAIXA · TELEFÉRICO DE GAIA',
      subColor: '#f2c21a',
    }),
    signUpper: makeSignMaterial('JARDIM DO MORRO', {
      bg: '#1a1d21',
      fg: '#f4f3ee',
      accent: '#f2c21a',
      sub: 'ESTAÇÃO ALTA · TELEFÉRICO DE GAIA',
      subColor: '#f2c21a',
    }),
    signTickets: makeSignMaterial('BILHETEIRA', {
      width: 768,
      height: 160,
      bg: '#15181b',
      fg: '#f4f2ec',
      accent: '#f2c21a',
      sub: 'BILLETS · TICKETS',
      subColor: '#f2c21a',
    }),
    signInfo: makeSignMaterial('TELEFÉRICO DE GAIA', {
      width: 1024,
      height: 192,
      bg: '#111417',
      fg: '#f5f5f2',
      accent: '#f2c21a',
      logo: true,
    }),
    infoBoard: makeInfoBoardMaterial(),
    ticketScreen: new THREE.MeshStandardMaterial({
      color: '#0e1b2c',
      emissive: '#2f74b5',
      emissiveIntensity: 0.7,
      roughness: 0.32,
      metalness: 0.1,
    }),
    foliage: new THREE.MeshStandardMaterial({
      color: '#3f6030',
      roughness: 0.94,
      metalness: 0.0,
    }),
  };
}
