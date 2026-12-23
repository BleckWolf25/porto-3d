/**
 * @file mercadoDoBolhao.ts
 *
 * @version 3.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Mercado do Bolhão 1:1 Beaux-Arts market hall, rotundas, and courtyard stalls.
 *
 * @description
 * Builds the 1914–1920 António Correia da Silva & 2022 Nuno Valentim restored market anchored
 * to terrain (~60 m x 112 m block, ~7,054 m2 implantation): flush ground-level Rua Formosa
 * (South) portal with wrought-iron grille, tripartite windows, and Bento Cândido da Silva
 * bronze pediment sculpture; two South cylindrical corner rotundas (SW & SE) with curved chord
 * bays, balustered aprons, console pilasters, clean circular oculus dormers, slate shingle
 * domes, and copper spires; continuous 45-degree mitered NW & NE corners climbing the hillside
 * granite plinth to the upper Rua de Fernandes Tomás (North) portal and interior courtyard
 * staircase; West & East central pavilions with truncated French slate mansards, dual arched
 * clerestory dormers, and iron cresting; cast-iron courtyard colonnades with circular-cutout
 * brackets, ring-frieze balustrades, warm-lit gallery bays, and pleated pastel curtains; sleek
 * 1939 transverse bridge; and linked multi-gable steel-and-glass market stall canopies.
 *
 * @since 09/12/2026
 * @updated 17/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { instancedBoxes, placeAtTerrain, StrutBatch, V } from '../helpers.ts';

// ---------- CONSTANTS

const X_WEST = -30.0;
const X_EAST = 30.0;
const Z_NORTH = -56.0;
const Z_SOUTH = 56.0;
const W_WING = 9.0;

const X_IN_W = X_WEST + W_WING;
const X_IN_E = X_EAST - W_WING;
const Z_IN_N = Z_NORTH + W_WING;
const Z_IN_S = Z_SOUTH - W_WING;

const GALLERY_OVERHANG = 2.3;
const X_EAVE_IN_W = X_IN_W + GALLERY_OVERHANG;
const X_EAVE_IN_E = X_IN_E - GALLERY_OVERHANG;
const Z_EAVE_IN_N = Z_IN_N + GALLERY_OVERHANG;
const Z_EAVE_IN_S = Z_IN_S - GALLERY_OVERHANG;

const Y_GALLERY = 5.6;
const Y_EAVE_IN = 10.6;
const Y_EAVE_OUT = 14.3;
const Y_CORNICE_TOP = 14.85;
const Y_PARAPET_TOP = 15.45;
const Y_WING_RIDGE = 16.4;

const ROTUNDA_CX = 26.8;
const ROTUNDA_CZ = 52.8;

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

interface BolhaoPalette {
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

class BolhaoBuilder {
  public readonly root: THREE.Group;
  public readonly pal: BolhaoPalette;

  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly plasterTrimBoxes: BoxItem[] = [];
  public readonly slateBoxes: BoxItem[] = [];
  public readonly copperBoxes: BoxItem[] = [];
  public readonly sculptureBoxes: BoxItem[] = [];
  public readonly stallZincBoxes: BoxItem[] = [];
  public readonly stallCounterBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly glowBoxes: BoxItem[] = [];
  public readonly curtainGreenBoxes: BoxItem[] = [];
  public readonly curtainBlueBoxes: BoxItem[] = [];
  public readonly ironBoxes: BoxItem[] = [];

  public readonly ironStruts = new StrutBatch();
  public readonly steelStruts = new StrutBatch();
  public readonly mullionStruts = new StrutBatch();

  public readonly galleryColMatrices: THREE.Matrix4[] = [];
  public readonly upperColMatrices: THREE.Matrix4[] = [];
  public readonly balusterStoneMatrices: THREE.Matrix4[] = [];
  public readonly balusterIronMatrices: THREE.Matrix4[] = [];
  public readonly ringBalustradeMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: BolhaoPalette) {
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
    bucket.push({
      p: V(ox + lx * c + lz * s, oy + ly, oz - lx * s + lz * c),
      ry: faceRotY + localRy,
      rz: localRz,
      s: [w, h, d],
    });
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
    tileU = 3.2,
    tileV = 2.2,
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

  public addGalleryColumn(x: number, yBottom: number, z: number, upper = false): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    if (upper) {
      this.upperColMatrices.push(this.dummy.matrix.clone());
    } else {
      this.galleryColMatrices.push(this.dummy.matrix.clone());
    }
  }

  public addStoneBaluster(x: number, yBottom: number, z: number, height = 0.85, radiusScale = 0.78): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.balusterStoneMatrices.push(this.dummy.matrix.clone());
  }

  public addIronBaluster(x: number, yBottom: number, z: number, height = 0.95): void {
    this.dummy.position.set(x, yBottom + height * 0.5, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(1, height, 1);
    this.dummy.updateMatrix();
    this.balusterIronMatrices.push(this.dummy.matrix.clone());
  }

  public addBalustradeRing(x: number, yCenter: number, z: number, rotY = 0): void {
    this.dummy.position.set(x, yCenter, z);
    this.dummy.rotation.set(0, rotY, 0);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    this.ringBalustradeMatrices.push(this.dummy.matrix.clone());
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
      [this.bodyBoxes, this.pal.plasterWall, true],
      [this.trimBoxes, this.pal.graniteTrim, true],
      [this.plasterTrimBoxes, this.pal.plasterTrim, true],
      [this.slateBoxes, this.pal.slateRoof, true],
      [this.copperBoxes, this.pal.copperPatina, true],
      [this.sculptureBoxes, this.pal.sculptureBronze, true],
      [this.stallZincBoxes, this.pal.stallZinc, true],
      [this.stallCounterBoxes, this.pal.stallCounter, true],
      [this.ironBoxes, this.pal.ironWork, true],
      [this.curtainGreenBoxes, this.pal.curtainGreen, true],
      [this.curtainBlueBoxes, this.pal.curtainBlue, true],
      [this.glassBoxes, this.pal.windowGlass, false],
      [this.recessBoxes, this.pal.recessDark, false],
      [this.glowBoxes, this.pal.lampGlow, false],
    ];

    for (const [items, mat, shadows] of batches) {
      if (items.length > 0) {
        this.root.add(instancedBoxes(mat, items, shadows));
      }
    }

    if (this.galleryColMatrices.length > 0) {
      const colGeom = new THREE.CylinderGeometry(0.16, 0.21, Y_GALLERY, 10);
      colGeom.translate(0, Y_GALLERY * 0.5, 0);
      const colInst = new THREE.InstancedMesh(colGeom, this.pal.ironWork, this.galleryColMatrices.length);
      this.galleryColMatrices.forEach((m4, idx) => colInst.setMatrixAt(idx, m4));
      colInst.instanceMatrix.needsUpdate = true;
      colInst.castShadow = true;
      colInst.receiveShadow = true;
      this.root.add(colInst);
    }

    if (this.upperColMatrices.length > 0) {
      const hUpper = Y_EAVE_IN - Y_GALLERY;
      const uColGeom = new THREE.CylinderGeometry(0.12, 0.15, hUpper, 10);
      uColGeom.translate(0, hUpper * 0.5, 0);
      const uInst = new THREE.InstancedMesh(uColGeom, this.pal.ironWork, this.upperColMatrices.length);
      this.upperColMatrices.forEach((m4, idx) => uInst.setMatrixAt(idx, m4));
      uInst.instanceMatrix.needsUpdate = true;
      uInst.castShadow = true;
      uInst.receiveShadow = true;
      this.root.add(uInst);
    }

    if (this.balusterStoneMatrices.length > 0) {
      const balInst = new THREE.InstancedMesh(
        createStoneBalusterGeometry(),
        this.pal.graniteTrim,
        this.balusterStoneMatrices.length
      );
      this.balusterStoneMatrices.forEach((m4, idx) => balInst.setMatrixAt(idx, m4));
      balInst.instanceMatrix.needsUpdate = true;
      balInst.castShadow = true;
      balInst.receiveShadow = true;
      this.root.add(balInst);
    }

    if (this.balusterIronMatrices.length > 0) {
      const picketGeom = new THREE.CylinderGeometry(0.018, 0.018, 1.0, 5);
      const ironInst = new THREE.InstancedMesh(
        picketGeom,
        this.pal.ironWork,
        this.balusterIronMatrices.length
      );
      this.balusterIronMatrices.forEach((m4, idx) => ironInst.setMatrixAt(idx, m4));
      ironInst.instanceMatrix.needsUpdate = true;
      ironInst.castShadow = false;
      this.root.add(ironInst);
    }

    if (this.ringBalustradeMatrices.length > 0) {
      const ringGeom = new THREE.TorusGeometry(0.075, 0.016, 6, 12);
      const ringInst = new THREE.InstancedMesh(
        ringGeom,
        this.pal.ironWork,
        this.ringBalustradeMatrices.length
      );
      this.ringBalustradeMatrices.forEach((m4, idx) => ringInst.setMatrixAt(idx, m4));
      ringInst.instanceMatrix.needsUpdate = true;
      ringInst.castShadow = false;
      this.root.add(ringInst);
    }

    this.root.add(this.ironStruts.build(this.pal.ironWork, 6));
    this.root.add(this.steelStruts.build(this.pal.stallZinc, 6));
    const mullions = this.mullionStruts.build(this.pal.mullionWhite, 4);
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

  const map = new THREE.CanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = 4;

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

  const map = new THREE.CanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 20);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 20);
  bumpMap.anisotropy = 4;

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
  const tex = new THREE.CanvasTexture(cCol);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function createPalette(m: CityMaterials): BolhaoPalette {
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

function streetGradeAtZ(z: number): number {
  const t = Math.max(0, Math.min(1, (Z_SOUTH - z) / (Z_SOUTH - Z_NORTH)));
  return t * 4.8;
}

function createStoneBalusterGeometry(): THREE.LatheGeometry {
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

function createRotundaDomeGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = t * Math.PI * 0.5;
    const r = radius * Math.cos(ang) * (1.0 + 0.03 * Math.sin(ang * 2.0));
    const y = height * Math.pow(Math.sin(ang), 0.92);
    pts.push(new THREE.Vector2(Math.max(0.02, r), y));
  }
  return new THREE.LatheGeometry(pts, 28);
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

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createArchRingGeometry(innerR: number, outerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.absarc(0, 0, innerR, Math.PI, 0, true);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function buildSlopedRoofMesh(
  quads: RoofQuad[],
  tris: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [],
  tileU = 2.6,
  tileV = 2.6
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

function addBolhaoWindowBay(
  b: BolhaoBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  lz: number,
  bayW: number,
  opts: {
    streetFloorY?: number;
    hasAwning?: 'orange' | 'cream' | null;
    isChord?: boolean;
    subCount?: number;
  } = {}
): void {
  const { streetFloorY = 0.0, hasAwning = null, isChord = false, subCount = 1 } = opts;
  const totalW = bayW - 0.52;
  const pierW = 0.42;
  const subW = (totalW - (subCount - 1) * pierW) / subCount;

  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (px: number, py: number, pz: number): THREE.Vector3 =>
    V(ox + px * c + pz * s, oy + py, oz - px * s + pz * c);

  // Continuous horizontal apron sill & header cornice across the tripartite bay
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, 7.42, lz + 0.12, totalW + 0.42, 0.18, 0.28);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, 8.32, lz + 0.12, totalW + 0.44, 0.2, 0.28);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, 13.44, lz + 0.14, totalW + 0.48, 0.28, 0.34);

  const upY0 = 8.42;
  const upH = 4.88;
  const upCy = upY0 + upH * 0.5;
  const mZ = lz + 0.11;

  for (let sub = 0; sub < subCount; sub++) {
    const subX = lx - totalW * 0.5 + subW * 0.5 + sub * (subW + pierW);

    // 1. Upper Principal Gallery Sub-Window (y = 8.42 .. 13.30) with 3x5 / 4x5 white mullions
    b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, subX, upCy, lz + 0.03, subW, upH, 0.14);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, subX - subW * 0.5 - 0.1, upCy, lz + 0.08, 0.2, upH + 0.08, 0.22);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, subX + subW * 0.5 + 0.1, upCy, lz + 0.08, 0.2, upH + 0.08, 0.22);

    const cols = subW > 2.9 ? 4 : 3;
    for (let i = 1; i < cols; i++) {
      const ux = subX - subW * 0.5 + (i / cols) * subW;
      b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, ux, upY0 + 0.04, mZ, ux, upY0 + upH - 0.04, mZ, 0.025);
    }
    for (let r = 1; r < 5; r++) {
      const uy = upY0 + (r / 5) * upH;
      b.addFaceStrut(
        b.mullionStruts,
        ox,
        oy,
        oz,
        faceRotY,
        subX - subW * 0.48,
        uy,
        mZ,
        subX + subW * 0.48,
        uy,
        mZ,
        r === 4 ? 0.036 : 0.024
      );
    }

    // Stone balustered apron beneath each sub-window
    b.addFaceBox(b.recessBoxes, ox, oy, oz, faceRotY, subX, 7.86, lz + 0.02, subW - 0.04, 0.78, 0.1);
    const nBal = Math.max(4, Math.floor(subW / 0.44));
    for (let i = 0; i < nBal; i++) {
      const u = -subW * 0.4 + (i / Math.max(1, nBal - 1)) * (subW * 0.8);
      const bp = toWorld(subX + u, 7.5, lz + 0.13);
      b.addStoneBaluster(bp.x, bp.y, bp.z, 0.76, 0.72);
    }

    // Solid intermediate pier separating tripartite sub-windows
    if (sub < subCount - 1) {
      const mullX = subX + subW * 0.5 + pierW * 0.5;
      b.addFaceBox(b.bodyBoxes, ox, oy, oz, faceRotY, mullX, 10.4, lz + 0.09, pierW, 6.2, 0.24);
      if (streetFloorY < 4.2) {
        b.addFaceBox(b.bodyBoxes, ox, oy, oz, faceRotY, mullX, 5.85, lz + 0.09, pierW, 2.5, 0.24);
      }
      if (streetFloorY < 1.6) {
        b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, mullX, 2.2, lz + 0.11, pierW + 0.06, 4.1, 0.26);
      }
    }

    // 2. Intermediate Mezzanine Register (y = 4.65 .. 6.95)
    if (streetFloorY < 4.2) {
      const mezH = 1.95;
      const mezCy = 4.85 + mezH * 0.5;
      const nMez = 2;
      const cellW = (subW - 0.32) / nMez;
      for (let k = 0; k < nMez; k++) {
        const mx = subX - subW * 0.5 + cellW * 0.5 + k * (cellW + 0.32);
        b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, mx, mezCy, lz + 0.03, cellW, mezH, 0.12);
        b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, mx, mezCy - mezH * 0.5 - 0.1, lz + 0.08, cellW + 0.18, 0.2, 0.22);
        b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, mx, mezCy + mezH * 0.5 + 0.1, lz + 0.08, cellW + 0.2, 0.22, 0.22);
        if (k === 0) {
          b.addFaceBox(b.bodyBoxes, ox, oy, oz, faceRotY, mx + cellW * 0.5 + 0.16, mezCy, lz + 0.05, 0.32, mezH + 0.2, 0.18);
        }
      }
    }

    // 3. Ground Street Shopfront (when street grade permits storefront height)
    if (streetFloorY < 1.6) {
      const shopBot = streetFloorY + 0.18;
      const shopTop = 4.15;
      const shopH = shopTop - shopBot;
      const shopCy = shopBot + shopH * 0.5;
      b.addFaceBox(b.recessBoxes, ox, oy, oz, faceRotY, subX, shopCy, lz + 0.02, subW, shopH, 0.14);
      b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, subX, shopCy - 0.1, lz + 0.05, subW - 0.12, shopH - 0.52, 0.08);
      b.addFaceBox(b.ironBoxes, ox, oy, oz, faceRotY, subX, shopTop - 0.26, lz + 0.09, subW, 0.44, 0.14);
      b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, subX, shopTop + 0.16, lz + 0.12, subW + 0.36, 0.26, 0.28);
      b.addFaceStrut(b.ironStruts, ox, oy, oz, faceRotY, subX, shopBot, lz + 0.09, subX, shopTop - 0.44, lz + 0.09, 0.032);
    }
  }

  // Single sloped shop awning (strictly YXZ Euler order so it slopes down & outward cleanly!)
  if (hasAwning && !isChord && streetFloorY < 1.5) {
    const awnMat = hasAwning === 'orange' ? b.pal.awningOrange : b.pal.awningCream;
    const awn = new THREE.Mesh(new THREE.BoxGeometry(totalW - 0.15, 0.1, 1.45), awnMat);
    const ap = toWorld(lx, 3.78, lz + 0.78);
    awn.position.copy(ap);
    awn.rotation.order = 'YXZ';
    awn.rotation.set(0.28, faceRotY, 0);
    awn.castShadow = true;
    b.root.add(awn);
  }
}

function addCoupledConsolePilaster(
  b: BolhaoBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  lz: number,
  plinthTopY: number,
  width = 0.88
): void {
  const shaftH = 13.75 - plinthTopY;
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, plinthTopY + shaftH * 0.5, lz + 0.14, width, shaftH, 0.32);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - width * 0.22, 12.95, lz + 0.34, width * 0.34, 1.15, 0.32);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + width * 0.22, 12.95, lz + 0.34, width * 0.34, 1.15, 0.32);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, 13.75, lz + 0.28, width + 0.26, 0.48, 0.44);
}

function buildPortalWallWithOpening(
  b: BolhaoBuilder,
  centerX: number,
  centerZ: number,
  faceRotY: number,
  totalW: number,
  wallBotY: number,
  portalFloorY: number,
  portalW: number,
  impostY: number,
  wallTopY: number,
  wallDepth: number
): void {
  const r = portalW * 0.5;
  const sidePierW = (totalW - portalW) * 0.5;
  const fullH = wallTopY - wallBotY;
  const pierH = impostY - wallBotY;

  // Threshold sill & base apron beneath elevated portal (if portalFloorY > wallBotY)
  if (portalFloorY > wallBotY + 0.1) {
    b.addFaceBox(
      b.bodyBoxes,
      centerX,
      0,
      centerZ,
      faceRotY,
      0,
      wallBotY + (portalFloorY - wallBotY) * 0.5,
      0,
      portalW,
      portalFloorY - wallBotY,
      wallDepth
    );
  }

  // Left & Right structural piers flanking the real open portal
  for (const sgn of [-1, 1]) {
    b.addFaceBox(
      b.bodyBoxes,
      centerX,
      0,
      centerZ,
      faceRotY,
      sgn * (r + sidePierW * 0.5),
      wallBotY + fullH * 0.5,
      0,
      sidePierW,
      fullH,
      wallDepth
    );
  }

  // Spandrel wall strictly above the arch up to wallTopY (never occludes the arch opening!)
  b.addMesh(
    createArchSpandrelGeometry(portalW + 0.12, wallTopY - impostY, portalW, 0.0, wallDepth),
    b.pal.plasterWall,
    centerX,
    impostY,
    centerZ,
    faceRotY
  );

  // Dark portal recess inside the opening + molded stone archivolt + wrought-iron fanlight grille
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const backShift = -wallDepth * 0.35;
  b.addFaceBox(
    b.recessBoxes,
    centerX,
    0,
    centerZ,
    faceRotY,
    0,
    portalFloorY + (impostY - portalFloorY) * 0.5,
    backShift,
    portalW - 0.06,
    impostY - portalFloorY,
    0.24
  );

  const archFill = new THREE.CylinderGeometry(r - 0.04, r - 0.04, 0.24, 16, 1, false, 0, Math.PI);
  archFill.rotateZ(Math.PI / 2);
  archFill.rotateY(Math.PI / 2);
  b.addMesh(
    archFill,
    b.pal.recessDark,
    centerX + backShift * s,
    impostY,
    centerZ + backShift * c,
    faceRotY,
    0,
    false
  );

  const outFaceZ = wallDepth * 0.5;
  b.addMesh(
    createArchRingGeometry(r, r + 0.44, 0.42),
    b.pal.graniteTrim,
    centerX + (outFaceZ + 0.06) * s,
    impostY,
    centerZ + (outFaceZ + 0.06) * c,
    faceRotY
  );
  b.addFaceBox(b.trimBoxes, centerX, 0, centerZ, faceRotY, 0, impostY + r + 0.26, outFaceZ + 0.14, 0.48, 0.64, 0.36);
  b.addFaceBox(b.trimBoxes, centerX, 0, centerZ, faceRotY, -r - 0.22, (portalFloorY + impostY) * 0.5, outFaceZ + 0.04, 0.44, impostY - portalFloorY, 0.34);
  b.addFaceBox(b.trimBoxes, centerX, 0, centerZ, faceRotY, r + 0.22, (portalFloorY + impostY) * 0.5, outFaceZ + 0.04, 0.44, impostY - portalFloorY, 0.34);

  // Wrought-iron lunette fanlight grille inside open arch
  const gZ = outFaceZ - 0.1;
  b.addFaceStrut(b.ironStruts, centerX, 0, centerZ, faceRotY, -r + 0.08, impostY, gZ, r - 0.08, impostY, gZ, 0.042);
  for (const deg of [30, 60, 90, 120, 150]) {
    const a = (deg * Math.PI) / 180;
    b.addFaceStrut(
      b.ironStruts,
      centerX,
      0,
      centerZ,
      faceRotY,
      0,
      impostY,
      gZ,
      Math.cos(a) * (r - 0.08),
      impostY + Math.sin(a) * (r - 0.08),
      gZ,
      0.03
    );
  }
  void pierH;
}

// ---------- SECTION BUILDERS

function buildCourtyardFloorAndPerimeterMasonry(b: BolhaoBuilder, plinthBotY: number): void {
  // Grounded world-UV granite foundation slab under entire block
  b.addWorldUVBoxMesh(X_WEST - 0.3, X_EAST + 0.3, plinthBotY, 0.08, Z_NORTH - 0.3, Z_SOUTH + 0.3, b.pal.graniteBase, 3.6, 2.4);

  const floorGeom = new THREE.BoxGeometry(42.2, 0.18, 94.2);
  const floor = b.addMesh(floorGeom, b.pal.paving, 0, 0.03, 0, 0, 0, false);
  floor.receiveShadow = true;

  // 1. Lower perimeter wing volumes up to Y_EAVE_IN (10.6 m) — NEVER extends into upper sloped roofs!
  // Central South/North/West/East portal cutouts are left clear for buildPortalWallWithOpening!
  const lowerWings: Array<[number, number, number, number]> = [
    // West wing (S & N halves)
    [X_WEST, X_IN_W, -56.0, -8.2],
    [X_WEST, X_IN_W, 8.2, 56.0],
    // East wing (S & N halves)
    [X_IN_E, X_EAST, -56.0, -8.2],
    [X_IN_E, X_EAST, 8.2, 56.0],
    // North wing (left & right of central portal)
    [X_IN_W, -6.5, Z_NORTH, Z_IN_N],
    [6.5, X_IN_E, Z_NORTH, Z_IN_N],
    // South wing (left & right of central portal)
    [X_IN_W, -6.5, Z_IN_S, Z_SOUTH],
    [6.5, X_IN_E, Z_IN_S, Z_SOUTH],
  ];

  for (const [x0, x1, z0, z1] of lowerWings) {
    const cx = 0.5 * (x0 + x1);
    const cz = 0.5 * (z0 + z1);
    const lx = x1 - x0;
    const lz = z1 - z0;
    b.addBox(b.bodyBoxes, cx, Y_EAVE_IN * 0.5, cz, lx, Y_EAVE_IN, lz);
  }

  // 2. Thin outer perimeter upper street facade wall (y = 10.6 .. 15.45, ONLY 0.95 m thick along street edge!)
  // Leaving full clearance behind it so the sloped slate/zinc roof passes smoothly down to Y_EAVE_IN!
  const upH = Y_PARAPET_TOP - Y_EAVE_IN;
  const upCy = Y_EAVE_IN + upH * 0.5;
  const outerBands: Array<[number, number, number, number]> = [
    [X_WEST, X_WEST + 0.95, -56.0, -8.2],
    [X_WEST, X_WEST + 0.95, 8.2, 56.0],
    [X_EAST - 0.95, X_EAST, -56.0, -8.2],
    [X_EAST - 0.95, X_EAST, 8.2, 56.0],
    [-29.05, -6.5, Z_NORTH, Z_NORTH + 0.95],
    [6.5, 29.05, Z_NORTH, Z_NORTH + 0.95],
    [-29.05, -6.5, Z_SOUTH - 0.95, Z_SOUTH],
    [6.5, 29.05, Z_SOUTH - 0.95, Z_SOUTH],
  ];

  for (const [x0, x1, z0, z1] of outerBands) {
    const cx = 0.5 * (x0 + x1);
    const cz = 0.5 * (z0 + z1);
    const lx = x1 - x0;
    const lz = z1 - z0;
    b.addBox(b.bodyBoxes, cx, upCy, cz, lx, upH, lz);
    // Exterior cornice & belt courses strictly along outer perimeter wall
    b.addBox(b.trimBoxes, cx, 13.95, cz, lx + 0.65, 0.58, lz + 0.65);
    b.addBox(b.trimBoxes, cx, Y_CORNICE_TOP, cz, lx + 0.92, 0.34, lz + 0.92);
    b.addBox(b.trimBoxes, cx, Y_PARAPET_TOP + 0.08, cz, lx + 0.22, 0.22, lz + 0.22);
  }

  // Lower horizontal belt courses along outer facade faces
  for (const sx of [-1, 1]) {
    const fx = sx < 0 ? X_WEST + 0.3 : X_EAST - 0.3;
    b.addBox(b.trimBoxes, fx, 4.42, -32.1, 0.95, 0.38, 47.8);
    b.addBox(b.trimBoxes, fx, 4.42, 32.1, 0.95, 0.38, 47.8);
    b.addBox(b.trimBoxes, fx, 7.22, -32.1, 0.92, 0.28, 47.8);
    b.addBox(b.trimBoxes, fx, 7.22, 32.1, 0.92, 0.28, 47.8);
  }
  for (const sz of [-1, 1]) {
    const fz = sz < 0 ? Z_NORTH + 0.3 : Z_SOUTH - 0.3;
    b.addBox(b.trimBoxes, -18.2, 4.42, fz, 23.6, 0.38, 0.95);
    b.addBox(b.trimBoxes, 18.2, 4.42, fz, 23.6, 0.38, 0.95);
    b.addBox(b.trimBoxes, -18.2, 7.22, fz, 23.6, 0.28, 0.92);
    b.addBox(b.trimBoxes, 18.2, 7.22, fz, 23.6, 0.28, 0.92);
  }
}

function buildSouthCornerRotundas(b: BolhaoBuilder, plinthBotY: number): void {
  const drumH = Y_CORNICE_TOP - plinthBotY;
  const drumCy = plinthBotY + drumH * 0.5;

  for (const sx of [-1, 1]) {
    const cx = sx * ROTUNDA_CX;
    const cz = ROTUNDA_CZ;

    // 1. Solid inner core cylinder (r = 5.38) so chord windows are recessed cleanly
    const core = new THREE.Mesh(new THREE.CylinderGeometry(5.38, 5.46, drumH, 28), b.pal.plasterWall);
    core.position.set(cx, drumCy, cz);
    core.castShadow = true;
    core.receiveShadow = true;
    b.root.add(core);

    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(5.88, 5.96, 0.8 - plinthBotY, 28), b.pal.graniteBase);
    baseRing.position.set(cx, plinthBotY + (0.8 - plinthBotY) * 0.5, cz);
    baseRing.castShadow = true;
    baseRing.receiveShadow = true;
    b.root.add(baseRing);

    for (const [ry, rh, rr] of [
      [4.42, 0.42, 6.02],
      [7.22, 0.3, 5.98],
      [13.92, 0.56, 6.26],
      [14.48, 0.36, 6.46],
    ]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 0.99, rh, 28), b.pal.graniteTrim);
      ring.position.set(cx, ry, cz);
      ring.castShadow = true;
      ring.receiveShadow = true;
      b.root.add(ring);
    }

    // Step-back corner pilasters cleanly joining South & West/East wings into the rotunda
    b.addBox(b.trimBoxes, sx * 21.6, drumCy, Z_SOUTH + 0.08, 1.35, drumH, 0.9);
    b.addBox(b.trimBoxes, sx * (X_EAST + 0.08), drumCy, 47.6, 0.9, drumH, 1.35);

    const bayAnglesDeg = [-2.0, 45.0, 92.0];
    const pilAnglesDeg = [-24.5, 21.5, 68.5, 114.5];
    const R_CHORD = 5.46;
    const W_CHORD = 3.74;

    for (const deg of bayAnglesDeg) {
      const phi = (deg * Math.PI) / 180;
      const rotY = sx * phi;
      const bx = cx + sx * Math.sin(phi) * R_CHORD;
      const bz = cz + Math.cos(phi) * R_CHORD;
      addBolhaoWindowBay(b, bx, 0, bz, rotY, 0, 0, W_CHORD, {
        streetFloorY: 0,
        isChord: true,
        subCount: 1,
      });
    }

    for (const deg of pilAnglesDeg) {
      const phi = (deg * Math.PI) / 180;
      const rotY = sx * phi;
      const px = cx + sx * Math.sin(phi) * 5.76;
      const pz = cz + Math.cos(phi) * 5.76;
      addCoupledConsolePilaster(b, px, 0, pz, rotY, 0, 0, 0.4, 0.84);
    }

    // 2. Attic Drum (r = 5.48 .. 5.56) + Clean Circular Oculi positioned strictly OUTSIDE drum
    const atticDrum = new THREE.Mesh(new THREE.CylinderGeometry(5.48, 5.56, 2.9, 28), b.pal.plasterWall);
    atticDrum.position.set(cx, 16.1, cz);
    atticDrum.castShadow = true;
    atticDrum.receiveShadow = true;
    b.root.add(atticDrum);

    const atticCap = new THREE.Mesh(new THREE.CylinderGeometry(5.74, 5.56, 0.34, 28), b.pal.graniteTrim);
    atticCap.position.set(cx, 17.62, cz);
    atticCap.castShadow = true;
    b.root.add(atticCap);

    for (const deg of bayAnglesDeg) {
      const phi = (deg * Math.PI) / 180;
      const rotY = sx * phi;
      const sinP = sx * Math.sin(phi);
      const cosP = Math.cos(phi);

      const gx = cx + sinP * 5.64;
      const gz = cz + cosP * 5.64;
      const bx = cx + sinP * 5.68;
      const bz = cz + cosP * 5.68;

      b.addMesh(new THREE.CircleGeometry(0.68, 18), b.pal.windowGlass, gx, 16.25, gz, rotY, 0, false);
      b.addMesh(new THREE.TorusGeometry(0.72, 0.14, 8, 18), b.pal.graniteTrim, bx, 16.25, bz, rotY);
      b.addMesh(createArchRingGeometry(1.08, 1.44, 0.32), b.pal.graniteTrim, bx, 16.52, bz, rotY);
    }

    // 3. Slate Shingle Dome + Verdigris Copper Collar & Tall Needle Spire
    const dome = b.addMesh(createRotundaDomeGeometry(5.46, 5.1), b.pal.slateRoof, cx, 17.72, cz);
    dome.castShadow = true;

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.92, 0.72, 16), b.pal.copperPatina);
    collar.position.set(cx, 23.02, cz);
    collar.castShadow = true;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), b.pal.copperPatina);
    ball.position.set(cx, 23.56, cz);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 2.75, 10), b.pal.copperPatina);
    spire.position.set(cx, 25.0, cz);
    spire.castShadow = true;
    b.root.add(collar, ball, spire);
  }
}

function buildNorthCornerBays(b: BolhaoBuilder, plinthBotY: number): void {
  const streetY = streetGradeAtZ(Z_NORTH);
  for (const sx of [-1, 1]) {
    const rotSide = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    const cx = sx * 25.3;
    const cz = -51.3;

    // Grounded hillside granite corner plinth
    b.addWorldUVBoxMesh(
      sx < 0 ? X_WEST - 0.18 : 20.6,
      sx < 0 ? -20.6 : X_EAST + 0.18,
      plinthBotY,
      streetY + 0.15,
      Z_NORTH - 0.18,
      -46.2,
      b.pal.graniteBase,
      3.4,
      2.2
    );

    // North & East/West corner bays seamlessly turning the 90-degree corner
    addBolhaoWindowBay(b, 0, 0, Z_NORTH, Math.PI, -cx, 0, 7.6, {
      streetFloorY: streetY,
      subCount: 2,
    });
    addBolhaoWindowBay(b, sx < 0 ? X_WEST : X_EAST, 0, cz, rotSide, 0, 0, 7.6, {
      streetFloorY: streetY,
      subCount: 2,
    });

    addCoupledConsolePilaster(b, sx * 29.35, 0, Z_NORTH, Math.PI, 0, 0, streetY, 0.9);
    addCoupledConsolePilaster(b, sx < 0 ? X_WEST : X_EAST, 0, -55.35, rotSide, 0, 0, streetY, 0.9);
  }
}

function buildSouthPrincipalFacade(b: BolhaoBuilder): void {
  const fz = Z_SOUTH;

  // Flanking tripartite wing bays between SW/SE rotundas and Central Entrance Pavilion
  for (const sx of [-1, 1]) {
    addBolhaoWindowBay(b, 0, 0, fz, 0, sx * 13.75, 0, 12.2, {
      streetFloorY: 0,
      hasAwning: sx > 0 ? 'orange' : 'cream',
      subCount: 3,
    });
    addCoupledConsolePilaster(b, 0, 0, fz, 0, sx * 20.15, 0, 0.4, 0.9);
    addCoupledConsolePilaster(b, 0, 0, fz, 0, sx * 7.25, 0, 0.4, 0.9);
  }

  // Central Monumental Entrance Pavilion (x = -6.5 .. +6.5, Rua Formosa)
  // Built cleanly around a real open recessed arched portal (zero occluding white wall!)
  buildPortalWallWithOpening(b, 0, fz + 0.15, 0, 13.0, 0.0, 0.0, 4.6, 4.4, 15.45, 1.35);

  // Coupled giant pilasters flanking the portal and pavilion edges
  for (const px of [-6.0, -3.55, 3.55, 6.0]) {
    addCoupledConsolePilaster(b, 0, 0, fz + 0.82, 0, px, 0, 0.2, 0.96);
  }

  // Proud Upper Principal Window & Balustrade Balcony directly above South arch (y = 7.4 .. 13.5)
  addBolhaoWindowBay(b, 0, 0, fz + 0.84, 0, 0, 0, 5.9, {
    streetFloorY: 7.4,
    subCount: 1,
  });

  // Main South Pavilion Cornice & Bento Cândido da Silva Pediment ("Elogio ao Comércio e Agricultura")
  b.addBox(b.trimBoxes, 0, 14.3, fz + 0.65, 13.8, 0.85, 1.5);
  b.addBox(b.trimBoxes, 0, 15.65, fz + 0.55, 9.8, 1.8, 1.2);
  b.addMesh(createArchRingGeometry(1.85, 2.55, 0.95), b.pal.graniteTrim, 0, 16.05, fz + 0.65, 0);

  // Sculpted Bronze Group: Central Heraldic Shield & Crowned Cartouche flanked by Mercury & Flora
  b.addBox(b.sculptureBoxes, 0, 17.5, fz + 0.72, 1.8, 2.3, 1.05);
  b.addBox(b.sculptureBoxes, 0, 19.0, fz + 0.74, 0.85, 0.95, 0.65);
  b.addBox(b.sculptureBoxes, -1.65, 17.35, fz + 0.74, 1.4, 1.75, 0.95, 0, 0.22);
  b.addBox(b.sculptureBoxes, 1.65, 17.35, fz + 0.74, 1.4, 1.75, 0.95, 0, -0.22);
  b.addBox(b.sculptureBoxes, -2.75, 16.75, fz + 0.72, 1.6, 0.95, 0.88, 0, 0.42);
  b.addBox(b.sculptureBoxes, 2.75, 16.75, fz + 0.72, 1.6, 0.95, 0.88, 0, -0.42);
  b.addBox(b.sculptureBoxes, -1.35, 18.45, fz + 0.78, 0.5, 0.85, 0.5, 0, 0.15);
  b.addBox(b.sculptureBoxes, 1.35, 18.45, fz + 0.78, 0.5, 0.85, 0.5, 0, -0.15);
}

function buildNorthEntranceFacade(b: BolhaoBuilder, plinthBotY: number): void {
  const fz = Z_NORTH;
  const streetY = streetGradeAtZ(fz);
  const northRot = Math.PI;

  // Hillside granite retaining plinth along Rua de Fernandes Tomás (world-UV mapped ashlar!)
  b.addWorldUVBoxMesh(-20.6, 20.6, plinthBotY, streetY + 0.15, fz - 0.18, fz + 0.35, b.pal.graniteBase, 3.4, 2.2);

  for (const sx of [-1, 1]) {
    addBolhaoWindowBay(b, 0, 0, fz, northRot, -sx * 13.75, 0, 12.2, {
      streetFloorY: streetY,
      subCount: 3,
    });
    addCoupledConsolePilaster(b, 0, 0, fz, northRot, -sx * 20.15, 0, streetY, 0.9);
    addCoupledConsolePilaster(b, 0, 0, fz, northRot, -sx * 7.25, 0, streetY, 0.9);
  }

  // North Central Upper-Level Entrance Portal (threshold at y = 5.0 m -> enters directly onto Piso 1!)
  buildPortalWallWithOpening(b, 0, fz - 0.15, northRot, 13.0, plinthBotY, 5.0, 4.4, 9.6, 15.45, 1.25);

  for (const px of [-6.0, -3.55, 3.55, 6.0]) {
    addCoupledConsolePilaster(b, 0, 0, fz - 0.78, northRot, -px, 0, 5.0, 0.92);
  }

  // North Central Pediment Crown with solid stone tympanum infill (no hollow floating ring!)
  b.addBox(b.trimBoxes, 0, 14.3, fz - 0.55, 13.4, 0.85, 1.35);
  b.addBox(b.trimBoxes, 0, 15.55, fz - 0.45, 9.0, 1.4, 1.0);
  const tymp = new THREE.CylinderGeometry(1.85, 1.85, 0.8, 16, 1, false, 0, Math.PI);
  tymp.rotateZ(Math.PI / 2);
  tymp.rotateY(Math.PI / 2);
  b.addMesh(tymp, b.pal.plasterWall, 0, 16.05, fz - 0.45, northRot);
  b.addMesh(createArchRingGeometry(1.85, 2.35, 0.9), b.pal.graniteTrim, 0, 16.05, fz - 0.45, northRot);
}

function buildWestAndEastFacadesAndCentralPavilions(b: BolhaoBuilder, plinthBotY: number): void {
  const bayZs = [-41.8, -32.6, -23.4, -14.2, 14.2, 23.4, 32.6, 41.8];
  const pilZs = [-46.2, -37.2, -28.0, -18.8, -9.4, 9.4, 18.8, 28.0, 37.2, 46.2];

  for (const sx of [-1, 1]) {
    const faceX = sx < 0 ? X_WEST : X_EAST;
    const faceRot = sx < 0 ? -Math.PI / 2 : Math.PI / 2;

    // World-UV mapped stepped granite street plinth rising along Rua de Sá da Bandeira & Alexandre Braga
    for (let i = 0; i < 10; i++) {
      const zA = -46.4 + i * 9.28;
      const zB = zA + 9.28;
      const gH = streetGradeAtZ((zA + zB) * 0.5);
      const topY = Math.max(0.45, gH + 0.35);
      b.addWorldUVBoxMesh(
        sx < 0 ? faceX - 0.2 : faceX - 0.12,
        sx < 0 ? faceX + 0.12 : faceX + 0.2,
        plinthBotY,
        topY,
        zA,
        zB,
        b.pal.graniteBase,
        3.4,
        2.2
      );
    }

    for (const bz of bayZs) {
      const lx = sx < 0 ? bz : -bz;
      const stY = streetGradeAtZ(bz);
      addBolhaoWindowBay(b, faceX, 0, 0, faceRot, lx, 0, 8.2, {
        streetFloorY: stY,
        hasAwning: stY < 1.5 ? (Math.round(bz) % 2 === 0 ? 'cream' : 'orange') : null,
        subCount: 3,
      });
    }

    for (const pz of pilZs) {
      const lx = sx < 0 ? pz : -pz;
      const stY = streetGradeAtZ(pz);
      addCoupledConsolePilaster(b, faceX, 0, 0, faceRot, lx, 0, Math.max(0.4, stY + 0.2), 0.9);
    }

    // Central Monumental Entrance Pavilion (z = -8.2 .. +8.2, projecting 0.95 m on street side)
    const pavXOut = faceX + sx * 0.95;
    const pavXIn = sx < 0 ? X_IN_W : X_IN_E;

    // Lower pavilion piers & recessed arched street entrance portal (y = 2.4 .. 8.2)
    b.addWorldUVBoxMesh(
      sx < 0 ? pavXOut - 0.1 : pavXIn,
      sx < 0 ? pavXIn : pavXOut + 0.1,
      plinthBotY,
      2.4,
      -8.2,
      8.2,
      b.pal.graniteBase,
      3.4,
      2.2
    );

    // Street portal wall with real open recess (width 16.4, depth 2.4) + interior pavilion mass behind
    const wallCX = pavXOut - sx * 0.9;
    buildPortalWallWithOpening(b, wallCX, 0, faceRot, 16.4, 2.4, 2.4, 4.4, 6.2, 14.3, 1.8);
    b.addBox(b.bodyBoxes, (wallCX + pavXIn) * 0.5, 6.5, 0, Math.abs(wallCX - pavXIn), 8.2, 16.4);

    // Upper window directly above the West/East portal arch + flanking tall bays
    addBolhaoWindowBay(b, pavXOut, 0, 0, faceRot, 0, 0, 5.2, { streetFloorY: 7.4, subCount: 1 });
    for (const sz of [-5.2, 5.2]) {
      addBolhaoWindowBay(b, pavXOut, 0, 0, faceRot, sx < 0 ? sz : -sz, 0, 4.0, { streetFloorY: 2.4, subCount: 1 });
    }
    for (const pz of [-7.6, -3.1, 3.1, 7.6]) {
      addCoupledConsolePilaster(b, pavXOut, 0, 0, faceRot, sx < 0 ? pz : -pz, 0, 2.2, 0.9);
    }
    b.addBox(b.trimBoxes, pavXOut - sx * 0.4, 14.1, 0, 1.2, 0.85, 17.0);

    // Proportional Truncated French Slate Pavilion Roof (y = 14.3 / 10.6 up to y = 18.8)
    const xOut = pavXOut + sx * 0.15;
    const xIn = pavXIn - sx * GALLERY_OVERHANG - sx * 0.25;
    const rxOut = (pavXOut + pavXIn) * 0.5 + sx * 1.4;
    const rxIn = (pavXOut + pavXIn) * 0.5 - sx * 1.2;
    const rTop = 18.8;
    const z0 = -8.3;
    const z1 = 8.3;
    const rz0 = -4.2;
    const rz1 = 4.2;

    b.addMesh(
      buildSlopedRoofMesh([
        { a: [xOut, Y_EAVE_OUT, z1], b: [xOut, Y_EAVE_OUT, z0], c: [rxOut, rTop, rz0], d: [rxOut, rTop, rz1] },
        { a: [xIn, Y_EAVE_IN, z0], b: [xIn, Y_EAVE_IN, z1], c: [rxIn, rTop, rz1], d: [rxIn, rTop, rz0] },
        { a: [xIn, Y_EAVE_IN, z1], b: [xOut, Y_EAVE_OUT, z1], c: [rxOut, rTop, rz1], d: [rxIn, rTop, rz1] },
        { a: [xOut, Y_EAVE_OUT, z0], b: [xIn, Y_EAVE_IN, z0], c: [rxIn, rTop, rz0], d: [rxOut, rTop, rz0] },
      ]),
      b.pal.slateRoof
    );
    b.addBox(b.slateBoxes, (rxIn + rxOut) * 0.5, rTop - 0.1, 0, Math.abs(rxOut - rxIn) + 0.3, 0.24, rz1 - rz0 + 0.3);

    // Subtle delicate wrought-iron cresting & short corner finials (matching input_file_4.png)
    const cxDeck = (rxIn + rxOut) * 0.5;
    const hxDeck = Math.abs(rxOut - rxIn) * 0.5;
    for (const [fx, fz] of [
      [cxDeck - hxDeck, rz0],
      [cxDeck + hxDeck, rz0],
      [cxDeck + hxDeck, rz1],
      [cxDeck - hxDeck, rz1],
    ]) {
      b.ironStruts.addCoords(fx, rTop, fz, fx, rTop + 0.85, fz, 0.036);
    }
    b.ironStruts.addCoords(cxDeck, rTop, rz0, cxDeck, rTop + 1.65, rz0, 0.045);
    b.ironStruts.addCoords(cxDeck, rTop, rz1, cxDeck, rTop + 1.65, rz1, 0.045);
    b.ironStruts.addCoords(cxDeck - hxDeck, rTop + 0.78, rz0, cxDeck + hxDeck, rTop + 0.78, rz0, 0.028);
    b.ironStruts.addCoords(cxDeck - hxDeck, rTop + 0.78, rz1, cxDeck + hxDeck, rTop + 0.78, rz1, 0.028);
    b.ironStruts.addCoords(cxDeck - hxDeck, rTop + 0.78, rz0, cxDeck - hxDeck, rTop + 0.78, rz1, 0.028);
    b.ironStruts.addCoords(cxDeck + hxDeck, rTop + 0.78, rz0, cxDeck + hxDeck, rTop + 0.78, rz1, 0.028);
    for (let kz = rz0; kz <= rz1; kz += 0.65) {
      b.ironStruts.addCoords(cxDeck - hxDeck, rTop, kz, cxDeck - hxDeck, rTop + 0.92, kz, 0.018);
      b.ironStruts.addCoords(cxDeck + hxDeck, rTop, kz, cxDeck + hxDeck, rTop + 0.92, kz, 0.018);
    }

    // Monumental Semicircular Arched Clerestory Windows on BOTH Street & Courtyard Pavilion Faces
    for (const isCourtyard of [false, true]) {
      const archR = isCourtyard ? 3.1 : 2.55;
      const archBaseY = isCourtyard ? 11.4 : 14.4;
      const ax = isCourtyard ? pavXIn - sx * 0.25 : pavXOut + sx * 0.02;
      const aRot = isCourtyard ? -faceRot : faceRot;
      const xBack = isCourtyard ? ax + sx * 3.6 : ax - sx * 2.8;

      b.addMesh(
        createArchSpandrelGeometry(archR * 2 + 1.0, archR + 0.85, archR * 2, 0.4, 0.65),
        b.pal.plasterTrim,
        ax,
        archBaseY - 0.4,
        0,
        aRot
      );
      const glassCyl = new THREE.CylinderGeometry(archR, archR, 0.22, 18, 1, false, 0, Math.PI);
      glassCyl.rotateZ(Math.PI / 2);
      glassCyl.rotateY(Math.PI / 2);
      b.addMesh(glassCyl, b.pal.windowGlass, ax, archBaseY, 0, aRot, 0, false);
      b.addMesh(createArchRingGeometry(archR, archR + 0.5, 0.52), b.pal.plasterTrim, ax, archBaseY, 0, aRot);
      b.addBox(b.trimBoxes, ax, archBaseY - 0.14, 0, 0.62, 0.32, archR * 2 + 1.1);

      const barrel = new THREE.CylinderGeometry(archR + 0.48, archR + 0.48, Math.abs(ax - xBack), 16, 1, false, 0, Math.PI);
      barrel.rotateZ(Math.PI / 2);
      b.addMesh(barrel, b.pal.slateRoof, (ax + xBack) * 0.5, archBaseY, 0);

      for (const deg of [30, 60, 90, 120, 150]) {
        const ang = (deg * Math.PI) / 180;
        b.mullionStruts.addCoords(
          ax - sx * (isCourtyard ? 0.14 : -0.14),
          archBaseY,
          0,
          ax - sx * (isCourtyard ? 0.14 : -0.14),
          archBaseY + Math.sin(ang) * (archR - 0.05),
          Math.cos(ang) * (archR - 0.05),
          0.03
        );
      }
    }
  }
}

function buildWatertightMiteredWingRoofs(b: BolhaoBuilder): void {
  const slateQuads: RoofQuad[] = [];
  const zincQuads: RoofQuad[] = [];

  const yWallLine = 12.1; // Transition height along inner wall line X_IN_W/E & Z_IN_N/S

  // 1. Continuous 45-degree mitered North Wing + West/East North Halves
  // North wing: x from (-30 -> -18.7) to (+30 -> +18.7), z from -56.0 -> -44.7
  slateQuads.push({
    a: [X_EAST, Y_EAVE_OUT, Z_NORTH],
    b: [X_WEST, Y_EAVE_OUT, Z_NORTH],
    c: [X_WEST + 3.2, Y_WING_RIDGE, Z_NORTH + 3.2],
    d: [X_EAST - 3.2, Y_WING_RIDGE, Z_NORTH + 3.2],
  });
  zincQuads.push({
    a: [X_WEST + 3.2, Y_WING_RIDGE, Z_NORTH + 3.2],
    b: [X_EAST - 3.2, Y_WING_RIDGE, Z_NORTH + 3.2],
    c: [X_IN_E, yWallLine, Z_IN_N],
    d: [X_IN_W, yWallLine, Z_IN_N],
  });
  slateQuads.push({
    a: [X_IN_W, yWallLine, Z_IN_N],
    b: [X_IN_E, yWallLine, Z_IN_N],
    c: [X_EAVE_IN_E, Y_EAVE_IN, Z_EAVE_IN_N],
    d: [X_EAVE_IN_W, Y_EAVE_IN, Z_EAVE_IN_N],
  });

  // Copper ridge cap along North wing + diagonal NW/NE hip ridges
  b.addBox(b.copperBoxes, 0, Y_WING_RIDGE + 0.06, Z_NORTH + 3.2, 53.7, 0.16, 0.24);
  for (const sx of [-1, 1]) {
    b.ironStruts.addCoords(
      sx * 30.0, Y_EAVE_OUT + 0.06, Z_NORTH,
      sx * 26.8, Y_WING_RIDGE + 0.08, Z_NORTH + 3.2,
      0.06
    );
  }

  // West & East North halves (z = -56.0/-52.8/-44.7 down to -8.3 at Central Pavilions)
  for (const sx of [-1, 1]) {
    const xOut = sx * X_EAST;
    const xRidge = sx * (X_EAST - 3.2);
    const xWall = sx * X_IN_E;
    const xIn = sx * X_EAVE_IN_E;

    if (sx < 0) {
      slateQuads.push({
        a: [xOut, Y_EAVE_OUT, -8.3],
        b: [xOut, Y_EAVE_OUT, Z_NORTH],
        c: [xRidge, Y_WING_RIDGE, Z_NORTH + 3.2],
        d: [xRidge, Y_WING_RIDGE, -8.3],
      });
      zincQuads.push({
        a: [xRidge, Y_WING_RIDGE, Z_NORTH + 3.2],
        b: [xRidge, Y_WING_RIDGE, -8.3],
        c: [xWall, yWallLine, -8.3],
        d: [xWall, yWallLine, Z_IN_N],
      });
      slateQuads.push({
        a: [xWall, yWallLine, Z_IN_N],
        b: [xWall, yWallLine, -8.3],
        c: [xIn, Y_EAVE_IN, -8.3],
        d: [xIn, Y_EAVE_IN, Z_EAVE_IN_N],
      });
    } else {
      slateQuads.push({
        a: [xOut, Y_EAVE_OUT, Z_NORTH],
        b: [xOut, Y_EAVE_OUT, -8.3],
        c: [xRidge, Y_WING_RIDGE, -8.3],
        d: [xRidge, Y_WING_RIDGE, Z_NORTH + 3.2],
      });
      zincQuads.push({
        a: [xRidge, Y_WING_RIDGE, -8.3],
        b: [xRidge, Y_WING_RIDGE, Z_NORTH + 3.2],
        c: [xWall, yWallLine, Z_IN_N],
        d: [xWall, yWallLine, -8.3],
      });
      slateQuads.push({
        a: [xWall, yWallLine, -8.3],
        b: [xWall, yWallLine, Z_IN_N],
        c: [xIn, Y_EAVE_IN, Z_EAVE_IN_N],
        d: [xIn, Y_EAVE_IN, -8.3],
      });
    }

    b.addBox(b.copperBoxes, xRidge, Y_WING_RIDGE + 0.06, (-52.8 - 8.3) * 0.5, 0.24, 0.16, 44.5);
    b.ironStruts.addCoords(xIn, Y_EAVE_IN + 0.3, Z_EAVE_IN_N, xIn, Y_EAVE_IN + 0.3, -8.3, 0.025);
    b.ironStruts.addCoords(xRidge, Y_WING_RIDGE + 0.65, Z_NORTH + 3.2, xRidge, Y_WING_RIDGE + 0.65, -8.3, 0.028);
  }

  // 2. West & East South halves (z = +8.3 down to +47.8 outer / +44.7 inner tucked cleanly into SW/SE rotundas!)
  for (const sx of [-1, 1]) {
    const xOut = sx * X_EAST;
    const xRidge = sx * (X_EAST - 3.2);
    const xWall = sx * X_IN_E;
    const xIn = sx * X_EAVE_IN_E;

    if (sx < 0) {
      slateQuads.push({
        a: [xOut, Y_EAVE_OUT, 47.8],
        b: [xOut, Y_EAVE_OUT, 8.3],
        c: [xRidge, Y_WING_RIDGE, 8.3],
        d: [xRidge, Y_WING_RIDGE, 47.8],
      });
      zincQuads.push({
        a: [xRidge, Y_WING_RIDGE, 8.3],
        b: [xRidge, Y_WING_RIDGE, 47.8],
        c: [xWall, yWallLine, 47.0],
        d: [xWall, yWallLine, 8.3],
      });
      slateQuads.push({
        a: [xWall, yWallLine, 8.3],
        b: [xWall, yWallLine, 47.0],
        c: [xIn, Y_EAVE_IN, Z_EAVE_IN_S],
        d: [xIn, Y_EAVE_IN, 8.3],
      });
    } else {
      slateQuads.push({
        a: [xOut, Y_EAVE_OUT, 8.3],
        b: [xOut, Y_EAVE_OUT, 47.8],
        c: [xRidge, Y_WING_RIDGE, 47.8],
        d: [xRidge, Y_WING_RIDGE, 8.3],
      });
      zincQuads.push({
        a: [xRidge, Y_WING_RIDGE, 47.8],
        b: [xRidge, Y_WING_RIDGE, 8.3],
        c: [xWall, yWallLine, 8.3],
        d: [xWall, yWallLine, 47.0],
      });
      slateQuads.push({
        a: [xWall, yWallLine, 8.3],
        b: [xWall, yWallLine, 47.0],
        c: [xIn, Y_EAVE_IN, 8.3],
        d: [xIn, Y_EAVE_IN, Z_EAVE_IN_S],
      });
    }

    b.addBox(b.copperBoxes, xRidge, Y_WING_RIDGE + 0.06, (8.3 + 47.8) * 0.5, 0.24, 0.16, 39.5);
    b.ironStruts.addCoords(xIn, Y_EAVE_IN + 0.3, 8.3, xIn, Y_EAVE_IN + 0.3, Z_EAVE_IN_S, 0.025);
    b.ironStruts.addCoords(xRidge, Y_WING_RIDGE + 0.65, 8.3, xRidge, Y_WING_RIDGE + 0.65, 47.8, 0.028);
  }

  // 3. South Wing Roof (x = -21.5 .. +21.5 tucked cleanly inside SW & SE rotundas!)
  slateQuads.push({
    a: [-21.5, Y_EAVE_OUT, Z_SOUTH],
    b: [21.5, Y_EAVE_OUT, Z_SOUTH],
    c: [21.5, Y_WING_RIDGE, Z_SOUTH - 3.2],
    d: [-21.5, Y_WING_RIDGE, Z_SOUTH - 3.2],
  });
  zincQuads.push({
    a: [21.5, Y_WING_RIDGE, Z_SOUTH - 3.2],
    b: [-21.5, Y_WING_RIDGE, Z_SOUTH - 3.2],
    c: [X_IN_W, yWallLine, Z_IN_S],
    d: [X_IN_E, yWallLine, Z_IN_S],
  });
  slateQuads.push({
    a: [X_IN_E, yWallLine, Z_IN_S],
    b: [X_IN_W, yWallLine, Z_IN_S],
    c: [X_EAVE_IN_W, Y_EAVE_IN, Z_EAVE_IN_S],
    d: [X_EAVE_IN_E, Y_EAVE_IN, Z_EAVE_IN_S],
  });
  b.addBox(b.copperBoxes, 0, Y_WING_RIDGE + 0.06, Z_SOUTH - 3.2, 43.0, 0.16, 0.24);
  b.ironStruts.addCoords(-21.5, Y_WING_RIDGE + 0.65, Z_SOUTH - 3.2, 21.5, Y_WING_RIDGE + 0.65, Z_SOUTH - 3.2, 0.028);

  // Courtyard inner eave cresting along North & South galleries
  b.ironStruts.addCoords(X_EAVE_IN_W, Y_EAVE_IN + 0.3, Z_EAVE_IN_N, X_EAVE_IN_E, Y_EAVE_IN + 0.3, Z_EAVE_IN_N, 0.025);
  b.ironStruts.addCoords(X_EAVE_IN_W, Y_EAVE_IN + 0.3, Z_EAVE_IN_S, X_EAVE_IN_E, Y_EAVE_IN + 0.3, Z_EAVE_IN_S, 0.025);

  b.addMesh(buildSlopedRoofMesh(slateQuads), b.pal.slateRoof);
  b.addMesh(buildSlopedRoofMesh(zincQuads), b.pal.wingZincRoof);
}

function buildCourtyardColonnadesAndGalleries(b: BolhaoBuilder): void {
  const xGalW = X_EAVE_IN_W;
  const xGalE = X_EAVE_IN_E;
  const zGalN = Z_EAVE_IN_N;
  const zGalS = Z_EAVE_IN_S;

  // Cantilevered upper gallery walkway slabs
  b.addBox(b.trimBoxes, (X_IN_W + xGalW) * 0.5, Y_GALLERY - 0.18, 0, GALLERY_OVERHANG, 0.36, Z_IN_S - Z_IN_N);
  b.addBox(b.trimBoxes, (X_IN_E + xGalE) * 0.5, Y_GALLERY - 0.18, 0, GALLERY_OVERHANG, 0.36, Z_IN_S - Z_IN_N);
  b.addBox(b.trimBoxes, 0, Y_GALLERY - 0.18, (Z_IN_N + zGalN) * 0.5, xGalE - xGalW, 0.36, GALLERY_OVERHANG);
  b.addBox(b.trimBoxes, 0, Y_GALLERY - 0.18, (Z_IN_S + zGalS) * 0.5, xGalE - xGalW, 0.36, GALLERY_OVERHANG);

  // West & East inner courtyard colonnades (18 rhythmic bays)
  const zSteps = 18;
  const zStep = (zGalS - zGalN) / zSteps;
  for (const sx of [-1, 1]) {
    const colX = sx < 0 ? xGalW : xGalE;
    const wallX = sx < 0 ? X_IN_W : X_IN_E;

    b.ironStruts.addCoords(colX, Y_GALLERY + 1.02, zGalN, colX, Y_GALLERY + 1.02, zGalS, 0.036);
    b.ironStruts.addCoords(colX, Y_GALLERY + 0.78, zGalN, colX, Y_GALLERY + 0.78, zGalS, 0.024);
    b.addBox(b.plasterTrimBoxes, colX, Y_EAVE_IN - 0.15, 0, 0.28, 0.32, zGalS - zGalN);

    for (let i = 0; i <= zSteps; i++) {
      const cz = zGalN + i * zStep;
      b.addGalleryColumn(colX, 0, cz, false);
      b.addGalleryColumn(colX, Y_GALLERY, cz, true);

      // Decorative cast-iron bracket (mísula) with circular cutout ring under gallery slab
      b.ironStruts.addCoords(wallX, Y_GALLERY - 1.55, cz, colX, Y_GALLERY - 0.36, cz, 0.055);
      b.addBalustradeRing((wallX + colX) * 0.5, Y_GALLERY - 0.85, cz, Math.PI / 2);

      if (i < zSteps) {
        const zMid = cz + zStep * 0.5;
        // Ground-floor warm-lit market alcoves & pilasters
        b.addBox(b.recessBoxes, wallX - sx * 0.06, 2.35, zMid, 0.18, 4.1, zStep - 0.85);
        b.addBox(b.glowBoxes, wallX - sx * 0.02, 4.15, zMid, 0.1, 0.2, zStep - 1.1);
        b.addBox(b.trimBoxes, wallX - sx * 0.06, 2.7, cz, 0.24, 5.2, 0.55);

        // Upper gallery glazed restaurant bays & warm lighting
        b.addBox(b.glassBoxes, wallX - sx * 0.06, Y_GALLERY + 2.35, zMid, 0.18, 3.6, zStep - 0.85);
        b.addBox(b.glowBoxes, wallX - sx * 0.02, Y_EAVE_IN - 0.65, zMid, 0.1, 0.22, zStep - 1.1);
        b.addBox(b.trimBoxes, wallX - sx * 0.06, Y_GALLERY + 2.4, cz, 0.24, 4.8, 0.55);

        // Draped pleated blue/green curtains beside alternate columns
        if (i % 2 === 1) {
          const cBucket = i % 4 === 1 ? b.curtainBlueBoxes : b.curtainGreenBoxes;
          b.addBox(cBucket, colX, Y_GALLERY + 2.45, cz + 0.36, 0.22, 4.1, 0.56);
          b.addBox(b.ironBoxes, colX, Y_GALLERY + 1.85, cz + 0.36, 0.25, 0.14, 0.6);
        }

        // Balustrade pickets & circular filigree rings
        for (let k = 1; k < 6; k++) {
          const bz = cz + (k / 6) * zStep;
          b.addIronBaluster(colX, Y_GALLERY, bz, 0.98);
          b.addBalustradeRing(colX, Y_GALLERY + 0.9, bz, Math.PI / 2);
        }
      }
    }
  }

  // North & South inner courtyard colonnades (8 rhythmic bays)
  const xSteps = 8;
  const xStep = (xGalE - xGalW) / xSteps;
  for (const sz of [-1, 1]) {
    const colZ = sz < 0 ? zGalN : zGalS;
    const wallZ = sz < 0 ? Z_IN_N : Z_IN_S;

    b.ironStruts.addCoords(xGalW, Y_GALLERY + 1.02, colZ, xGalE, Y_GALLERY + 1.02, colZ, 0.036);
    b.ironStruts.addCoords(xGalW, Y_GALLERY + 0.78, colZ, xGalE, Y_GALLERY + 0.78, colZ, 0.024);
    b.addBox(b.plasterTrimBoxes, 0, Y_EAVE_IN - 0.15, colZ, xGalE - xGalW, 0.32, 0.28);

    for (let i = 0; i <= xSteps; i++) {
      const cx = xGalW + i * xStep;
      b.addGalleryColumn(cx, 0, colZ, false);
      b.addGalleryColumn(cx, Y_GALLERY, colZ, true);
      b.ironStruts.addCoords(cx, Y_GALLERY - 1.55, wallZ, cx, Y_GALLERY - 0.36, colZ, 0.055);

      if (i < xSteps) {
        const xMid = cx + xStep * 0.5;
        b.addBox(b.recessBoxes, xMid, 2.35, wallZ - sz * 0.06, xStep - 0.85, 4.1, 0.18);
        b.addBox(b.glassBoxes, xMid, Y_GALLERY + 2.35, wallZ - sz * 0.06, xStep - 0.85, 3.6, 0.18);
        b.addBox(b.glowBoxes, xMid, Y_EAVE_IN - 0.65, wallZ - sz * 0.02, xStep - 1.1, 0.22, 0.1);
        b.addBox(b.trimBoxes, cx, Y_GALLERY + 2.4, wallZ - sz * 0.06, 0.55, 4.8, 0.24);

        if (sz > 0 || (i !== 3 && i !== 4)) {
          for (let k = 1; k < 6; k++) {
            const bx = cx + (k / 6) * xStep;
            b.addIronBaluster(bx, Y_GALLERY, colZ, 0.98);
            b.addBalustradeRing(bx, Y_GALLERY + 0.9, colZ, 0);
          }
        }
      }
    }
  }

  // Grand North Interior Imperial Staircase descending from North Gallery (y=5.6) to Courtyard (y=0.1)
  const nSteps = 16;
  const run = 7.2 / nSteps;
  const rise = Y_GALLERY / nSteps;
  for (let i = 0; i < nSteps; i++) {
    const stepTop = Y_GALLERY - (i + 1) * rise;
    b.addBox(b.trimBoxes, 0, stepTop * 0.5, zGalN + (i + 0.5) * run, 7.6, stepTop, run + 0.04);
  }
  for (const sx of [-3.9, 3.9]) {
    b.ironStruts.addCoords(sx, Y_GALLERY + 0.95, zGalN, sx, 0.95, zGalN + 7.2, 0.04);
  }
}

function buildTransverseBridge(b: BolhaoBuilder): void {
  // 1939 Transverse Elevated Bridge across center of courtyard (z = -3.7 .. +3.7)
  const z0 = -3.7;
  const z1 = 3.7;
  const xSpan = X_EAVE_IN_E - X_EAVE_IN_W;

  // Solid limestone beam deck (OPEN beneath at ground level!)
  b.addBox(b.trimBoxes, 0, Y_GALLERY - 0.28, 0, xSpan, 0.56, z1 - z0);
  b.addBox(b.plasterTrimBoxes, 0, Y_EAVE_IN - 0.2, 0, xSpan, 0.42, z1 - z0 + 0.45);

  // Cast-iron support columns leaving central aisle (|x| < 4.5) completely clear
  for (const cx of [-13.8, -5.8, 5.8, 13.8]) {
    for (const cz of [z0 + 0.28, z1 - 0.28]) {
      b.addGalleryColumn(cx, 0, cz, false);
      b.addGalleryColumn(cx, Y_GALLERY, cz, true);
    }
  }

  // Ornate wrought-iron railings & glazed upper bridge bays
  for (const cz of [z0 + 0.14, z1 - 0.14]) {
    b.ironStruts.addCoords(X_EAVE_IN_W, Y_GALLERY + 1.02, cz, X_EAVE_IN_E, Y_GALLERY + 1.02, cz, 0.036);
    b.ironStruts.addCoords(X_EAVE_IN_W, Y_GALLERY + 0.78, cz, X_EAVE_IN_E, Y_GALLERY + 0.78, cz, 0.024);
    for (let bx = X_EAVE_IN_W + 0.6; bx <= X_EAVE_IN_E - 0.6; bx += 0.8) {
      b.addIronBaluster(bx, Y_GALLERY, cz, 0.98);
      b.addBalustradeRing(bx, Y_GALLERY + 0.9, cz, 0);
    }
  }

  // Low-profile warm-grey shallow gabled zinc roof matching inner courtyard wing roofs
  const bridgeQuads: RoofQuad[] = [
    { a: [X_IN_W, Y_EAVE_IN, z1 + 0.25], b: [X_IN_E, Y_EAVE_IN, z1 + 0.25], c: [X_IN_E, 11.45, 0], d: [X_IN_W, 11.45, 0] },
    { a: [X_IN_E, Y_EAVE_IN, z0 - 0.25], b: [X_IN_W, Y_EAVE_IN, z0 - 0.25], c: [X_IN_W, 11.45, 0], d: [X_IN_E, 11.45, 0] },
  ];
  b.addMesh(buildSlopedRoofMesh(bridgeQuads), b.pal.wingZincRoof);
  b.addBox(b.copperBoxes, 0, 11.48, 0, X_IN_E - X_IN_W, 0.14, 0.22);
}

function buildCourtyardMarketStalls(b: BolhaoBuilder): void {
  // Linked multi-gable steel & translucent glass market stall canopies (input_file_4.png & input_file_7.png)
  const southBays = [
    { xc: -11.4, hw: 3.1, z0: 7.5, z1: 40.5, isAisle: false, ridgeY: 4.75 },
    { xc: -5.4, hw: 2.9, z0: 7.5, z1: 40.5, isAisle: false, ridgeY: 4.95 },
    { xc: 0.0, hw: 2.5, z0: 7.5, z1: 40.5, isAisle: true, ridgeY: 4.55 },
    { xc: 5.4, hw: 2.9, z0: 7.5, z1: 40.5, isAisle: false, ridgeY: 4.95 },
    { xc: 11.4, hw: 3.1, z0: 7.5, z1: 40.5, isAisle: false, ridgeY: 4.75 },
  ];

  const northBays = [
    { xc: -10.8, hw: 2.9, z0: -36.5, z1: -7.5, isAisle: false, ridgeY: 4.75 },
    { xc: -4.9, hw: 3.0, z0: -36.5, z1: -7.5, isAisle: false, ridgeY: 4.95 },
    { xc: 4.9, hw: 3.0, z0: -36.5, z1: -7.5, isAisle: false, ridgeY: 4.95 },
    { xc: 10.8, hw: 2.9, z0: -36.5, z1: -7.5, isAisle: false, ridgeY: 4.75 },
  ];

  const eaveY = 3.1;
  const skylightQuads: RoofQuad[] = [];
  const zincQuads: RoofQuad[] = [];

  for (const bay of [...southBays, ...northBays]) {
    const midZ = (bay.z0 + bay.z1) * 0.5;
    const len = bay.z1 - bay.z0;
    const xL = bay.xc - bay.hw;
    const xR = bay.xc + bay.hw;

    // Valley gutter beams, cylindrical steel posts & transverse gable rafters
    for (const vx of [xL, xR]) {
      b.steelStruts.addCoords(vx, eaveY, bay.z0, vx, eaveY, bay.z1, 0.065);
    }
    b.steelStruts.addCoords(bay.xc, bay.ridgeY, bay.z0, bay.xc, bay.ridgeY, bay.z1, 0.06);

    for (let sz = bay.z0 + 0.4; sz <= bay.z1 - 0.2; sz += 5.5) {
      b.steelStruts.addCoords(xL, 0.05, sz, xL, eaveY, sz, 0.085);
      b.steelStruts.addCoords(xR, 0.05, sz, xR, eaveY, sz, 0.085);
      b.steelStruts.addCoords(xL, eaveY, sz, bay.xc, bay.ridgeY, sz, 0.045);
      b.steelStruts.addCoords(xR, eaveY, sz, bay.xc, bay.ridgeY, sz, 0.045);
    }

    if (bay.isAisle) {
      skylightQuads.push(
        { a: [xL, eaveY, bay.z1], b: [xL, eaveY, bay.z0], c: [bay.xc, bay.ridgeY, bay.z0], d: [bay.xc, bay.ridgeY, bay.z1] },
        { a: [xR, eaveY, bay.z0], b: [xR, eaveY, bay.z1], c: [bay.xc, bay.ridgeY, bay.z1], d: [bay.xc, bay.ridgeY, bay.z0] }
      );
    } else {
      // Dark zinc slope & frosted translucent skylight slope
      zincQuads.push(
        { a: [xL, eaveY, bay.z1], b: [xL, eaveY, bay.z0], c: [bay.xc, bay.ridgeY, bay.z0], d: [bay.xc, bay.ridgeY, bay.z1] }
      );
      skylightQuads.push(
        { a: [xR, eaveY, bay.z0], b: [xR, eaveY, bay.z1], c: [bay.xc, bay.ridgeY, bay.z1], d: [bay.xc, bay.ridgeY, bay.z0] }
      );

      // Stainless-steel / glazed display counters, dark vendor fascia boards & warm under-canopy lighting
      b.addBox(b.stallCounterBoxes, bay.xc, 0.55, midZ, bay.hw * 1.35, 1.05, len - 1.2);
      b.addBox(b.glassBoxes, bay.xc, 1.22, midZ, bay.hw * 1.3, 0.35, len - 1.4);
      b.addBox(b.glowBoxes, bay.xc, 1.08, midZ, bay.hw * 1.22, 0.14, len - 1.5);
      b.addBox(b.glowBoxes, bay.xc, eaveY - 0.12, midZ, 0.22, 0.08, len - 1.6);
      b.addBox(b.ironBoxes, xL + 0.1, eaveY - 0.28, midZ, 0.08, 0.36, len - 0.8);
      b.addBox(b.ironBoxes, xR - 0.1, eaveY - 0.28, midZ, 0.08, 0.36, len - 0.8);
    }
  }

  b.addMesh(buildSlopedRoofMesh(zincQuads, [], 1.8, 1.8), b.pal.stallZinc);
  b.addMesh(buildSlopedRoofMesh(skylightQuads, [], 1.8, 1.8), b.pal.skylightGlass, 0, 0, 0, 0, 0, false);
}

// ---------- PUBLIC API / EXPORTS

export function buildMercadoDoBolhao(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.60685, 41.14925, terrain, 0.12);
  g.name = 'mercado-do-bolhao';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, X_WEST, Z_NORTH),
    localTerrainDeltaY(g, terrain, X_EAST, Z_NORTH),
    localTerrainDeltaY(g, terrain, X_WEST, Z_SOUTH),
    localTerrainDeltaY(g, terrain, X_EAST, Z_SOUTH),
    localTerrainDeltaY(g, terrain, 0, Z_SOUTH)
  );
  const plinthBotY = Math.max(-3.0, Math.min(-1.2, minLocalDeltaY - 0.8));

  const pal = createPalette(m);
  const b = new BolhaoBuilder(g, pal);

  buildCourtyardFloorAndPerimeterMasonry(b, plinthBotY);
  buildSouthCornerRotundas(b, plinthBotY);
  buildNorthCornerBays(b, plinthBotY);
  buildSouthPrincipalFacade(b);
  buildNorthEntranceFacade(b, plinthBotY);
  buildWestAndEastFacadesAndCentralPavilions(b, plinthBotY);
  buildWatertightMiteredWingRoofs(b);
  buildCourtyardColonnadesAndGalleries(b);
  buildTransverseBridge(b);
  buildCourtyardMarketStalls(b);

  b.finalize();
  return g;
}
