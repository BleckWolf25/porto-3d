/**
 * @file hospitalSantoAntonio.ts
 *
 * @version 2.1.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 exterior replica of Hospital Geral de Santo António (Edifício Neoclássico).
 *
 * @description
 * Fixes the backing East core occlusion (pulling X back to 49.0 so both intermediate 5-bay
 * arcaded wings open cleanly and all 20 upper/attic windows appear), completes blank courtyard
 * tower backs and SE/NE pavilion flanks, separates and curbs the green courtyard grass parterres,
 * replaces rectangular arch jambs with curved semicircular ExtrudeGeometry arch rings, tightens
 * balustrades, grounds entrance steps, adds continuous y = 7.4 m stringcourse moldings, and adds
 * 3D diagonal hip ridge caps across the weathered terracotta roofs.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { instancedBoxes, placeAtTerrain, StrutBatch, V } from '../helpers.ts';
import {
  createHospitalSantoAntonioPalette,
  type HospitalSantoAntonioPalette,
} from './hospitalSantoAntonioTextures.ts';

// ---------- CONSTANTS

const X_EAST_BASE = 54.0;
const X_CORE_MAX = 49.0;
const X_EAST_INNER = 37.6;
const X_WEST_END = -54.0;
const Z_SOUTH = 88.75;
const Z_NORTH = -88.75;
const WING_DEPTH = 16.75;

const Y_GROUND_TOP = 7.4;
const Y_MAIN_EAVE = 16.9;
const Y_CORNICE_TOP = 17.55;
const Y_PORTICO_ENT_TOP = 19.35;
const Y_TOWER_TOP = 22.8;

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

type RoofTri = [[number, number, number], [number, number, number], [number, number, number]];

class HospitalBuilder {
  public readonly root: THREE.Group;
  public readonly pal: HospitalSantoAntonioPalette;
  public readonly smoothBoxes: BoxItem[] = [];
  public readonly rustBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly stepBoxes: BoxItem[] = [];
  public readonly ridgeBoxes: BoxItem[] = [];
  public readonly ironStruts = new StrutBatch();
  public readonly ridgeStruts = new StrutBatch();

  public readonly columnMatrices: THREE.Matrix4[] = [];
  public readonly urnMatrices: THREE.Matrix4[] = [];
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly statueMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: HospitalSantoAntonioPalette) {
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
    rotY: number,
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    localRy = 0,
    localRz = 0
  ): void {
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    bucket.push({
      p: V(ox + lx * c + lz * s, oy + ly, oz - lx * s + lz * c),
      ry: rotY + localRy,
      rz: localRz,
      s: [w, h, d],
    });
  }

  public addWorldUVBox(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    mat: THREE.Material,
    tileU = 5.0,
    tileV = 3.8,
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

  public addColumn(x: number, yBase: number, z: number, height: number, scaleXZ = 1.0): void {
    this.dummy.position.set(x, yBase + 0.65, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(scaleXZ, height - 1.1, scaleXZ);
    this.dummy.updateMatrix();
    this.columnMatrices.push(this.dummy.matrix.clone());
    // Square Attic plinth & Doric abacus cap
    this.addBox(this.trimBoxes, x, yBase + 0.35, z, 1.56 * scaleXZ, 0.7, 1.56 * scaleXZ);
    this.addBox(this.trimBoxes, x, yBase + height - 0.24, z, 1.56 * scaleXZ, 0.48, 1.56 * scaleXZ);
  }

  public addUrn(x: number, yBase: number, z: number, scale = 1.0): void {
    this.addBox(this.trimBoxes, x, yBase + 0.22 * scale, z, 0.72 * scale, 0.44 * scale, 0.72 * scale);
    this.dummy.position.set(x, yBase + 0.42 * scale, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(scale, scale, scale);
    this.dummy.updateMatrix();
    this.urnMatrices.push(this.dummy.matrix.clone());
  }

  public addBaluster(x: number, yBase: number, z: number, height = 0.96): void {
    this.dummy.position.set(x, yBase, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(1.0, height, 1.0);
    this.dummy.updateMatrix();
    this.balusterMatrices.push(this.dummy.matrix.clone());
  }

  public addStatue(x: number, yBase: number, z: number, ry = Math.PI / 2): void {
    this.dummy.position.set(x, yBase, z);
    this.dummy.rotation.set(0, ry, 0);
    this.dummy.scale.set(1.0, 1.0, 1.0);
    this.dummy.updateMatrix();
    this.statueMatrices.push(this.dummy.matrix.clone());
  }

  public finalize(): void {
    const batches: Array<[BoxItem[], THREE.Material, boolean]> = [
      [this.smoothBoxes, this.pal.graniteSmooth, true],
      [this.rustBoxes, this.pal.graniteRusticated, true],
      [this.trimBoxes, this.pal.graniteTrim, true],
      [this.darkBoxes, this.pal.graniteDark, true],
      [this.stepBoxes, this.pal.graniteSteps, true],
      [this.ridgeBoxes, this.pal.roofRidge, true],
    ];
    for (const [items, mat, shadows] of batches) {
      if (items.length > 0) {
        this.root.add(instancedBoxes(mat, items, shadows));
      }
    }

    if (this.columnMatrices.length > 0) {
      const colInst = new THREE.InstancedMesh(
        createDoricColumnGeometry(),
        this.pal.graniteColumn,
        this.columnMatrices.length
      );
      this.columnMatrices.forEach((m4, idx) => colInst.setMatrixAt(idx, m4));
      colInst.instanceMatrix.needsUpdate = true;
      colInst.castShadow = true;
      colInst.receiveShadow = true;
      this.root.add(colInst);
    }

    if (this.urnMatrices.length > 0) {
      const urnInst = new THREE.InstancedMesh(
        createUrnGeometry(),
        this.pal.graniteTrim,
        this.urnMatrices.length
      );
      this.urnMatrices.forEach((m4, idx) => urnInst.setMatrixAt(idx, m4));
      urnInst.instanceMatrix.needsUpdate = true;
      urnInst.castShadow = true;
      urnInst.receiveShadow = true;
      this.root.add(urnInst);
    }

    if (this.balusterMatrices.length > 0) {
      const balInst = new THREE.InstancedMesh(
        createBalusterGeometry(),
        this.pal.graniteTrim,
        this.balusterMatrices.length
      );
      this.balusterMatrices.forEach((m4, idx) => balInst.setMatrixAt(idx, m4));
      balInst.instanceMatrix.needsUpdate = true;
      balInst.castShadow = false;
      balInst.receiveShadow = true;
      this.root.add(balInst);
    }

    if (this.statueMatrices.length > 0) {
      const stInst = new THREE.InstancedMesh(
        createClassicalStatueGeometry(),
        this.pal.graniteTrim,
        this.statueMatrices.length
      );
      this.statueMatrices.forEach((m4, idx) => stInst.setMatrixAt(idx, m4));
      stInst.instanceMatrix.needsUpdate = true;
      stInst.castShadow = true;
      stInst.receiveShadow = true;
      this.root.add(stInst);
    }

    this.root.add(this.ridgeStruts.build(this.pal.roofRidge, 5));
    this.root.add(this.ironStruts.build(this.pal.wroughtIron, 5));
  }
}

// ---------- HELPER FUNCTIONS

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

function buildSlopedRoofGeometry(
  quads: RoofQuad[],
  tris: RoofTri[] = [],
  tileU = 2.8,
  tileV = 2.8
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
    for (const v of [p0, b, c]) {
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
  b: HospitalBuilder,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yEave: number,
  yRidge: number,
  inset: number
): void {
  const cx = 0.5 * (x0 + x1);
  const cz = 0.5 * (z0 + z1);
  const dx = x1 - x0;
  const dz = z1 - z0;
  const quads: RoofQuad[] = [];
  const tris: RoofTri[] = [];

  if (dx >= dz) {
    const rx0 = x0 + Math.min(inset, dx * 0.48);
    const rx1 = x1 - Math.min(inset, dx * 0.48);
    quads.push(
      { a: [x0, yEave, z1], b: [x1, yEave, z1], c: [rx1, yRidge, cz], d: [rx0, yRidge, cz] },
      { a: [x1, yEave, z0], b: [x0, yEave, z0], c: [rx0, yRidge, cz], d: [rx1, yRidge, cz] }
    );
    tris.push(
      [[x0, yEave, z0], [x0, yEave, z1], [rx0, yRidge, cz]],
      [[x1, yEave, z1], [x1, yEave, z0], [rx1, yRidge, cz]]
    );
    if (rx1 - rx0 > 0.3) {
      b.addBox(b.ridgeBoxes, cx, yRidge + 0.09, cz, rx1 - rx0 + 0.3, 0.22, 0.32);
    }
    for (const [ex, ez, rx] of [
      [x0, z0, rx0],
      [x0, z1, rx0],
      [x1, z0, rx1],
      [x1, z1, rx1],
    ]) {
      b.ridgeStruts.addCoords(ex, yEave + 0.05, ez, rx, yRidge + 0.07, cz, 0.13);
    }
  } else {
    const rz0 = z0 + Math.min(inset, dz * 0.48);
    const rz1 = z1 - Math.min(inset, dz * 0.48);
    quads.push(
      { a: [x0, yEave, z0], b: [x0, yEave, z1], c: [cx, yRidge, rz1], d: [cx, yRidge, rz0] },
      { a: [x1, yEave, z1], b: [x1, yEave, z0], c: [cx, yRidge, rz0], d: [cx, yRidge, rz1] }
    );
    tris.push(
      [[x1, yEave, z0], [x0, yEave, z0], [cx, yRidge, rz0]],
      [[x0, yEave, z1], [x1, yEave, z1], [cx, yRidge, rz1]]
    );
    if (rz1 - rz0 > 0.3) {
      b.addBox(b.ridgeBoxes, cx, yRidge + 0.09, cz, 0.32, 0.22, rz1 - rz0 + 0.3);
    }
    for (const [ex, ez, rz] of [
      [x0, z0, rz0],
      [x1, z0, rz0],
      [x0, z1, rz1],
      [x1, z1, rz1],
    ]) {
      b.ridgeStruts.addCoords(ex, yEave + 0.05, ez, cx, yRidge + 0.07, rz, 0.13);
    }
  }
  b.addMesh(buildSlopedRoofGeometry(quads, tris), b.pal.roofClay);
}

function createDoricColumnGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.64, 0.04),
    new THREE.Vector2(0.58, 0.12),
    new THREE.Vector2(0.56, 0.48),
    new THREE.Vector2(0.49, 0.9),
    new THREE.Vector2(0.53, 0.93),
    new THREE.Vector2(0.66, 0.99),
    new THREE.Vector2(0.0, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function createUrnGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.24, 0.2),
    new THREE.Vector2(0.42, 0.56),
    new THREE.Vector2(0.44, 0.82),
    new THREE.Vector2(0.24, 1.08),
    new THREE.Vector2(0.34, 1.24),
    new THREE.Vector2(0.16, 1.48),
    new THREE.Vector2(0.0, 1.65),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

function createBalusterGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.068, 0.26),
    new THREE.Vector2(0.135, 0.5),
    new THREE.Vector2(0.065, 0.78),
    new THREE.Vector2(0.11, 0.9),
    new THREE.Vector2(0.11, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

function createClassicalStatueGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.56, 0.35),
    new THREE.Vector2(0.48, 0.75),
    new THREE.Vector2(0.55, 1.55),
    new THREE.Vector2(0.42, 2.2),
    new THREE.Vector2(0.5, 2.55),
    new THREE.Vector2(0.26, 2.75),
    new THREE.Vector2(0.3, 3.05),
    new THREE.Vector2(0.18, 3.35),
    new THREE.Vector2(0.0, 3.45),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

function createArchSpandrelGeometry(
  width: number,
  height: number,
  archRadius: number,
  depth: number
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-archRadius, 0);
  shape.absarc(0, 0, archRadius, Math.PI, 0, true);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 14,
  });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createArchRingGeometry(innerR: number, outerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.absarc(0, 0, innerR, Math.PI, 0, true);
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 14,
  });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createPedimentGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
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

function addTriangularPediment(
  b: HospitalBuilder,
  ox: number,
  oy: number,
  oz: number,
  rotY: number,
  width: number,
  height: number,
  depth: number
): void {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const halfW = width * 0.5;
  const slopeLen = Math.hypot(halfW, height) + 0.25;
  const ang = Math.atan2(height, halfW);

  b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, 0, -0.14, 0, width + 0.4, 0.34, depth + 0.25);
  b.addMesh(
    createPedimentGeometry(width - 0.1, height - 0.08, depth - 0.22),
    b.pal.graniteSmooth,
    ox - 0.06 * s,
    oy,
    oz - 0.06 * c,
    rotY
  );
  b.addFaceBox(
    b.trimBoxes,
    ox,
    oy,
    oz,
    rotY,
    -halfW * 0.5,
    height * 0.5,
    0.05,
    slopeLen,
    0.36,
    depth + 0.28,
    0,
    ang
  );
  b.addFaceBox(
    b.trimBoxes,
    ox,
    oy,
    oz,
    rotY,
    halfW * 0.5,
    height * 0.5,
    0.05,
    slopeLen,
    0.36,
    depth + 0.28,
    0,
    -ang
  );
}

function addBalustradeRun(
  b: HospitalBuilder,
  ox: number,
  oy: number,
  oz: number,
  rotY: number,
  length: number
): void {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, 0, 0.12, 0, length, 0.24, 0.48);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, 0, 1.24, 0, length, 0.2, 0.52);
  const count = Math.max(2, Math.floor(length / 0.56));
  for (let i = 1; i < count; i++) {
    const lx = -length * 0.5 + (length * i) / count;
    b.addBaluster(ox + lx * c, oy + 0.2, oz - lx * s, 0.98);
  }
}

function addWindowSet(
  b: HospitalBuilder,
  ox: number,
  oy: number,
  oz: number,
  rotY: number,
  kind: 'tall' | 'arched' | 'square' | 'door',
  withHood = false
): void {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const w = kind === 'square' ? 1.55 : kind === 'door' ? 2.5 : 1.95;
  const h = kind === 'square' ? 1.55 : kind === 'door' ? 4.4 : kind === 'arched' ? 3.9 : 3.55;
  const mat =
    kind === 'tall'
      ? b.pal.windowTall
      : kind === 'arched'
        ? b.pal.windowArched
        : kind === 'door'
          ? b.pal.panelDoor
          : b.pal.windowSquare;

  // Slightly recessed glass pane framed by deeper projecting stone surrounds
  const gx = ox + 0.05 * s;
  const gz = oz + 0.05 * c;
  b.addMesh(new THREE.PlaneGeometry(w, h), mat, gx, oy, gz, rotY, 0, false);

  const ft = 0.24;
  // Projecting sill
  b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, 0, -(h * 0.5 + 0.11), 0.14, w + ft * 2 + 0.18, 0.22, 0.34);

  if (kind === 'arched') {
    const r = w * 0.5;
    const springOff = h * 0.5 - r;
    const rectH = h - r;
    // Side jambs stop cleanly at springY so they never stick past the round arch!
    b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, -(r + ft * 0.5), -(h * 0.5) + rectH * 0.5, 0.12, ft, rectH, 0.28);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, r + ft * 0.5, -(h * 0.5) + rectH * 0.5, 0.12, ft, rectH, 0.28);
    const ax = ox + 0.12 * s;
    const az = oz + 0.12 * c;
    b.addMesh(createArchRingGeometry(r - 0.02, r + ft, 0.28), b.pal.graniteTrim, ax, oy + springOff, az, rotY);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, 0, springOff + r + 0.16, 0.18, 0.34, 0.44, 0.26);
  } else {
    b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, -(w * 0.5 + ft * 0.5), 0, 0.12, ft, h, 0.28);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, w * 0.5 + ft * 0.5, 0, 0.12, ft, h, 0.28);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, 0, h * 0.5 + 0.12, 0.13, w + ft * 2 + 0.14, 0.24, 0.28);
  }

  if (withHood) {
    b.addFaceBox(b.trimBoxes, ox, oy, oz, rotY, 0, h * 0.5 + 0.38, 0.28, w + 0.78, 0.24, 0.5);
  }
}

function addOpenArcadeFacade(
  b: HospitalBuilder,
  ox: number,
  oz: number,
  rotY: number,
  totalWidth: number,
  bayCount: number,
  archR: number,
  pierDepth: number,
  plinthBotY: number
): void {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const bayW = totalWidth / bayCount;
  const springY = 3.55;
  const spandrelTop = Y_GROUND_TOP;
  const pierW = bayW - archR * 2;

  for (let i = 0; i <= bayCount; i++) {
    const lx = -totalWidth * 0.5 + i * bayW;
    const w = i === 0 || i === bayCount ? pierW * 0.5 + 0.35 : pierW;
    const xAdj = i === 0 ? lx + w * 0.5 : i === bayCount ? lx - w * 0.5 : lx;
    b.addFaceBox(
      b.rustBoxes,
      ox,
      plinthBotY,
      oz,
      rotY,
      xAdj,
      (springY - plinthBotY) * 0.5,
      0,
      w,
      springY - plinthBotY,
      pierDepth
    );
  }

  for (let i = 0; i < bayCount; i++) {
    const lx = -totalWidth * 0.5 + (i + 0.5) * bayW;
    const ax = ox + lx * c;
    const az = oz - lx * s;
    b.addMesh(
      createArchSpandrelGeometry(bayW + 0.04, spandrelTop - springY, archR, pierDepth),
      b.pal.graniteRusticated,
      ax,
      springY,
      az,
      rotY
    );
    b.addMesh(
      createArchRingGeometry(archR - 0.02, archR + 0.24, pierDepth + 0.14),
      b.pal.graniteTrim,
      ax,
      springY,
      az,
      rotY
    );
    b.addFaceBox(
      b.trimBoxes,
      ox,
      springY + archR + 0.18,
      oz,
      rotY,
      lx,
      0,
      pierDepth * 0.54,
      0.42,
      0.58,
      0.24
    );
  }

  b.addFaceBox(b.stepBoxes, ox, 0, oz, rotY, 0, -0.05, -2.0, totalWidth, 0.2, 4.4);
  b.addFaceBox(b.darkBoxes, ox, spandrelTop - 0.35, oz, rotY, 0, 0, -2.1, totalWidth - 0.2, 0.6, 4.4);
}

function addClassicBayColumns(
  b: HospitalBuilder,
  xFace: number,
  zCenter: number,
  width: number,
  bayCount: number,
  includeAttic: boolean
): void {
  const bayW = width / bayCount;
  for (let i = 0; i < bayCount; i++) {
    const bz = zCenter - width * 0.5 + (i + 0.5) * bayW;
    addWindowSet(b, xFace, 10.6, bz, Math.PI / 2, 'tall', true);
    if (includeAttic) {
      addWindowSet(b, xFace, 14.55, bz, Math.PI / 2, 'square', false);
    }
  }
}

// ---------- SECTION BUILDERS

function buildCentralPorticoAndEastCore(b: HospitalBuilder, plinthBotY: number): void {
  // Core East wing body stops at X_CORE_MAX (49.0) so NEITHER the central portico NOR the two
  // intermediate 5-bay arcaded wings are ever blocked or occluded!
  b.addWorldUVBox(
    X_EAST_INNER,
    X_CORE_MAX,
    plinthBotY,
    Y_MAIN_EAVE,
    Z_NORTH + 14.0,
    Z_SOUTH - 14.0,
    b.pal.graniteSmooth,
    5.2,
    4.0
  );

  // Continuous stringcourse molding across East inner courtyard facade
  b.addBox(b.trimBoxes, X_EAST_INNER - 0.16, Y_GROUND_TOP, 0, 0.52, 0.42, 146.0);
  b.addBox(b.trimBoxes, X_EAST_INNER - 0.22, Y_MAIN_EAVE + 0.32, 0, 0.64, 0.62, 146.0);

  // Inner courtyard East facade windows facing West (-X)
  for (let z = -66; z <= 66; z += 6.6) {
    if (Math.abs(z) > 25 && Math.abs(z) < 40) continue;
    addWindowSet(b, X_EAST_INNER, 3.6, z, -Math.PI / 2, 'arched', false);
    addWindowSet(b, X_EAST_INNER, 10.6, z, -Math.PI / 2, 'tall', true);
    addWindowSet(b, X_EAST_INNER, 14.55, z, -Math.PI / 2, 'square', false);
  }

  // Main East Wing continuous double-pitched terracotta roof (hidden behind balustrades)
  const roofEave = Y_MAIN_EAVE - 0.1;
  const roofRidge = Y_MAIN_EAVE + 3.8;
  const rMidX = 0.5 * (X_EAST_INNER + X_EAST_BASE - 1.0);
  const quads: RoofQuad[] = [
    { a: [X_EAST_INNER, roofEave, -74.0], b: [X_EAST_INNER, roofEave, 74.0], c: [rMidX, roofRidge, 72.0], d: [rMidX, roofRidge, -72.0] },
    { a: [X_EAST_BASE - 1.0, roofEave, 74.0], b: [X_EAST_BASE - 1.0, roofEave, -74.0], c: [rMidX, roofRidge, -72.0], d: [rMidX, roofRidge, 72.0] },
  ];
  b.addMesh(buildSlopedRoofGeometry(quads), b.pal.roofClay);
  b.addBox(b.ridgeBoxes, rMidX, roofRidge + 0.08, 0, 0.32, 0.22, 144.0);

  // --- CENTRAL HEXASTYLE PORTICO (31.0 m wide, z = -15.5 .. +15.5) ---
  const pW = 31.0;
  const xPort = 57.2;

  // Solid granite foundation block under steps & loggia so nothing floats in Landmarks-Only mode
  b.addWorldUVBox(X_CORE_MAX, xPort + 3.9, plinthBotY, 0.05, -pW * 0.5 - 0.8, pW * 0.5 + 0.8, b.pal.graniteRusticated, 4.5, 3.0);
  for (let i = 0; i < 6; i++) {
    const h = 0.22 * (6 - i);
    b.addBox(b.stepBoxes, xPort + 1.05 + i * 0.48, h * 0.5, 0, 0.52, h, pW - 0.4 + i * 0.3);
  }

  // Hollow 5-bay rusticated arcade opening into shaded vaulted loggia
  addOpenArcadeFacade(b, xPort - 0.45, 0, Math.PI / 2, pW, 5, 1.9, 1.3, plinthBotY);

  // Recessed smooth loggia back wall (x = 49.0 .. 53.0) with 5 tall sash & 5 square attic windows
  b.addWorldUVBox(X_CORE_MAX, 53.0, plinthBotY, Y_MAIN_EAVE + 0.5, -pW * 0.5, pW * 0.5, b.pal.graniteSmooth, 4.8, 3.8);
  addClassicBayColumns(b, 53.05, 0, 26.5, 5, true);

  // Projecting stringcourse ledge & tight-fitting turned balustrades between column plinths
  b.addBox(b.trimBoxes, 55.2, Y_GROUND_TOP + 0.14, 0, 5.4, 0.4, pW + 0.8);
  const colZs = [-13.25, -7.95, -2.65, 2.65, 7.95, 13.25];
  for (let i = 0; i < 5; i++) {
    addBalustradeRun(b, xPort - 0.24, Y_GROUND_TOP + 0.24, 0.5 * (colZs[i] + colZs[i + 1]), Math.PI / 2, 3.9);
  }

  // 6 colossal unfluted Tuscan/Doric granite columns
  for (const cz of colZs) {
    b.addColumn(xPort - 0.25, Y_GROUND_TOP + 0.2, cz, 10.05, 1.0);
  }

  b.addWorldUVBox(52.6, xPort + 0.55, 17.55, Y_PORTICO_ENT_TOP, -15.85, 15.85, b.pal.graniteTrim, 4.5, 2.0);
  addTriangularPediment(b, xPort + 0.22, Y_PORTICO_ENT_TOP, 0, Math.PI / 2, 31.8, 5.65, 1.4);
  addHipRoof(b, 51.8, xPort - 0.4, -15.5, 15.5, Y_PORTICO_ENT_TOP, 24.4, 1.0);
}

function buildEastFlanksTowersAndPavilions(b: HospitalBuilder, plinthBotY: number): void {
  for (const sz of [-1, 1]) {
    // --- INNER 2-BAY CONNECTING LINK (z = ±15.5 .. ±25.5) ---
    const zInMid = sz * 20.5;
    b.addWorldUVBox(X_CORE_MAX, 53.4, plinthBotY, Y_GROUND_TOP, sz * 15.5, sz * 25.5, b.pal.graniteRusticated, 4.5, 3.2);
    b.addWorldUVBox(X_CORE_MAX, 53.4, Y_GROUND_TOP, Y_MAIN_EAVE, sz * 15.5, sz * 25.5, b.pal.graniteSmooth, 4.5, 3.6);
    b.addBox(b.trimBoxes, 53.55, Y_GROUND_TOP, zInMid, 0.65, 0.42, 10.2);
    b.addBox(b.trimBoxes, 53.5, Y_MAIN_EAVE + 0.32, zInMid, 1.0, 0.65, 10.4);
    addBalustradeRun(b, 53.55, Y_CORNICE_TOP, zInMid, Math.PI / 2, 9.8);
    addWindowSet(b, 53.42, 3.6, sz * 18.0, Math.PI / 2, 'arched', false);
    addWindowSet(b, 53.42, 3.6, sz * 23.0, Math.PI / 2, 'arched', false);
    addClassicBayColumns(b, 53.42, zInMid, 10.0, 2, true);

    // --- PROJECTING CORNER BELVEDERE TOWER (TORREÃO: 14 m × 14 m, z = ±25.5 .. ±39.5) ---
    const zTwMid = sz * 32.5;
    b.addWorldUVBox(X_EAST_INNER - 0.8, 54.2, plinthBotY, Y_GROUND_TOP, sz * 25.5, sz * 39.5, b.pal.graniteRusticated, 4.6, 3.2);
    b.addWorldUVBox(X_EAST_INNER - 0.8, 54.2, Y_GROUND_TOP, Y_TOWER_TOP, sz * 25.5, sz * 39.5, b.pal.graniteSmooth, 4.6, 3.6);
    b.addBox(b.trimBoxes, 45.5, Y_GROUND_TOP, zTwMid, 18.0, 0.44, 14.55);
    b.addBox(b.trimBoxes, 45.5, Y_MAIN_EAVE + 0.32, zTwMid, 18.0, 0.62, 14.55);
    b.addWorldUVBox(X_EAST_INNER - 1.2, 54.75, Y_TOWER_TOP, Y_TOWER_TOP + 0.65, sz * 25.0, sz * 40.0, b.pal.graniteTrim, 4.0, 1.8);
    addHipRoof(b, X_EAST_INNER - 1.2, 54.75, sz * 25.0, sz * 40.0, Y_TOWER_TOP + 0.65, Y_TOWER_TOP + 3.45, 6.8);

    // Tower East face (3 bays + circular stone oculus)
    addClassicBayColumns(b, 54.22, zTwMid, 12.2, 3, true);
    for (const dz of [-4.1, 0, 4.1]) {
      addWindowSet(b, 54.22, 3.6, zTwMid + dz, Math.PI / 2, 'arched', false);
    }
    b.addMesh(
      new THREE.CircleGeometry(1.05, 18),
      b.pal.windowOculus,
      54.28,
      20.1,
      zTwMid,
      Math.PI / 2,
      0,
      false
    );

    // Tower West courtyard face — filled with 3 full bays + circular oculus (fixes blank slabs in im20!)
    const xTwWest = X_EAST_INNER - 0.84;
    for (const dz of [-4.1, 0, 4.1]) {
      addWindowSet(b, xTwWest, 3.6, zTwMid + dz, -Math.PI / 2, 'arched', false);
      addWindowSet(b, xTwWest, 10.6, zTwMid + dz, -Math.PI / 2, 'tall', true);
      addWindowSet(b, xTwWest, 14.55, zTwMid + dz, -Math.PI / 2, 'square', false);
    }
    b.addMesh(
      new THREE.CircleGeometry(1.05, 18),
      b.pal.windowOculus,
      xTwWest - 0.04,
      20.1,
      zTwMid,
      -Math.PI / 2,
      0,
      false
    );

    // Tower side oculus & square upper window
    b.addMesh(
      new THREE.CircleGeometry(1.05, 18),
      b.pal.windowOculus,
      46.0,
      20.1,
      zTwMid - sz * 7.06,
      sz === 1 ? Math.PI : 0,
      0,
      false
    );
    addWindowSet(b, 46.0, 20.1, zTwMid + sz * 7.04, sz === 1 ? 0 : Math.PI, 'square', false);

    // --- INTERMEDIATE RECESSED 5-BAY ARCADED WING (z = ±39.5 .. ±64.5) ---
    // Now completely unblocked because X_CORE_MAX = 49.0!
    const zArcMid = sz * 52.0;
    addOpenArcadeFacade(b, 52.6, zArcMid, Math.PI / 2, 25.0, 5, 1.55, 1.1, plinthBotY);
    b.addWorldUVBox(X_CORE_MAX, 50.0, plinthBotY, Y_GROUND_TOP, sz * 39.5, sz * 64.5, b.pal.graniteSmooth, 4.6, 3.6);
    b.addWorldUVBox(X_CORE_MAX, 52.65, Y_GROUND_TOP, Y_MAIN_EAVE, sz * 39.5, sz * 64.5, b.pal.graniteSmooth, 4.6, 3.6);

    // Shaded recessed arched windows inside the 5-bay ground arcade gallery
    for (let i = 0; i < 5; i++) {
      addWindowSet(b, 50.04, 3.6, zArcMid - 10.0 + i * 5.0, Math.PI / 2, 'arched', false);
    }

    b.addBox(b.trimBoxes, 52.8, Y_GROUND_TOP + 0.14, zArcMid, 1.1, 0.42, 25.2);
    b.addBox(b.trimBoxes, 52.8, Y_MAIN_EAVE + 0.32, zArcMid, 1.2, 0.65, 25.4);
    addBalustradeRun(b, 52.8, Y_CORNICE_TOP, zArcMid, Math.PI / 2, 24.4);
    addClassicBayColumns(b, 52.68, zArcMid, 24.0, 5, true);

    addTriangularPediment(b, 53.05, Y_CORNICE_TOP, zArcMid, Math.PI / 2, 15.0, 2.55, 0.9);
    b.addUrn(52.8, Y_CORNICE_TOP + 1.25, zArcMid - 7.5, 1.0);
    b.addUrn(52.8, Y_CORNICE_TOP + 1.25, zArcMid + 7.5, 1.0);

    // --- OUTER 2-BAY TRANSITION LINK (z = ±64.5 .. ±72.5) ---
    const zOutMid = sz * 68.5;
    b.addWorldUVBox(X_CORE_MAX, 53.4, plinthBotY, Y_GROUND_TOP, sz * 64.5, sz * 72.5, b.pal.graniteRusticated, 4.5, 3.2);
    b.addWorldUVBox(X_CORE_MAX, 53.4, Y_GROUND_TOP, Y_MAIN_EAVE, sz * 64.5, sz * 72.5, b.pal.graniteSmooth, 4.5, 3.6);
    b.addBox(b.trimBoxes, 53.55, Y_GROUND_TOP, zOutMid, 0.65, 0.42, 8.2);
    b.addBox(b.trimBoxes, 53.5, Y_MAIN_EAVE + 0.32, zOutMid, 1.0, 0.65, 8.2);
    addBalustradeRun(b, 53.55, Y_CORNICE_TOP, zOutMid, Math.PI / 2, 7.6);
    addWindowSet(b, 53.42, 3.6, sz * 66.5, Math.PI / 2, 'arched', false);
    addWindowSet(b, 53.42, 3.6, sz * 70.5, Math.PI / 2, 'arched', false);
    addClassicBayColumns(b, 53.42, zOutMid, 8.0, 2, true);

    // --- EXTREME 4-COLUMN TETRASTYLE CORNER PAVILION (SE & NE, z = ±72.5 .. ±88.75) ---
    const zPavMid = sz * 80.625;
    const pavW = 16.25;
    const xPav = 56.0;
    const zP0 = Math.min(sz * 72.5, sz * 88.75);
    const zP1 = Math.max(sz * 72.5, sz * 88.75);
    const zOuterFace = sz * Z_SOUTH;
    const outRot = sz === 1 ? 0 : Math.PI;

    // Grounded foundation apron under pavilion steps
    b.addWorldUVBox(X_EAST_INNER, xPav + 2.3, plinthBotY, 0.05, zP0, zP1, b.pal.graniteRusticated, 4.5, 3.0);
    for (let i = 0; i < 4; i++) {
      const h = 0.2 * (4 - i);
      b.addBox(b.stepBoxes, xPav + 0.6 + i * 0.42, h * 0.5, zPavMid, 0.46, h, pavW - 1.2 + i * 0.3);
    }

    b.addWorldUVBox(X_EAST_INNER, xPav, plinthBotY, Y_GROUND_TOP, zP0, zP1, b.pal.graniteRusticated, 4.6, 3.2);
    b.addWorldUVBox(X_EAST_INNER, 52.8, Y_GROUND_TOP, Y_MAIN_EAVE + 0.6, zP0, zP1, b.pal.graniteSmooth, 4.6, 3.6);
    b.addBox(b.trimBoxes, 47.0, Y_GROUND_TOP + 0.14, zPavMid, 19.2, 0.42, pavW + 0.6);

    // Complete outer South & North pavilion flanks (eliminates blank bay on left of im21!)
    for (const bx of [42.2, 48.6]) {
      addWindowSet(b, bx, 3.6, zOuterFace + sz * 0.04, outRot, 'arched', false);
      addWindowSet(b, bx, 10.6, zOuterFace + sz * 0.04, outRot, 'tall', true);
      addWindowSet(b, bx, 14.55, zOuterFace + sz * 0.04, outRot, 'square', false);
    }
    b.addBox(b.trimBoxes, 45.2, Y_MAIN_EAVE + 0.32, zOuterFace + sz * 0.2, 15.6, 0.64, 0.85);
    addBalustradeRun(b, 45.2, Y_CORNICE_TOP, zOuterFace + sz * 0.15, outRot, 14.8);

    // Central arched doorway flanked by 2 arched white-mullioned windows
    addWindowSet(b, xPav + 0.04, 2.3, zPavMid, Math.PI / 2, 'door', false);
    addWindowSet(b, xPav + 0.04, 3.55, zPavMid - 4.7, Math.PI / 2, 'arched', false);
    addWindowSet(b, xPav + 0.04, 3.55, zPavMid + 4.7, Math.PI / 2, 'arched', false);

    // 4 colossal Doric columns + tight-fitting balustrade railings
    const pColZs = [zPavMid - 6.0, zPavMid - 2.0, zPavMid + 2.0, zPavMid + 6.0];
    for (const cz of pColZs) {
      b.addColumn(xPav - 0.28, Y_GROUND_TOP + 0.2, cz, 10.05, 0.94);
    }
    for (let i = 0; i < 3; i++) {
      addBalustradeRun(b, xPav - 0.3, Y_GROUND_TOP + 0.24, 0.5 * (pColZs[i] + pColZs[i + 1]), Math.PI / 2, 2.95);
      addWindowSet(b, 52.85, 10.6, 0.5 * (pColZs[i] + pColZs[i + 1]), Math.PI / 2, 'tall', true);
      addWindowSet(b, 52.85, 14.55, 0.5 * (pColZs[i] + pColZs[i + 1]), Math.PI / 2, 'square', false);
    }

    // Pavilion entablature, attic pedestal, statue & urns
    b.addWorldUVBox(52.4, xPav + 0.45, 17.55, Y_PORTICO_ENT_TOP, zP0 - 0.35, zP1 + 0.35, b.pal.graniteTrim, 4.2, 1.8);
    b.addBox(b.smoothBoxes, xPav - 0.5, Y_PORTICO_ENT_TOP + 1.35, zPavMid, 1.5, 2.7, 7.6);
    b.addBox(b.trimBoxes, xPav - 0.5, Y_PORTICO_ENT_TOP + 2.78, zPavMid, 1.8, 0.3, 8.2);
    addBalustradeRun(b, xPav - 0.2, Y_PORTICO_ENT_TOP, zPavMid - 5.6, Math.PI / 2, 3.6);
    addBalustradeRun(b, xPav - 0.2, Y_PORTICO_ENT_TOP, zPavMid + 5.6, Math.PI / 2, 3.6);

    b.addStatue(xPav - 0.35, Y_PORTICO_ENT_TOP + 2.9, zPavMid, Math.PI / 2);
    b.addUrn(xPav - 0.2, Y_PORTICO_ENT_TOP + 0.08, zPavMid - 7.3, 1.08);
    b.addUrn(xPav - 0.2, Y_PORTICO_ENT_TOP + 0.08, zPavMid + 7.3, 1.08);

    // Flatter hipped roof tucked cleanly behind attic parapet (eliminates spiky red peak in im22!)
    addHipRoof(b, X_EAST_INNER, xPav - 1.9, zP0, zP1, Y_PORTICO_ENT_TOP - 0.45, Y_PORTICO_ENT_TOP + 1.95, 6.2);

    // Low wrought-iron street fence fronting the intermediate recessed arcade
    const fx = 55.6;
    const fz0 = sz === 1 ? 39.8 : -64.2;
    const fz1 = sz === 1 ? 64.2 : -39.8;
    b.ironStruts.addCoords(fx, 1.45, fz0, fx, 1.45, fz1, 0.045);
    b.ironStruts.addCoords(fx, 0.45, fz0, fx, 0.45, fz1, 0.04);
    for (let z = fz0; z <= fz1; z += 1.6) {
      b.ironStruts.addCoords(fx, 0.0, z, fx, 1.55, z, 0.032);
    }
  }
}

function buildSouthAndNorthWings(b: HospitalBuilder, plinthBotY: number): void {
  for (const sz of [-1, 1]) {
    const zOuter = sz * Z_SOUTH;
    const zInner = sz * (Z_SOUTH - WING_DEPTH);
    const z0 = Math.min(zOuter, zInner);
    const z1 = Math.max(zOuter, zInner);
    const outRot = sz === 1 ? 0 : Math.PI;
    const inRot = sz === 1 ? Math.PI : 0;

    b.addWorldUVBox(X_WEST_END, X_EAST_INNER + 0.2, plinthBotY, Y_GROUND_TOP, z0, z1, b.pal.graniteRusticated, 4.8, 3.2);
    b.addWorldUVBox(X_WEST_END, X_EAST_INNER + 0.2, Y_GROUND_TOP, Y_MAIN_EAVE, z0, z1, b.pal.graniteSmooth, 4.8, 3.6);

    // Bold continuous projecting stringcourse ledge breaking the hard ground-to-upper cut!
    b.addBox(b.trimBoxes, 0.5 * (X_WEST_END + X_EAST_INNER), Y_GROUND_TOP, zOuter + sz * 0.22, X_EAST_INNER - X_WEST_END + 0.6, 0.42, 0.64);
    b.addBox(b.trimBoxes, 0.5 * (X_WEST_END + X_EAST_INNER), Y_GROUND_TOP, zInner - sz * 0.18, X_EAST_INNER - X_WEST_END + 0.6, 0.42, 0.52);

    b.addBox(b.trimBoxes, 0.5 * (X_WEST_END + X_EAST_INNER), Y_MAIN_EAVE + 0.32, zOuter + sz * 0.2, X_EAST_INNER - X_WEST_END + 0.6, 0.64, 0.85);
    b.addBox(b.trimBoxes, 0.5 * (X_WEST_END + X_EAST_INNER), Y_MAIN_EAVE + 0.32, zInner - sz * 0.2, X_EAST_INNER - X_WEST_END + 0.6, 0.64, 0.72);
    addHipRoof(b, X_WEST_END, X_EAST_INNER + 0.5, z0, z1, Y_MAIN_EAVE + 0.45, Y_MAIN_EAVE + 4.0, 7.6);

    // Taller projecting mid-wing pavilion
    const pX0 = -4.0;
    const pX1 = 18.0;
    const pMidX = 0.5 * (pX0 + pX1);
    b.addWorldUVBox(pX0, pX1, plinthBotY, Y_GROUND_TOP, zOuter, zOuter + sz * 1.1, b.pal.graniteRusticated, 4.6, 3.2);
    b.addWorldUVBox(pX0, pX1, Y_GROUND_TOP, 20.6, z0, zOuter + sz * 1.1, b.pal.graniteSmooth, 4.6, 3.6);
    b.addBox(b.trimBoxes, pMidX, Y_GROUND_TOP, zOuter + sz * 1.18, pX1 - pX0 + 0.6, 0.42, 0.64);
    b.addBox(b.trimBoxes, pMidX, 20.9, zOuter + sz * 0.6, pX1 - pX0 + 0.8, 0.62, 2.2);
    addUrnRun(b, pX0 + 1.0, pX1 - 1.0, 21.2, zOuter + sz * 0.9, 4);
    addHipRoof(b, pX0, pX1, z0, zOuter + sz * 0.8, 20.9, 23.4, 6.0);

    addBalustradeRun(b, 0.5 * (X_WEST_END + pX0), Y_CORNICE_TOP, zOuter + sz * 0.15, outRot, pX0 - X_WEST_END - 0.6);
    addBalustradeRun(b, 0.5 * (pX1 + X_EAST_INNER), Y_CORNICE_TOP, zOuter + sz * 0.15, outRot, X_EAST_INNER - pX1 - 0.6);

    for (let wx = -49.0; wx <= 33.0; wx += 6.2) {
      const inPav = wx >= pX0 && wx <= pX1;
      const faceZ = inPav ? zOuter + sz * 1.12 : zOuter + sz * 0.04;
      addWindowSet(b, wx, 3.6, faceZ, outRot, 'arched', false);
      addWindowSet(b, wx, 10.6, faceZ, outRot, 'tall', true);
      addWindowSet(b, wx, inPav ? 15.2 : 14.55, faceZ, outRot, 'square', false);
      if (inPav) {
        addWindowSet(b, wx, 18.6, faceZ, outRot, 'square', false);
      }

      addWindowSet(b, wx, 3.6, zInner - sz * 0.04, inRot, 'arched', false);
      addWindowSet(b, wx, 10.6, zInner - sz * 0.04, inRot, 'tall', true);
      addWindowSet(b, wx, 14.55, zInner - sz * 0.04, inRot, 'square', false);
    }

    // Finished West return end walls + stringcourse
    b.addBox(b.trimBoxes, X_WEST_END - 0.16, Y_GROUND_TOP, 0.5 * (z0 + z1), 0.54, 0.42, WING_DEPTH + 0.4);
    for (const wz of [z0 + 4.4, 0.5 * (z0 + z1), z1 - 4.4]) {
      addWindowSet(b, X_WEST_END - 0.04, 3.6, wz, -Math.PI / 2, 'arched', false);
      addWindowSet(b, X_WEST_END - 0.04, 10.6, wz, -Math.PI / 2, 'tall', true);
      addWindowSet(b, X_WEST_END - 0.04, 14.55, wz, -Math.PI / 2, 'square', false);
    }
  }
}

function addUrnRun(
  b: HospitalBuilder,
  x0: number,
  x1: number,
  y: number,
  z: number,
  count: number
): void {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    b.addUrn(x0 + (x1 - x0) * t, y, z, 0.95);
  }
}

function buildCourtyard(b: HospitalBuilder, plinthBotY: number): void {
  // Subtle seamless cobblestone paving (10x8 m tiles -> clean calm surface)
  b.addWorldUVBox(
    X_WEST_END,
    X_EAST_INNER,
    plinthBotY,
    0.18,
    Z_NORTH + WING_DEPTH,
    Z_SOUTH - WING_DEPTH,
    b.pal.courtyardStone,
    8.0,
    8.0,
    false
  );

  // Two cleanly separated green lawn parterres (NO overlapping solid granite lid!)
  const gx0 = -40.0;
  const gx1 = 24.0;
  const gMidX = 0.5 * (gx0 + gx1);
  const gLenX = gx1 - gx0;
  for (const sz of [-1, 1]) {
    const z0 = sz === 1 ? 10.0 : -46.0;
    const z1 = sz === 1 ? 46.0 : -10.0;
    const gMidZ = 0.5 * (z0 + z1);
    const gLenZ = z1 - z0;

    b.addWorldUVBox(gx0, gx1, 0.19, 0.34, z0, z1, b.pal.courtyardGrass, 10.0, 10.0, false);

    // 4 thin perimeter granite curbs framing each lawn parterre
    b.addBox(b.trimBoxes, gMidX, 0.28, z0 - 0.24, gLenX + 0.96, 0.2, 0.48);
    b.addBox(b.trimBoxes, gMidX, 0.28, z1 + 0.24, gLenX + 0.96, 0.2, 0.48);
    b.addBox(b.trimBoxes, gx0 - 0.24, 0.28, gMidZ, 0.48, 0.2, gLenZ);
    b.addBox(b.trimBoxes, gx1 + 0.24, 0.28, gMidZ, 0.48, 0.2, gLenZ);

    // Simple granite benches along the central courtyard walkway
    for (const bx of [-22.0, -8.0, 6.0]) {
      b.addBox(b.trimBoxes, bx, 0.46, sz * 8.2, 2.8, 0.48, 0.72);
    }
  }

  // Low circular stone curb centerpiece at courtyard axis intersection
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.52, 24), b.pal.graniteTrim);
  plinth.position.set(gMidX, 0.42, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  b.root.add(plinth);
  const centerTurf = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.56, 24), b.pal.courtyardGrass);
  centerTurf.position.set(gMidX, 0.44, 0);
  centerTurf.receiveShadow = true;
  b.root.add(centerTurf);
}

// ---------- PUBLIC API / EXPORTS

export function buildHospitalSantoAntonio(
  terrain: TerrainSystem,
  _m: CityMaterials
): THREE.Group {
  const g = placeAtTerrain(-8.61889, 41.14710, terrain, 0.16);
  g.name = 'hospital-santo-antonio';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, X_EAST_BASE, Z_SOUTH),
    localTerrainDeltaY(g, terrain, X_EAST_BASE, Z_NORTH),
    localTerrainDeltaY(g, terrain, X_WEST_END, Z_SOUTH),
    localTerrainDeltaY(g, terrain, X_WEST_END, Z_NORTH),
    localTerrainDeltaY(g, terrain, 0, 0)
  );
  const plinthBotY = Math.min(-3.0, minLocalDeltaY - 1.4);

  const pal = createHospitalSantoAntonioPalette();
  const b = new HospitalBuilder(g, pal);

  buildCourtyard(b, plinthBotY);
  buildCentralPorticoAndEastCore(b, plinthBotY);
  buildEastFlanksTowersAndPavilions(b, plinthBotY);
  buildSouthAndNorthWings(b, plinthBotY);

  b.finalize();
  return g;
}
