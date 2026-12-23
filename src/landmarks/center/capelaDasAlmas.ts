/**
 * @file capelaDasAlmas.ts
 *
 * @version 2.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Capela das Almas (Capela de Santa Catarina) Neoclassical/Baroque chapel.
 *
 * @description
 * Builds the complete early-18th-century / 1801 / 1929 landmark anchored to terrain at the NE
 * corner of Rua de Santa Catarina and Rua de Fernandes Tomás (rotY = -0.26): terrain-conformed
 * dressed granite plinth; two-bay West main facade with left supporting aisle (iron-gated door
 * and barred horizontal window), central paneled double doors with bottom ear-scrolls and broken
 * circular pediment framing an azulejo cartouche, Amândio Silva's stained-glass choir window with
 * circular pediment, and azulejo triangular tympanum housing the 3D royal-crowned bipartite coat
 * of arms flanked by urn finials and summit stone cross; NW two-story azulejo Bell Tower with
 * open-through 4-arch belfry, hanging bronze bell on timber yoke with clapper and iron straps,
 * balustraded varandim, 4 corner pyramid pinnacles, ogee cupola, and iron cross; 3-bay South
 * Nave and stepped-down 3-window Chancel/Sacristy clad in Eduardo Leite's 1929 cobalt-blue
 * narrative azulejo panels with aligned 3D recessed granite window reveals, under-eave corbels,
 * rainwater downspouts, watertight dual-pitched terracotta roofs, and plastered/granite North
 * and East (Travessa das Almas) elevations.
 *
 * @since 09/12/2026
 * @updated 12/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { instancedBoxes, placeAtTerrain, StrutBatch, V } from '../helpers.ts';

// ---------- CONSTANTS

const X_WEST = -12.5;
const X_MID = 2.5;
const X_EAST = 12.5;

const Z_NORTH = -6.9;
const Z_NORTH_B2 = -6.5;
const Z_MID_PIL_CENTER = -2.2;
const Z_SOUTH = 6.9;

const PLINTH_TOP_Y = 1.05;
const NAVE_WALL_TOP_Y = 11.45;
const NAVE_CORNICE_TOP_Y = 12.15;
const CHANCEL_WALL_TOP_Y = 9.45;
const CHANCEL_CORNICE_TOP_Y = 10.0;

const MAIN_CENTER_Z = 2.175;
const LEFT_CENTER_Z = -4.375;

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

interface WallHoleSpec {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface CapelaPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  cupolaPlaster: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  woodDoor: THREE.MeshStandardMaterial;
  stainedGlass: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  pavingApron: THREE.MeshStandardMaterial;
  coatOfArms: THREE.MeshStandardMaterial;
  bellYoke: THREE.MeshStandardMaterial;
  azFrontLeftCol: THREE.MeshStandardMaterial;
  azFrontRightCol: THREE.MeshStandardMaterial;
  azFrontLeftBay: THREE.MeshStandardMaterial;
  azFrontSpandrel: THREE.MeshStandardMaterial;
  azFrontCartouche: THREE.MeshStandardMaterial;
  azFrontTympanum: THREE.MeshStandardMaterial;
  azTowerFrieze: THREE.MeshStandardMaterial;
  azTowerBelfry: THREE.MeshStandardMaterial;
  azSouthNave: THREE.MeshStandardMaterial;
  azSouthChancel: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bronze: THREE.Material;
}

class CapelaBuilder {
  public readonly root: THREE.Group;
  public readonly pal: CapelaPalette;

  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly woodBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly ridgeBoxes: BoxItem[] = [];
  public readonly yokeBoxes: BoxItem[] = [];

  public readonly ironStruts = new StrutBatch();
  public readonly windowMullions = new StrutBatch();
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly urnMatrices: THREE.Matrix4[] = [];
  public readonly pinnacleMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: CapelaPalette) {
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
    tileU = 3.8,
    tileV = 2.8,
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

  public addUrn(x: number, yBottom: number, z: number, height = 1.65, radiusScale = 0.52): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.urnMatrices.push(this.dummy.matrix.clone());
  }

  public addPinnacle(x: number, yBottom: number, z: number, height = 1.85, radiusScale = 0.44): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, Math.PI / 4, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.pinnacleMatrices.push(this.dummy.matrix.clone());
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
      [this.bodyBoxes, this.pal.graniteBody, true],
      [this.trimBoxes, this.pal.graniteTrim, true],
      [this.darkBoxes, this.pal.graniteDark, true],
      [this.plasterBoxes, this.pal.plasterWall, true],
      [this.woodBoxes, this.pal.woodDoor, true],
      [this.ridgeBoxes, this.pal.roofRidge, true],
      [this.yokeBoxes, this.pal.bellYoke, true],
      [this.glassBoxes, this.pal.windowGlass, false],
      [this.recessBoxes, this.pal.recessDark, false],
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

    if (this.urnMatrices.length > 0) {
      const urnInst = new THREE.InstancedMesh(
        createUrnFinialGeometry(),
        this.pal.graniteTrim,
        this.urnMatrices.length
      );
      this.urnMatrices.forEach((m4, idx) => urnInst.setMatrixAt(idx, m4));
      urnInst.instanceMatrix.needsUpdate = true;
      urnInst.castShadow = true;
      urnInst.receiveShadow = true;
      this.root.add(urnInst);
    }

    if (this.pinnacleMatrices.length > 0) {
      const pinInst = new THREE.InstancedMesh(
        createPyramidPinnacleGeometry(),
        this.pal.graniteTrim,
        this.pinnacleMatrices.length
      );
      this.pinnacleMatrices.forEach((m4, idx) => pinInst.setMatrixAt(idx, m4));
      pinInst.instanceMatrix.needsUpdate = true;
      pinInst.castShadow = true;
      pinInst.receiveShadow = true;
      this.root.add(pinInst);
    }

    this.root.add(this.ironStruts.build(this.pal.ironWork, 5));
    const mullions = this.windowMullions.build(this.pal.ironWork, 4);
    mullions.castShadow = false;
    this.root.add(mullions);
  }
}

// ---------- HELPER FUNCTIONS: NOISE & CANVAS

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

function applyNormalizedPlanarUVs(
  geom: THREE.BufferGeometry,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number
): void {
  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const uv = geom.getAttribute('uv') as THREE.BufferAttribute;
  const spanX = Math.max(1e-4, xMax - xMin);
  const spanY = Math.max(1e-4, yMax - yMin);
  for (let i = 0; i < pos.count; i++) {
    const u = Math.min(1, Math.max(0, (pos.getX(i) - xMin) / spanX));
    const v = Math.min(1, Math.max(0, (pos.getY(i) - yMin) / spanY));
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

// ---------- PROCEDURAL GRANITE, TERRACOTTA, DOOR, VITRAL & COAT OF ARMS TEXTURES

function makeCapelaGraniteMaps(isPlinth: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(isPlinth ? 1780 : 1801);

  const cols = isPlinth ? 6 : 8;
  const rows = isPlinth ? 4 : 12;
  const cw = size / cols;
  const rh = size / rows;

  const baseR = isPlinth ? 168 : 148;
  const baseG = isPlinth ? 161 : 140;
  const baseB = isPlinth ? 148 : 128;

  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + xOff;
      const y = r * rh;
      const delta = (rand() - 0.5) * 20;
      const warm = (rand() - 0.5) * 8;
      const rr = Math.min(255, Math.max(0, Math.round(baseR + delta + warm)));
      const gg = Math.min(255, Math.max(0, Math.round(baseG + delta)));
      const bb = Math.min(255, Math.max(0, Math.round(baseB + delta - warm * 0.5)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x, y, cw + 0.5, rh + 0.5);

      const bv = Math.round(166 + (rand() - 0.5) * 24);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw + 0.5, rh + 0.5);
    }
  }

  for (let i = 0; i < 38; i++) {
    const sx = rand() * size;
    const sw = 4 + rand() * 14;
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(38, 34, 29, 0.16)');
    grad.addColorStop(0.55, 'rgba(38, 34, 29, 0.04)');
    grad.addColorStop(1, 'rgba(38, 34, 29, 0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, sw, size);
  }

  for (let i = 0; i < 12000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctx.fillStyle = rand() > 0.48 ? 'rgba(30,27,24,0.14)' : 'rgba(232,226,214,0.10)';
    ctx.fillRect(px, py, 2, 2);
  }

  ctx.fillStyle = 'rgba(54,49,42,0.72)';
  bCtx.fillStyle = '#2a2a2a';
  for (let r = 0; r < rows; r++) {
    const y = Math.round(r * rh);
    ctx.fillRect(0, y, size, 2);
    bCtx.fillRect(0, y, size, 2);
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = 0; c <= cols; c++) {
      const vx = Math.round(((c * cw + xOff) % size + size) % size);
      ctx.fillRect(vx, y, 2, Math.ceil(rh));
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

function makeTerracottaTileMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1929);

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
      const tr = Math.min(225, Math.max(95, Math.round(168 + shift)));
      const tg = Math.min(155, Math.max(52, Math.round(78 + shift * 0.55)));
      const tb = Math.min(120, Math.max(30, Math.round(47 + shift * 0.35)));

      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.7)},${Math.round(tg * 0.7)},${Math.round(tb * 0.7)})`);
      g.addColorStop(0.45, `rgb(${Math.min(255, Math.round(tr * 1.08))},${Math.min(255, Math.round(tg * 1.08))},${Math.min(255, Math.round(tb * 1.08))})`);
      g.addColorStop(1.0, `rgb(${Math.round(tr * 0.66)},${Math.round(tg * 0.66)},${Math.round(tb * 0.66)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);

      const bg = bCtx.createLinearGradient(x0, 0, x1, 0);
      bg.addColorStop(0.0, '#404040');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1.0, '#363636');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }
    ctx.fillStyle = 'rgba(42,16,8,0.34)';
    ctx.fillRect(0, y0, size, 3);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(0, y0, size, 3);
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

function makeMainDoorMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 1024;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);

  ctx.fillStyle = '#252b29';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#181c1b';
  ctx.fillRect(251, 0, 10, h);
  bCtx.fillStyle = '#b8b8b8';
  bCtx.fillRect(250, 0, 12, h);

  ctx.fillStyle = '#333937';
  ctx.fillRect(10, 268, w - 20, 14);
  bCtx.fillStyle = '#dcdcdc';
  bCtx.fillRect(10, 268, w - 20, 14);

  for (const lx of [28, 276]) {
    const pw = 208;
    ctx.fillStyle = '#1d2221';
    ctx.fillRect(lx, 32, pw, 212);
    ctx.strokeStyle = '#3e4643';
    ctx.lineWidth = 6;
    ctx.strokeRect(lx + 10, 42, pw - 20, 192);
    bCtx.fillStyle = '#505050';
    bCtx.fillRect(lx + 10, 42, pw - 20, 192);

    const rcx = lx + pw * 0.5;
    const rcy = 138;
    for (let p = 0; p < 16; p++) {
      const ang = (p / 16) * Math.PI * 2;
      ctx.fillStyle = '#3d4542';
      bCtx.fillStyle = '#d4d4d4';
      ctx.beginPath();
      ctx.ellipse(rcx + Math.cos(ang) * 30, rcy + Math.sin(ang) * 30, 18, 7, ang, 0, Math.PI * 2);
      ctx.fill();
      bCtx.beginPath();
      bCtx.ellipse(rcx + Math.cos(ang) * 30, rcy + Math.sin(ang) * 30, 18, 7, ang, 0, Math.PI * 2);
      bCtx.fill();
    }
    ctx.fillStyle = '#48514e';
    ctx.beginPath();
    ctx.arc(rcx, rcy, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1c2120';
    ctx.fillRect(lx, 312, pw, 470);
    ctx.strokeStyle = '#39403e';
    ctx.lineWidth = 6;
    ctx.strokeRect(lx + 12, 324, pw - 24, 446);
    ctx.fillStyle = '#2d3331';
    ctx.fillRect(lx + 24, 338, pw - 48, 418);
    ctx.strokeStyle = '#444c4a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(rcx, 547, 26, 46, 0, 0, Math.PI * 2);
    ctx.stroke();

    bCtx.fillStyle = '#585858';
    bCtx.fillRect(lx + 12, 324, pw - 24, 446);
    bCtx.fillStyle = '#b4b4b4';
    bCtx.fillRect(lx + 24, 338, pw - 48, 418);
    bCtx.fillStyle = '#dcdcdc';
    bCtx.beginPath();
    bCtx.ellipse(rcx, 547, 24, 44, 0, 0, Math.PI * 2);
    bCtx.fill();

    ctx.fillStyle = '#1c2120';
    ctx.fillRect(lx, 808, pw, 186);
    ctx.strokeStyle = '#39403e';
    ctx.lineWidth = 6;
    ctx.strokeRect(lx + 12, 820, pw - 24, 162);
    ctx.fillStyle = '#38403d';
    ctx.beginPath();
    ctx.arc(rcx, 901, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function makeStainedGlassTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const [canvas, ctx] = makeCanvas(w, h);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#273440');
  bg.addColorStop(0.45, '#3b4a52');
  bg.addColorStop(0.75, '#47362f');
  bg.addColorStop(1.0, '#361612');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(195, 208, 190, 0.34)';
  ctx.lineWidth = 4;
  for (const r of [26, 48, 72]) {
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.28, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < 9; i++) {
    const fx = 16 + i * 28;
    const fh = 58 + ((i * 21) % 36);
    const fGrad = ctx.createLinearGradient(fx, h, fx, h - fh);
    fGrad.addColorStop(0.0, '#b0291c');
    fGrad.addColorStop(0.58, '#d45826');
    fGrad.addColorStop(1.0, 'rgba(220, 138, 52, 0.12)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(fx - 14, h);
    ctx.quadraticCurveTo(fx - 6, h - fh * 0.55, fx + (i % 2 === 0 ? 4 : -4), h - fh);
    ctx.quadraticCurveTo(fx + 10, h - fh * 0.5, fx + 14, h);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = '#14181a';
  ctx.lineWidth = 5;
  for (let c = 1; c < 3; c++) {
    const gx = (c / 3) * w;
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let r = 1; r < 5; r++) {
    const gy = (r / 5) * h;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeCoatOfArmsMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#aba294';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.fillStyle = '#b9b0a1';
  ctx.strokeStyle = '#756d61';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 86, 106, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  bCtx.fillStyle = '#cfcfcf';
  bCtx.strokeStyle = '#484848';
  bCtx.lineWidth = 9;
  bCtx.beginPath();
  bCtx.ellipse(cx, cy, 86, 106, 0, 0, Math.PI * 2);
  bCtx.fill();
  bCtx.stroke();

  // Subtle carved relief lines (soft granite contrast instead of stark black strokes)
  ctx.strokeStyle = '#7c7366';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 96);
  ctx.lineTo(cx, cy + 96);
  ctx.stroke();

  // Left half: St. Francis crossed arms
  ctx.strokeStyle = '#786f62';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx - 52, cy + 38);
  ctx.lineTo(cx - 16, cy - 36);
  ctx.moveTo(cx - 16, cy + 38);
  ctx.lineTo(cx - 52, cy - 36);
  ctx.stroke();

  // Right half: St. Catherine spoked wheel & sword
  ctx.strokeStyle = '#786f62';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx + 38, cy + 12, 28, 0, Math.PI * 2);
  ctx.stroke();
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + 38, cy + 12);
    ctx.lineTo(cx + 38 + Math.cos(a) * 28, cy + 12 + Math.sin(a) * 28);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx + 38, cy - 62);
  ctx.lineTo(cx + 38, cy + 56);
  ctx.stroke();

  const map = new THREE.CanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

// ---------- PAINTERLY EDUARDO LEITE 1929 AZULEJO TEXTURES

function paintPuttoWinged(ctx: CanvasRenderingContext2D, cx: number, cy: number, sc = 1.0): void {
  ctx.fillStyle = 'rgba(28, 69, 138, 0.58)';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + sgn * 8 * sc, cy);
    ctx.bezierCurveTo(cx + sgn * 24 * sc, cy - 22 * sc, cx + sgn * 48 * sc, cy - 12 * sc, cx + sgn * 42 * sc, cy + 4 * sc);
    ctx.bezierCurveTo(cx + sgn * 32 * sc, cy + 12 * sc, cx + sgn * 16 * sc, cy + 6 * sc, cx + sgn * 8 * sc, cy + 4 * sc);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#edf1f6';
  ctx.strokeStyle = 'rgba(23, 60, 126, 0.82)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 8.5 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function paintBaroqueOrnamentFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  withPutti = true
): void {
  // Rich outer cobalt scroll framing band without flat single-line outlines
  const pad = Math.min(28, w * 0.08);
  ctx.fillStyle = 'rgba(26, 67, 138, 0.16)';
  ctx.fillRect(x, y, w, pad);
  ctx.fillRect(x, y + h - pad, w, pad);
  ctx.fillRect(x, y + pad, pad, h - pad * 2);
  ctx.fillRect(x + w - pad, y + pad, pad, h - pad * 2);

  ctx.strokeStyle = '#184289';
  ctx.lineWidth = Math.max(4, w * 0.016);
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  ctx.strokeStyle = '#2f65b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + pad, y + pad, w - pad * 2, h - pad * 2);

  // Acanthus scroll garlands along border edges
  ctx.fillStyle = 'rgba(27, 68, 138, 0.56)';
  for (let yy = y + pad + 18; yy < y + h - pad - 12; yy += 30) {
    for (const sx of [x + pad * 0.5, x + w - pad * 0.5]) {
      ctx.beginPath();
      ctx.ellipse(sx, yy, pad * 0.34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let xx = x + pad + 18; xx < x + w - pad - 12; xx += 32) {
    for (const sy of [y + pad * 0.5, y + h - pad * 0.5]) {
      ctx.beginPath();
      ctx.ellipse(xx, sy, 12, pad * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (withPutti && w > 170) {
    paintPuttoWinged(ctx, x + w * 0.5, y + pad * 0.72, 0.85);
    paintPuttoWinged(ctx, x + pad * 1.15, y + h - pad * 0.85, 0.8);
    paintPuttoWinged(ctx, x + w - pad * 1.15, y + h - pad * 0.85, 0.8);
  }
}

function paintSoftAtmosphericWash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  visionX: number,
  visionY: number,
  rayTargetX?: number,
  rayTargetY?: number
): void {
  // Soft feathered radial sky/cloud atmosphere (zero sharp rectangular edges!)
  const rad = Math.max(w, h) * 0.55;
  const wash = ctx.createRadialGradient(visionX, visionY, 10, visionX, visionY, rad);
  wash.addColorStop(0.0, 'rgba(246, 249, 253, 0.96)');
  wash.addColorStop(0.45, 'rgba(78, 125, 188, 0.22)');
  wash.addColorStop(0.85, 'rgba(48, 92, 160, 0.14)');
  wash.addColorStop(1.0, 'rgba(48, 92, 160, 0.0)');
  ctx.fillStyle = wash;
  ctx.fillRect(x, y, w, h);

  // Delicate sunbeam washes
  ctx.strokeStyle = 'rgba(34, 78, 145, 0.18)';
  ctx.lineWidth = 2;
  if (rayTargetX !== undefined && rayTargetY !== undefined) {
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(visionX, visionY);
      ctx.lineTo(rayTargetX + k * 14, rayTargetY + k * 6);
      ctx.stroke();
    }
  } else {
    for (let a = -0.95; a <= 0.95; a += 0.18) {
      ctx.beginPath();
      ctx.moveTo(visionX, visionY);
      ctx.lineTo(visionX + Math.sin(a) * w * 0.36, visionY + Math.cos(a) * h * 0.36);
      ctx.stroke();
    }
  }

  // Fluffy layered Baroque clouds
  for (const [ox, oy, r] of [
    [-34, 10, 32],
    [34, 10, 32],
    [0, -8, 36],
  ]) {
    const cg = ctx.createRadialGradient(visionX + ox, visionY + oy, 4, visionX + ox, visionY + oy, r);
    cg.addColorStop(0.0, 'rgba(248, 251, 254, 0.96)');
    cg.addColorStop(0.75, 'rgba(68, 114, 178, 0.22)');
    cg.addColorStop(1.0, 'rgba(68, 114, 178, 0.0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(visionX + ox, visionY + oy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBaroqueCartouche(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number
): void {
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.58);
  g.addColorStop(0.0, '#f3f6fa');
  g.addColorStop(0.72, 'rgba(224, 232, 245, 0.92)');
  g.addColorStop(1.0, 'rgba(28, 70, 140, 0.42)');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#184289';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Scrolled C-volutes hugging cartouche ends
  ctx.strokeStyle = '#2d62b5';
  ctx.lineWidth = 2.5;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + sgn * (w * 0.44), cy, h * 0.28, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintDrapedSaint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sc: number,
  kneeling = false,
  withHalo = false
): void {
  // Naturalistic billowing robe folds (curved shoulders, sleeves, soft gradient shading)
  const rob = ctx.createLinearGradient(x - 20 * sc, y - 46 * sc, x + 20 * sc, y + 34 * sc);
  rob.addColorStop(0.0, 'rgba(34, 77, 148, 0.85)');
  rob.addColorStop(0.55, 'rgba(24, 59, 120, 0.72)');
  rob.addColorStop(1.0, 'rgba(65, 112, 178, 0.58)');
  ctx.fillStyle = rob;

  ctx.beginPath();
  if (kneeling) {
    ctx.moveTo(x - 26 * sc, y + 22 * sc);
    ctx.bezierCurveTo(x - 22 * sc, y - 4 * sc, x - 14 * sc, y - 28 * sc, x, y - 34 * sc);
    ctx.bezierCurveTo(x + 12 * sc, y - 28 * sc, x + 16 * sc, y - 4 * sc, x + 22 * sc, y + 22 * sc);
    ctx.quadraticCurveTo(x, y + 28 * sc, x - 26 * sc, y + 22 * sc);
  } else {
    ctx.moveTo(x - 16 * sc, y + 34 * sc);
    ctx.bezierCurveTo(x - 18 * sc, y + 4 * sc, x - 14 * sc, y - 26 * sc, x, y - 36 * sc);
    ctx.bezierCurveTo(x + 14 * sc, y - 26 * sc, x + 18 * sc, y + 4 * sc, x + 16 * sc, y + 34 * sc);
    ctx.quadraticCurveTo(x, y + 39 * sc, x - 16 * sc, y + 34 * sc);
  }
  ctx.closePath();
  ctx.fill();

  // Subtle highlight drapery folds
  ctx.strokeStyle = 'rgba(238, 243, 250, 0.55)';
  ctx.lineWidth = 2 * sc;
  ctx.beginPath();
  ctx.moveTo(x - 4 * sc, y - 22 * sc);
  ctx.quadraticCurveTo(x - 8 * sc, y + 4 * sc, x - 5 * sc, y + 22 * sc);
  ctx.moveTo(x + 5 * sc, y - 18 * sc);
  ctx.quadraticCurveTo(x + 9 * sc, y + 6 * sc, x + 7 * sc, y + 22 * sc);
  ctx.stroke();

  if (withHalo) {
    ctx.strokeStyle = 'rgba(28, 69, 138, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 44 * sc, 13 * sc, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#eff3f8';
  ctx.strokeStyle = '#184084';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y - 44 * sc, 7 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function paintRollingTerrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  yHorizon: number,
  w: number,
  yBot: number
): void {
  const g = ctx.createLinearGradient(0, yHorizon, 0, yBot);
  g.addColorStop(0.0, 'rgba(54, 98, 165, 0.24)');
  g.addColorStop(0.6, 'rgba(34, 74, 138, 0.32)');
  g.addColorStop(1.0, 'rgba(34, 74, 138, 0.08)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, yBot);
  ctx.lineTo(x, yHorizon + 22);
  ctx.bezierCurveTo(x + w * 0.3, yHorizon - 18, x + w * 0.65, yHorizon + 24, x + w, yHorizon);
  ctx.lineTo(x + w, yBot);
  ctx.closePath();
  ctx.fill();
}

function paintBaroqueWindowCollar(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const cx = 0.5 * (x0 + x1);
  const padX = (x1 - x0) * 0.58;
  const padTop = 64;
  const padBot = 68;

  // Feathered cobalt acanthus scroll halo around the window reveal
  const g = ctx.createRadialGradient(cx, 0.5 * (y0 + y1), (x1 - x0) * 0.35, cx, 0.5 * (y0 + y1), (x1 - x0) * 1.15);
  g.addColorStop(0.0, 'rgba(24, 65, 136, 0.34)');
  g.addColorStop(0.75, 'rgba(38, 84, 158, 0.16)');
  g.addColorStop(1.0, 'rgba(38, 84, 158, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(x0 - padX * 1.2, y0 - padTop * 1.2, (x1 - x0) + padX * 2.4, (y1 - y0) + padTop + padBot);

  ctx.strokeStyle = '#174086';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x0 - padX * 0.55, y0 - 10);
  ctx.bezierCurveTo(x0 - padX, y0 - padTop, cx - 30, y0 - padTop * 1.1, cx, y0 - padTop * 0.92);
  ctx.bezierCurveTo(cx + 30, y0 - padTop * 1.1, x1 + padX, y0 - padTop, x1 + padX * 0.55, y0 - 10);
  ctx.lineTo(x1 + padX * 0.68, y1 + 14);
  ctx.bezierCurveTo(x1 + padX * 0.85, y1 + padBot, cx + 22, y1 + padBot, cx, y1 + padBot * 0.82);
  ctx.bezierCurveTo(cx - 22, y1 + padBot, x0 - padX * 0.85, y1 + padBot, x0 - padX * 0.68, y1 + 14);
  ctx.closePath();
  ctx.stroke();

  paintPuttoWinged(ctx, cx, y0 - padTop * 0.58, 0.92);
  paintPuttoWinged(ctx, x0 - padX * 0.52, y0 + 16, 0.72);
  paintPuttoWinged(ctx, x1 + padX * 0.52, y0 + 16, 0.72);
  paintBaroqueCartouche(ctx, cx, y1 + padBot * 0.42, (x1 - x0) * 0.85, 32);
}

function finalizeAzulejoMaps(
  cCol: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tileCols: number,
  tileRows: number,
  seed: number
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);
  const rand = mulberry32(seed);

  bCtx.fillStyle = '#c4c4c4';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#323232';
  rCtx.fillRect(0, 0, w, h);

  const cellW = w / tileCols;
  const cellH = h / tileRows;

  for (let r = 0; r < tileRows; r++) {
    const ty = r * cellH;
    for (let c = 0; c < tileCols; c++) {
      const tx = c * cellW;
      const tint = (rand() - 0.5) * 14;
      ctx.fillStyle =
        tint > 0
          ? `rgba(255,255,255,${(tint / 255).toFixed(3)})`
          : `rgba(24,48,92,${(-tint / 255).toFixed(3)})`;
      ctx.fillRect(tx, ty, cellW + 0.5, cellH + 0.5);
    }
  }

  ctx.strokeStyle = 'rgba(60, 82, 114, 0.24)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#626262';
  bCtx.lineWidth = 1.2;
  rCtx.strokeStyle = '#888888';
  rCtx.lineWidth = 1.2;

  for (let c = 0; c <= tileCols; c++) {
    const gx = Math.round(c * cellW);
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    bCtx.beginPath(); bCtx.moveTo(gx, 0); bCtx.lineTo(gx, h); bCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(gx, 0); rCtx.lineTo(gx, h); rCtx.stroke();
  }
  for (let r = 0; r <= tileRows; r++) {
    const gy = Math.round(r * cellH);
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    bCtx.beginPath(); bCtx.moveTo(0, gy); bCtx.lineTo(w, gy); bCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(0, gy); rCtx.lineTo(w, gy); rCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;

  return { map, bumpMap, roughnessMap };
}

function makeAzulejoMaterialFromPainter(
  w: number,
  h: number,
  tileCols: number,
  tileRows: number,
  seed: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.MeshStandardMaterial {
  const [cCol, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#edf1f6';
  ctx.fillRect(0, 0, w, h);
  paint(ctx, w, h);
  const maps = finalizeAzulejoMaps(cCol, ctx, w, h, tileCols, tileRows, seed);
  return new THREE.MeshStandardMaterial({
    map: maps.map,
    bumpMap: maps.bumpMap,
    bumpScale: 0.018,
    roughnessMap: maps.roughnessMap,
    roughness: 0.25,
    metalness: 0.05,
  });
}

function paintFrontMainLeftPanel(ctx: CanvasRenderingContext2D, w: number): void {
  // Upper Half: Almas do Purgatório
  paintSoftAtmosphericWash(ctx, 20, 36, w - 40, 480, w * 0.5, 195);
  paintRollingTerrain(ctx, 28, 390, w - 56, 500);
  paintBaroqueOrnamentFrame(ctx, 10, 14, w - 20, 514, true);
  paintBaroqueCartouche(ctx, w * 0.5, 72, 175, 48);
  paintDrapedSaint(ctx, w * 0.5, 195, 0.92, false, true);
  for (const px of [w * 0.28, w * 0.5, w * 0.72]) {
    paintDrapedSaint(ctx, px, 390, 0.78, true, false);
  }

  // Lower Half: Stigmatization of St. Francis of Assisi
  paintSoftAtmosphericWash(ctx, 20, 560, w - 40, 680, w * 0.7, 650, w * 0.34, 860);
  paintRollingTerrain(ctx, 28, 920, w - 56, 1180);
  paintBaroqueOrnamentFrame(ctx, 10, 540, w - 20, 722, true);
  paintBaroqueCartouche(ctx, w * 0.5, 590, 165, 44);
  paintPuttoWinged(ctx, w * 0.7, 650, 1.32);
  paintDrapedSaint(ctx, w * 0.34, 920, 1.36, true, true);
  paintDrapedSaint(ctx, w * 0.68, 960, 1.05, true, false);
  paintBaroqueCartouche(ctx, w * 0.5, 1185, 155, 52);
}

function paintFrontMainRightPanel(ctx: CanvasRenderingContext2D, w: number): void {
  // Upper Half: Adoration of the Blessed Sacrament / Monstrance
  paintSoftAtmosphericWash(ctx, 20, 36, w - 40, 480, w * 0.5, 250);
  paintRollingTerrain(ctx, 28, 390, w - 56, 500);
  paintBaroqueOrnamentFrame(ctx, 10, 14, w - 20, 514, true);
  paintBaroqueCartouche(ctx, w * 0.5, 72, 165, 48);
  ctx.strokeStyle = '#173f84';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w * 0.5, 255, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#19458e';
  ctx.fillRect(w * 0.5 - 6, 295, 12, 74);
  ctx.fillRect(w * 0.5 - 24, 364, 48, 12);
  paintDrapedSaint(ctx, w * 0.27, 360, 0.94, true, false);
  paintDrapedSaint(ctx, w * 0.73, 360, 0.94, true, false);

  // Lower Half: Coronation of St. Catherine
  paintSoftAtmosphericWash(ctx, 20, 560, w - 40, 680, w * 0.5, 670);
  paintRollingTerrain(ctx, 28, 920, w - 56, 1180);
  paintBaroqueOrnamentFrame(ctx, 10, 540, w - 20, 722, true);
  paintBaroqueCartouche(ctx, w * 0.5, 590, 165, 44);
  paintDrapedSaint(ctx, w * 0.48, 920, 1.3, true, true);
  paintDrapedSaint(ctx, w * 0.28, 860, 0.92, false, false);
  paintDrapedSaint(ctx, w * 0.72, 860, 0.92, false, false);
  ctx.strokeStyle = '#173e82';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(w * 0.64, 1030, 32, 0, Math.PI * 2);
  ctx.stroke();
  paintBaroqueCartouche(ctx, w * 0.5, 1185, 155, 52);
}

function paintFrontLeftBayPanel(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  paintSoftAtmosphericWash(ctx, 20, 20, w - 40, 420, w * 0.5, 180);
  paintSoftAtmosphericWash(ctx, 20, 560, w - 40, 440, w * 0.5, 760);
  paintBaroqueOrnamentFrame(ctx, 10, 14, w - 20, h - 28, true);
  paintBaroqueCartouche(ctx, w * 0.5, 140, 215, 78);
  paintPuttoWinged(ctx, w * 0.3, 285, 1.1);
  paintPuttoWinged(ctx, w * 0.7, 285, 1.1);
  paintBaroqueCartouche(ctx, w * 0.5, 760, 255, 190);
  paintPuttoWinged(ctx, w * 0.5, 760, 1.35);
  paintPuttoWinged(ctx, w * 0.22, 865, 1.05);
  paintPuttoWinged(ctx, w * 0.78, 865, 1.05);
}

function paintSouthNaveWall(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Exact 3-bay layout aligned with buildSouthNaveAndChancelWalls (naveW = 13.90, naveH = 10.40):
  // Bay 1 (0..w/3): solid two-tier scenes; Bay 2 (w/3..2w/3): Window 1; Bay 3 (2w/3..w): Window 2.
  // Window holes span v = 0.606..0.837 from bottom -> canvas y = 0.163*h .. 0.394*h!
  const bayW = w / 3;
  const midY = h * 0.49;

  // Bay 1: Pope Honorius III above, Death of St. Francis classical colonnade below
  paintSoftAtmosphericWash(ctx, 20, 24, bayW - 40, midY - 40, bayW * 0.5, 150);
  paintRollingTerrain(ctx, 24, midY - 125, bayW - 48, midY - 16);
  paintBaroqueOrnamentFrame(ctx, 10, 12, bayW - 18, midY - 22, true);
  paintBaroqueCartouche(ctx, bayW * 0.5, 68, 165, 48);
  paintDrapedSaint(ctx, bayW * 0.44, 245, 1.12, false, true);
  paintDrapedSaint(ctx, bayW * 0.66, 275, 0.98, true, false);

  paintSoftAtmosphericWash(ctx, 20, midY + 18, bayW - 40, h - midY - 40, bayW * 0.5, midY + 130);
  paintRollingTerrain(ctx, 24, h - 190, bayW - 48, h - 18);
  paintBaroqueOrnamentFrame(ctx, 10, midY + 4, bayW - 18, h - midY - 16, true);
  // Classical arched pavilion columns in Death of St. Francis scene (soft painted arches, no wireframe boxes!)
  ctx.strokeStyle = 'rgba(26, 66, 136, 0.68)';
  ctx.lineWidth = 4;
  for (let c = 0; c < 3; c++) {
    const ax = 92 + c * ((bayW - 184) / 2);
    ctx.beginPath();
    ctx.arc(ax, midY + 185, 36, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(26, 66, 136, 0.25)';
    ctx.fillRect(ax - 38, midY + 185, 8, 110);
    ctx.fillRect(ax + 30, midY + 185, 8, 110);
  }
  paintDrapedSaint(ctx, bayW * 0.5, h - 135, 1.1, true, true);
  paintDrapedSaint(ctx, bayW * 0.3, h - 130, 0.92, true, false);
  paintDrapedSaint(ctx, bayW * 0.7, h - 130, 0.92, true, false);

  // Bays 2 & 3: Upper Window Baroque Collars + Lower Narrative Scenes
  const winY0 = h * 0.163;
  const winY1 = h * 0.394;
  const winHalfW = w * 0.049;

  for (let b = 1; b <= 2; b++) {
    const bx = b * bayW;
    const wcx = bx + bayW * 0.5;
    paintBaroqueOrnamentFrame(ctx, bx + 8, 12, bayW - 16, midY - 22, false);
    paintBaroqueWindowCollar(ctx, wcx - winHalfW, winY0, wcx + winHalfW, winY1);

    paintSoftAtmosphericWash(ctx, bx + 20, midY + 18, bayW - 40, h - midY - 40, wcx, midY + 145);
    paintRollingTerrain(ctx, bx + 24, h - 185, bayW - 48, h - 18);
    paintBaroqueOrnamentFrame(ctx, bx + 8, midY + 4, bayW - 16, h - midY - 16, true);
    paintBaroqueCartouche(ctx, wcx, midY + 62, 160, 62);
    for (const fx of [0.28, 0.46, 0.62, 0.76]) {
      paintDrapedSaint(ctx, bx + bayW * fx, h - 130, fx === 0.46 ? 1.15 : 0.92, fx === 0.62, fx === 0.46);
    }
  }
}

function paintSouthChancelWall(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Exact 3-bay layout aligned with Body 2 Chancel (chancW = 9.05, chancH = 8.40):
  // Left & Right bays: lower window (y = 0.536*h .. 0.827*h) with upper vertical medallion above
  // Center bay: upper window (y = 0.161*h .. 0.417*h) with lower arched narrative panel below
  const bW = w / 3;
  const winHalfW = w * 0.0685;

  for (const b of [0, 2]) {
    const bx = b * bW;
    const wcx = bx + bW * 0.5;
    paintSoftAtmosphericWash(ctx, bx + 18, 28, bW - 36, h * 0.44, wcx, 160);
    paintBaroqueOrnamentFrame(ctx, bx + 8, 12, bW - 16, h - 24, true);
    paintBaroqueCartouche(ctx, wcx, 84, 145, 50);
    paintDrapedSaint(ctx, wcx, h * 0.34, 1.05, false, true);
    paintBaroqueWindowCollar(ctx, wcx - winHalfW, h * 0.536, wcx + winHalfW, h * 0.827);
  }

  const cx = bW;
  const ccx = cx + bW * 0.5;
  paintSoftAtmosphericWash(ctx, cx + 18, h * 0.46, bW - 36, h * 0.48, ccx, h * 0.62);
  paintRollingTerrain(ctx, cx + 22, h * 0.78, bW - 44, h - 18);
  paintBaroqueOrnamentFrame(ctx, cx + 8, 12, bW - 16, h - 24, true);
  paintBaroqueWindowCollar(ctx, ccx - winHalfW, h * 0.161, ccx + winHalfW, h * 0.417);
  paintBaroqueCartouche(ctx, ccx, h * 0.52, 155, 48);
  paintDrapedSaint(ctx, cx + bW * 0.38, h * 0.8, 1.05, true, false);
  paintDrapedSaint(ctx, cx + bW * 0.64, h * 0.8, 1.05, false, true);
}

// ---------- PALETTE CREATION

function createPalette(m: CityMaterials): CapelaPalette {
  const gWall = makeCapelaGraniteMaps(false);
  const gPlinth = makeCapelaGraniteMaps(true);
  const roofMaps = makeTerracottaTileMaps();
  const doorMaps = makeMainDoorMaps();
  const coatMaps = makeCoatOfArmsMaps();
  const stainedTex = makeStainedGlassTexture();

  const graniteBody = new THREE.MeshStandardMaterial({
    map: gWall.map,
    bumpMap: gWall.bumpMap,
    bumpScale: 0.036,
    roughness: 0.87,
    metalness: 0.03,
  });

  const graniteTrim = new THREE.MeshStandardMaterial({
    map: gPlinth.map,
    bumpMap: gPlinth.bumpMap,
    bumpScale: 0.03,
    color: '#c2bab0',
    roughness: 0.82,
    metalness: 0.03,
  });

  const graniteDark = new THREE.MeshStandardMaterial({
    map: gPlinth.map,
    bumpMap: gPlinth.bumpMap,
    bumpScale: 0.04,
    color: '#9b9387',
    roughness: 0.9,
    metalness: 0.03,
  });

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#ebe5da');
  plasterWall.roughness = 0.86;

  const cupolaPlaster = m.whitePlaster.clone();
  cupolaPlaster.color.set('#dcd6ca');
  cupolaPlaster.roughness = 0.82;

  const roofClay = new THREE.MeshStandardMaterial({
    map: roofMaps.map,
    bumpMap: roofMaps.bumpMap,
    bumpScale: 0.048,
    roughness: 0.78,
    metalness: 0.03,
  });

  const roofRidge = new THREE.MeshStandardMaterial({
    color: '#a34a2e',
    roughness: 0.76,
    metalness: 0.04,
  });

  const woodDoor = new THREE.MeshStandardMaterial({
    map: doorMaps.map,
    bumpMap: doorMaps.bumpMap,
    bumpScale: 0.035,
    roughness: 0.62,
    metalness: 0.08,
  });

  const stainedGlass = new THREE.MeshStandardMaterial({
    map: stainedTex,
    emissiveMap: stainedTex,
    emissive: '#ffd2a8',
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.26,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2d38');
  windowGlass.roughness = 0.16;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#1b1917',
    roughness: 0.94,
    metalness: 0.03,
  });

  const pavingApron = m.calcada.clone();
  pavingApron.color.set('#9b958a');
  pavingApron.roughness = 0.9;

  const coatOfArms = new THREE.MeshStandardMaterial({
    map: coatMaps.map,
    bumpMap: coatMaps.bumpMap,
    bumpScale: 0.04,
    roughness: 0.82,
    metalness: 0.04,
  });

  const bellYoke = new THREE.MeshStandardMaterial({
    color: '#4c392b',
    roughness: 0.88,
    metalness: 0.06,
  });

  const azFrontLeftCol = makeAzulejoMaterialFromPainter(512, 1280, 18, 69, 19291, paintFrontMainLeftPanel);
  const azFrontRightCol = makeAzulejoMaterialFromPainter(512, 1280, 18, 69, 19292, paintFrontMainRightPanel);
  const azFrontLeftBay = makeAzulejoMaterialFromPainter(512, 1280, 24, 69, 19293, paintFrontLeftBayPanel);

  const azFrontSpandrel = makeAzulejoMaterialFromPainter(384, 256, 18, 14, 19294, (ctx, w, h) => {
    paintSoftAtmosphericWash(ctx, 12, 12, w - 24, h - 24, w * 0.5, h * 0.5);
    paintBaroqueOrnamentFrame(ctx, 8, 8, w - 16, h - 16, true);
    paintBaroqueCartouche(ctx, w * 0.5, h * 0.5, w * 0.62, h * 0.5);
  });

  const azFrontCartouche = makeAzulejoMaterialFromPainter(256, 128, 8, 5, 19295, (ctx, w, h) => {
    paintBaroqueOrnamentFrame(ctx, 4, 4, w - 8, h - 8, false);
    paintBaroqueCartouche(ctx, w * 0.5, h * 0.5, w * 0.68, h * 0.66);
  });

  const azFrontTympanum = makeAzulejoMaterialFromPainter(768, 320, 54, 21, 19296, (ctx, w, h) => {
    paintSoftAtmosphericWash(ctx, 20, 20, w * 0.5 - 20, h - 40, w * 0.26, h * 0.58);
    paintSoftAtmosphericWash(ctx, w * 0.5, 20, w * 0.5 - 20, h - 40, w * 0.74, h * 0.58);
    paintPuttoWinged(ctx, w * 0.25, h * 0.62, 1.55);
    paintPuttoWinged(ctx, w * 0.75, h * 0.62, 1.55);
    paintBaroqueCartouche(ctx, w * 0.34, h * 0.72, 115, 50);
    paintBaroqueCartouche(ctx, w * 0.66, h * 0.72, 115, 50);
  });

  const azTowerFrieze = makeAzulejoMaterialFromPainter(512, 256, 22, 14, 19297, (ctx, w, h) => {
    paintSoftAtmosphericWash(ctx, 16, 16, w - 32, h - 32, w * 0.5, h * 0.45);
    paintBaroqueOrnamentFrame(ctx, 8, 8, w - 16, h - 16, false);
    paintPuttoWinged(ctx, w * 0.22, h * 0.46, 1.2);
    paintPuttoWinged(ctx, w * 0.5, h * 0.42, 1.3);
    paintPuttoWinged(ctx, w * 0.78, h * 0.46, 1.2);
    paintBaroqueCartouche(ctx, w * 0.5, h * 0.76, 230, 42);
  });

  const azTowerBelfry = makeAzulejoMaterialFromPainter(512, 512, 22, 28, 19298, (ctx, w, h) => {
    paintBaroqueOrnamentFrame(ctx, 6, 6, w - 12, h - 12, false);
    paintDrapedSaint(ctx, w * 0.14, h * 0.68, 1.0, false, false);
    paintDrapedSaint(ctx, w * 0.86, h * 0.68, 1.0, false, false);
    paintPuttoWinged(ctx, w * 0.18, h * 0.18, 1.0);
    paintPuttoWinged(ctx, w * 0.82, h * 0.18, 1.0);
  });

  const azSouthNave = makeAzulejoMaterialFromPainter(1536, 1024, 92, 69, 19299, paintSouthNaveWall);
  const azSouthChancel = makeAzulejoMaterialFromPainter(1024, 896, 61, 56, 19300, paintSouthChancelWall);

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    cupolaPlaster,
    roofClay,
    roofRidge,
    woodDoor,
    stainedGlass,
    windowGlass,
    recessDark,
    pavingApron,
    coatOfArms,
    bellYoke,
    azFrontLeftCol,
    azFrontRightCol,
    azFrontLeftBay,
    azFrontSpandrel,
    azFrontCartouche,
    azFrontTympanum,
    azTowerFrieze,
    azTowerBelfry,
    azSouthNave,
    azSouthChancel,
    ironWork: m.wroughtIron,
    bronze: m.bronze,
  };
}

// ---------- PROCEDURAL 3D GEOMETRY HELPERS

function createBalusterGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.14, 0.12),
    new THREE.Vector2(0.085, 0.24),
    new THREE.Vector2(0.155, 0.44),
    new THREE.Vector2(0.14, 0.6),
    new THREE.Vector2(0.075, 0.78),
    new THREE.Vector2(0.135, 0.9),
    new THREE.Vector2(0.135, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

function createUrnFinialGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.48, 0.1),
    new THREE.Vector2(0.26, 0.22),
    new THREE.Vector2(0.56, 0.44),
    new THREE.Vector2(0.5, 0.58),
    new THREE.Vector2(0.2, 0.72),
    new THREE.Vector2(0.28, 0.8),
    new THREE.Vector2(0.12, 0.92),
    new THREE.Vector2(0.02, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function createPyramidPinnacleGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.45, 0.16),
    new THREE.Vector2(0.24, 0.26),
    new THREE.Vector2(0.42, 0.42),
    new THREE.Vector2(0.32, 0.52),
    new THREE.Vector2(0.26, 0.58),
    new THREE.Vector2(0.02, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 4);
}

function createBellGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 1.0),
    new THREE.Vector2(0.34, 0.94),
    new THREE.Vector2(0.46, 0.78),
    new THREE.Vector2(0.54, 0.44),
    new THREE.Vector2(0.68, 0.18),
    new THREE.Vector2(0.86, 0.03),
    new THREE.Vector2(0.9, 0.0),
    new THREE.Vector2(0.76, 0.0),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createSquareOgeeCupolaGeometry(
  baseHalfW: number,
  topHalfW: number,
  height: number,
  steps = 12
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  const ringPts = (t: number): Array<[number, number, number]> => {
    const y = t * height;
    const hw = topHalfW + (baseHalfW - topHalfW) * Math.pow(1 - t, 1.55);
    return [
      [hw, y, hw],
      [hw, y, -hw],
      [-hw, y, -hw],
      [-hw, y, hw],
    ];
  };

  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const r0 = ringPts(t0);
    const r1 = ringPts(t1);
    for (let s = 0; s < 4; s++) {
      const sn = (s + 1) % 4;
      positions.push(
        r0[s][0], r0[s][1], r0[s][2],
        r0[sn][0], r0[sn][1], r0[sn][2],
        r1[sn][0], r1[sn][1], r1[sn][2],
        r0[s][0], r0[s][1], r0[s][2],
        r1[sn][0], r1[sn][1], r1[sn][2],
        r1[s][0], r1[s][1], r1[s][2]
      );
      uvs.push(0, t0, 1, t0, 1, t1, 0, t0, 1, t1, 0, t1);
    }
  }

  const top = ringPts(1);
  positions.push(
    top[0][0], top[0][1], top[0][2],
    top[1][0], top[1][1], top[1][2],
    top[2][0], top[2][1], top[2][2],
    top[0][0], top[0][1], top[0][2],
    top[2][0], top[2][1], top[2][2],
    top[3][0], top[3][1], top[3][2]
  );
  uvs.push(0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function createArchSpandrelGeometry(
  spanW: number,
  topY: number,
  archW: number,
  impostY: number,
  depth: number
): THREE.BufferGeometry {
  const hw = spanW * 0.5;
  const r = archW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-r, 0);
  shape.lineTo(-r, impostY);
  shape.absarc(0, impostY, r, Math.PI, 0, true);
  shape.lineTo(r, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, topY);
  shape.lineTo(-hw, topY);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  geom.translate(0, 0, -depth * 0.5);
  applyNormalizedPlanarUVs(geom, -hw, hw, 0, topY);
  return geom;
}

function createArchRingGeometry(innerR: number, outerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.absarc(0, 0, innerR, Math.PI, 0, true);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createSegmentalPedimentGeometry(
  halfW: number,
  riseH: number,
  thickness: number,
  depth: number
): THREE.BufferGeometry {
  const rOut = (riseH * riseH + halfW * halfW) / (2 * riseH);
  const yCenter = riseH - rOut;
  const angleSpan = Math.asin(halfW / rOut);
  const startA = Math.PI * 0.5 - angleSpan;
  const endA = Math.PI * 0.5 + angleSpan;

  const shape = new THREE.Shape();
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const a = startA + (i / segs) * (endA - startA);
    const px = Math.cos(a) * rOut;
    const py = yCenter + Math.sin(a) * rOut;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  const rIn = rOut - thickness;
  for (let i = segs; i >= 0; i--) {
    const a = startA + (i / segs) * (endA - startA);
    const px = Math.cos(a) * rIn;
    const py = Math.max(0, yCenter + Math.sin(a) * rIn);
    shape.lineTo(px, py);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createBrokenCircularPedimentArmGeometry(
  halfOuterSpan: number,
  gapHalfSpan: number,
  riseH: number,
  thickness: number,
  depth: number,
  isRightArm: boolean
): THREE.BufferGeometry {
  const rOut = (riseH * riseH + halfOuterSpan * halfOuterSpan) / (2 * riseH);
  const yCenter = riseH - rOut;
  const rIn = rOut - thickness;

  const x0 = isRightArm ? gapHalfSpan : -halfOuterSpan;
  const x1 = isRightArm ? halfOuterSpan : -gapHalfSpan;
  const shape = new THREE.Shape();
  const segs = 10;

  for (let i = 0; i <= segs; i++) {
    const x = x0 + (i / segs) * (x1 - x0);
    const y = yCenter + Math.sqrt(Math.max(0, rOut * rOut - x * x));
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const x = x0 + (i / segs) * (x1 - x0);
    const y = Math.max(0, yCenter + Math.sqrt(Math.max(0, rIn * rIn - x * x)));
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createTriangularGableGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geom.translate(0, 0, -depth * 0.5);
  applyNormalizedPlanarUVs(geom, -hw, hw, 0, height);
  return geom;
}

function createVoluteGeometry(w: number, h: number, depth: number, mirrorX = false): THREE.BufferGeometry {
  const s = mirrorX ? -1 : 1;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(s * w, 0);
  shape.lineTo(s * w, h * 0.24);
  shape.bezierCurveTo(s * w * 0.65, h * 0.36, s * w * 0.44, h * 0.72, s * w * 0.14, h * 0.94);
  shape.lineTo(0, h);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createWallWithHolesGeometry(
  width: number,
  height: number,
  depth: number,
  holes: WallHoleSpec[],
  bottomNotch?: { x0: number; x1: number; yTop: number }
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  if (bottomNotch) {
    shape.lineTo(bottomNotch.x0, 0);
    shape.lineTo(bottomNotch.x0, bottomNotch.yTop);
    shape.lineTo(bottomNotch.x1, bottomNotch.yTop);
    shape.lineTo(bottomNotch.x1, 0);
  }
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  for (const h of holes) {
    const hole = new THREE.Path();
    hole.moveTo(h.x0, h.y0);
    hole.lineTo(h.x0, h.y1);
    hole.lineTo(h.x1, h.y1);
    hole.lineTo(h.x1, h.y0);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geom.translate(0, 0, -depth * 0.5);
  applyNormalizedPlanarUVs(geom, -hw, hw, 0, height);
  return geom;
}

function buildSlopedRoofMesh(
  quads: RoofQuad[],
  tris: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [],
  tileU = 2.2,
  tileV = 2.2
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

function addRecessedGraniteWindow(
  b: CapelaBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  yBottom: number,
  w: number,
  h: number,
  cols = 2,
  rows = 4,
  withBars = false
): void {
  const midY = yBottom + h * 0.5;
  const frameT = 0.24;

  // Deep dark cavity backing (-0.22) + glass (-0.14) cleanly clear of inset interior structural core (-0.38)
  b.addFaceBox(b.recessBoxes, ox, oy, oz, faceRotY, lx, midY, -0.22, w + 0.16, h + 0.16, 0.08);
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, midY, -0.14, w, h, 0.08);

  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + frameT * 0.5), midY, -0.03, frameT, h + 0.04, 0.3);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + frameT * 0.5), midY, -0.03, frameT, h + 0.04, 0.3);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom - 0.13, 0.0, w + frameT * 2.2, 0.26, 0.34);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom + h + 0.14, 0.01, w + frameT * 2.25, 0.28, 0.36);

  const mZ = -0.09;
  for (let c = 1; c < cols; c++) {
    const ux = lx - w * 0.5 + (c / cols) * w;
    b.addFaceStrut(b.windowMullions, ox, oy, oz, faceRotY, ux, yBottom + 0.03, mZ, ux, yBottom + h - 0.03, mZ, 0.024);
  }
  for (let r = 1; r < rows; r++) {
    const uy = yBottom + (r / rows) * h;
    b.addFaceStrut(b.windowMullions, ox, oy, oz, faceRotY, lx - w * 0.48, uy, mZ, lx + w * 0.48, uy, mZ, 0.022);
  }
  if (withBars) {
    for (let k = -2; k <= 2; k++) {
      const bx = lx + k * (w * 0.18);
      b.addFaceStrut(b.ironStruts, ox, oy, oz, faceRotY, bx, yBottom + 0.02, -0.04, bx, yBottom + h - 0.02, -0.04, 0.018);
    }
  }
}

// ---------- SECTION BUILDERS

function buildStructuralShellAndPlinth(b: CapelaBuilder, plinthBotY: number): void {
  const plinthH = PLINTH_TOP_Y - plinthBotY;

  // Grounded granite plinth apron & stepped bases
  b.addWorldUVBoxMesh(X_WEST - 0.12, X_MID + 0.12, plinthBotY, PLINTH_TOP_Y, Z_NORTH - 0.12, Z_SOUTH + 0.12, b.pal.graniteDark, 3.6, 2.4);
  b.addWorldUVBoxMesh(X_MID, X_EAST + 0.12, plinthBotY, PLINTH_TOP_Y, Z_NORTH_B2 - 0.12, Z_SOUTH + 0.12, b.pal.graniteDark, 3.6, 2.4);
  b.addWorldUVBoxMesh(X_WEST - 0.25, X_EAST + 0.25, plinthBotY, 0.04, Z_NORTH - 0.25, Z_SOUTH + 0.25, b.pal.pavingApron, 3.5, 3.5, false);

  // Dark inner structural core INSET by 0.38 m from all outer walls so NO white/solid face ever occludes any recessed window/door!
  b.addBox(b.recessBoxes, -5.0, 0.5 * (PLINTH_TOP_Y + NAVE_WALL_TOP_Y), 0.0, 14.2, NAVE_WALL_TOP_Y - PLINTH_TOP_Y, 13.0);
  b.addBox(b.recessBoxes, 7.5, 0.5 * (PLINTH_TOP_Y + CHANCEL_WALL_TOP_Y), 0.2, 9.2, CHANCEL_WALL_TOP_Y - PLINTH_TOP_Y, 12.6);

  // Corner base pedestals
  b.addBox(b.trimBoxes, X_WEST - 0.14, plinthBotY + plinthH * 0.5, Z_SOUTH - 0.35, 0.9, plinthH + 0.08, 0.9);
  b.addBox(b.trimBoxes, X_WEST - 0.14, plinthBotY + plinthH * 0.5, Z_MID_PIL_CENTER, 0.9, plinthH + 0.08, 0.9);
  b.addBox(b.trimBoxes, X_WEST - 0.14, plinthBotY + plinthH * 0.5, Z_NORTH + 0.35, 0.9, plinthH + 0.08, 0.9);
  b.addBox(b.trimBoxes, X_MID, plinthBotY + plinthH * 0.5, Z_SOUTH - 0.1, 0.85, plinthH + 0.08, 0.42);
  b.addBox(b.trimBoxes, X_EAST - 0.25, plinthBotY + plinthH * 0.5, Z_SOUTH - 0.25, 0.86, plinthH + 0.08, 0.86);
  b.addBox(b.trimBoxes, X_EAST - 0.25, plinthBotY + plinthH * 0.5, Z_NORTH_B2 + 0.25, 0.86, plinthH + 0.08, 0.86);
}

function buildWestMainFacade(b: CapelaBuilder): void {
  const wx = X_WEST;
  const westRot = -Math.PI / 2;

  // 1. Three Full-Height Vertical Granite Pilasters (NW, Mid, SW) with Stepped Bases & Capitals
  for (const pz of [Z_NORTH + 0.35, Z_MID_PIL_CENTER, Z_SOUTH - 0.35]) {
    b.addBox(b.trimBoxes, wx - 0.12, 0.5 * (PLINTH_TOP_Y + NAVE_WALL_TOP_Y), pz, 0.36, NAVE_WALL_TOP_Y - PLINTH_TOP_Y, 0.72);
    b.addBox(b.trimBoxes, wx - 0.18, PLINTH_TOP_Y + 0.18, pz, 0.48, 0.36, 0.88);
    b.addBox(b.trimBoxes, wx - 0.18, NAVE_WALL_TOP_Y - 0.26, pz, 0.48, 0.44, 0.92);
  }

  // 2. Left Supporting Bay (Nave de Apoio: z = -6.20 .. -2.55, w = 3.65, center z = -4.375)
  const leftPanelW = 3.65;
  const leftPanelH = NAVE_WALL_TOP_Y - PLINTH_TOP_Y;
  const leftGeom = createWallWithHolesGeometry(
    leftPanelW,
    leftPanelH,
    0.06,
    [{ x0: -0.71, x1: 0.71, y0: 5.65 - PLINTH_TOP_Y, y1: 6.5 - PLINTH_TOP_Y }],
    { x0: -0.87, x1: 0.87, yTop: 3.36 - PLINTH_TOP_Y }
  );
  b.addMesh(leftGeom, b.pal.azFrontLeftBay, wx - 0.03, PLINTH_TOP_Y, LEFT_CENTER_Z, westRot);

  // Left Entrance Doorway with Dark Vestibule & 3D Wrought-Iron Security Gate
  const ldW = 1.74;
  const ldH = 3.3;
  const ldCy = 0.06 + ldH * 0.5;
  b.addFaceBox(b.recessBoxes, wx, 0, 0, westRot, LEFT_CENTER_Z, ldCy, -0.34, ldW + 0.1, ldH + 0.1, 0.16);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, LEFT_CENTER_Z, 0.04, 0.06, ldW + 0.52, 0.12, 0.32);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, LEFT_CENTER_Z - ldW * 0.5 - 0.16, ldCy, -0.02, 0.32, ldH + 0.08, 0.3);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, LEFT_CENTER_Z + ldW * 0.5 + 0.16, ldCy, -0.02, 0.32, ldH + 0.08, 0.3);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, LEFT_CENTER_Z, 3.36 + 0.16, 0.02, ldW + 0.72, 0.32, 0.36);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, LEFT_CENTER_Z, 3.36 + 0.38, 0.1, ldW + 0.94, 0.18, 0.44);

  b.addFaceBox(b.recessBoxes, wx, 0, 0, westRot, LEFT_CENTER_Z, 0.58, -0.1, ldW - 0.04, 1.0, 0.06);
  b.addFaceStrut(b.ironStruts, wx, 0, 0, westRot, LEFT_CENTER_Z - 0.84, 1.1, -0.1, LEFT_CENTER_Z + 0.84, 1.1, -0.1, 0.024);
  b.addFaceStrut(b.ironStruts, wx, 0, 0, westRot, LEFT_CENTER_Z - 0.84, 2.65, -0.1, LEFT_CENTER_Z + 0.84, 2.65, -0.1, 0.024);
  b.addFaceStrut(b.ironStruts, wx, 0, 0, westRot, LEFT_CENTER_Z, 0.08, -0.1, LEFT_CENTER_Z, 3.34, -0.1, 0.026);
  for (let i = -3; i <= 3; i++) {
    const px = LEFT_CENTER_Z + i * 0.23;
    b.addFaceStrut(b.ironStruts, wx, 0, 0, westRot, px, 1.1, -0.1, px, 3.34, -0.1, 0.016);
  }
  for (let i = -2; i < 2; i++) {
    const xA = LEFT_CENTER_Z + i * 0.4;
    const xB = xA + 0.4;
    b.addFaceStrut(b.ironStruts, wx, 0, 0, westRot, xA, 1.1, -0.1, xB, 2.65, -0.1, 0.013);
    b.addFaceStrut(b.ironStruts, wx, 0, 0, westRot, xB, 1.1, -0.1, xA, 2.65, -0.1, 0.013);
  }

  addRecessedGraniteWindow(b, wx, 0, 0, westRot, LEFT_CENTER_Z, 5.65, 1.42, 0.85, 3, 1, true);

  // 3. Main Nave Bay (z = -1.85 .. +6.20, w = 8.05, center z = +2.175)
  const colW = 2.67;
  const colH = NAVE_WALL_TOP_Y - PLINTH_TOP_Y;
  b.addMesh(
    createWallWithHolesGeometry(colW, colH, 0.06, []),
    b.pal.azFrontLeftCol,
    wx - 0.03,
    PLINTH_TOP_Y,
    -1.85 + colW * 0.5,
    westRot
  );
  b.addMesh(
    createWallWithHolesGeometry(colW, colH, 0.06, []),
    b.pal.azFrontRightCol,
    wx - 0.03,
    PLINTH_TOP_Y,
    6.2 - colW * 0.5,
    westRot
  );

  // Center azulejo spandrel strips (between portal pediment and window sill, and above window)
  b.addMesh(
    createWallWithHolesGeometry(2.72, 2.05, 0.06, []),
    b.pal.azFrontSpandrel,
    wx - 0.03,
    4.4,
    MAIN_CENTER_Z,
    westRot
  );
  b.addMesh(
    createWallWithHolesGeometry(2.72, 1.95, 0.06, []),
    b.pal.azFrontSpandrel,
    wx - 0.03,
    9.5,
    MAIN_CENTER_Z,
    westRot
  );

  // Monumental Central Main Portal
  const mpW = 1.98;
  const mpH = 3.92;
  const mpCy = 0.06 + mpH * 0.5;
  b.addFaceBox(b.recessBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z, mpCy, -0.24, mpW + 0.1, mpH + 0.08, 0.12);
  b.addFaceBox(b.woodBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z, mpCy, -0.14, mpW, mpH, 0.1);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z, 0.04, 0.08, mpW + 0.72, 0.12, 0.36);

  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z - mpW * 0.5 - 0.19, mpCy, -0.02, 0.38, mpH + 0.12, 0.34);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z + mpW * 0.5 + 0.19, mpCy, -0.02, 0.38, mpH + 0.12, 0.34);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z - mpW * 0.5 - 0.44, 0.48, 0.04, 0.18, 0.85, 0.24);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z + mpW * 0.5 + 0.44, 0.48, 0.04, 0.18, 0.85, 0.24);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z, 3.98 + 0.2, 0.04, mpW + 0.96, 0.4, 0.38);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z, 4.44, 0.14, 3.16, 0.22, 0.52);

  // 3D Broken Circular Portal Pediment + Central Azulejo Cartouche
  b.addMesh(
    createBrokenCircularPedimentArmGeometry(1.5, 0.46, 0.72, 0.28, 0.42, false),
    b.pal.graniteTrim,
    wx - 0.18,
    4.55,
    MAIN_CENTER_Z,
    westRot
  );
  b.addMesh(
    createBrokenCircularPedimentArmGeometry(1.5, 0.46, 0.72, 0.28, 0.42, true),
    b.pal.graniteTrim,
    wx - 0.18,
    4.55,
    MAIN_CENTER_Z,
    westRot
  );
  b.addMesh(
    createWallWithHolesGeometry(0.9, 0.64, 0.08, []),
    b.pal.azFrontCartouche,
    wx - 0.12,
    4.56,
    MAIN_CENTER_Z,
    westRot
  );

  // Upper Choir Stained-Glass Window ("Janelão", y = 6.50..9.38) cleanly recessed inside frame & dark cavity
  const cwW = 1.76;
  const cwH = 2.88;
  const cwCy = 6.5 + cwH * 0.5;
  b.addFaceBox(b.recessBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z, cwCy, -0.22, cwW + 0.16, cwH + 0.16, 0.08);
  b.addMesh(
    new THREE.BoxGeometry(cwW, cwH, 0.08),
    b.pal.stainedGlass,
    wx + 0.11,
    cwCy,
    MAIN_CENTER_Z,
    westRot,
    0,
    false
  );
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z - cwW * 0.5 - 0.16, cwCy, -0.02, 0.32, cwH + 0.14, 0.34);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z + cwW * 0.5 + 0.16, cwCy, -0.02, 0.32, cwH + 0.14, 0.34);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z, 6.5 - 0.14, 0.04, cwW + 0.72, 0.28, 0.42);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z, 9.38 + 0.18, 0.04, cwW + 0.76, 0.36, 0.42);
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, MAIN_CENTER_Z, 9.8, 0.14, 2.8, 0.2, 0.52);
  b.addMesh(
    createSegmentalPedimentGeometry(1.36, 0.66, 0.28, 0.42),
    b.pal.graniteTrim,
    wx - 0.18,
    9.9,
    MAIN_CENTER_Z,
    westRot
  );

  // 4. Main Entablature across Full West Facade (y = 11.45 .. 12.15)
  b.addBox(b.trimBoxes, wx - 0.18, 11.6, 0, 0.46, 0.32, 14.1);
  b.addBox(b.trimBoxes, wx - 0.32, 11.95, 0, 0.74, 0.4, 14.35);

  // 5. Monumental Triangular Main Pediment (8.05 m span so raking feet stop cleanly inside both corner urns!)
  const pedW = 8.05;
  const pedH = 3.25;
  const pedBaseY = NAVE_CORNICE_TOP_Y;
  b.addMesh(
    createTriangularGableGeometry(pedW, pedH, 0.52),
    b.pal.graniteBody,
    wx + 0.22,
    pedBaseY,
    MAIN_CENTER_Z,
    westRot
  );
  b.addMesh(
    createTriangularGableGeometry(7.35, 2.75, 0.06),
    b.pal.azFrontTympanum,
    wx - 0.06,
    pedBaseY + 0.05,
    MAIN_CENTER_Z,
    westRot
  );

  const halfPed = pedW * 0.5 + 0.16;
  const rakeLen = Math.hypot(halfPed, pedH + 0.18);
  const rakeAng = Math.atan2(pedH + 0.18, halfPed);
  for (const sgn of [-1, 1]) {
    b.addFaceBox(
      b.trimBoxes,
      wx - 0.2,
      pedBaseY + (pedH + 0.18) * 0.5,
      MAIN_CENTER_Z,
      westRot,
      sgn * halfPed * 0.5,
      0,
      0.0,
      rakeLen,
      0.38,
      0.66,
      0,
      -sgn * rakeAng
    );
  }

  // Sculpted 3D Raised Coat of Arms Cartouche + Volutes + Closed Royal Crown
  const crestZ = MAIN_CENTER_Z;
  const crestY = pedBaseY + 1.45;
  b.addBox(b.trimBoxes, wx - 0.15, crestY, crestZ, 0.32, 1.95, 1.72);
  b.addMesh(new THREE.TorusGeometry(0.78, 0.15, 8, 18), b.pal.graniteTrim, wx - 0.31, crestY, crestZ, westRot);
  const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(0.84, 16, 12), b.pal.coatOfArms);
  shieldMesh.scale.set(0.24, 0.92, 0.76);
  shieldMesh.position.set(wx - 0.28, crestY, crestZ);
  shieldMesh.castShadow = true;
  shieldMesh.receiveShadow = true;
  b.root.add(shieldMesh);

  for (const sz of [-1, 1]) {
    b.addMesh(
      createVoluteGeometry(0.86, 1.85, 0.32, sz > 0),
      b.pal.graniteTrim,
      wx - 0.24,
      pedBaseY + 0.32,
      crestZ + sz * 0.78,
      westRot
    );
  }

  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.32, 10), b.pal.graniteTrim);
  crownBase.position.set(wx - 0.3, crestY + 1.08, crestZ);
  crownBase.castShadow = true;
  const crownDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    b.pal.graniteTrim
  );
  crownDome.position.set(wx - 0.3, crestY + 1.22, crestZ);
  crownDome.castShadow = true;
  b.root.add(crownBase, crownDome);
  b.addBox(b.trimBoxes, wx - 0.3, crestY + 1.78, crestZ, 0.1, 0.3, 0.1);
  b.addBox(b.trimBoxes, wx - 0.3, crestY + 1.84, crestZ, 0.1, 0.1, 0.24);

  // Summit Monumental Stone Latin Cross on Pediment Apex & Flanking Urn Finials
  const apexY = pedBaseY + pedH + 0.18;
  b.addBox(b.trimBoxes, wx - 0.08, apexY + 0.25, MAIN_CENTER_Z, 0.56, 0.5, 0.56);
  b.addBox(b.trimBoxes, wx - 0.08, apexY + 1.25, MAIN_CENTER_Z, 0.22, 1.55, 0.22);
  b.addBox(b.trimBoxes, wx - 0.08, apexY + 1.48, MAIN_CENTER_Z, 0.2, 0.22, 0.96);

  for (const uz of [Z_SOUTH - 0.3, Z_MID_PIL_CENTER - 0.12]) {
    b.addBox(b.trimBoxes, wx - 0.2, NAVE_CORNICE_TOP_Y + 0.3, uz, 0.62, 0.6, 0.62);
    b.addUrn(wx - 0.2, NAVE_CORNICE_TOP_Y + 0.6, uz, 1.45, 0.44);
  }
}

function buildBellTower(b: CapelaBuilder, bellGeom: THREE.LatheGeometry): void {
  const tx0 = X_WEST; // -12.50
  const tx1 = -8.0;
  const tz0 = Z_NORTH; // -6.90
  const tz1 = -2.4;
  const tcx = 0.5 * (tx0 + tx1); // -10.25
  const tcz = 0.5 * (tz0 + tz1); // -4.65
  const tw = tx1 - tx0; // 4.50
  const halfT = tw * 0.5; // 2.25

  // 1. Azulejo & Granite Transition Base Story (y = 12.15 .. 14.35)
  const baseY0 = NAVE_CORNICE_TOP_Y;
  const baseH = 2.2;
  b.addBox(b.plasterBoxes, tcx, baseY0 + baseH * 0.5, tcz, tw - 0.06, baseH, tw - 0.06);
  for (const [qx, qz] of [
    [tx0 + 0.28, tz0 + 0.28],
    [tx1 - 0.28, tz0 + 0.28],
    [tx1 - 0.28, tz1 - 0.28],
    [tx0 + 0.28, tz1 - 0.28],
  ]) {
    b.addBox(b.trimBoxes, qx, baseY0 + baseH * 0.5, qz, 0.62, baseH, 0.62);
  }
  for (let side = 0; side < 4; side++) {
    const faceRot = side * (Math.PI / 2);
    const c = Math.cos(faceRot);
    const s = Math.sin(faceRot);
    const panelGeom = createWallWithHolesGeometry(tw - 1.12, baseH - 0.14, 0.05, []);
    b.addMesh(panelGeom, b.pal.azTowerFrieze, tcx + (halfT - 0.01) * s, baseY0 + 0.07, tcz + (halfT - 0.01) * c, faceRot);
  }
  b.addBox(b.trimBoxes, tcx, baseY0 + baseH + 0.2, tcz, tw + 0.44, 0.4, tw + 0.44);

  // 2. Open-Through 4-Arch Belfry Chamber (y = 14.75 .. 19.65)
  const belY0 = 14.75;
  const belY1 = 19.65;
  const belH = belY1 - belY0;
  const wallT = 0.62;
  const archW = 1.9;
  const impostLocalY = 3.15;

  b.addBox(b.trimBoxes, tcx, belY0 + 0.2, tcz, tw - 0.1, 0.4, tw - 0.1);
  b.addBox(b.trimBoxes, tcx, belY1 - 0.22, tcz, tw - 0.1, 0.44, tw - 0.1);

  for (const [qx, qz] of [
    [tx0 + 0.3, tz0 + 0.3],
    [tx1 - 0.3, tz0 + 0.3],
    [tx1 - 0.3, tz1 - 0.3],
    [tx0 + 0.3, tz1 - 0.3],
  ]) {
    b.addBox(b.trimBoxes, qx, belY0 + belH * 0.5, qz, 0.66, belH, 0.66);
  }

  for (let side = 0; side < 4; side++) {
    const faceRot = side * (Math.PI / 2);
    const c = Math.cos(faceRot);
    const s = Math.sin(faceRot);

    const spandrel = createArchSpandrelGeometry(tw - 0.4, belH, archW, impostLocalY, wallT);
    b.addMesh(spandrel, b.pal.graniteBody, tcx + (halfT - wallT * 0.5) * s, belY0, tcz + (halfT - wallT * 0.5) * c, faceRot);
    b.addMesh(
      createArchRingGeometry(archW * 0.5, archW * 0.5 + 0.24, 0.26),
      b.pal.graniteTrim,
      tcx + (halfT + 0.04) * s,
      belY0 + impostLocalY,
      tcz + (halfT + 0.04) * c,
      faceRot
    );
    b.addFaceBox(b.trimBoxes, tcx, belY0, tcz, faceRot, 0, impostLocalY + archW * 0.5 + 0.16, halfT + 0.06, 0.3, 0.4, 0.28);

    const azWall = createWallWithHolesGeometry(tw - 1.1, belH - 0.15, 0.05, [], {
      x0: -archW * 0.5 - 0.08,
      x1: archW * 0.5 + 0.08,
      yTop: impostLocalY + archW * 0.44,
    });
    b.addMesh(azWall, b.pal.azTowerBelfry, tcx + halfT * s, belY0 + 0.06, tcz + halfT * c, faceRot);
  }

  // Hanging Cast-Bronze Bell, Timber Headstock Yoke, Iron Clapper & Support Beams strictly INSIDE belfry
  const bell = new THREE.Mesh(bellGeom, b.pal.bronze);
  bell.scale.set(0.7, 1.05, 0.7);
  bell.position.set(tcx, belY0 + 1.65, tcz);
  bell.castShadow = true;
  b.root.add(bell);
  b.addBox(b.yokeBoxes, tcx, belY0 + 2.86, tcz, 0.34, 0.42, 1.55);
  b.ironStruts.addCoords(tcx, belY0 + 2.75, tz0 + 0.65, tcx, belY0 + 2.75, tz1 - 0.65, 0.052);
  b.ironStruts.addCoords(tx0 + 0.65, belY0 + 2.75, tcz, tx1 - 0.65, belY0 + 2.75, tcz, 0.052);
  // Yoke iron strapwork & vertical clapper bar
  b.ironStruts.addCoords(tcx, belY0 + 3.08, tcz, tcx, belY0 + 3.65, tcz, 0.032);
  b.ironStruts.addCoords(tcx, belY0 + 1.48, tcz, tcx, belY0 + 2.55, tcz, 0.028);

  // 3. Projecting Cornice, Open Balustrade (Varandim) & 4 Corner Pyramid Pinnacles
  b.addBox(b.trimBoxes, tcx, belY1 + 0.2, tcz, tw + 0.54, 0.4, tw + 0.54);
  b.addBox(b.trimBoxes, tcx, belY1 + 0.52, tcz, tw + 0.92, 0.34, tw + 0.92);

  const balBaseY = belY1 + 0.69;
  const balSpan = halfT + 0.16;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = tcx + sx * balSpan;
      const pz = tcz + sz * balSpan;
      b.addBox(b.trimBoxes, px, balBaseY + 0.46, pz, 0.62, 0.92, 0.62);
      b.addPinnacle(px, balBaseY + 0.92, pz, 1.85, 0.42);
    }
  }
  for (let side = 0; side < 4; side++) {
    const ang = side * (Math.PI / 2);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    b.addFaceBox(b.trimBoxes, tcx, balBaseY + 0.46, tcz, ang, 0, 0, balSpan, 0.85, 0.92, 0.34);
    b.addFaceBox(b.trimBoxes, tcx, balBaseY + 0.84, tcz, ang, 0, 0, balSpan, tw - 0.4, 0.18, 0.38);
    for (const u of [-1.85, -1.35, -0.85, 0.85, 1.35, 1.85]) {
      b.addBaluster(tcx + u * c + balSpan * s, balBaseY, tcz - u * s + balSpan * c, 0.76, 0.76);
    }
  }

  // 4. Stepped Whitewashed Ogee Cupola, Corner Ribs, Granite Finial & Wrought-Iron Cross
  b.addBox(b.trimBoxes, tcx, balBaseY + 0.35, tcz, 3.6, 0.7, 3.6);
  b.addMesh(
    createSquareOgeeCupolaGeometry(1.72, 0.46, 2.85, 12),
    b.pal.cupolaPlaster,
    tcx,
    balBaseY + 0.7,
    tcz
  );

  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + Math.PI / 4;
    b.addBox(b.trimBoxes, tcx + Math.cos(a) * 1.18, balBaseY + 1.8, tcz + Math.sin(a) * 1.18, 0.2, 2.3, 0.2, -a, 0.34);
  }

  const cupTopY = balBaseY + 3.55;
  b.addMesh(new THREE.CylinderGeometry(0.4, 0.56, 0.45, 8), b.pal.graniteTrim, tcx, cupTopY + 0.22, tcz);
  b.addMesh(new THREE.SphereGeometry(0.32, 10, 8), b.pal.graniteTrim, tcx, cupTopY + 0.66, tcz);
  b.ironStruts.addCoords(tcx, cupTopY + 0.9, tcz, tcx, cupTopY + 2.25, tcz, 0.048);
  b.ironStruts.addCoords(tcx - 0.46, cupTopY + 1.75, tcz, tcx + 0.46, cupTopY + 1.75, tcz, 0.036);
}

function buildSouthNaveAndChancelWalls(b: CapelaBuilder): void {
  const sz = Z_SOUTH; // +6.90
  const southRot = 0;

  // 1. BODY 1: SOUTH NAVE WALL (x = -11.80 .. +2.10 -> w = 13.90, center = -4.85)
  const naveW = 13.9;
  const naveH = NAVE_WALL_TOP_Y - PLINTH_TOP_Y; // 10.40 m
  const naveMidX = -4.85;
  // Exact centers of Bays 2 and 3 (each bay = 13.90 / 3 = 4.633 m):
  // Bay 2 center = -4.85, Bay 3 center = -4.85 + 4.633 = -0.217
  const naveWinXs = [-4.85, -0.22];
  const naveHoles: WallHoleSpec[] = naveWinXs.map((wx) => ({
    x0: wx - naveMidX - 0.68,
    x1: wx - naveMidX + 0.68,
    y0: 7.35 - PLINTH_TOP_Y, // 6.30 -> v = 0.606 (canvas y = 0.394*h)
    y1: 9.75 - PLINTH_TOP_Y, // 8.70 -> v = 0.837 (canvas y = 0.163*h)
  }));

  b.addMesh(
    createWallWithHolesGeometry(naveW, naveH, 0.06, naveHoles),
    b.pal.azSouthNave,
    naveMidX,
    PLINTH_TOP_Y,
    sz + 0.03,
    southRot
  );

  for (const wx of naveWinXs) {
    addRecessedGraniteWindow(b, 0, 0, sz, southRot, wx, 7.35, 1.36, 2.4, 2, 3);
  }

  // Stepped mid-junction granite pilaster at x = +2.45
  b.addBox(b.trimBoxes, X_MID - 0.05, 0.5 * (PLINTH_TOP_Y + NAVE_WALL_TOP_Y), sz - 0.14, 0.68, naveH, 0.44);
  b.addBox(b.trimBoxes, X_MID - 0.05, NAVE_WALL_TOP_Y - 0.24, sz - 0.1, 0.84, 0.42, 0.54);
  b.addBox(b.trimBoxes, X_MID - 0.05, NAVE_CORNICE_TOP_Y + 0.28, sz - 0.14, 0.62, 0.56, 0.58);
  b.addUrn(X_MID - 0.05, NAVE_CORNICE_TOP_Y + 0.56, sz - 0.14, 1.4, 0.44);

  b.addBox(b.trimBoxes, -5.0, 11.6, sz + 0.14, 15.3, 0.32, 0.44);
  b.addBox(b.trimBoxes, -5.0, 11.95, sz + 0.26, 15.55, 0.4, 0.68);
  for (let cx = -11.9; cx <= 1.9; cx += 0.92) {
    b.addBox(b.trimBoxes, cx, 11.34, sz + 0.12, 0.22, 0.3, 0.36);
  }

  b.addBox(b.recessBoxes, 2.08, 6.0, sz + 0.12, 0.12, 11.8, 0.12);

  // 2. BODY 2: STEPPED-DOWN SOUTH CHANCEL / SACRISTY (x = +2.80 .. +11.85 -> w = 9.05, center = +7.325)
  const chancW = 9.05;
  const chancH = CHANCEL_WALL_TOP_Y - PLINTH_TOP_Y; // 8.40 m
  const chancMidX = 7.325;
  const bayW2 = chancW / 3;

  // Exact centers of Bays 1, 2, 3 matching paintSouthChancelWall:
  const chancWins: Array<{ wx: number; y0: number; y1: number; w: number }> = [
    { wx: chancMidX - bayW2, y0: 2.5, y1: 4.95, w: 1.24 }, // v = 0.173..0.464 -> canvas y = 0.536..0.827
    { wx: chancMidX, y0: 5.95, y1: 8.1, w: 1.24 }, // v = 0.583..0.839 -> canvas y = 0.161..0.417
    { wx: chancMidX + bayW2, y0: 2.5, y1: 4.95, w: 1.24 },
  ];
  const chancHoles: WallHoleSpec[] = chancWins.map((cw) => ({
    x0: cw.wx - chancMidX - cw.w * 0.5,
    x1: cw.wx - chancMidX + cw.w * 0.5,
    y0: cw.y0 - PLINTH_TOP_Y,
    y1: cw.y1 - PLINTH_TOP_Y,
  }));

  b.addMesh(
    createWallWithHolesGeometry(chancW, chancH, 0.06, chancHoles),
    b.pal.azSouthChancel,
    chancMidX,
    PLINTH_TOP_Y,
    sz + 0.03,
    southRot
  );

  for (const cw of chancWins) {
    addRecessedGraniteWindow(b, 0, 0, sz, southRot, cw.wx, cw.y0, cw.w, cw.y1 - cw.y0, 2, 3);
  }

  // SE Corner Pilaster, Entablature, Corbels & Stone Urn Finial
  b.addBox(b.trimBoxes, X_EAST - 0.25, 0.5 * (PLINTH_TOP_Y + CHANCEL_WALL_TOP_Y), sz - 0.2, 0.64, chancH, 0.64);
  b.addBox(b.trimBoxes, 7.5, 9.58, sz + 0.12, 10.3, 0.28, 0.42);
  b.addBox(b.trimBoxes, 7.5, 9.86, sz + 0.22, 10.5, 0.34, 0.62);
  for (let cx = 3.1; cx <= 11.9; cx += 0.92) {
    b.addBox(b.trimBoxes, cx, 9.35, sz + 0.1, 0.2, 0.26, 0.32);
  }
  b.addBox(b.trimBoxes, X_EAST - 0.25, CHANCEL_CORNICE_TOP_Y + 0.26, sz - 0.2, 0.58, 0.52, 0.58);
  b.addUrn(X_EAST - 0.25, CHANCEL_CORNICE_TOP_Y + 0.52, sz - 0.2, 1.35, 0.42);

  b.addBox(b.recessBoxes, X_EAST - 0.65, 5.0, sz + 0.1, 0.12, 9.6, 0.12);
}

function buildNorthAndEastRearElevations(b: CapelaBuilder): void {
  // 1. Body 2 East Rear Elevation facing Travessa das Almas (x = X_EAST = +12.50, z = -6.50 .. +6.90)
  const ex = X_EAST;
  const eastRot = Math.PI / 2;
  const eastW = 12.1; // between NE pilaster (z = -6.50..-5.85) & SE pilaster (z = +6.25..+6.90)
  const eastCenterZ = 0.2;
  const eastH = CHANCEL_WALL_TOP_Y - PLINTH_TOP_Y;

  // Extruded plaster wall with REAL cutouts for rear windows & bottom notch for sacristy door!
  // With eastRot = +PI/2, local +x maps to -Z -> window at world z_w maps to lx = eastCenterZ - z_w!
  const eastHoles: WallHoleSpec[] = [
    { x0: -3.55 - 0.6, x1: -3.55 + 0.6, y0: 5.4 - PLINTH_TOP_Y, y1: 7.25 - PLINTH_TOP_Y },
    { x0: 3.55 - 0.6, x1: 3.55 + 0.6, y0: 5.4 - PLINTH_TOP_Y, y1: 7.25 - PLINTH_TOP_Y },
  ];
  b.addMesh(
    createWallWithHolesGeometry(eastW, eastH, 0.08, eastHoles, {
      x0: -0.72,
      x1: 0.72,
      yTop: 2.95 - PLINTH_TOP_Y,
    }),
    b.pal.plasterWall,
    ex - 0.04,
    PLINTH_TOP_Y,
    eastCenterZ,
    eastRot
  );

  // NE Corner Pilaster, Urn & Cornice
  b.addBox(b.trimBoxes, ex - 0.25, 0.5 * (PLINTH_TOP_Y + CHANCEL_WALL_TOP_Y), Z_NORTH_B2 + 0.25, 0.64, eastH, 0.64);
  b.addBox(b.trimBoxes, ex - 0.25, CHANCEL_CORNICE_TOP_Y + 0.26, Z_NORTH_B2 + 0.25, 0.58, 0.52, 0.58);
  b.addUrn(ex - 0.25, CHANCEL_CORNICE_TOP_Y + 0.52, Z_NORTH_B2 + 0.25, 1.35, 0.42);
  b.addBox(b.trimBoxes, ex + 0.1, 9.72, eastCenterZ, 0.44, 0.54, 13.7);

  // Rear Gable Wall, Granite Raking Cornice, Oculus & Rear Apex Cross
  const eastGableH = 3.0;
  b.addMesh(
    createTriangularGableGeometry(13.5, eastGableH, 0.42),
    b.pal.plasterWall,
    ex - 0.2,
    CHANCEL_CORNICE_TOP_Y,
    eastCenterZ,
    eastRot
  );
  const eHalf = 6.9;
  const eRakeLen = Math.hypot(eHalf, eastGableH + 0.15);
  const eRakeAng = Math.atan2(eastGableH + 0.15, eHalf);
  for (const sgn of [-1, 1]) {
    b.addFaceBox(
      b.trimBoxes,
      ex + 0.06,
      CHANCEL_CORNICE_TOP_Y + (eastGableH + 0.15) * 0.5,
      eastCenterZ,
      eastRot,
      sgn * eHalf * 0.5,
      0,
      0,
      eRakeLen,
      0.28,
      0.5,
      0,
      -sgn * eRakeAng
    );
  }
  b.addBox(b.trimBoxes, ex - 0.06, CHANCEL_CORNICE_TOP_Y + eastGableH + 0.2, eastCenterZ, 0.44, 0.4, 0.44);
  b.addBox(b.trimBoxes, ex - 0.06, CHANCEL_CORNICE_TOP_Y + eastGableH + 0.85, eastCenterZ, 0.22, 1.0, 0.22);
  b.addBox(b.trimBoxes, ex - 0.06, CHANCEL_CORNICE_TOP_Y + eastGableH + 1.05, eastCenterZ, 0.18, 0.18, 0.68);

  // Rear Sacristy Door, 2 Upper Windows & Circular Oculus (all recessed cleanly!)
  b.addFaceBox(b.recessBoxes, ex, 0, 0, eastRot, -eastCenterZ, 1.5, -0.22, 1.5, 2.95, 0.1);
  b.addFaceBox(b.woodBoxes, ex, 0, 0, eastRot, -eastCenterZ, 1.5, -0.1, 1.44, 2.88, 0.1);
  b.addFaceBox(b.trimBoxes, ex, 0, 0, eastRot, -eastCenterZ - 0.84, 1.52, -0.02, 0.24, 2.95, 0.26);
  b.addFaceBox(b.trimBoxes, ex, 0, 0, eastRot, -eastCenterZ + 0.84, 1.52, -0.02, 0.24, 2.95, 0.26);
  b.addFaceBox(b.trimBoxes, ex, 0, 0, eastRot, -eastCenterZ, 3.06, 0.0, 1.96, 0.26, 0.3);
  addRecessedGraniteWindow(b, ex, 0, eastCenterZ, eastRot, -3.55, 5.4, 1.2, 1.85, 2, 3);
  addRecessedGraniteWindow(b, ex, 0, eastCenterZ, eastRot, 3.55, 5.4, 1.2, 1.85, 2, 3);
  b.addMesh(new THREE.TorusGeometry(0.62, 0.12, 8, 16), b.pal.graniteTrim, ex + 0.04, 10.95, eastCenterZ, eastRot);
  b.addMesh(new THREE.CircleGeometry(0.54, 14), b.pal.windowGlass, ex + 0.02, 10.95, eastCenterZ, eastRot, 0, false);

  // 2. Body 1 North Side Wall (z = Z_NORTH = -6.90, x = -11.85 .. +2.20 -> w = 14.05, center = -4.825)
  const northRot = Math.PI;
  const n1W = 14.05;
  const n1MidX = -4.825;
  const n1H = NAVE_WALL_TOP_Y - PLINTH_TOP_Y;
  const n1WinXs = [-5.2, -1.6, 1.0];
  // With northRot = PI, local +x = -X -> world x_w maps to lx = n1MidX - x_w!
  const n1Holes: WallHoleSpec[] = n1WinXs.map((nx) => ({
    x0: n1MidX - nx - 0.62,
    x1: n1MidX - nx + 0.62,
    y0: 7.1 - PLINTH_TOP_Y,
    y1: 9.0 - PLINTH_TOP_Y,
  }));
  b.addMesh(
    createWallWithHolesGeometry(n1W, n1H, 0.08, n1Holes),
    b.pal.plasterWall,
    n1MidX,
    PLINTH_TOP_Y,
    Z_NORTH + 0.04,
    northRot
  );
  for (const nx of n1WinXs) {
    addRecessedGraniteWindow(b, 0, 0, Z_NORTH, northRot, -nx, 7.1, 1.24, 1.9, 2, 3);
  }
  b.addBox(b.trimBoxes, -5.0, NAVE_CORNICE_TOP_Y - 0.35, Z_NORTH - 0.1, 15.3, 0.7, 0.44);
  b.addBox(b.trimBoxes, X_MID, 0.5 * (PLINTH_TOP_Y + NAVE_WALL_TOP_Y), Z_NORTH + 0.14, 0.64, n1H, 0.44);
  b.addBox(b.trimBoxes, X_WEST + 0.32, 0.5 * (PLINTH_TOP_Y + NAVE_WALL_TOP_Y), Z_NORTH + 0.14, 0.64, n1H, 0.44);

  // 3. Body 2 North Side Wall (z = Z_NORTH_B2 = -6.50, x = +2.80 .. +11.90 -> w = 9.10, center = +7.35)
  const n2W = 9.1;
  const n2MidX = 7.35;
  const n2H = CHANCEL_WALL_TOP_Y - PLINTH_TOP_Y;
  const n2WinXs = [5.4, 9.3];
  const n2Holes: WallHoleSpec[] = n2WinXs.map((nx) => ({
    x0: n2MidX - nx - 0.58,
    x1: n2MidX - nx + 0.58,
    y0: 5.4 - PLINTH_TOP_Y,
    y1: 7.25 - PLINTH_TOP_Y,
  }));
  b.addMesh(
    createWallWithHolesGeometry(n2W, n2H, 0.08, n2Holes),
    b.pal.plasterWall,
    n2MidX,
    PLINTH_TOP_Y,
    Z_NORTH_B2 + 0.04,
    northRot
  );
  for (const nx of n2WinXs) {
    addRecessedGraniteWindow(b, 0, 0, Z_NORTH_B2, northRot, -nx, 5.4, 1.16, 1.85, 2, 3);
  }
  // Body 2 North Cornice filling solidly up to roof eave (y = 9.45 .. 10.00)
  b.addBox(b.trimBoxes, 7.5, 9.72, Z_NORTH_B2 - 0.08, 10.3, 0.56, 0.44);

  // 4. Step-Down East Wall closing Body 1 cleanly above Body 2 Chancel roof (x = X_MID = +2.50)
  b.addBox(b.plasterBoxes, X_MID - 0.15, 0.5 * (CHANCEL_WALL_TOP_Y + NAVE_CORNICE_TOP_Y), 0.0, 0.34, NAVE_CORNICE_TOP_Y - CHANCEL_WALL_TOP_Y, 13.8);
  b.addBox(b.trimBoxes, X_MID + 0.08, NAVE_CORNICE_TOP_Y - 0.24, 0.0, 0.38, 0.48, 14.0);
}

function buildRoofs(b: CapelaBuilder): void {
  // 1. Body 1 Main Nave Dual-Pitched Terracotta Roof (x = -12.35..+2.65, z = -2.35..+7.10, ridge z = MAIN_CENTER_Z)
  const naveEaveY = NAVE_CORNICE_TOP_Y;
  const naveRidgeY = NAVE_CORNICE_TOP_Y + 3.25;
  const naveQuads: RoofQuad[] = [
    {
      a: [X_WEST + 0.15, naveEaveY - 0.04, Z_SOUTH + 0.24],
      b: [X_MID + 0.18, naveEaveY - 0.04, Z_SOUTH + 0.24],
      c: [X_MID + 0.18, naveRidgeY, MAIN_CENTER_Z],
      d: [X_WEST + 0.15, naveRidgeY, MAIN_CENTER_Z],
    },
    {
      a: [X_MID + 0.18, naveEaveY - 0.04, -2.35],
      b: [X_WEST + 0.15, naveEaveY - 0.04, -2.35],
      c: [X_WEST + 0.15, naveRidgeY, MAIN_CENTER_Z],
      d: [X_MID + 0.18, naveRidgeY, MAIN_CENTER_Z],
    },
  ];
  b.addMesh(buildSlopedRoofMesh(naveQuads), b.pal.roofClay);
  b.addBox(b.ridgeBoxes, -4.85, naveRidgeY + 0.08, MAIN_CENTER_Z, 15.05, 0.22, 0.34);

  // 2. Left Supporting Aisle Parallel Dual-Pitched Terracotta Roof behind Bell Tower (x = -8.0..+2.65, z = -7.08..-2.35)
  const aisleRidgeZ = -4.7;
  const aisleRidgeY = naveEaveY + 1.4;
  const aisleQuads: RoofQuad[] = [
    {
      a: [-8.0, naveEaveY - 0.04, -2.35],
      b: [X_MID + 0.18, naveEaveY - 0.04, -2.35],
      c: [X_MID + 0.18, aisleRidgeY, aisleRidgeZ],
      d: [-8.0, aisleRidgeY, aisleRidgeZ],
    },
    {
      a: [X_MID + 0.18, naveEaveY - 0.04, Z_NORTH - 0.18],
      b: [-8.0, naveEaveY - 0.04, Z_NORTH - 0.18],
      c: [-8.0, aisleRidgeY, aisleRidgeZ],
      d: [X_MID + 0.18, aisleRidgeY, aisleRidgeZ],
    },
  ];
  b.addMesh(buildSlopedRoofMesh(aisleQuads), b.pal.roofClay);
  b.addBox(b.ridgeBoxes, -2.66, aisleRidgeY + 0.08, aisleRidgeZ, 10.68, 0.2, 0.3);

  // East vertical closing gables on Body 1 (Main Nave & Left Supporting Aisle) at x = X_MID
  b.addMesh(
    createTriangularGableGeometry(9.45, 3.25, 0.34),
    b.pal.plasterWall,
    X_MID - 0.08,
    naveEaveY,
    MAIN_CENTER_Z,
    Math.PI / 2
  );
  b.addMesh(
    createTriangularGableGeometry(4.7, 1.4, 0.34),
    b.pal.plasterWall,
    X_MID - 0.08,
    naveEaveY,
    aisleRidgeZ,
    Math.PI / 2
  );

  // 3. Body 2 Chancel / Sacristy Dual-Pitched Terracotta Roof (x = +2.5..+12.7, z = -6.7..+7.1, ridge at z = 0.2)
  const chanEaveY = CHANCEL_CORNICE_TOP_Y;
  const chanRidgeY = CHANCEL_CORNICE_TOP_Y + 3.0;
  const chanQuads: RoofQuad[] = [
    {
      a: [X_MID, chanEaveY - 0.06, Z_SOUTH + 0.2],
      b: [X_EAST + 0.2, chanEaveY - 0.06, Z_SOUTH + 0.2],
      c: [X_EAST + 0.2, chanRidgeY, 0.2],
      d: [X_MID, chanRidgeY, 0.2],
    },
    {
      a: [X_EAST + 0.2, chanEaveY - 0.06, Z_NORTH_B2 - 0.2],
      b: [X_MID, chanEaveY - 0.06, Z_NORTH_B2 - 0.2],
      c: [X_MID, chanRidgeY, 0.2],
      d: [X_EAST + 0.2, chanRidgeY, 0.2],
    },
  ];
  b.addMesh(buildSlopedRoofMesh(chanQuads), b.pal.roofClay);
  b.addBox(b.ridgeBoxes, 7.6, chanRidgeY + 0.08, 0.2, 10.2, 0.22, 0.34);
}

// ---------- PUBLIC API / EXPORTS

export function buildCapelaDasAlmas(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.60556, 41.14983, terrain, -0.26);
  g.name = 'capela-das-almas';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, X_WEST, Z_SOUTH),
    localTerrainDeltaY(g, terrain, X_WEST, Z_NORTH),
    localTerrainDeltaY(g, terrain, X_MID, Z_SOUTH),
    localTerrainDeltaY(g, terrain, X_EAST, Z_SOUTH),
    localTerrainDeltaY(g, terrain, X_EAST, Z_NORTH_B2)
  );
  const plinthBotY = Math.max(-1.6, Math.min(-0.55, minLocalDeltaY - 0.45));

  const pal = createPalette(m);
  const b = new CapelaBuilder(g, pal);
  const bellGeom = createBellGeometry();

  buildStructuralShellAndPlinth(b, plinthBotY);
  buildWestMainFacade(b);
  buildBellTower(b, bellGeom);
  buildSouthNaveAndChancelWalls(b);
  buildNorthAndEastRearElevations(b);
  buildRoofs(b);

  b.finalize();
  return g;
}
