/**
 * @file alfandegaNova.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Alfândega Nova do Porto Neoclassical customs house, courtyards, turrets, and gantry crane.
 *
 * @description
 * Builds the complete 184 m × 51.3 m Jean-François Colson & Eduardo Souto de Moura landmark
 * anchored to terrain at Rua Nova da Alfândega / Cais da Alfândega (rotY = -0.58): terrain-
 * conformed rusticated granite plinth; 13-bay 3-story Central Body with O-ring hipped roof
 * around a central skylight lightwell, South 3-portal Salão Nobre arcade with coat-of-arms
 * pediment, North single-portal Despachantes facade with clock pediment, 26 top-floor arched
 * windows with turned balustrade aprons, and blind middle-tier return arches; four recessed
 * 2-story courtyard connectors enclosing Pátio Poente and Pátio Nascente with zinc-and-glass
 * courtyard skylights; West & East 43 m warehouse wings with 4-bay granite-framed plaster end
 * walls, NW fire-escape stair, and SW/SE 4-story square Torreões; plus the South-West riveted
 * wrought-iron exterior gantry crane.
 *
 * @since 09/12/2026
 * @updated 11/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { instancedBoxes, placeAtTerrain, StrutBatch, V } from '../helpers.ts';

// ---------- TYPES

interface BoxItem {
  p: THREE.Vector3;
  ry?: number;
  rz?: number;
  s: [number, number, number];
}

interface RoofQuad {
  a: [number, number, number];
  b: [number, number, number];
  c: [number, number, number];
  d: [number, number, number];
}

interface AlfandegaPalette {
  graniteGround: THREE.MeshStandardMaterial;
  graniteUpper: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  blindInfill: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  skylightGlass: THREE.MeshPhysicalMaterial;
  frameWhite: THREE.MeshStandardMaterial;
  doorBlue: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  cobble: THREE.MeshStandardMaterial;
  coatOfArms: THREE.MeshStandardMaterial;
  clockDial: THREE.Material;
}

class AlfandegaBuilder {
  public readonly root: THREE.Group;
  public readonly pal: AlfandegaPalette;

  public readonly trimBoxes: BoxItem[] = [];
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly blindBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly frameWhiteBoxes: BoxItem[] = [];
  public readonly doorBlueBoxes: BoxItem[] = [];
  public readonly ironBoxes: BoxItem[] = [];
  public readonly ridgeBoxes: BoxItem[] = [];

  public readonly ironStruts = new StrutBatch();
  public readonly whiteMullions = new StrutBatch();
  public readonly balusterMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: AlfandegaPalette) {
    this.root = root;
    this.pal = pal;
  }

  public addBox(
    bucket: BoxItem[],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0
  ): void {
    bucket.push({ p: V(x, y, z), ry, rz, s: [w, h, d] });
  }

  public addFaceBox(
    bucket: BoxItem[],
    ox: number,
    oy: number,
    oz: number,
    faceRotY: number,
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    localRy = 0,
    localRz = 0
  ): void {
    const c = Math.cos(faceRotY);
    const s = Math.sin(faceRotY);
    const gx = ox + lx * c + lz * s;
    const gy = oy + ly;
    const gz = oz - lx * s + lz * c;
    bucket.push({ p: V(gx, gy, gz), ry: faceRotY + localRy, rz: localRz, s: [w, h, d] });
  }

  public addFaceStrut(
    batch: StrutBatch,
    ox: number,
    oy: number,
    oz: number,
    faceRotY: number,
    lx0: number,
    ly0: number,
    lz0: number,
    lx1: number,
    ly1: number,
    lz1: number,
    r: number
  ): void {
    const c = Math.cos(faceRotY);
    const s = Math.sin(faceRotY);
    batch.addCoords(
      ox + lx0 * c + lz0 * s,
      oy + ly0,
      oz - lx0 * s + lz0 * c,
      ox + lx1 * c + lz1 * s,
      oy + ly1,
      oz - lx1 * s + lz1 * c,
      r
    );
  }

  public addWorldUVBoxMesh(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    mat: THREE.Material,
    tileU = 4.2,
    tileV = 3.0,
    castShadow = true
  ): void {
    const w = Math.abs(x1 - x0);
    const h = Math.abs(y1 - y0);
    const d = Math.abs(z1 - z0);
    const cx = 0.5 * (x0 + x1);
    const cy = 0.5 * (y0 + y1);
    const cz = 0.5 * (z0 + z1);
    const geom = new THREE.BoxGeometry(w, h, d);
    applyWorldBoxUVs(geom, cx, cy, cz, tileU, tileV);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.root.add(mesh);
  }

  public addBaluster(x: number, yBottom: number, z: number, height = 0.72, radiusScale = 0.78): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.balusterMatrices.push(this.dummy.matrix.clone());
  }

  public addMesh(
    geom: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    ry = 0,
    rx = 0,
    castShadow = true
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.root.add(mesh);
    return mesh;
  }

  public finalize(): void {
    const batches: Array<[BoxItem[], THREE.Material, boolean]> = [
      [this.trimBoxes, this.pal.graniteTrim, true],
      [this.plasterBoxes, this.pal.plasterWall, true],
      [this.blindBoxes, this.pal.blindInfill, true],
      [this.frameWhiteBoxes, this.pal.frameWhite, true],
      [this.doorBlueBoxes, this.pal.doorBlue, true],
      [this.ironBoxes, this.pal.ironWork, true],
      [this.ridgeBoxes, this.pal.roofRidge, true],
      [this.glassBoxes, this.pal.windowGlass, false],
    ];
    for (const [items, mat, shadows] of batches) {
      if (items.length > 0) {
        this.root.add(instancedBoxes(mat, items, shadows));
      }
    }

    if (this.balusterMatrices.length > 0) {
      const balInst = new THREE.InstancedMesh(
        createBalusterGeometry(),
        this.pal.graniteTrim,
        this.balusterMatrices.length
      );
      this.balusterMatrices.forEach((m4, idx) => balInst.setMatrixAt(idx, m4));
      balInst.instanceMatrix.needsUpdate = true;
      balInst.castShadow = true;
      balInst.receiveShadow = true;
      this.root.add(balInst);
    }

    this.root.add(this.ironStruts.build(this.pal.ironWork, 6));
    const mullions = this.whiteMullions.build(this.pal.frameWhite, 4);
    mullions.castShadow = false;
    this.root.add(mullions);
  }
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

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create 2D context');
  return [canvas, ctx];
}

function makeGraniteMaps(rusticated: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(rusticated ? 311 : 619);

  const cols = rusticated ? 6 : 8;
  const rows = rusticated ? 8 : 12;
  const cw = size / cols;
  const rh = size / rows;

  // Authentic Alfândega contrast (im2 & im4): cleaner cool-grey rusticated ground vs weathered darker upper tiers
  const baseR = rusticated ? 156 : 114;
  const baseG = rusticated ? 153 : 110;
  const baseB = rusticated ? 145 : 102;

  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + xOff;
      const y = r * rh;
      const delta = (rand() - 0.5) * (rusticated ? 20 : 28);
      const warm = (rand() - 0.5) * 9;
      const rr = Math.min(255, Math.max(0, Math.round(baseR + delta + warm)));
      const gg = Math.min(255, Math.max(0, Math.round(baseG + delta)));
      const bb = Math.min(255, Math.max(0, Math.round(baseB + delta - warm * 0.6)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x, y, cw + 0.5, rh + 0.5);

      const bv = Math.round(166 + (rand() - 0.5) * 30);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw + 0.5, rh + 0.5);
    }
  }

  // Subtle vertical rain patina streaks on upper granite walls (visible in im2 & im4)
  if (!rusticated) {
    for (let i = 0; i < 42; i++) {
      const sx = rand() * size;
      const sw = 3 + rand() * 14;
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, 'rgba(34, 31, 27, 0.16)');
      grad.addColorStop(0.5, 'rgba(38, 35, 30, 0.05)');
      grad.addColorStop(1, 'rgba(34, 31, 27, 0.15)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx, 0, sw, size);
    }
  }

  // Crystalline granite grain speckles
  for (let i = 0; i < 14000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    const dark = rand() > 0.46;
    ctx.fillStyle = dark ? 'rgba(28,26,23,0.16)' : 'rgba(228,225,216,0.12)';
    ctx.fillRect(px, py, 2, 2);
    bCtx.fillStyle = dark ? 'rgba(72,72,72,0.22)' : 'rgba(218,218,218,0.18)';
    bCtx.fillRect(px, py, 2, 2);
  }

  // Drafted ashlar joints
  const jointCol = rusticated ? 'rgba(54,52,48,0.85)' : 'rgba(56,53,48,0.75)';
  const jointH = rusticated ? 3 : 2;
  for (let r = 0; r < rows; r++) {
    const y = Math.round(r * rh);
    ctx.fillStyle = jointCol;
    ctx.fillRect(0, y, size, jointH);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, y, size, jointH);
    if (rusticated) {
      ctx.fillStyle = 'rgba(235,232,224,0.26)';
      ctx.fillRect(0, y + jointH, size, 2);
    }

    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = 0; c <= cols; c++) {
      const vx = Math.round(((c * cw + xOff) % size + size) % size);
      ctx.fillStyle = jointCol;
      ctx.fillRect(vx, y, 2, Math.ceil(rh));
      bCtx.fillStyle = '#282828';
      bCtx.fillRect(vx, y, 2, Math.ceil(rh));
    }
  }

  const map = new THREE.CanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function makeTerracottaMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(909);

  const cols = 16;
  const rows = 12;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rh);
    const y1 = Math.round((r + 1) * rh);
    for (let c = 0; c < cols; c++) {
      const x0 = Math.round(c * cw);
      const x1 = Math.round((c + 1) * cw);
      const shift = (rand() - 0.5) * 24;
      const tr = Math.min(240, Math.max(100, Math.round(192 + shift)));
      const tg = Math.min(180, Math.max(58, Math.round(97 + shift * 0.6)));
      const tb = Math.min(140, Math.max(32, Math.round(57 + shift * 0.4)));

      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.72)},${Math.round(tg * 0.72)},${Math.round(tb * 0.72)})`);
      g.addColorStop(0.42, `rgb(${Math.min(255, Math.round(tr * 1.07))},${Math.min(255, Math.round(tg * 1.07))},${Math.min(255, Math.round(tb * 1.07))})`);
      g.addColorStop(1.0, `rgb(${Math.round(tr * 0.68)},${Math.round(tg * 0.68)},${Math.round(tb * 0.68)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);

      const bg = bCtx.createLinearGradient(x0, 0, x1, 0);
      bg.addColorStop(0.0, '#444');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1.0, '#3a3a3a');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }

    ctx.fillStyle = 'rgba(42,16,8,0.34)';
    ctx.fillRect(0, y0, size, 3);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(0, y0, size, 3);
  }

  // Organic pale lime-weathered patches matching im4 roof patina
  for (let i = 0; i < 16; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 28 + rand() * 54;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, pr);
    grad.addColorStop(0, 'rgba(208, 196, 182, 0.25)');
    grad.addColorStop(1, 'rgba(208, 196, 182, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function makeDoorBlueTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#5f7f91';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#2d3f4a';
  ctx.fillRect(126, 0, 4, 512);

  for (const lx of [18, 142]) {
    for (const [py, ph] of [
      [24, 128],
      [172, 168],
      [360, 120],
    ]) {
      ctx.fillStyle = '#496373';
      ctx.fillRect(lx, py, 96, ph);
      ctx.fillStyle = '#7596a9';
      ctx.fillRect(lx + 5, py + 5, 86, ph - 10);
      ctx.fillStyle = '#5a7889';
      ctx.fillRect(lx + 11, py + 11, 74, ph - 22);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeCoatOfArmsTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = '#6d6961';
  ctx.fillRect(0, 0, 512, 192);

  const rand = mulberry32(707);
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(30,28,25,0.16)' : 'rgba(195,190,180,0.12)';
    ctx.fillRect(rand() * 512, rand() * 192, 2, 2);
  }

  const cx = 256;
  const cy = 114;

  // Flanking sculptural laurel garlands & scrolls (im4)
  ctx.strokeStyle = '#3b3833';
  ctx.fillStyle = '#8b867d';
  ctx.lineWidth = 4;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 32, cy + 6);
    ctx.bezierCurveTo(cx + dir * 72, cy - 18, cx + dir * 108, cy + 32, cx + dir * 148, cy + 28);
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * (48 + k * 20), cy + 12 + Math.sin(k) * 8, 9, 5, dir * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Central Royal/Customs Shield & Crown relief
  ctx.fillStyle = '#8f8a80';
  ctx.strokeStyle = '#34312d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 28, cy - 28);
  ctx.lineTo(cx + 28, cy - 28);
  ctx.lineTo(cx + 26, cy + 12);
  ctx.quadraticCurveTo(cx, cy + 40, cx, cy + 40);
  ctx.quadraticCurveTo(cx, cy + 40, cx - 26, cy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy - 38, 17, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPalette(m: CityMaterials): AlfandegaPalette {
  const gGround = makeGraniteMaps(true);
  const gUpper = makeGraniteMaps(false);
  const roof = makeTerracottaMaps();
  const doorBlueTex = makeDoorBlueTexture();
  const coatTex = makeCoatOfArmsTexture();

  const graniteGround = new THREE.MeshStandardMaterial({
    map: gGround.map,
    bumpMap: gGround.bumpMap,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.03,
  });

  const graniteUpper = new THREE.MeshStandardMaterial({
    map: gUpper.map,
    bumpMap: gUpper.bumpMap,
    bumpScale: 0.035,
    roughness: 0.9,
    metalness: 0.03,
  });

  const graniteTrim = m.darkGranite.clone();
  graniteTrim.color.set('#7a756c');
  graniteTrim.roughness = 0.84;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#e5dfd3');
  plasterWall.roughness = 0.9;

  const blindInfill = new THREE.MeshStandardMaterial({
    color: '#8f7c66',
    roughness: 0.92,
    metalness: 0.0,
  });

  const roofClay = new THREE.MeshStandardMaterial({
    map: roof.map,
    bumpMap: roof.bumpMap,
    bumpScale: 0.05,
    roughness: 0.78,
    metalness: 0.04,
  });

  const roofRidge = new THREE.MeshStandardMaterial({
    color: '#b85b38',
    roughness: 0.76,
    metalness: 0.04,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2c36');
  windowGlass.roughness = 0.16;
  windowGlass.metalness = 0.36;

  const skylightGlass = m.stadiumTranslucent.clone();
  skylightGlass.color.set('#9ab4c4');
  skylightGlass.roughness = 0.22;
  skylightGlass.metalness = 0.16;
  skylightGlass.opacity = 0.74;

  const frameWhite = m.whitePlaster.clone();
  frameWhite.color.set('#ebe8df');
  frameWhite.roughness = 0.65;

  const doorBlue = new THREE.MeshStandardMaterial({
    map: doorBlueTex,
    roughness: 0.62,
    metalness: 0.06,
  });

  const cobble = m.calcada.clone();
  cobble.color.set('#9b958b');
  cobble.roughness = 0.9;

  const coatOfArms = new THREE.MeshStandardMaterial({
    map: coatTex,
    bumpMap: coatTex,
    bumpScale: 0.045,
    roughness: 0.86,
  });

  return {
    graniteGround,
    graniteUpper,
    graniteTrim,
    plasterWall,
    blindInfill,
    roofClay,
    roofRidge,
    windowGlass,
    skylightGlass,
    frameWhite,
    doorBlue,
    ironWork: m.wroughtIron,
    cobble,
    coatOfArms,
    clockDial: m.clockDial,
  };
}

function localTerrainDeltaY(
  group: THREE.Group,
  terrain: TerrainSystem,
  localX: number,
  localZ: number
): number {
  const cosR = Math.cos(group.rotation.y);
  const sinR = Math.sin(group.rotation.y);
  const wx = group.position.x + localX * cosR + localZ * sinR;
  const wz = group.position.z - localX * sinR + localZ * cosR;
  return terrain.sampleElevation(wx, wz) - group.position.y;
}

function applyWorldBoxUVs(
  geom: THREE.BufferGeometry,
  cx: number,
  cy: number,
  cz: number,
  tileU: number,
  tileV: number
): void {
  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const norm = geom.getAttribute('normal') as THREE.BufferAttribute;
  const uv = geom.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i) + cx;
    const py = pos.getY(i) + cy;
    const pz = pos.getZ(i) + cz;
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    if (nx >= ny && nx >= nz) {
      uv.setXY(i, pz / tileU, py / tileV);
    } else if (nz >= ny && nz >= nx) {
      uv.setXY(i, px / tileU, py / tileV);
    } else {
      uv.setXY(i, px / tileU, pz / tileU);
    }
  }
  uv.needsUpdate = true;
}

function createBalusterGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.085, 0.24),
    new THREE.Vector2(0.155, 0.44),
    new THREE.Vector2(0.14, 0.6),
    new THREE.Vector2(0.075, 0.78),
    new THREE.Vector2(0.135, 0.9),
    new THREE.Vector2(0.135, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

function createArchRingGeometry(innerR: number, outerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.absarc(0, 0, innerR, Math.PI, 0, true);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createPedimentTympanumGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

// Auto-oriented roof triangle & quad mesh builder with slope-aligned barrel tile UVs
function buildSlopedRoofMesh(
  quads: RoofQuad[],
  tris: Array<[ [number, number, number], [number, number, number], [number, number, number] ]> = [],
  tileU = 2.4,
  tileV = 2.4
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const UP = new THREE.Vector3(0, 1, 0);

  const pushTri = (
    p0Arr: [number, number, number],
    p1Arr: [number, number, number],
    p2Arr: [number, number, number]
  ): void => {
    const p0 = new THREE.Vector3(...p0Arr);
    const p1 = new THREE.Vector3(...p1Arr);
    const p2 = new THREE.Vector3(...p2Arr);
    const e1 = new THREE.Vector3().subVectors(p1, p0);
    const e2 = new THREE.Vector3().subVectors(p2, p0);
    const n = new THREE.Vector3().crossVectors(e1, e2);

    const a = p0;
    let b = p1;
    let c = p2;
    if (n.dot(UP) < 0) {
      b = p2;
      c = p1;
      n.negate();
    }
    if (n.lengthSq() < 1e-8) return;
    n.normalize();

    const tU = new THREE.Vector3().crossVectors(UP, n);
    if (tU.lengthSq() < 1e-4) tU.set(1, 0, 0);
    else tU.normalize();
    const tV = new THREE.Vector3().crossVectors(n, tU).normalize();

    for (const v of [a, b, c]) {
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(v.dot(tU) / tileU, v.dot(tV) / tileV);
    }
  };

  for (const q of quads) {
    pushTri(q.a, q.b, q.c);
    pushTri(q.a, q.c, q.d);
  }
  for (const t of tris) {
    pushTri(t[0], t[1], t[2]);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geom;
}

function addHipRoof(
  b: AlfandegaBuilder,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yEave: number,
  yRidge: number,
  inset: number
): void {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const cx = 0.5 * (x0 + x1);
  const cz = 0.5 * (z0 + z1);

  const quads: RoofQuad[] = [];
  const tris: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [];

  if (dx >= dz) {
    const rx0 = x0 + inset;
    const rx1 = x1 - inset;
    quads.push(
      { a: [x0, yEave, z1], b: [x1, yEave, z1], c: [rx1, yRidge, cz], d: [rx0, yRidge, cz] },
      { a: [x1, yEave, z0], b: [x0, yEave, z0], c: [rx0, yRidge, cz], d: [rx1, yRidge, cz] }
    );
    tris.push(
      [[x0, yEave, z0], [x0, yEave, z1], [rx0, yRidge, cz]],
      [[x1, yEave, z1], [x1, yEave, z0], [rx1, yRidge, cz]]
    );
    b.addBox(b.ridgeBoxes, cx, yRidge + 0.08, cz, rx1 - rx0 + 0.3, 0.18, 0.26);
    for (const [hx0, hz0, hx1, hz1] of [
      [x0, z0, rx0, cz],
      [x0, z1, rx0, cz],
      [x1, z0, rx1, cz],
      [x1, z1, rx1, cz],
    ]) {
      b.ironStruts.addCoords(hx0, yEave + 0.04, hz0, hx1, yRidge + 0.06, hz1, 0.075);
    }
  } else {
    const rz0 = z0 + inset;
    const rz1 = z1 - inset;
    quads.push(
      { a: [x0, yEave, z0], b: [x0, yEave, z1], c: [cx, yRidge, rz1], d: [cx, yRidge, rz0] },
      { a: [x1, yEave, z1], b: [x1, yEave, z0], c: [cx, yRidge, rz0], d: [cx, yRidge, rz1] }
    );
    tris.push(
      [[x1, yEave, z0], [x0, yEave, z0], [cx, yRidge, rz0]],
      [[x0, yEave, z1], [x1, yEave, z1], [cx, yRidge, rz1]]
    );
    b.addBox(b.ridgeBoxes, cx, yRidge + 0.08, cz, 0.26, 0.18, rz1 - rz0 + 0.3);
    for (const [hx0, hz0, hx1, hz1] of [
      [x0, z0, cx, rz0],
      [x1, z0, cx, rz0],
      [x0, z1, cx, rz1],
      [x1, z1, cx, rz1],
    ]) {
      b.ironStruts.addCoords(hx0, yEave + 0.04, hz0, hx1, yRidge + 0.06, hz1, 0.075);
    }
  }

  b.addMesh(buildSlopedRoofMesh(quads, tris), b.pal.roofClay);
}

// Perimeter granite cornice / stringcourse ring (never creates a solid plate cutting through roofs)
function addPerimeterBand(
  b: AlfandegaBuilder,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  depth = 0.65
): void {
  const cy = 0.5 * (y0 + y1);
  const h = y1 - y0;
  const w = x1 - x0;
  const d = z1 - z0;
  const cx = 0.5 * (x0 + x1);
  const cz = 0.5 * (z0 + z1);
  b.addBox(b.trimBoxes, cx, cy, z1 - depth * 0.5, w, h, depth);
  b.addBox(b.trimBoxes, cx, cy, z0 + depth * 0.5, w, h, depth);
  b.addBox(b.trimBoxes, x0 + depth * 0.5, cy, cz, depth, h, d - depth * 2);
  b.addBox(b.trimBoxes, x1 - depth * 0.5, cy, cz, depth, h, d - depth * 2);
}

function addArchedWindowOrPortal(
  b: AlfandegaBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  yBottom: number,
  width: number,
  rectHeight: number,
  opts: {
    isBlueDoor?: boolean;
    isBlindInfill?: boolean;
    hasBalustrade?: boolean;
    hasWhiteFrame?: boolean;
    hasFanlightSpokes?: boolean;
  } = {}
): void {
  const {
    isBlueDoor = false,
    isBlindInfill = false,
    hasBalustrade = false,
    hasWhiteFrame = true,
    hasFanlightSpokes = true,
  } = opts;

  const r = width * 0.5;
  const ySpring = yBottom + rectHeight;
  const midY = yBottom + rectHeight * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (px: number, py: number, pz: number): THREE.Vector3 =>
    V(ox + px * c + pz * s, oy + py, oz - px * s + pz * c);

  // Granite sill, side jambs & keystone
  if (!isBlueDoor) {
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom - 0.14, 0.12, width + 0.44, 0.24, 0.28);
  }
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (r + 0.12), midY, 0.1, 0.24, rectHeight, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (r + 0.12), midY, 0.1, 0.24, rectHeight, 0.2);

  // Turned stone balustrade apron beneath Central Body top-floor windows (im4)
  if (hasBalustrade) {
    const balBottom = yBottom - 0.94;
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, balBottom + 0.08, 0.11, width + 0.36, 0.16, 0.24);
    b.addFaceBox(b.ironBoxes, ox, oy, oz, faceRotY, lx, balBottom + 0.44, 0.02, width - 0.06, 0.66, 0.06);
    for (const frac of [-0.32, -0.11, 0.11, 0.32]) {
      const bp = toWorld(lx + frac * width, balBottom + 0.14, 0.13);
      b.addBaluster(bp.x, bp.y, bp.z, 0.66, 0.72);
    }
  }

  // Main infill: slate-blue paneled door, warm tan blind infill (im2), or dark glazing
  if (isBlueDoor) {
    b.addFaceBox(b.doorBlueBoxes, ox, oy, oz, faceRotY, lx, midY, 0.05, width - 0.08, rectHeight, 0.1);
  } else if (isBlindInfill) {
    b.addFaceBox(b.blindBoxes, ox, oy, oz, faceRotY, lx, midY, 0.05, width - 0.04, rectHeight, 0.1);
  } else {
    b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, midY, 0.04, width - 0.04, rectHeight, 0.08);
  }

  // Semicircular fanlight / arch fill
  const archFill = new THREE.CylinderGeometry(r, r, 0.1, 12, 1, false, 0, Math.PI);
  archFill.rotateZ(Math.PI / 2);
  archFill.rotateY(Math.PI / 2);
  const afPos = toWorld(lx, ySpring, 0.05);
  b.addMesh(
    archFill,
    isBlindInfill ? b.pal.blindInfill : b.pal.windowGlass,
    afPos.x,
    afPos.y,
    afPos.z,
    faceRotY,
    0,
    false
  );

  // Granite archivolt surround & keystone
  const ringPos = toWorld(lx, ySpring, 0.14);
  b.addMesh(createArchRingGeometry(r, r + 0.25, 0.22), b.pal.graniteTrim, ringPos.x, ringPos.y, ringPos.z, faceRotY);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ySpring + r + 0.14, 0.16, 0.34, 0.42, 0.24);

  // White casement sash mullions & semicircular radial fanlight spokes
  if (hasWhiteFrame && !isBlindInfill) {
    if (!isBlueDoor) {
      b.addFaceStrut(b.whiteMullions, ox, oy, oz, faceRotY, lx, yBottom + 0.04, 0.09, lx, ySpring, 0.09, 0.042);
      b.addFaceStrut(b.whiteMullions, ox, oy, oz, faceRotY, lx - r + 0.05, yBottom + rectHeight * 0.5, 0.09, lx + r - 0.05, yBottom + rectHeight * 0.5, 0.09, 0.036);
      b.addFaceStrut(b.whiteMullions, ox, oy, oz, faceRotY, lx - r + 0.05, yBottom + 0.04, 0.09, lx - r + 0.05, ySpring, 0.09, 0.036);
      b.addFaceStrut(b.whiteMullions, ox, oy, oz, faceRotY, lx + r - 0.05, yBottom + 0.04, 0.09, lx + r - 0.05, ySpring, 0.09, 0.036);
    }
    b.addFaceStrut(b.whiteMullions, ox, oy, oz, faceRotY, lx - r + 0.04, ySpring, 0.1, lx + r - 0.04, ySpring, 0.1, 0.045);

    if (hasFanlightSpokes) {
      for (const deg of [36, 72, 108, 144]) {
        const ang = (deg * Math.PI) / 180;
        b.addFaceStrut(
          b.whiteMullions,
          ox,
          oy,
          oz,
          faceRotY,
          lx,
          ySpring,
          0.1,
          lx + Math.cos(ang) * (r - 0.03),
          ySpring + Math.sin(ang) * (r - 0.03),
          0.1,
          0.03
        );
      }
    }
  }
}

function addRectWindowOrPortal(
  b: AlfandegaBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  yBottom: number,
  width: number,
  height: number,
  mode: 'darkWindow' | 'darkPortal' | 'lightDoor' = 'darkWindow'
): void {
  const midY = yBottom + height * 0.5;
  if (mode !== 'darkPortal' && mode !== 'lightDoor') {
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom - 0.11, 0.11, width + 0.38, 0.2, 0.22);
  }
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom + height + 0.14, 0.1, width + 0.42, 0.28, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom + height + 0.16, 0.15, 0.3, 0.34, 0.18);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (width * 0.5 + 0.1), midY, 0.08, 0.2, height, 0.16);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (width * 0.5 + 0.1), midY, 0.08, 0.2, height, 0.16);

  if (mode === 'darkPortal') {
    b.addFaceBox(b.ironBoxes, ox, oy, oz, faceRotY, lx, midY, 0.04, width, height, 0.1);
  } else if (mode === 'lightDoor') {
    b.addFaceBox(b.frameWhiteBoxes, ox, oy, oz, faceRotY, lx, midY, 0.05, width, height, 0.1);
    b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, yBottom + height * 0.72, 0.09, width - 0.26, height * 0.36, 0.06);
  } else {
    b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, midY, 0.04, width, height, 0.08);
    b.addFaceStrut(b.ironStruts, ox, oy, oz, faceRotY, lx, yBottom + 0.04, 0.09, lx, yBottom + height - 0.04, 0.09, 0.032);
    b.addFaceStrut(b.ironStruts, ox, oy, oz, faceRotY, lx - width * 0.46, midY, 0.09, lx + width * 0.46, midY, 0.09, 0.032);
  }
}

function buildCentralBody(b: AlfandegaBuilder, plinthBotY: number): void {
  // Structural O-ring mass enclosing central inner lightwell (x in [-11.5, 11.5], z in [-3.5, 3.5])
  const ranges: Array<[number, number, number, number]> = [
    [-31.0, 31.0, 3.5, 25.0],
    [-31.0, 31.0, -25.0, -3.5],
    [-31.0, -11.5, -3.5, 3.5],
    [11.5, 31.0, -3.5, 3.5],
  ];
  for (const [x0, x1, z0, z1] of ranges) {
    b.addWorldUVBoxMesh(x0, x1, plinthBotY, 5.2, z0, z1, b.pal.graniteGround, 4.2, 3.0);
    b.addWorldUVBoxMesh(x0, x1, 5.2, 15.6, z0, z1, b.pal.graniteUpper, 4.0, 2.8);
  }

  // Plinth curb, stringcourses & projecting top cornice around Central Body
  addPerimeterBand(b, -31.22, 31.22, -25.22, 25.22, plinthBotY, 0.82, 0.45);
  addPerimeterBand(b, -31.18, 31.18, -25.18, 25.18, 5.05, 5.38, 0.4);
  addPerimeterBand(b, -31.18, 31.18, -25.18, 25.18, 9.15, 9.52, 0.42);
  addPerimeterBand(b, -31.48, 31.48, -25.48, 25.48, 15.35, 15.92, 0.72);
  addPerimeterBand(b, -31.54, 31.54, -25.54, 25.54, 15.88, 16.05, 0.14);

  // Projecting 3-Bay Central Avant-Corps (North & South) + Triangular Pediments
  for (const sgn of [1, -1]) {
    const z0 = sgn === 1 ? 25.0 : -25.65;
    const z1 = sgn === 1 ? 25.65 : -25.0;
    b.addWorldUVBoxMesh(-8.4, 8.4, plinthBotY, 5.2, z0, z1, b.pal.graniteGround, 4.2, 3.0);
    b.addWorldUVBoxMesh(-8.4, 8.4, 5.2, 15.6, z0, z1, b.pal.graniteUpper, 4.0, 2.8);

    const zMid = sgn === 1 ? 25.4 : -25.4;
    b.addBox(b.trimBoxes, 0, (plinthBotY + 0.82) * 0.5, zMid, 17.3, 0.82 - plinthBotY, 0.95);
    b.addBox(b.trimBoxes, 0, 5.22, zMid, 17.2, 0.34, 0.9);
    b.addBox(b.trimBoxes, 0, 9.34, zMid, 17.2, 0.38, 0.9);
    b.addBox(b.trimBoxes, 0, 15.64, zMid + 0.12 * sgn, 17.8, 0.58, 1.15);

    // Coupled pilasters framing the 3 central bays
    for (const px of [-8.05, -2.55, 2.55, 8.05]) {
      b.addBox(b.trimBoxes, px, 8.1, zMid + 0.25 * sgn, 0.7, 14.6, 0.42);
    }

    // Neoclassical triangular pediment + raking molding
    const faceRot = sgn === 1 ? 0 : Math.PI;
    const zPed = 25.68 * sgn;
    b.addMesh(
      createPedimentTympanumGeometry(17.7, 3.75, 0.55),
      b.pal.graniteUpper,
      0,
      15.9,
      zPed,
      faceRot
    );
    const pedLen = Math.hypot(8.95, 3.85);
    const pedAng = Math.atan2(3.85, 8.95);
    b.addBox(b.trimBoxes, -4.45, 17.82, zPed + 0.12 * sgn, pedLen, 0.42, 0.62, 0, pedAng);
    b.addBox(b.trimBoxes, 4.45, 17.82, zPed + 0.12 * sgn, pedLen, 0.42, 0.62, 0, -pedAng);

    // Pediment Emblem: South = Coat of Arms relief (im4); North = Circular Clock (im2)
    if (sgn === 1) {
      const plaque = new THREE.PlaneGeometry(8.0, 2.65);
      b.addMesh(plaque, b.pal.coatOfArms, 0, 17.32, zPed + 0.3, 0, 0, false);
    } else {
      const bezel = new THREE.TorusGeometry(1.18, 0.14, 8, 22);
      b.addMesh(bezel, b.pal.graniteTrim, 0, 17.38, zPed - 0.3, Math.PI);
      const clock = new THREE.CircleGeometry(1.1, 22);
      b.addMesh(clock, b.pal.clockDial, 0, 17.38, zPed - 0.32, Math.PI, 0, false);
    }

    // Terracotta gabled roof spur linking pediment behind cornice into main roof slope
    const zBack = 18.8 * sgn;
    const spurQuads: RoofQuad[] = [
      { a: [-7.6, 15.92, zPed], b: [-4.2, 17.9, zBack], c: [0, 19.48, zBack], d: [0, 19.48, zPed] },
      { a: [7.6, 15.92, zPed], b: [0, 19.48, zPed], c: [0, 19.48, zBack], d: [4.2, 17.9, zBack] },
    ];
    b.addMesh(buildSlopedRoofMesh(spurQuads), b.pal.roofClay);
    b.ironStruts.addCoords(0, 19.52, zPed, 0, 19.52, zBack, 0.08);
  }

  // O-Ring Terracotta Hipped Roof (8 mitered slopes) + Central Inner Lightwell Skylight
  const xo = 31.42;
  const zo = 25.42;
  const xr = 21.6;
  const zr = 14.5;
  const xi = 11.5;
  const zi = 3.5;
  const ye = 15.92;
  const yr = 21.35;

  const oRingQuads: RoofQuad[] = [
    { a: [-xo, ye, zo], b: [xo, ye, zo], c: [xr, yr, zr], d: [-xr, yr, zr] },
    { a: [xo, ye, -zo], b: [-xo, ye, -zo], c: [-xr, yr, -zr], d: [xr, yr, -zr] },
    { a: [-xo, ye, -zo], b: [-xo, ye, zo], c: [-xr, yr, zr], d: [-xr, yr, -zr] },
    { a: [xo, ye, zo], b: [xo, ye, -zo], c: [xr, yr, -zr], d: [xr, yr, zr] },
    // Inner lightwell roof slopes descending to central skylight
    { a: [-xr, yr, zr], b: [xr, yr, zr], c: [xi, ye, zi], d: [-xi, ye, zi] },
    { a: [xr, yr, -zr], b: [-xr, yr, -zr], c: [-xi, ye, -zi], d: [xi, ye, -zi] },
    { a: [-xr, yr, -zr], b: [-xr, yr, zr], c: [-xi, ye, zi], d: [-xi, ye, -zi] },
    { a: [xr, yr, zr], b: [xr, yr, -zr], c: [xi, ye, -zi], d: [xi, ye, zi] },
  ];
  b.addMesh(buildSlopedRoofMesh(oRingQuads), b.pal.roofClay);

  b.addBox(b.ridgeBoxes, 0, yr + 0.08, zr, xr * 2 + 0.2, 0.18, 0.28);
  b.addBox(b.ridgeBoxes, 0, yr + 0.08, -zr, xr * 2 + 0.2, 0.18, 0.28);
  b.addBox(b.ridgeBoxes, -xr, yr + 0.08, 0, 0.28, 0.18, zr * 2 + 0.2);
  b.addBox(b.ridgeBoxes, xr, yr + 0.08, 0, 0.28, 0.18, zr * 2 + 0.2);
  for (const [hx, hz, rx, rz] of [
    [-xo, zo, -xr, zr],
    [xo, zo, xr, zr],
    [-xo, -zo, -xr, -zr],
    [xo, -zo, xr, -zr],
  ]) {
    b.ironStruts.addCoords(hx, ye + 0.04, hz, rx, yr + 0.06, rz, 0.085);
  }

  // Central inner lightwell pitched glass skylight (y = 15.6..16.85)
  b.addBox(b.ironBoxes, 0, 15.65, 0, 22.8, 0.5, 6.8);
  b.addMesh(
    buildSlopedRoofMesh([
      { a: [-11.4, 15.9, 3.4], b: [11.4, 15.9, 3.4], c: [10.0, 16.85, 0], d: [-10.0, 16.85, 0] },
      { a: [11.4, 15.9, -3.4], b: [-11.4, 15.9, -3.4], c: [-10.0, 16.85, 0], d: [10.0, 16.85, 0] },
    ]),
    b.pal.skylightGlass,
    0,
    0,
    0,
    0,
    0,
    false
  );
  b.ironStruts.addCoords(-10.0, 16.88, 0, 10.0, 16.88, 0, 0.12);

  // Central Body 13 Facade Bays (5 + 3 + 5) on South & North + Downspouts & Pilasters
  const bayXs = [-27.6, -23.1, -18.8, -14.5, -10.4, -5.05, 0.0, 5.05, 10.4, 14.5, 18.8, 23.1, 27.6];
  const pilasterXs = [-30.6, -25.35, -16.65, -8.1, 8.1, 16.65, 25.35, 30.6];

  for (const sgn of [1, -1]) {
    const isSouth = sgn === 1;
    const faceRot = isSouth ? 0 : Math.PI;

    for (const px of pilasterXs) {
      const zFace = (Math.abs(px) < 9 ? 25.65 : 25.0) * sgn;
      b.addBox(b.trimBoxes, px, 8.1, zFace + 0.06 * sgn, 0.68, 14.55, 0.22);
    }
    for (const dx of [-25.35, -12.45, 12.45, 25.35]) {
      b.addBox(b.ironBoxes, dx, 8.0, 25.14 * sgn, 0.14, 15.8, 0.14);
    }

    for (let i = 0; i < bayXs.length; i++) {
      const bx = bayXs[i];
      const lx = isSouth ? bx : -bx;
      const inCenter = i >= 5 && i <= 7;
      const wallZ = (inCenter ? 25.65 : 25.0) * sgn;

      // Top floor (Sala do Arquivo): 13 tall arched windows with turned stone balustrade aprons
      addArchedWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 10.75, 2.05, 2.35, {
        hasBalustrade: true,
        hasWhiteFrame: true,
        hasFanlightSpokes: true,
      });

      if (inCenter && isSouth) {
        // 3 monumental double-height arched portals (Salão Nobre)
        addArchedWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 0.15, 2.75, 6.0, {
          isBlueDoor: true,
          hasWhiteFrame: true,
          hasFanlightSpokes: true,
        });
      } else if (inCenter && !isSouth) {
        if (i === 6) {
          // 1 grand central portal on North street facade (Sala dos Despachantes, im2)
          addArchedWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 0.15, 2.9, 6.2, {
            isBlueDoor: true,
            hasWhiteFrame: true,
            hasFanlightSpokes: true,
          });
        } else {
          addRectWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 1.25, 1.75, 3.1, 'darkWindow');
          addRectWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 5.75, 1.75, 2.55, 'darkWindow');
        }
      } else {
        addRectWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 5.75, 1.75, 2.55, 'darkWindow');
        if (isSouth && (i === 0 || i === 12)) {
          addRectWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 0.08, 2.85, 4.15, 'darkPortal');
        } else if (isSouth && (i === 2 || i === 10)) {
          addRectWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 0.12, 1.85, 3.95, 'lightDoor');
        } else {
          addRectWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 1.25, 1.75, 3.05, 'darkWindow');
        }
      }
    }
  }

  // Central Body West & East Return Walls (2 projecting bays with blind middle arches seen in im2 + courtyard bays)
  for (const sgnX of [-1, 1]) {
    const wallX = 31.0 * sgnX;
    const sideRot = sgnX === 1 ? Math.PI / 2 : -Math.PI / 2;

    for (const sideZ of [17.7, 22.2, -17.7, -22.2]) {
      const lx = sgnX === 1 ? -sideZ : sideZ;
      addArchedWindowOrPortal(b, wallX, 0, 0, sideRot, lx, 10.75, 2.05, 2.35, {
        hasBalustrade: true,
        hasWhiteFrame: true,
        hasFanlightSpokes: true,
      });
      addArchedWindowOrPortal(b, wallX, 0, 0, sideRot, lx, 5.75, 1.85, 1.75, {
        isBlindInfill: true,
        hasWhiteFrame: false,
        hasFanlightSpokes: false,
      });
    }

    for (const cz of [-3.2, 0.0, 3.2]) {
      const lx = sgnX === 1 ? -cz : cz;
      addArchedWindowOrPortal(b, wallX, 0, 0, sideRot, lx, 10.75, 1.9, 2.35, {
        hasBalustrade: false,
        hasWhiteFrame: true,
        hasFanlightSpokes: true,
      });
    }
  }
}

function buildWarehouseWingsAndTurrets(b: AlfandegaBuilder, plinthBotY: number): void {
  for (const sx of [-1, 1]) {
    const x0 = sx === -1 ? -92.0 : 49.0;
    const x1 = sx === -1 ? -49.0 : 92.0;

    b.addWorldUVBoxMesh(x0, x1, plinthBotY, 4.45, -23.5, 23.5, b.pal.graniteGround, 4.2, 3.0);
    b.addWorldUVBoxMesh(x0, x1, 4.45, 12.45, -23.5, 23.5, b.pal.graniteUpper, 4.0, 2.8);

    addPerimeterBand(b, x0 - 0.18, x1 + 0.18, -23.68, 23.68, plinthBotY, 0.78, 0.4);
    addPerimeterBand(b, x0 - 0.14, x1 + 0.14, -23.64, 23.64, 4.3, 4.62, 0.36);
    addPerimeterBand(b, x0 - 0.12, x1 + 0.12, -23.62, 23.62, 8.28, 8.58, 0.34);
    addPerimeterBand(b, x0 - 0.42, x1 + 0.42, -23.92, 23.92, 12.2, 12.68, 0.65);

    addHipRoof(b, x0 - 0.42, x1 + 0.42, -23.92, 23.92, 12.68, 17.0, 20.5);

    // 8 bays along South & North granite facades of warehouse wings
    for (let k = 0; k < 8; k++) {
      const bx = x0 + 3.85 + k * 5.04;
      for (const sz of [1, -1]) {
        const wallZ = 23.5 * sz;
        const faceRot = sz === 1 ? 0 : Math.PI;
        const lx = sz === 1 ? bx : -bx;
        addRectWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 1.15, 1.55, 2.5, 'darkWindow');
        addRectWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 5.15, 1.55, 2.4, 'darkWindow');
        addRectWindowOrPortal(b, 0, 0, wallZ, faceRot, lx, 9.15, 1.55, 2.25, 'darkWindow');
      }
    }

    for (let k = 0; k <= 8; k++) {
      const px = x0 + 1.32 + k * 5.04;
      for (const sz of [1, -1]) {
        b.addBox(b.trimBoxes, px, 6.49, 23.54 * sz, 0.56, 11.42, 0.18);
      }
    }

    // Iconic 4-bay granite pilaster grid + recessed off-white plaster panels (im3 & im4)
    const endWalls: Array<[number, number]> =
      sx === -1
        ? [
            [-92.0, -1],
            [-49.0, 1],
          ]
        : [
            [92.0, 1],
            [49.0, -1],
          ];
    for (const [wx, outX] of endWalls) {
      const sideRot = outX === 1 ? Math.PI / 2 : -Math.PI / 2;
      for (const pz of [-23.1, -11.55, 0.0, 11.55, 23.1]) {
        b.addBox(b.trimBoxes, wx, 6.49, pz, 0.36, 11.42, 0.96);
      }
      for (const bz of [-17.32, -5.78, 5.78, 17.32]) {
        for (const [y0, y1] of [
          [0.92, 4.2],
          [4.75, 8.15],
          [8.72, 12.05],
        ]) {
          b.addBox(b.plasterBoxes, wx + outX * 0.06, 0.5 * (y0 + y1), bz, 0.1, y1 - y0, 9.9);
        }
        if (Math.abs(wx) > 80 && Math.abs(bz) > 10) {
          const lx = outX === 1 ? -bz : bz;
          addRectWindowOrPortal(b, wx + outX * 0.1, 0, 0, sideRot, lx, 9.6, 1.05, 1.25, 'darkWindow');
        }
      }
    }

    // Monumental 4-Story Square Corner Turrets (Torreões) on SW & SE riverside corners
    const tx0 = sx === -1 ? -92.15 : 84.25;
    const tx1 = sx === -1 ? -84.25 : 92.15;
    const tz0 = 15.65;
    const tz1 = 23.75;
    const tcx = 0.5 * (tx0 + tx1);
    const tcz = 0.5 * (tz0 + tz1);

    b.addWorldUVBoxMesh(tx0, tx1, 12.45, 16.45, tz0, tz1, b.pal.graniteUpper, 3.5, 2.5);
    for (const qx of [tx0 + 0.45, tx1 - 0.45]) {
      for (const qz of [tz0 + 0.45, tz1 - 0.45]) {
        b.addBox(b.trimBoxes, qx, 14.45, qz, 1.1, 4.0, 1.1);
      }
    }
    b.addBox(b.plasterBoxes, tcx, 14.45, tcz, 8.02, 3.0, 5.8);
    b.addBox(b.plasterBoxes, tcx, 14.45, tcz, 5.6, 3.0, 8.22);

    // Turret arched upper windows
    addArchedWindowOrPortal(b, 0, 0, tz1 + 0.06, 0, tcx, 13.3, 1.65, 1.45, {
      hasWhiteFrame: true,
      hasFanlightSpokes: true,
    });
    const outerFaceX = sx === -1 ? tx0 - 0.06 : tx1 + 0.06;
    const outerRot = sx === -1 ? -Math.PI / 2 : Math.PI / 2;
    addArchedWindowOrPortal(b, outerFaceX, 0, 0, outerRot, sx === -1 ? tcz : -tcz, 13.3, 1.65, 1.45, {
      hasWhiteFrame: true,
      hasFanlightSpokes: true,
    });

    addPerimeterBand(b, tx0 - 0.35, tx1 + 0.35, tz0 - 0.35, tz1 + 0.35, 16.2, 16.65, 0.55);
    const pyrPeak: [number, number, number] = [tcx, 19.35, tcz];
    const p00: [number, number, number] = [tx0 - 0.38, 16.65, tz0 - 0.38];
    const p10: [number, number, number] = [tx1 + 0.38, 16.65, tz0 - 0.38];
    const p11: [number, number, number] = [tx1 + 0.38, 16.65, tz1 + 0.38];
    const p01: [number, number, number] = [tx0 - 0.38, 16.65, tz1 + 0.38];
    b.addMesh(
      buildSlopedRoofMesh([], [
        [p00, p10, pyrPeak],
        [p10, p11, pyrPeak],
        [p11, p01, pyrPeak],
        [p01, p00, pyrPeak],
      ]),
      b.pal.roofClay
    );
    for (const cPt of [p00, p10, p11, p01]) {
      b.ironStruts.addCoords(cPt[0], cPt[1] + 0.04, cPt[2], pyrPeak[0], pyrPeak[1] + 0.05, pyrPeak[2], 0.075);
    }
  }

  // Exterior steel fire-escape staircase on NW corner of West Wing (im3 bottom-left)
  for (const sy of [4.3, 8.3]) {
    b.addBox(b.ironBoxes, -92.65, sy, -18.0, 1.3, 0.2, 5.0);
    b.addBox(b.ironBoxes, -93.25, sy + 0.52, -18.0, 0.1, 1.05, 5.0);
  }
  b.ironStruts.addCoords(-92.7, 0.2, -16.0, -92.7, 4.3, -20.0, 0.1);
  b.ironStruts.addCoords(-92.7, 4.3, -16.0, -92.7, 8.3, -20.0, 0.1);
}

function buildConnectorsAndCourtyards(b: AlfandegaBuilder, plinthBotY: number): void {
  for (const [x0, x1] of [
    [-49.0, -31.0],
    [31.0, 49.0],
  ]) {
    for (const [z0, z1] of [
      [6.5, 15.5],
      [-15.5, -6.5],
    ]) {
      b.addWorldUVBoxMesh(x0, x1, plinthBotY, 4.35, z0, z1, b.pal.graniteGround, 4.2, 3.0);
      b.addWorldUVBoxMesh(x0, x1, 4.35, 8.75, z0, z1, b.pal.graniteUpper, 4.0, 2.8);
      addPerimeterBand(b, x0, x1, z0 - 0.16, z1 + 0.16, plinthBotY, 0.72, 0.35);
      addPerimeterBand(b, x0, x1, z0 - 0.14, z1 + 0.14, 4.2, 4.5, 0.32);
      addPerimeterBand(b, x0, x1, z0 - 0.35, z1 + 0.35, 8.52, 8.95, 0.55);

      addHipRoof(b, x0, x1, z0 - 0.35, z1 + 0.35, 8.95, 11.45, 4.6);

      // 6 bays per connector facing South/North + courtyard-facing windows
      const isSouthConn = z0 > 0;
      const wallZ = isSouthConn ? z1 : z0;
      const outRot = isSouthConn ? 0 : Math.PI;
      for (let k = 0; k < 6; k++) {
        const bx = x0 + 1.5 + k * 3.0;
        const lx = isSouthConn ? bx : -bx;
        const isDoor = k === 1 || k === 4;
        addRectWindowOrPortal(
          b,
          0,
          0,
          wallZ,
          outRot,
          lx,
          isDoor ? 0.1 : 1.1,
          isDoor ? 1.5 : 1.3,
          isDoor ? 3.2 : 2.3,
          isDoor ? 'lightDoor' : 'darkWindow'
        );
        addRectWindowOrPortal(b, 0, 0, wallZ, outRot, lx, 5.1, 1.3, 2.25, 'darkWindow');
      }

      const innerZ = isSouthConn ? z0 : z1;
      const inRot = isSouthConn ? Math.PI : 0;
      for (let k = 0; k < 5; k++) {
        const bx = x0 + 2.2 + k * 3.4;
        const lx = isSouthConn ? -bx : bx;
        addRectWindowOrPortal(b, 0, 0, innerZ, inRot, lx, 1.1, 1.3, 2.3, 'darkWindow');
        addRectWindowOrPortal(b, 0, 0, innerZ, inRot, lx, 5.1, 1.3, 2.25, 'darkWindow');
      }
    }

    // Souto Moura modern zinc-and-glass skylight gallery inside Pátio Poente & Pátio Nascente (im3 & im4)
    const cxMid = 0.5 * (x0 + x1);
    b.addBox(b.ironBoxes, cxMid, 4.42, -1.9, 15.6, 0.25, 7.8);
    for (let rx = x0 + 2.2; rx <= x1 - 2.2; rx += 3.4) {
      b.addBox(b.ironBoxes, rx, 2.25, -5.5, 0.2, 4.3, 0.2);
      b.addBox(b.ironBoxes, rx, 2.25, 1.8, 0.2, 4.3, 0.2);
    }
    b.addMesh(
      buildSlopedRoofMesh([
        { a: [x0 + 1.2, 4.55, 2.0], b: [x1 - 1.2, 4.55, 2.0], c: [x1 - 1.2, 6.2, -1.9], d: [x0 + 1.2, 6.2, -1.9] },
        { a: [x1 - 1.2, 4.55, -5.8], b: [x0 + 1.2, 4.55, -5.8], c: [x0 + 1.2, 6.2, -1.9], d: [x1 - 1.2, 6.2, -1.9] },
      ]),
      b.pal.skylightGlass,
      0,
      0,
      0,
      0,
      0,
      false
    );
    b.ironStruts.addCoords(x0 + 1.2, 6.24, -1.9, x1 - 1.2, 6.24, -1.9, 0.09);
    b.addBox(b.ironBoxes, cxMid, 6.32, -1.9, 13.0, 0.26, 0.4);
  }
}

function buildExteriorGantryCrane(b: AlfandegaBuilder, plinthBotY: number): void {
  // Riveted wrought-iron exterior loading crane structure in front of SW connector (im3)
  const colXs = [-46.8, -40.2, -33.6];
  const colZs = [16.8, 25.0];

  for (const cx of colXs) {
    for (const cz of colZs) {
      b.ironStruts.addCoords(cx, plinthBotY, cz, cx, 10.6, cz, 0.22);
    }
    b.ironStruts.addCoords(cx, 0.8, colZs[0], cx, 5.4, colZs[1], 0.09);
    b.ironStruts.addCoords(cx, 5.4, colZs[0], cx, 0.8, colZs[1], 0.09);
    b.ironStruts.addCoords(cx, 5.4, colZs[0], cx, 9.8, colZs[1], 0.09);
    b.ironStruts.addCoords(cx, 9.8, colZs[0], cx, 5.4, colZs[1], 0.09);

    b.ironStruts.addCoords(cx, 9.9, 15.6, cx, 9.9, 29.8, 0.14);
    b.ironStruts.addCoords(cx, 10.8, 15.6, cx, 10.8, 29.2, 0.13);
    for (let zt = 16.5; zt < 28.5; zt += 2.4) {
      b.ironStruts.addCoords(cx, 9.9, zt, cx, 10.8, zt + 2.4, 0.075);
      b.ironStruts.addCoords(cx, 10.8, zt, cx, 9.9, zt + 2.4, 0.075);
    }

    b.ironStruts.addCoords(cx, 13.0, 21.5, cx, 10.8, 29.0, 0.065);
    b.ironStruts.addCoords(cx, 10.8, 16.2, cx, 13.0, 21.5, 0.085);
    b.ironStruts.addCoords(cx, 10.8, 25.0, cx, 13.0, 21.5, 0.085);
  }

  for (const gz of [16.8, 25.0, 29.2]) {
    b.ironStruts.addCoords(-48.5, 10.35, gz, -32.2, 10.35, gz, 0.16);
  }
  b.addBox(b.ironBoxes, -40.25, 11.2, 26.6, 2.5, 1.0, 2.0);
  b.ironStruts.addCoords(-48.4, 0.1, 22.8, -48.4, 5.2, 17.5, 0.16);
}

function buildCourtyardsAndPlinthApron(b: AlfandegaBuilder, plinthBotY: number): void {
  // Cobble courtyard floors + continuous granite terrace apron anchored safely below riverbank slope
  b.addWorldUVBoxMesh(-49.0, -31.0, plinthBotY, 0.14, -6.5, 6.5, b.pal.cobble, 3.0, 3.0, false);
  b.addWorldUVBoxMesh(31.0, 49.0, plinthBotY, 0.14, -6.5, 6.5, b.pal.cobble, 3.0, 3.0, false);
  b.addWorldUVBoxMesh(-11.5, 11.5, plinthBotY, 0.14, -3.5, 3.5, b.pal.cobble, 3.0, 3.0, false);
  b.addWorldUVBoxMesh(-93.2, 93.2, plinthBotY, 0.1, -26.4, 26.4, b.pal.cobble, 4.0, 4.0, false);
}

// ---------- PUBLIC API / EXPORTS

export function buildAlfandega(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  // Aligned parallel to Douro quay (ribeiraQuayCoords) & Rua Nova da Alfândega at Património Cultural centroid
  const g = placeAtTerrain(-8.62162, 41.14308, terrain, -0.58);
  g.name = 'alfandega-nova';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, -92.0, -23.5),
    localTerrainDeltaY(g, terrain, -92.0, 23.5),
    localTerrainDeltaY(g, terrain, 0.0, -25.5),
    localTerrainDeltaY(g, terrain, 0.0, 25.5),
    localTerrainDeltaY(g, terrain, 92.0, -23.5),
    localTerrainDeltaY(g, terrain, 92.0, 23.5)
  );
  const plinthBotY = Math.min(-3.0, minLocalDeltaY - 1.4);

  const pal = createPalette(m);
  const b = new AlfandegaBuilder(g, pal);

  buildCourtyardsAndPlinthApron(b, plinthBotY);
  buildCentralBody(b, plinthBotY);
  buildWarehouseWingsAndTurrets(b, plinthBotY);
  buildConnectorsAndCourtyards(b, plinthBotY);
  buildExteriorGantryCrane(b, plinthBotY);

  b.finalize();
  return g;
}
