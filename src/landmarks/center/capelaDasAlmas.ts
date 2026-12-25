/**
 * @file capelaDasAlmas.ts
 *
 * @version 2.1.2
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
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { instancedBoxes, placeAtTerrain, StrutBatch, V } from '../helpers.ts';
import { createCapelaDasAlmasPalette, type CapelaDasAlmasPalette } from './capelaDasAlmasTextures.ts';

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

class CapelaBuilder {
  public readonly root: THREE.Group;
  public readonly pal: CapelaDasAlmasPalette;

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

  constructor(root: THREE.Group, pal: CapelaDasAlmasPalette) {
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

  const pal = createCapelaDasAlmasPalette(m);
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
