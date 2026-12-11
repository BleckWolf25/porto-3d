/**
 * @file igrejaDoCarmo.ts
 *
 * @version 2.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Igreja do Carmo, Casa Escondida, Igreja dos Carmelitas, and Bell Tower.
 *
 * @description
 * Builds the National Monument twin-church complex anchored to Praça de Gomes Teixeira and
 * Rua do Carmo: grounded granite plinth & entry apron; 4.1 m Carmelitas Bell Tower with granite
 * base, azulejo mid-shaft, granite arched belfry with hanging bell, iron balcony, and ribbed
 * bulbous stone cupola; 17th-century Mannerist Igreja dos Carmelitas with 3-arch iron-gated
 * portico, 3 statue niches, trapezoidal raking side windows, triangular escutcheon pediment,
 * dual-pitched terracotta roof, and windowed northern chancel; 1.1 m white-plastered Casa
 * Escondida; and 18th-century Rococo Igreja do Carmo featuring carved timber portal, Elias and
 * Eliseu niches, corbeled balustrade balcony, glazed Santa Ana sanctuary window, sinuous
 * Rococo gable with four weathered-stone Evangelist statues, East side portal at street level,
 * 1912 Silvestre Silvestri azulejo mural, and windowed northern Capela-Mor with roof lantern.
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

interface CarmoPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  statueStone: THREE.MeshStandardMaterial;
  nicheMarble: THREE.MeshStandardMaterial;
  azulejoNave: THREE.MeshStandardMaterial;
  azulejoRear: THREE.MeshStandardMaterial;
  azulejoPattern: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  roofRidge: THREE.MeshStandardMaterial;
  woodDoor: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  sanctuaryGlass: THREE.MeshPhysicalMaterial;
  recessDark: THREE.MeshStandardMaterial;
  pavingApron: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bronze: THREE.Material;
}

class CarmoBuilder {
  public readonly root: THREE.Group;
  public readonly pal: CarmoPalette;

  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly statueBoxes: BoxItem[] = [];
  public readonly nicheMarbleBoxes: BoxItem[] = [];
  public readonly woodBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly ridgeBoxes: BoxItem[] = [];

  public readonly ironStruts = new StrutBatch();
  public readonly whiteMullions = new StrutBatch();
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly urnMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: CarmoPalette) {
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
    tileU = 4.0,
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

  public addBaluster(x: number, yBottom: number, z: number, height = 0.9, radiusScale = 0.8): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.balusterMatrices.push(this.dummy.matrix.clone());
  }

  public addUrn(x: number, yBottom: number, z: number, height = 1.6, radiusScale = 0.52): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.urnMatrices.push(this.dummy.matrix.clone());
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
      [this.statueBoxes, this.pal.statueStone, true],
      [this.nicheMarbleBoxes, this.pal.nicheMarble, true],
      [this.woodBoxes, this.pal.woodDoor, true],
      [this.ridgeBoxes, this.pal.roofRidge, true],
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

    this.root.add(this.ironStruts.build(this.pal.ironWork, 5));
    const mullions = this.whiteMullions.build(this.pal.plasterWall, 4);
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

function makePortoGraniteMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const rand = mulberry32(1756);

  const cols = 8;
  const rows = 12;
  const cw = size / cols;
  const rh = size / rows;

  // Calibrated weathered Porto granite so walls retain crisp stone block contrast under ACESFilmic daylight
  const baseR = 160;
  const baseG = 152;
  const baseB = 138;

  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const xOff = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + xOff;
      const y = r * rh;
      const delta = (rand() - 0.5) * 22;
      const warm = (rand() - 0.5) * 8;
      const rr = Math.min(255, Math.max(0, Math.round(baseR + delta + warm)));
      const gg = Math.min(255, Math.max(0, Math.round(baseG + delta)));
      const bb = Math.min(255, Math.max(0, Math.round(baseB + delta - warm * 0.6)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x, y, cw + 0.5, rh + 0.5);

      const bv = Math.round(166 + (rand() - 0.5) * 26);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, cw + 0.5, rh + 0.5);
    }
  }

  for (let i = 0; i < 36; i++) {
    const sx = rand() * size;
    const sw = 4 + rand() * 12;
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(42, 38, 32, 0.14)');
    grad.addColorStop(0.5, 'rgba(42, 38, 32, 0.04)');
    grad.addColorStop(1, 'rgba(42, 38, 32, 0.13)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, sw, size);
  }

  for (let i = 0; i < 12000; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    const dark = rand() > 0.48;
    ctx.fillStyle = dark ? 'rgba(34,31,27,0.14)' : 'rgba(222,216,204,0.11)';
    ctx.fillRect(px, py, 2, 2);
  }

  ctx.fillStyle = 'rgba(54,49,43,0.72)';
  bCtx.fillStyle = '#2c2c2c';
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

function paintAzulejoScenePanel(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  h: number,
  includeApparition: boolean
): void {
  const pw = x1 - x0;
  const cx = 0.5 * (x0 + x1);

  // Soft cobalt sky washes and cloud wisps
  const skyGrad = ctx.createRadialGradient(cx, h * 0.25, 10, cx, h * 0.28, pw * 0.48);
  skyGrad.addColorStop(0, 'rgba(246, 249, 253, 0.96)');
  skyGrad.addColorStop(0.55, 'rgba(66, 114, 178, 0.16)');
  skyGrad.addColorStop(1, 'rgba(242, 246, 251, 0.04)');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(x0 + 18, 18, pw - 36, h * 0.52);

  if (includeApparition) {
    ctx.strokeStyle = 'rgba(42, 88, 156, 0.16)';
    ctx.lineWidth = 2.5;
    for (let a = -0.95; a <= 0.95; a += 0.14) {
      ctx.beginPath();
      ctx.moveTo(cx, h * 0.19);
      ctx.lineTo(cx + Math.sin(a) * pw * 0.42, h * 0.19 + Math.cos(a) * h * 0.3);
      ctx.stroke();
    }

    // Layered cloud banks around heavenly vision
    ctx.fillStyle = 'rgba(246, 249, 252, 0.92)';
    ctx.strokeStyle = 'rgba(38, 82, 148, 0.36)';
    ctx.lineWidth = 2;
    for (const [ox, oy, rx, ry] of [
      [-54, 18, 44, 20],
      [54, 18, 46, 20],
      [0, -8, 50, 26],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox, h * 0.22 + oy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Virgin of Mount Carmel figure with flowing cobalt cloak
    ctx.fillStyle = 'rgba(28, 68, 134, 0.85)';
    ctx.beginPath();
    ctx.moveTo(cx - 18, h * 0.3);
    ctx.bezierCurveTo(cx - 12, h * 0.22, cx - 5, h * 0.19, cx, h * 0.18);
    ctx.bezierCurveTo(cx + 5, h * 0.19, cx + 12, h * 0.22, cx + 18, h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#edf1f7';
    ctx.beginPath();
    ctx.arc(cx, h * 0.165, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft painterly Mount Carmel slopes (no harsh unblended flat blocks)
  ctx.fillStyle = 'rgba(64, 110, 174, 0.24)';
  ctx.strokeStyle = 'rgba(32, 74, 138, 0.56)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0 + 18, h - 18);
  for (let x = x0 + 18; x <= x1 - 18; x += 20) {
    const hy = h * 0.56 - 28 * Math.sin((x - x0) / 110) - 14 * Math.cos((x - x0) / 52);
    ctx.lineTo(x, hy);
  }
  ctx.lineTo(x1 - 18, h - 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Softly shaded foliage & olive tree crowns rather than sharp dark spikes
  for (let t = 0; t < 4; t++) {
    const tx = x0 + pw * (0.14 + t * 0.24);
    const ty = h * 0.54 - 18 * Math.sin((tx - x0) / 110);
    const treeGrad = ctx.createRadialGradient(tx, ty - 14, 3, tx, ty - 10, 26);
    treeGrad.addColorStop(0, 'rgba(30, 72, 138, 0.65)');
    treeGrad.addColorStop(1, 'rgba(30, 72, 138, 0.08)');
    ctx.fillStyle = treeGrad;
    ctx.beginPath();
    ctx.ellipse(tx, ty - 12, 18, 28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Naturalistic draped Carmelite figure groups in foreground (varied stances, soft folds)
  const groupCenters = [x0 + pw * 0.22, x0 + pw * 0.52, x0 + pw * 0.8];
  for (const gx of groupCenters) {
    for (const [dx, dy, sc] of [
      [-16, 8, 0.88],
      [0, 0, 1.04],
      [15, 6, 0.92],
    ]) {
      const fx = gx + dx;
      const fy = h * 0.72 + dy;
      const fgGrad = ctx.createLinearGradient(fx - 10, fy, fx + 10, fy + 48 * sc);
      fgGrad.addColorStop(0, 'rgba(32, 74, 140, 0.82)');
      fgGrad.addColorStop(1, 'rgba(24, 58, 114, 0.62)');
      ctx.fillStyle = fgGrad;
      ctx.beginPath();
      ctx.moveTo(fx - 12 * sc, fy + 48 * sc);
      ctx.quadraticCurveTo(fx - 8 * sc, fy + 14 * sc, fx, fy + 8 * sc);
      ctx.quadraticCurveTo(fx + 8 * sc, fy + 14 * sc, fx + 12 * sc, fy + 48 * sc);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#eaeff6';
      ctx.strokeStyle = 'rgba(26, 62, 122, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(fx, fy + 3 * sc, 5.5 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Ornate Rococo Cobalt-Blue Panel Frame & Scrollwork Border
  ctx.strokeStyle = '#1d498f';
  ctx.lineWidth = 8;
  ctx.strokeRect(x0 + 8, 8, pw - 16, h - 16);
  ctx.strokeStyle = '#3165b5';
  ctx.lineWidth = 2.8;
  ctx.strokeRect(x0 + 18, 18, pw - 36, h - 36);

  // Subtle decorative scroll scallops along border
  ctx.strokeStyle = 'rgba(29, 73, 143, 0.78)';
  ctx.lineWidth = 2;
  for (let sx = x0 + 32; sx <= x1 - 32; sx += 32) {
    ctx.beginPath();
    ctx.arc(sx, 14, 7, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, h - 14, 7, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
}

function finalizeAzulejoCanvas(
  cCol: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);
  const rand = mulberry32(seed);

  bCtx.fillStyle = '#c0c0c0';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#383838';
  rCtx.fillRect(0, 0, w, h);

  const tile = 16;
  for (let ty = 0; ty < h; ty += tile) {
    for (let tx = 0; tx < w; tx += tile) {
      const tint = (rand() - 0.5) * 9;
      ctx.fillStyle =
        tint > 0
          ? `rgba(255,255,255,${(tint / 255).toFixed(3)})`
          : `rgba(28,48,88,${(-tint / 255).toFixed(3)})`;
      ctx.fillRect(tx, ty, tile, tile);
    }
  }

  ctx.strokeStyle = 'rgba(48, 66, 94, 0.22)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#686868';
  bCtx.lineWidth = 1;
  for (let x = 0; x < w; x += tile) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, h);
    bCtx.stroke();
  }
  for (let y = 0; y < h; y += tile) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(w, y);
    bCtx.stroke();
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

function makeCarmoAzulejoNaveMaps() {
  const w = 1024;
  const h = 512;
  const [cCol, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(0, 0, w, h);

  // 3 distinct framed mural panels matching East nave bays (portal bay + 2 great nave panels)
  paintAzulejoScenePanel(ctx, 4, 210, h, false);
  paintAzulejoScenePanel(ctx, 218, 610, h, true);
  paintAzulejoScenePanel(ctx, 618, 1020, h, true);

  return finalizeAzulejoCanvas(cCol, ctx, w, h, 1912);
}

function makeCarmoAzulejoRearMaps() {
  const w = 512;
  const h = 256;
  const [cCol, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(0, 0, w, h);

  // 2 matching sacristy/chancel azulejo panels without squished extra borders
  paintAzulejoScenePanel(ctx, 4, 252, h, false);
  paintAzulejoScenePanel(ctx, 260, 508, h, false);

  return finalizeAzulejoCanvas(cCol, ctx, w, h, 1913);
}

function makeTowerPatternAzulejoMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#eceff3';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c0c0c0';
  bCtx.fillRect(0, 0, size, size);

  const cell = 32;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const cx = x + cell * 0.5;
      const cy = y + cell * 0.5;
      ctx.fillStyle = '#3868aa';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      for (const [dx, dy] of [
        [8, 0],
        [-8, 0],
        [0, 8],
        [0, -8],
      ]) {
        ctx.fillStyle = 'rgba(56, 104, 170, 0.45)';
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(42, 82, 144, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
    }
  }

  ctx.strokeStyle = 'rgba(65, 75, 92, 0.25)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#686868';
  bCtx.lineWidth = 1;
  for (let i = 0; i < size; i += cell) {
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
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, i);
    bCtx.lineTo(size, i);
    bCtx.stroke();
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
  const rand = mulberry32(1628);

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
      const shift = (rand() - 0.5) * 20;
      const tr = Math.min(220, Math.max(85, Math.round(156 + shift)));
      const tg = Math.min(155, Math.max(45, Math.round(70 + shift * 0.55)));
      const tb = Math.min(120, Math.max(25, Math.round(42 + shift * 0.35)));

      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgb(${Math.round(tr * 0.72)},${Math.round(tg * 0.72)},${Math.round(tb * 0.72)})`);
      g.addColorStop(0.45, `rgb(${Math.min(255, Math.round(tr * 1.07))},${Math.min(255, Math.round(tg * 1.07))},${Math.min(255, Math.round(tb * 1.07))})`);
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

function makeCarvedWoodDoorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#472a18';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#25140b';
  ctx.fillRect(126, 0, 4, 512);

  for (const lx of [16, 140]) {
    for (const [py, ph] of [
      [26, 132],
      [182, 168],
      [374, 112],
    ]) {
      ctx.fillStyle = '#311b0f';
      ctx.fillRect(lx, py, 100, ph);
      ctx.fillStyle = '#5c3822';
      ctx.fillRect(lx + 6, py + 6, 88, ph - 12);
      ctx.fillStyle = '#432717';
      ctx.fillRect(lx + 14, py + 14, 72, ph - 28);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPalette(m: CityMaterials): CarmoPalette {
  const gMaps = makePortoGraniteMaps();
  const naveAzMaps = makeCarmoAzulejoNaveMaps();
  const rearAzMaps = makeCarmoAzulejoRearMaps();
  const towerAzMaps = makeTowerPatternAzulejoMaps();
  const roofMaps = makeTerracottaTileMaps();
  const woodDoorTex = makeCarvedWoodDoorTexture();

  const graniteBody = new THREE.MeshStandardMaterial({
    map: gMaps.map,
    bumpMap: gMaps.bumpMap,
    bumpScale: 0.04,
    roughness: 0.87,
    metalness: 0.03,
  });

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#b4ab9c');
  graniteTrim.roughness = 0.82;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#7a7267');
  graniteDark.roughness = 0.9;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#eae5da');
  plasterWall.roughness = 0.86;

  // Evangelist statues: carved weathered granite matching im7
  const statueStone = m.granite.clone();
  statueStone.color.set('#b5ada0');
  statueStone.roughness = 0.78;

  // Shaded ground-floor prophet statues & Santa Ana: pale marble/limestone
  const nicheMarble = m.whitePlaster.clone();
  nicheMarble.color.set('#dcd6ca');
  nicheMarble.roughness = 0.72;

  const azulejoNave = new THREE.MeshStandardMaterial({
    map: naveAzMaps.map,
    bumpMap: naveAzMaps.bumpMap,
    bumpScale: 0.02,
    roughnessMap: naveAzMaps.roughnessMap,
    roughness: 0.28,
    metalness: 0.06,
  });

  const azulejoRear = new THREE.MeshStandardMaterial({
    map: rearAzMaps.map,
    bumpMap: rearAzMaps.bumpMap,
    bumpScale: 0.02,
    roughnessMap: rearAzMaps.roughnessMap,
    roughness: 0.28,
    metalness: 0.06,
  });

  const azulejoPattern = new THREE.MeshStandardMaterial({
    map: towerAzMaps.map,
    bumpMap: towerAzMaps.bumpMap,
    bumpScale: 0.02,
    roughness: 0.3,
    metalness: 0.06,
  });

  const roofClay = new THREE.MeshStandardMaterial({
    map: roofMaps.map,
    bumpMap: roofMaps.bumpMap,
    bumpScale: 0.045,
    roughness: 0.78,
    metalness: 0.03,
  });

  const roofRidge = new THREE.MeshStandardMaterial({
    color: '#9c462a',
    roughness: 0.76,
    metalness: 0.04,
  });

  const woodDoor = new THREE.MeshStandardMaterial({
    map: woodDoorTex,
    roughness: 0.72,
    metalness: 0.06,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#22303c');
  windowGlass.roughness = 0.18;
  windowGlass.metalness = 0.36;

  const sanctuaryGlass = m.stadiumTranslucent.clone();
  sanctuaryGlass.color.set('#9ec2d8');
  sanctuaryGlass.roughness = 0.14;
  sanctuaryGlass.metalness = 0.12;
  sanctuaryGlass.opacity = 0.62;

  // Warm shadowed stone niche interior rather than pitch-black cavities
  const recessDark = new THREE.MeshStandardMaterial({
    color: '#342f2a',
    roughness: 0.94,
    metalness: 0.03,
  });

  const pavingApron = m.calcada.clone();
  pavingApron.color.set('#969086');
  pavingApron.roughness = 0.9;

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    statueStone,
    nicheMarble,
    azulejoNave,
    azulejoRear,
    azulejoPattern,
    roofClay,
    roofRidge,
    woodDoor,
    windowGlass,
    sanctuaryGlass,
    recessDark,
    pavingApron,
    ironWork: m.wroughtIron,
    bronze: m.bronze,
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
    new THREE.Vector2(0.14, 0.12),
    new THREE.Vector2(0.085, 0.22),
    new THREE.Vector2(0.155, 0.42),
    new THREE.Vector2(0.14, 0.58),
    new THREE.Vector2(0.075, 0.78),
    new THREE.Vector2(0.135, 0.9),
    new THREE.Vector2(0.135, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

function createUrnFinialGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.48, 0.1),
    new THREE.Vector2(0.26, 0.2),
    new THREE.Vector2(0.54, 0.4),
    new THREE.Vector2(0.48, 0.56),
    new THREE.Vector2(0.22, 0.7),
    new THREE.Vector2(0.28, 0.78),
    new THREE.Vector2(0.14, 0.91),
    new THREE.Vector2(0.02, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

function createBellGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 1.0),
    new THREE.Vector2(0.34, 0.94),
    new THREE.Vector2(0.46, 0.78),
    new THREE.Vector2(0.54, 0.44),
    new THREE.Vector2(0.66, 0.18),
    new THREE.Vector2(0.84, 0.03),
    new THREE.Vector2(0.88, 0.0),
    new THREE.Vector2(0.76, 0.0),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function createBulbousCupolaGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(radius, 0.0),
    new THREE.Vector2(radius * 1.03, height * 0.18),
    new THREE.Vector2(radius * 0.94, height * 0.38),
    new THREE.Vector2(radius * 0.64, height * 0.66),
    new THREE.Vector2(radius * 0.32, height * 0.86),
    new THREE.Vector2(radius * 0.16, height),
  ];
  return new THREE.LatheGeometry(pts, 16);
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
  shape.moveTo(-hw, impostY);
  shape.lineTo(-r, impostY);
  shape.absarc(0, impostY, r, Math.PI, 0, true);
  shape.lineTo(hw, impostY);
  shape.lineTo(hw, topY);
  shape.lineTo(-hw, topY);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createArchRingGeometry(innerR: number, outerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.absarc(0, 0, innerR, Math.PI, 0, true);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createVoluteGeometry(w: number, h: number, depth: number, mirrorX = false): THREE.BufferGeometry {
  const s = mirrorX ? -1 : 1;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(s * w, 0);
  shape.lineTo(s * w, h * 0.22);
  shape.bezierCurveTo(s * w * 0.65, h * 0.34, s * w * 0.45, h * 0.72, s * w * 0.14, h * 0.94);
  shape.lineTo(0, h);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

// Trapezoidal raking-top window geometry for Carmelitas angled side windows (im7)
function createRakingWindowGeometry(
  w: number,
  hLeft: number,
  hRight: number,
  depth: number
): THREE.BufferGeometry {
  const hw = w * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, hRight);
  shape.lineTo(-hw, hLeft);
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createRococoGableGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, 0.8);
  shape.bezierCurveTo(hw * 0.78, 1.3, hw * 0.68, 3.8, hw * 0.45, 4.4);
  shape.bezierCurveTo(hw * 0.32, 4.8, hw * 0.28, height * 0.88, 0, height);
  shape.bezierCurveTo(-hw * 0.28, height * 0.88, -hw * 0.32, 4.8, -hw * 0.45, 4.4);
  shape.bezierCurveTo(-hw * 0.68, 3.8, -hw * 0.78, 1.3, -hw, 0.8);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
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
  return geom;
}

function buildSlopedRoofMesh(
  quads: RoofQuad[],
  tris: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [],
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

function addDualPitchedRoof(
  b: CarmoBuilder,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yEave: number,
  yRidge: number
): void {
  const cx = 0.5 * (x0 + x1);
  b.addMesh(
    buildSlopedRoofMesh([
      { a: [x0, yEave, z0], b: [x0, yEave, z1], c: [cx, yRidge, z1], d: [cx, yRidge, z0] },
      { a: [x1, yEave, z1], b: [x1, yEave, z0], c: [cx, yRidge, z0], d: [cx, yRidge, z1] },
    ]),
    b.pal.roofClay
  );
  b.addBox(b.ridgeBoxes, cx, yRidge + 0.09, 0.5 * (z0 + z1), 0.28, 0.2, z1 - z0 + 0.25);
  b.addMesh(
    createTriangularGableGeometry(x1 - x0 - 0.1, yRidge - yEave, 0.45),
    b.pal.graniteBody,
    cx,
    yEave,
    z0 + 0.22,
    Math.PI
  );
}

function addStatueSilhouette(
  b: CarmoBuilder,
  ox: number,
  oyBottom: number,
  oz: number,
  faceRotY: number,
  lx: number,
  lz: number,
  scale = 1.0,
  opts: { isMarble?: boolean; withArm?: boolean } = {}
): void {
  const bucket = opts.isMarble ? b.nicheMarbleBoxes : b.statueBoxes;
  b.addFaceBox(bucket, ox, oyBottom, oz, faceRotY, lx, 0.18 * scale, lz, 0.62 * scale, 0.36 * scale, 0.52 * scale);
  b.addFaceBox(bucket, ox, oyBottom, oz, faceRotY, lx, 0.92 * scale, lz, 0.54 * scale, 1.15 * scale, 0.42 * scale);
  b.addFaceBox(bucket, ox, oyBottom, oz, faceRotY, lx, 1.66 * scale, lz, 0.6 * scale, 0.42 * scale, 0.4 * scale);
  b.addFaceBox(bucket, ox, oyBottom, oz, faceRotY, lx, 2.08 * scale, lz, 0.32 * scale, 0.36 * scale, 0.32 * scale);
  if (opts.withArm) {
    b.addFaceBox(bucket, ox, oyBottom, oz, faceRotY, lx + 0.32 * scale, 1.68 * scale, lz + 0.14 * scale, 0.36 * scale, 0.16 * scale, 0.18 * scale, 0, 0.35);
  }
}

function addArchedNicheWithStatue(
  b: CarmoBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  yBottom: number,
  w: number,
  rectH: number,
  statueScale = 1.0
): void {
  const r = w * 0.5;
  const ySpring = yBottom + rectH;
  const midY = yBottom + rectH * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (px: number, py: number, pz: number): THREE.Vector3 =>
    V(ox + px * c + pz * s, oy + py, oz - px * s + pz * c);

  b.addFaceBox(b.recessBoxes, ox, oy, oz, faceRotY, lx, midY, 0.02, w - 0.04, rectH, 0.12);
  const archFill = new THREE.CylinderGeometry(r, r, 0.1, 10, 1, false, 0, Math.PI);
  archFill.rotateZ(Math.PI / 2);
  archFill.rotateY(Math.PI / 2);
  const afPos = toWorld(lx, ySpring, 0.03);
  b.addMesh(archFill, b.pal.recessDark, afPos.x, afPos.y, afPos.z, faceRotY, 0, false);

  const ringPos = toWorld(lx, ySpring, 0.1);
  b.addMesh(createArchRingGeometry(r, r + 0.22, 0.2), b.pal.graniteTrim, ringPos.x, ringPos.y, ringPos.z, faceRotY);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (r + 0.1), midY, 0.09, 0.2, rectH, 0.18);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (r + 0.1), midY, 0.09, 0.2, rectH, 0.18);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom - 0.12, 0.12, w + 0.4, 0.24, 0.26);

  addStatueSilhouette(b, ox, oy + yBottom + 0.02, oz, faceRotY, lx, 0.16, statueScale, { isMarble: true });
}

function addArchedGrilleWindow(
  b: CarmoBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  yBottom: number,
  w: number,
  rectH: number,
  hasScrollPediment = false
): void {
  const r = w * 0.5;
  const ySpring = yBottom + rectH;
  const midY = yBottom + rectH * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (px: number, py: number, pz: number): THREE.Vector3 =>
    V(ox + px * c + pz * s, oy + py, oz - px * s + pz * c);

  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, midY, 0.04, w, rectH, 0.08);
  const archFill = new THREE.CylinderGeometry(r, r, 0.08, 12, 1, false, 0, Math.PI);
  archFill.rotateZ(Math.PI / 2);
  archFill.rotateY(Math.PI / 2);
  const afPos = toWorld(lx, ySpring, 0.04);
  b.addMesh(archFill, b.pal.windowGlass, afPos.x, afPos.y, afPos.z, faceRotY, 0, false);

  const ringPos = toWorld(lx, ySpring, 0.12);
  b.addMesh(createArchRingGeometry(r, r + 0.24, 0.22), b.pal.graniteTrim, ringPos.x, ringPos.y, ringPos.z, faceRotY);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (r + 0.12), midY, 0.1, 0.24, rectH, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (r + 0.12), midY, 0.1, 0.24, rectH, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom - 0.12, 0.14, w + 0.48, 0.24, 0.28);

  for (const fx of [-0.25, 0, 0.25]) {
    b.addFaceStrut(b.whiteMullions, ox, oy, oz, faceRotY, lx + w * fx, yBottom + 0.04, 0.09, lx + w * fx, ySpring, 0.09, 0.028);
  }
  for (const fy of [0.25, 0.5, 0.75, 1.0]) {
    b.addFaceStrut(b.whiteMullions, ox, oy, oz, faceRotY, lx - r + 0.05, yBottom + rectH * fy, 0.09, lx + r - 0.05, yBottom + rectH * fy, 0.09, 0.028);
  }

  if (hasScrollPediment) {
    const py = ySpring + r + 0.36;
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - w * 0.24, py, 0.18, w * 0.52, 0.24, 0.32, 0, 0.36);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + w * 0.24, py, 0.18, w * 0.52, 0.24, 0.32, 0, -0.36);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, py + 0.24, 0.2, 0.36, 0.38, 0.28);
  }
}

function addRectGrilleWindow(
  b: CarmoBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  yBottom: number,
  w: number,
  h: number,
  cols = 3,
  rows = 4,
  opts: { hasPediment?: boolean; hasBalustradeApron?: boolean } = {}
): void {
  const midY = yBottom + h * 0.5;
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, midY, 0.04, w, h, 0.08);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + 0.12), midY, 0.1, 0.24, h + 0.2, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + 0.12), midY, 0.1, 0.24, h + 0.2, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom - 0.12, 0.12, w + 0.46, 0.24, 0.26);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom + h + 0.14, 0.12, w + 0.48, 0.28, 0.28);

  for (let c = 1; c < cols; c++) {
    const ux = lx - w * 0.5 + (c / cols) * w;
    b.addFaceStrut(b.whiteMullions, ox, oy, oz, faceRotY, ux, yBottom + 0.04, 0.09, ux, yBottom + h - 0.04, 0.09, 0.025);
  }
  for (let r = 1; r < rows; r++) {
    const uy = yBottom + (r / rows) * h;
    b.addFaceStrut(b.whiteMullions, ox, oy, oz, faceRotY, lx - w * 0.46, uy, 0.09, lx + w * 0.46, uy, 0.09, 0.025);
  }

  if (opts.hasPediment) {
    const py = yBottom + h + 0.46;
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - w * 0.26, py, 0.18, w * 0.56, 0.24, 0.34, 0, 0.34);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + w * 0.26, py, 0.18, w * 0.56, 0.24, 0.34, 0, -0.34);
  }
  if (opts.hasBalustradeApron) {
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, yBottom - 0.72, 0.1, w + 0.3, 0.16, 0.2);
    for (const frac of [-0.32, -0.1, 0.1, 0.32]) {
      const c = Math.cos(faceRotY);
      const s = Math.sin(faceRotY);
      const wx = ox + (lx + frac * w) * c + 0.12 * s;
      const wz = oz - (lx + frac * w) * s + 0.12 * c;
      b.addBaluster(wx, oy + yBottom - 0.66, wz, 0.52, 0.65);
    }
  }
}

function buildCarmelitasBellTower(b: CarmoBuilder, plinthBotY: number): void {
  const tx0 = -17.4;
  const tx1 = -13.3;
  const tz0 = 10.2;
  const tz1 = 16.0;
  const tcx = 0.5 * (tx0 + tx1);
  const tcz = 0.5 * (tz0 + tz1);
  const tw = tx1 - tx0; // 4.1
  const td = tz1 - tz0; // 5.8

  // Lower granite shaft (y = plinthBotY .. 9.0) & azulejo mid-shaft (y = 9.0 .. 18.0)
  b.addWorldUVBoxMesh(tx0, tx1, plinthBotY, 9.0, tz0, tz1, b.pal.graniteBody, 3.6, 2.8);
  b.addWorldUVBoxMesh(tx0, tx1, 9.0, 18.0, tz0, tz1, b.pal.azulejoPattern, 3.2, 3.2);

  for (const qx of [tx0 + 0.28, tx1 - 0.28]) {
    for (const qz of [tz0 + 0.28, tz1 - 0.28]) {
      b.addBox(b.trimBoxes, qx, 0.5 * (plinthBotY + 18.2), qz, 0.68, 18.2 - plinthBotY, 0.68);
    }
  }
  b.addBox(b.trimBoxes, tcx, 9.1, tcz, tw + 0.36, 0.42, td + 0.36);
  b.addBox(b.trimBoxes, tcx, 18.05, tcz, tw + 0.42, 0.48, td + 0.42);

  // Ground arched side portal, mid square window & circular medallion on South face (im7)
  addArchedGrilleWindow(b, 0, 0, tz1, 0, tcx, 0.15, 1.55, 2.25, true);
  addRectGrilleWindow(b, 0, 0, tz1, 0, tcx, 10.1, 1.25, 1.5, 2, 2);
  b.addMesh(new THREE.TorusGeometry(0.68, 0.12, 8, 16), b.pal.graniteTrim, tcx, 14.5, tz1 + 0.08, 0);
  b.addMesh(new THREE.CircleGeometry(0.58, 14), b.pal.graniteDark, tcx, 14.5, tz1 + 0.06, 0, 0, false);

  // Open-through Dressed Granite Belfry Chamber (y = 18.2 .. 23.0, matching im7)
  b.addBox(b.trimBoxes, tcx, 18.4, tcz, tw, 0.4, td);
  b.addBox(b.trimBoxes, tcx, 22.8, tcz, tw, 0.45, td);
  b.addBox(b.darkBoxes, tcx, 20.6, tcz, 1.0, 4.0, 1.0);

  for (const [qx, qz] of [
    [tx0 + 0.34, tz0 + 0.34],
    [tx1 - 0.34, tz0 + 0.34],
    [tx1 - 0.34, tz1 - 0.34],
    [tx0 + 0.34, tz1 - 0.34],
  ]) {
    b.addBox(b.trimBoxes, qx, 20.6, qz, 0.78, 4.4, 0.78);
  }
  b.addMesh(createArchSpandrelGeometry(tw - 0.6, 4.4, 1.9, 2.75, 0.55), b.pal.graniteBody, tcx, 18.4, tz1 - 0.25, 0);
  b.addMesh(createArchSpandrelGeometry(tw - 0.6, 4.4, 1.9, 2.75, 0.55), b.pal.graniteBody, tcx, 18.4, tz0 + 0.25, Math.PI);
  b.addMesh(createArchSpandrelGeometry(td - 0.6, 4.4, 2.15, 2.75, 0.55), b.pal.graniteBody, tx0 + 0.25, 18.4, tcz, -Math.PI / 2);
  b.addMesh(createArchSpandrelGeometry(td - 0.6, 4.4, 2.15, 2.75, 0.55), b.pal.graniteBody, tx1 - 0.25, 18.4, tcz, Math.PI / 2);
  b.addMesh(createArchRingGeometry(0.95, 1.22, 0.24), b.pal.graniteTrim, tcx, 21.15, tz1 + 0.04, 0);
  b.addMesh(createArchRingGeometry(1.08, 1.35, 0.24), b.pal.graniteTrim, tx0 - 0.04, 21.15, tcz, -Math.PI / 2);

  // Hanging bronze bell inside South arch
  const bell = new THREE.Mesh(createBellGeometry(), b.pal.bronze);
  bell.scale.set(0.58, 0.88, 0.58);
  bell.position.set(tcx, 20.1, tcz + 0.85);
  bell.castShadow = true;
  b.root.add(bell);

  // Projecting Cornice + Wrought-Iron Observation Balcony
  b.addBox(b.trimBoxes, tcx, 23.15, tcz, tw + 0.9, 0.5, td + 0.9);
  const bx0 = tx0 - 0.34;
  const bx1 = tx1 + 0.34;
  const bz0 = tz0 - 0.34;
  const bz1 = tz1 + 0.34;
  const corners: Array<[number, number]> = [
    [bx0, bz0],
    [bx1, bz0],
    [bx1, bz1],
    [bx0, bz1],
  ];
  for (let i = 0; i < 4; i++) {
    const p0 = corners[i];
    const p1 = corners[(i + 1) % 4];
    b.ironStruts.addCoords(p0[0], 24.22, p0[1], p1[0], 24.22, p1[1], 0.036);
    b.ironStruts.addCoords(p0[0], 23.82, p0[1], p1[0], 23.82, p1[1], 0.022);
    for (let s = 0; s <= 6; s++) {
      const f = s / 6;
      const rx = p0[0] + (p1[0] - p0[0]) * f;
      const rz = p0[1] + (p1[1] - p0[1]) * f;
      b.ironStruts.addCoords(rx, 23.38, rz, rx, 24.24, rz, 0.022);
    }
    b.addUrn(p0[0], 23.38, p0[1], 1.15, 0.32);
  }

  // Weathered Silver-Grey Ribbed Bulbous Stone Cupola & Cross Finial (im7 left!)
  const cupola = b.addMesh(createBulbousCupolaGeometry(1.92, 3.85), b.pal.statueStone, tcx, 23.35, tcz);
  cupola.scale.set(1.0, 1.0, td / tw);
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + Math.PI / 4;
    b.addBox(b.trimBoxes, tcx + Math.cos(a) * 1.15, 25.0, tcz + Math.sin(a) * 1.45, 0.24, 3.3, 0.24, -a, 0.32);
  }
  b.addMesh(new THREE.CylinderGeometry(0.32, 0.48, 0.9, 8), b.pal.graniteTrim, tcx, 27.45, tcz);
  b.ironStruts.addCoords(tcx, 27.8, tcz, tcx, 29.2, tcz, 0.045);
  b.ironStruts.addCoords(tcx - 0.45, 28.65, tcz, tcx + 0.45, 28.65, tcz, 0.038);
}

function buildCarmelitasChurch(b: CarmoBuilder, plinthBotY: number): void {
  const x0 = -13.3;
  const x1 = -1.1;
  const cx = 0.5 * (x0 + x1); // -7.2
  const z0 = -14.0;
  const z1 = 17.5;

  b.addWorldUVBoxMesh(x0, x1, plinthBotY, 13.0, z0, z1, b.pal.graniteBody, 4.0, 3.0);
  addDualPitchedRoof(b, x0 - 0.15, x1 + 0.15, z0 - 0.1, z1 - 0.2, 13.0, 16.2);

  // Side eaves cornices & corner pilasters along West/East/North walls of Carmelitas
  b.addBox(b.trimBoxes, x0 - 0.1, 12.85, 0.5 * (z0 + z1), 0.35, 0.48, z1 - z0);
  b.addBox(b.trimBoxes, x0 - 0.08, 6.5, z0 + 0.4, 0.35, 13.0, 0.8);
  for (const wz of [-8.0, -1.5, 5.0]) {
    addRectGrilleWindow(b, x0, 0, 0, -Math.PI / 2, wz, 8.8, 1.45, 2.3, 2, 3);
  }

  // Recessed Northern Chancel (Capela-Mor: x in [-11.0, -3.4], z in [-21.0, -14.0]) with rear window & cornice
  b.addWorldUVBoxMesh(-11.0, -3.4, plinthBotY, 11.0, -21.0, z0, b.pal.graniteBody, 3.8, 2.8);
  addDualPitchedRoof(b, -11.15, -3.25, -21.15, z0, 11.0, 13.2);
  b.addBox(b.trimBoxes, -7.2, 10.85, -17.5, 7.9, 0.45, 7.2);
  b.addBox(b.trimBoxes, -10.8, 5.5, -20.8, 0.65, 11.0, 0.65);
  b.addBox(b.trimBoxes, -3.6, 5.5, -20.8, 0.65, 11.0, 0.65);
  addArchedGrilleWindow(b, 0, 0, -21.0, Math.PI, 7.2, 5.2, 1.75, 2.5, true);

  // South Mannerist Facade (z = +17.5)
  for (const px of [-12.8, -9.2, -5.2, -1.6]) {
    b.addBox(b.trimBoxes, px, 6.5, z1 + 0.14, 0.65, 13.0, 0.34);
    b.addBox(b.trimBoxes, px, 5.25, z1 + 0.2, 0.85, 0.42, 0.45);
    b.addBox(b.trimBoxes, px, 8.2, z1 + 0.2, 0.85, 0.4, 0.45);
    b.addBox(b.trimBoxes, px, 12.85, z1 + 0.22, 0.88, 0.5, 0.48);
  }
  b.addBox(b.trimBoxes, cx, 5.25, z1 + 0.14, 12.6, 0.38, 0.36);
  b.addBox(b.trimBoxes, cx, 8.2, z1 + 0.14, 12.6, 0.38, 0.36);
  b.addBox(b.trimBoxes, cx, 13.05, z1 + 0.2, 12.8, 0.56, 0.52);

  // Ground Tier: 3 Round-Headed Arched Portico Bays with recessed dark wood doors + iron grilles
  const arches: Array<[number, number, number]> = [
    [-11.0, 2.0, 2.75],
    [-7.2, 2.5, 3.05],
    [-3.4, 2.0, 2.75],
  ];
  for (const [ax, aw, ah] of arches) {
    const r = aw * 0.5;
    b.addBox(b.recessBoxes, ax, ah * 0.5, z1 + 0.02, aw, ah, 0.12);
    b.addBox(b.woodBoxes, ax, ah * 0.45, z1 + 0.03, aw * 0.78, ah * 0.88, 0.08);
    const archGlass = new THREE.CylinderGeometry(r, r, 0.12, 12, 1, false, 0, Math.PI);
    archGlass.rotateZ(Math.PI / 2);
    archGlass.rotateY(Math.PI / 2);
    b.addMesh(archGlass, b.pal.recessDark, ax, ah, z1 + 0.02, 0, 0, false);
    b.addMesh(createArchRingGeometry(r, r + 0.24, 0.26), b.pal.graniteTrim, ax, ah, z1 + 0.14, 0);

    for (let u = -r + 0.24; u <= r - 0.24; u += 0.24) {
      b.ironStruts.addCoords(ax + u, 0.05, z1 + 0.12, ax + u, ah + Math.sqrt(Math.max(0, r * r - u * u)) - 0.04, z1 + 0.12, 0.022);
    }
    b.ironStruts.addCoords(ax - r, ah, z1 + 0.12, ax + r, ah, z1 + 0.12, 0.032);
  }

  // 3 Statue Niches directly above the 3 portico arches
  addArchedNicheWithStatue(b, 0, 0, z1 + 0.05, 0, -11.0, 5.55, 1.1, 1.35, 0.65);
  addArchedNicheWithStatue(b, 0, 0, z1 + 0.05, 0, -7.2, 5.55, 1.35, 1.65, 0.78);
  addArchedNicheWithStatue(b, 0, 0, z1 + 0.05, 0, -3.4, 5.55, 1.1, 1.35, 0.65);

  // Tier 2: Central rectangular clerestory window + 2 exact trapezoidal raking side windows (im7!)
  addRectGrilleWindow(b, 0, 0, z1 + 0.05, 0, -7.2, 8.85, 2.05, 3.2, 3, 4);
  for (const sgn of [-1, 1]) {
    const wx = -7.2 + sgn * 3.8;
    // Left side window rises toward center (-sgn == +1 -> hRight > hLeft); right window falls outward (hLeft > hRight)
    const hLeft = sgn < 0 ? 1.85 : 2.55;
    const hRight = sgn < 0 ? 2.55 : 1.85;
    const avgH = 0.5 * (hLeft + hRight);
    const slopeAng = Math.atan2(hRight - hLeft, 1.55);
    const slopeLen = Math.hypot(1.55, hRight - hLeft) + 0.42;

    b.addMesh(createRakingWindowGeometry(1.55, hLeft, hRight, 0.08), b.pal.windowGlass, wx, 8.85, z1 + 0.04, 0, 0, false);
    b.addBox(b.trimBoxes, wx, 8.78, z1 + 0.1, 1.9, 0.22, 0.22);
    b.addBox(b.trimBoxes, wx - 0.85, 8.85 + hLeft * 0.5, z1 + 0.1, 0.22, hLeft + 0.14, 0.22);
    b.addBox(b.trimBoxes, wx + 0.85, 8.85 + hRight * 0.5, z1 + 0.1, 0.22, hRight + 0.14, 0.22);
    b.addBox(b.trimBoxes, wx, 8.85 + avgH + 0.1, z1 + 0.12, slopeLen, 0.26, 0.24, 0, slopeAng);

    b.whiteMullions.addCoords(wx, 8.88, z1 + 0.09, wx, 8.85 + avgH - 0.04, z1 + 0.09, 0.025);
    b.whiteMullions.addCoords(wx - 0.72, 9.75, z1 + 0.09, wx + 0.72, 9.75, z1 + 0.09, 0.025);
  }

  // Triangular Mannerist Pediment, Scrolled Escutcheon Crest & Turning Finials
  b.addMesh(createTriangularGableGeometry(12.2, 3.2, 0.45), b.pal.graniteBody, cx, 13.1, z1 + 0.02, 0);
  const pedLen = Math.hypot(6.2, 3.3);
  const pedAng = Math.atan2(3.3, 6.2);
  b.addBox(b.trimBoxes, cx - 3.1, 14.75, z1 + 0.18, pedLen, 0.38, 0.52, 0, pedAng);
  b.addBox(b.trimBoxes, cx + 3.1, 14.75, z1 + 0.18, pedLen, 0.38, 0.52, 0, -pedAng);

  b.addBox(b.trimBoxes, cx, 15.8, z1 + 0.18, 2.4, 2.2, 0.42);
  b.addMesh(new THREE.TorusGeometry(0.75, 0.14, 8, 16), b.pal.graniteTrim, cx, 15.6, z1 + 0.42, 0);
  b.addMesh(createVoluteGeometry(1.1, 1.8, 0.35, true), b.pal.graniteTrim, cx - 1.1, 14.7, z1 + 0.25, 0);
  b.addMesh(createVoluteGeometry(1.1, 1.8, 0.35, false), b.pal.graniteTrim, cx + 1.1, 14.7, z1 + 0.25, 0);
  b.addBox(b.trimBoxes, cx, 18.2, z1 + 0.18, 0.36, 2.9, 0.36);
  b.addBox(b.trimBoxes, cx, 18.95, z1 + 0.18, 1.25, 0.32, 0.32);

  for (const [fx, fy] of [
    [-12.8, 13.3],
    [-9.4, 14.9],
    [-5.0, 14.9],
    [-1.6, 13.3],
  ]) {
    b.addBox(b.trimBoxes, fx, fy + 0.35, z1 + 0.18, 0.55, 0.7, 0.55);
    b.addUrn(fx, fy + 0.7, z1 + 0.18, 1.15, 0.36);
  }
}

function buildCasaEscondida(b: CarmoBuilder, plinthBotY: number): void {
  const x0 = -1.1;
  const x1 = 0.0;
  const cx = -0.55;
  const z1 = 17.35;

  b.addWorldUVBoxMesh(x0, x1, plinthBotY, 12.1, -14.0, z1, b.pal.plasterWall, 3.0, 3.0);
  b.addMesh(
    buildSlopedRoofMesh([
      { a: [x0, 12.1, z1 + 0.12], b: [x1, 12.1, z1 + 0.12], c: [x1, 13.1, z1 - 1.8], d: [x0, 13.1, z1 - 1.8] },
    ]),
    b.pal.roofClay
  );

  b.addBox(b.recessBoxes, cx, 1.2, z1 + 0.03, 0.65, 2.2, 0.08);
  b.addBox(b.trimBoxes, cx, 2.4, z1 + 0.05, 0.85, 0.18, 0.14);

  for (const wy of [5.35, 9.25]) {
    b.addBox(b.glassBoxes, cx, wy, z1 + 0.03, 0.68, 0.78, 0.08);
    b.addBox(b.trimBoxes, cx, wy - 0.45, z1 + 0.06, 0.84, 0.12, 0.16);
    b.addBox(b.trimBoxes, cx, wy + 0.45, z1 + 0.06, 0.84, 0.12, 0.16);
    b.whiteMullions.addCoords(cx, wy - 0.38, z1 + 0.08, cx, wy + 0.38, z1 + 0.08, 0.025);
    b.whiteMullions.addCoords(cx - 0.32, wy, z1 + 0.08, cx + 0.32, wy, z1 + 0.08, 0.025);
  }
}

function buildCarmoChurch(b: CarmoBuilder, plinthBotY: number): void {
  const x0 = 0.0;
  const x1 = 18.4;
  const cx = 9.2;
  const zNaveBack = -9.5;
  const zFront = 17.5;
  const zRear = -22.0;

  // Main Nave Granite Mass & Dual-Pitched Terracotta Roof (stopped cleanly behind front Rococo gable!)
  b.addWorldUVBoxMesh(x0, x1, plinthBotY, 18.6, zNaveBack, zFront, b.pal.graniteBody, 4.0, 3.0);
  addDualPitchedRoof(b, x0 - 0.15, x1 + 0.15, zNaveBack - 0.1, zFront - 0.7, 18.6, 22.8);

  // West Nave Clerestory Wall (x = 0.0, visible above Carmelitas roof in im9!) + high clerestory windows
  b.addBox(b.trimBoxes, x0 - 0.08, 18.45, 4.0, 0.36, 0.55, 27.0);
  for (const wz of [-4.0, 3.0, 10.0]) {
    addRectGrilleWindow(b, x0, 0, 0, -Math.PI / 2, wz, 14.3, 1.6, 2.5, 2, 3);
  }

  // Recessed Northern Chancel (Capela-Mor: x in [3.6, 14.8]) + Stepped East Sacristy Wing (x in [14.8, 17.6])
  b.addWorldUVBoxMesh(3.6, 14.8, plinthBotY, 14.4, zRear, zNaveBack, b.pal.graniteBody, 4.0, 2.8);
  addDualPitchedRoof(b, 3.45, 14.95, zRear - 0.15, zNaveBack + 0.1, 14.4, 17.4);

  // Architectural trim & rear windows on Capela-Mor North & West walls (fixes blank rear box in im10!)
  b.addBox(b.trimBoxes, 9.2, 14.2, zRear - 0.08, 11.4, 0.48, 0.36);
  b.addBox(b.trimBoxes, 3.78, 7.2, zRear - 0.06, 0.72, 14.4, 0.42);
  b.addBox(b.trimBoxes, 14.62, 7.2, zRear - 0.06, 0.72, 14.4, 0.42);
  addArchedGrilleWindow(b, 0, 0, zRear, Math.PI, -9.2, 7.4, 2.2, 3.4, true);
  for (const wz of [-13.2, -18.2]) {
    addRectGrilleWindow(b, 3.6, 0, 0, -Math.PI / 2, wz, 8.8, 1.5, 2.4, 2, 3);
  }

  // Chancel Vault Roof Lantern (Lanternim over Capela-Mor)
  b.addBox(b.plasterBoxes, 9.2, 17.9, -15.8, 2.6, 2.0, 2.6);
  b.addBox(b.glassBoxes, 9.2, 18.0, -15.8, 2.68, 1.1, 1.5);
  b.addBox(b.glassBoxes, 9.2, 18.0, -15.8, 1.5, 1.1, 2.68);
  b.addMesh(new THREE.ConeGeometry(2.0, 1.2, 4), b.pal.roofClay, 9.2, 19.5, -15.8, Math.PI / 4);

  // Lower Stepped East Sacristy Wing along Rua do Carmo (x in [14.8, 17.6], y = 13.8)
  b.addWorldUVBoxMesh(14.8, 17.6, plinthBotY, 13.8, zRear, zNaveBack, b.pal.graniteBody, 3.8, 2.8);
  b.addMesh(
    buildSlopedRoofMesh([
      { a: [17.7, 13.8, zNaveBack], b: [17.7, 13.8, zRear], c: [14.8, 14.9, zRear], d: [14.8, 14.9, zNaveBack] },
    ]),
    b.pal.roofClay
  );

  // =========================================================================
  // 1. SOUTH ROCOCO FACADE (z = +17.5, im7 & im8)
  // =========================================================================
  b.addBox(b.trimBoxes, cx, 0.5 * (plinthBotY + 0.55), zFront + 0.1, 18.6, 0.55 - plinthBotY, 0.35);
  b.addBox(b.trimBoxes, cx, 6.25, zFront + 0.18, 18.8, 0.52, 0.48);
  b.addBox(b.trimBoxes, cx, 18.25, zFront + 0.26, 19.0, 0.95, 0.72);
  for (let mx = 0.6; mx <= 17.8; mx += 0.95) {
    b.addBox(b.trimBoxes, mx, 17.58, zFront + 0.24, 0.24, 0.44, 0.38);
  }

  for (const px of [0.9, 6.0, 12.4, 17.5]) {
    b.addBox(b.trimBoxes, px, 3.3, zFront + 0.22, 1.15, 5.6, 0.44);
    b.addBox(b.trimBoxes, px, 12.2, zFront + 0.22, 1.1, 11.4, 0.44);
    b.addBox(b.trimBoxes, px, 17.2, zFront + 0.28, 1.32, 0.55, 0.54);
    for (const gy of [9.6, 12.2, 14.8]) {
      b.addBox(b.trimBoxes, px, gy, zFront + 0.46, 0.42, 1.45, 0.16);
    }
  }

  // Ground Floor: Monumental Central Carved Wood Portal (threshold right at ground y = 0.05!)
  b.addBox(b.recessBoxes, cx, 2.5, zFront + 0.04, 3.15, 4.9, 0.18);
  b.addBox(b.woodBoxes, cx, 2.45, zFront + 0.08, 2.95, 4.7, 0.16);
  b.addBox(b.trimBoxes, cx - 1.72, 2.5, zFront + 0.2, 0.55, 5.0, 0.44);
  b.addBox(b.trimBoxes, cx + 1.72, 2.5, zFront + 0.2, 0.55, 5.0, 0.44);
  b.addBox(b.trimBoxes, cx, 5.25, zFront + 0.28, 4.2, 0.72, 0.58);
  b.addMesh(createArchRingGeometry(1.1, 1.65, 0.35), b.pal.graniteTrim, cx, 5.45, zFront + 0.28, 0);

  // Flanking Ground Prophet Niches: Elias & Eliseu
  addArchedNicheWithStatue(b, 0, 0, zFront + 0.08, 0, 3.45, 1.45, 1.35, 2.6, 1.12);
  addArchedNicheWithStatue(b, 0, 0, zFront + 0.08, 0, 14.95, 1.45, 1.35, 2.6, 1.12);

  // Corbeled Stone Balustrade Balcony (Varandim de Nasoni, spanning cleanly between pilasters [5.9, 12.5])
  b.addBox(b.trimBoxes, cx, 6.45, zFront + 0.55, 6.8, 0.36, 1.1);
  for (const bxCorbel of [6.3, 7.75, 9.2, 10.65, 12.1]) {
    b.addBox(b.trimBoxes, bxCorbel, 6.12, zFront + 0.46, 0.36, 0.42, 0.65);
  }
  b.addBox(b.trimBoxes, cx, 7.55, zFront + 0.96, 6.6, 0.22, 0.36);
  for (const px of [6.0, 7.9, 10.5, 12.4]) {
    b.addBox(b.trimBoxes, px, 7.02, zFront + 0.96, 0.46, 0.96, 0.4);
  }
  for (let bx = 6.4; bx <= 12.0; bx += 0.55) {
    if (Math.abs(bx - 7.9) < 0.34 || Math.abs(bx - 10.5) < 0.34) continue;
    b.addBaluster(bx, 6.62, zFront + 0.96, 0.84, 0.72);
  }

  // Second Tier: Central Glazed Sanctuary Window (Santa Ana) + 2 Flanking Arched Windows
  b.addBox(b.trimBoxes, cx, 10.6, zFront + 0.14, 2.8, 5.0, 0.32);
  b.addBox(b.recessBoxes, cx, 10.1, zFront + 0.16, 1.75, 3.2, 0.14);
  addStatueSilhouette(b, 0, 8.65, zFront + 0.2, 0, cx, 0.04, 0.95, { isMarble: true });
  b.addMesh(new THREE.BoxGeometry(1.78, 3.25, 0.06), b.pal.sanctuaryGlass, cx, 10.2, zFront + 0.28, 0, 0, false);
  b.addMesh(createArchRingGeometry(0.9, 1.28, 0.34), b.pal.graniteTrim, cx, 11.75, zFront + 0.24, 0);

  b.addMesh(new THREE.TorusGeometry(0.95, 0.18, 8, 20), b.pal.graniteTrim, cx, 14.9, zFront + 0.3, 0);
  b.addMesh(new THREE.CircleGeometry(0.84, 18), b.pal.graniteDark, cx, 14.9, zFront + 0.28, 0, 0, false);

  addArchedGrilleWindow(b, 0, 0, zFront + 0.08, 0, 3.45, 8.5, 1.9, 3.6, true);
  addArchedGrilleWindow(b, 0, 0, zFront + 0.08, 0, 14.95, 8.5, 1.9, 3.6, true);

  // Undulating Sinuous Rococo Gable Crown (thick stone body hides nave roof edge cleanly!)
  b.addMesh(createRococoGableGeometry(18.4, 8.9, 0.95), b.pal.graniteBody, cx, 18.6, zFront - 0.1, 0);
  b.addBox(b.trimBoxes, cx, 22.8, zFront + 0.42, 3.4, 3.8, 0.45);
  const escRing = new THREE.TorusGeometry(1.15, 0.22, 8, 18);
  escRing.scale(0.86, 1.18, 1.0);
  b.addMesh(escRing, b.pal.graniteTrim, cx, 22.6, zFront + 0.66, 0);
  b.addMesh(createVoluteGeometry(1.8, 3.6, 0.45, true), b.pal.graniteTrim, cx - 1.9, 20.6, zFront + 0.42, 0);
  b.addMesh(createVoluteGeometry(1.8, 3.6, 0.45, false), b.pal.graniteTrim, cx + 1.9, 20.6, zFront + 0.42, 0);

  // 4 Freestanding Weathered Stone Evangelist Statues on Tall Pedestals (im7!)
  for (const [sx, pyTop] of [
    [4.4, 23.0],
    [6.9, 25.4],
    [11.5, 25.4],
    [14.0, 23.0],
  ]) {
    b.addBox(b.trimBoxes, sx, pyTop - 1.1, zFront + 0.2, 1.05, 2.2, 0.95);
    addStatueSilhouette(b, 0, pyTop, zFront + 0.2, 0, sx, 0, 1.12, { isMarble: false, withArm: true });
  }

  // Summit Monumental Stone Cross + Outer Urn Finials
  b.addBox(b.trimBoxes, cx, 29.75, zFront + 0.2, 0.44, 4.5, 0.44);
  b.addBox(b.trimBoxes, cx, 30.85, zFront + 0.2, 1.95, 0.4, 0.4);
  for (const ux of [0.9, 17.5]) {
    b.addBox(b.trimBoxes, ux, 19.65, zFront + 0.2, 0.85, 1.8, 0.85);
    b.addUrn(ux, 20.55, zFront + 0.2, 1.85, 0.56);
  }
  b.ironStruts.addCoords(14.6, 21.8, zFront + 0.2, 17.3, 20.6, zFront + 0.2, 0.025);
  for (let rx = 14.8; rx <= 17.1; rx += 0.45) {
    const ryBase = 19.2 + (17.3 - rx) * 0.45;
    b.ironStruts.addCoords(rx, ryBase, zFront + 0.2, rx, ryBase + 1.7, zFront + 0.2, 0.018);
  }

  // =========================================================================
  // 2. MONUMENTAL EAST AZULEJO FACADE ALONG RUA DO CARMO (x = +18.4 / +17.6, im8)
  // =========================================================================
  const eastRot = Math.PI / 2;

  // East Nave Plinth STOPPING cleanly at the East side portal (z in [13.2, 15.8]) so door sits at y = 0!
  b.addWorldUVBoxMesh(x1 - 0.06, x1 + 0.22, plinthBotY, 2.2, -9.5, 13.15, b.pal.graniteBody, 3.6, 2.4);
  b.addWorldUVBoxMesh(x1 - 0.06, x1 + 0.22, plinthBotY, 2.2, 15.85, 17.5, b.pal.graniteBody, 3.6, 2.4);

  b.addBox(b.trimBoxes, x1 + 0.16, 18.25, 4.0, 0.55, 0.85, 27.2);
  b.addBox(b.trimBoxes, x1 + 0.18, 19.45, 4.0, 0.4, 0.22, 26.8);

  // Monumental 1912 Silvestre Silvestri Blue-and-White Azulejo Mural Panels across East Nave Wall (z in [-9.2, +16.8])
  const naveAzPlane = new THREE.PlaneGeometry(26.0, 15.6);
  b.addMesh(naveAzPlane, b.pal.azulejoNave, x1 + 0.04, 10.0, 3.8, eastRot, 0, false);

  // Granite Pilasters dividing East wall into Side Portal Bay + 2 Great Azulejo Bays
  for (const pz of [16.9, 12.1, 4.9, -2.3, -9.2]) {
    b.addBox(b.trimBoxes, x1 + 0.12, 10.2, pz, 0.34, 15.8, 0.85);
    b.addBox(b.trimBoxes, x1 + 0.18, 19.1, pz, 0.5, 0.9, 0.88);
    b.addUrn(x1 + 0.18, 19.55, pz, 1.35, 0.42);
  }
  for (let bz = -8.4; bz <= 16.0; bz += 0.72) {
    if ([16.9, 12.1, 4.9, -2.3, -9.2].some((pz) => Math.abs(bz - pz) < 0.55)) continue;
    b.addBaluster(x1 + 0.18, 18.68, bz, 0.78, 0.72);
  }

  // East Side Entrance Portal at street level (y = 0.0 .. 4.7, im8 bottom!)
  b.addBox(b.recessBoxes, x1 + 0.04, 2.25, 14.5, 0.14, 4.4, 2.25);
  b.addBox(b.woodBoxes, x1 + 0.07, 2.2, 14.5, 0.12, 4.3, 2.05);
  b.addBox(b.trimBoxes, x1 + 0.14, 2.35, 13.28, 0.34, 4.7, 0.4);
  b.addBox(b.trimBoxes, x1 + 0.14, 2.35, 15.72, 0.34, 4.7, 0.4);
  b.addBox(b.trimBoxes, x1 + 0.18, 4.8, 14.5, 0.44, 0.52, 3.05);
  b.addMesh(createArchRingGeometry(0.85, 1.25, 0.32), b.pal.graniteTrim, x1 + 0.18, 5.02, 14.5, eastRot);

  // 4 Upper Clerestory Grille Windows with Balustrade Aprons & Rococo Pediments
  for (const wz of [14.5, 8.5, 1.3, -5.8]) {
    addRectGrilleWindow(b, x1 + 0.06, 0, 0, eastRot, -wz, 12.1, 2.05, 3.55, 3, 4, {
      hasPediment: true,
      hasBalustradeApron: true,
    });
  }

  // Stepped-Down East Sacristy / Chancel Flank along Rua do Carmo (x = 17.6, z in [-21.6, -9.8])
  b.addWorldUVBoxMesh(17.45, 17.78, plinthBotY, 2.0, -21.8, -9.6, b.pal.graniteBody, 3.6, 2.4);
  b.addBox(b.trimBoxes, 17.72, 13.55, -15.7, 0.45, 0.65, 12.4);
  const rearAzPlane = new THREE.PlaneGeometry(11.6, 11.0);
  b.addMesh(rearAzPlane, b.pal.azulejoRear, 17.64, 7.6, -15.7, eastRot, 0, false);

  // 4 Pilasters at [-9.9, -13.8, -17.7, -21.5] framing 3 clear bays (ZERO collision with windows!)
  for (const pz of [-9.9, -13.8, -17.7, -21.5]) {
    b.addBox(b.trimBoxes, 17.7, 7.8, pz, 0.3, 11.6, 0.65);
    b.addUrn(17.7, 13.88, pz, 1.25, 0.38);
  }
  for (const wz of [-11.85, -15.75, -19.6]) {
    addRectGrilleWindow(b, 17.66, 0, 0, eastRot, -wz, 2.6, 1.55, 3.2, 3, 4, { hasPediment: true });
    b.addMesh(new THREE.TorusGeometry(0.68, 0.14, 8, 16), b.pal.graniteTrim, 17.74, 10.4, wz, eastRot);
    b.addMesh(new THREE.CircleGeometry(0.58, 14), b.pal.windowGlass, 17.7, 10.4, wz, eastRot, 0, false);
  }
}

function buildGroundPavingApron(b: CarmoBuilder, plinthBotY: number): void {
  // Grounded granite-cobble plaza apron preventing a hollow/hanging base in landmarks-only inspection
  b.addWorldUVBoxMesh(-18.2, 19.2, plinthBotY, 0.06, -22.6, 19.0, b.pal.pavingApron, 3.5, 3.5, false);
}

// ---------- PUBLIC API / EXPORTS

export function buildIgrejaDoCarmo(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61635, 41.14734, terrain, 0.08);
  g.name = 'igreja-do-carmo';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, -17.4, 16.0),
    localTerrainDeltaY(g, terrain, -13.0, -21.0),
    localTerrainDeltaY(g, terrain, 18.4, 17.5),
    localTerrainDeltaY(g, terrain, 17.6, -22.0)
  );
  // Clamp plinth skirt tightly so isolated landmarks never show a 4m hanging basement box
  const plinthBotY = Math.max(-1.4, Math.min(-0.45, minLocalDeltaY - 0.35));

  const pal = createPalette(m);
  const b = new CarmoBuilder(g, pal);

  buildGroundPavingApron(b, plinthBotY);
  buildCarmelitasBellTower(b, plinthBotY);
  buildCarmelitasChurch(b, plinthBotY);
  buildCasaEscondida(b, plinthBotY);
  buildCarmoChurch(b, plinthBotY);

  b.finalize();
  return g;
}
