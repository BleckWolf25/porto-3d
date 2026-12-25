/**
 * @file igrejaSantoIldefonso.ts
 *
 * @version 2.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 exterior replica of Igreja de Santo Ildefonso (Porto).
 *
 * @description
 * Builds the 1730–1739 proto-Baroque church overlooking Praça da Batalha (local +Z faces SSW,
 * rotY = -0.17) on a 3.4 m elevated granite adro platform with a flaring 22-step front staircase
 * and wrought-iron forecourt fence. Includes twin azulejo-clad tower bays, hollow 4-sided bell
 * chambers with hanging bronze bells, dentiled Baroque cornices, corner urn pinnacles (fogareus),
 * central saint niche with robed Santo Ildefonso statue, carved sunburst portal with curved
 * broken pediment and Latin frieze, Patriarchal-cross stained-glass window, elongated octagonal
 * crimson-red nave, narrower chancel (capela-mor), and flanking red-plaster parish annexes.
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
  createIgrejaSantoIldefonsoPalette,
  type IgrejaSantoIldefonsoPalette,
} from './igrejaSantoIldefonsoTextures.ts';

// ---------- CONSTANTS

// Elevation of the church nave floor / upper adro terrace above the levelled plaza pad (y = 0)
const ADRO_Y = 3.4;

const Z_TOWER_BACK = 6.0;
const Z_TOWER_FRONT = 11.6;
const Z_CENTER_FRONT = 12.25;
const X_TOWER_OUT = 9.8;
const X_CENTER_HALF = 4.1;
const X_TOWER_CENTER = 6.95;

const BELFRY_W = 5.0;
const Z_BELFRY_CENTER = 8.9;

const Y_MAIN_BODY_TOP = 15.1;
const Y_MAIN_CORNICE_TOP = 16.75;
const Y_BELFRY_TOP = 22.05;
const Y_BELFRY_CORNICE_TOP = 22.95;
const Y_ATTIC_TOP = 24.45;
const Y_LANTERN_TOP = 25.35;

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

class ChurchBuilder {
  public readonly root: THREE.Group;
  public readonly pal: IgrejaSantoIldefonsoPalette;
  public readonly graniteWallBoxes: BoxItem[] = [];
  public readonly graniteTrimBoxes: BoxItem[] = [];
  public readonly graniteDarkBoxes: BoxItem[] = [];
  public readonly stepBoxes: BoxItem[] = [];
  public readonly redBoxes: BoxItem[] = [];
  public readonly ironBoxes: BoxItem[] = [];
  public readonly ridgeBoxes: BoxItem[] = [];
  public readonly ironStruts = new StrutBatch();

  constructor(root: THREE.Group, pal: IgrejaSantoIldefonsoPalette) {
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

  public addWorldUVBox(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    mat: THREE.Material,
    tileU = 4.0,
    tileV = 3.2,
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

  public finalize(): void {
    const groups: Array<[BoxItem[], THREE.Material, boolean]> = [
      [this.graniteWallBoxes, this.pal.graniteWall, true],
      [this.graniteTrimBoxes, this.pal.graniteTrim, true],
      [this.graniteDarkBoxes, this.pal.graniteDark, true],
      [this.stepBoxes, this.pal.graniteSteps, true],
      [this.redBoxes, this.pal.redPlaster, true],
      [this.ironBoxes, this.pal.wroughtIron, true],
      [this.ridgeBoxes, this.pal.roofRidge, true],
    ];
    for (const [items, mat, shadows] of groups) {
      if (items.length > 0) {
        this.root.add(instancedBoxes(mat, items, shadows));
      }
    }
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
  b: ChurchBuilder,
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
    const rx0 = x0 + Math.min(inset, dx * 0.45);
    const rx1 = x1 - Math.min(inset, dx * 0.45);
    quads.push(
      { a: [x0, yEave, z1], b: [x1, yEave, z1], c: [rx1, yRidge, cz], d: [rx0, yRidge, cz] },
      { a: [x1, yEave, z0], b: [x0, yEave, z0], c: [rx0, yRidge, cz], d: [rx1, yRidge, cz] }
    );
    tris.push(
      [[x0, yEave, z0], [x0, yEave, z1], [rx0, yRidge, cz]],
      [[x1, yEave, z1], [x1, yEave, z0], [rx1, yRidge, cz]]
    );
    b.addBox(b.ridgeBoxes, cx, yRidge + 0.08, cz, rx1 - rx0 + 0.25, 0.18, 0.24);
  } else {
    const rz0 = z0 + Math.min(inset, dz * 0.45);
    const rz1 = z1 - Math.min(inset, dz * 0.45);
    quads.push(
      { a: [x0, yEave, z0], b: [x0, yEave, z1], c: [cx, yRidge, rz1], d: [cx, yRidge, rz0] },
      { a: [x1, yEave, z1], b: [x1, yEave, z0], c: [cx, yRidge, rz0], d: [cx, yRidge, rz1] }
    );
    tris.push(
      [[x1, yEave, z0], [x0, yEave, z0], [cx, yRidge, rz0]],
      [[x0, yEave, z1], [x1, yEave, z1], [cx, yRidge, rz1]]
    );
    b.addBox(b.ridgeBoxes, cx, yRidge + 0.08, cz, 0.24, 0.18, rz1 - rz0 + 0.25);
  }
  b.addMesh(buildSlopedRoofGeometry(quads, tris), b.pal.roofClay);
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
    curveSegments: 12,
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
    curveSegments: 12,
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

function createCurvedPedimentGeometry(
  width: number,
  rise: number,
  thickness: number,
  depth: number
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.quadraticCurveTo(0, rise * 1.9, hw, 0);
  shape.lineTo(hw, -thickness);
  shape.quadraticCurveTo(0, rise * 1.9 - thickness * 1.4, -hw, -thickness);
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createUrnFinialGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.32, 0.16),
    new THREE.Vector2(0.18, 0.28),
    new THREE.Vector2(0.28, 0.55),
    new THREE.Vector2(0.38, 0.85),
    new THREE.Vector2(0.22, 1.15),
    new THREE.Vector2(0.28, 1.28),
    new THREE.Vector2(0.14, 1.48),
    new THREE.Vector2(0.05, 1.72),
    new THREE.Vector2(0.0, 1.85),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

function createBronzeBellGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.96),
    new THREE.Vector2(0.2, 0.92),
    new THREE.Vector2(0.26, 0.72),
    new THREE.Vector2(0.3, 0.44),
    new THREE.Vector2(0.45, 0.18),
    new THREE.Vector2(0.58, 0.04),
    new THREE.Vector2(0.6, 0.0),
    new THREE.Vector2(0.51, 0.0),
    new THREE.Vector2(0.41, 0.17),
    new THREE.Vector2(0.25, 0.45),
    new THREE.Vector2(0.18, 0.8),
    new THREE.Vector2(0.0, 0.84),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createCrossGroup(
  mat: THREE.Material,
  height: number,
  armSpan: number,
  thickness: number
): THREE.Group {
  const g = new THREE.Group();
  const vert = new THREE.Mesh(new THREE.BoxGeometry(thickness, height, thickness), mat);
  vert.position.set(0, height * 0.5, 0);
  vert.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(armSpan, thickness * 0.95, thickness), mat);
  arm.position.set(0, height * 0.68, 0);
  arm.castShadow = true;
  g.add(vert, arm);
  return g;
}

function addTriangularPediment(
  b: ChurchBuilder,
  ox: number,
  oy: number,
  oz: number,
  rotY: number,
  width: number,
  height: number,
  depth: number,
  withDentils = false
): void {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const toW = (lx: number, ly: number, lz: number): THREE.Vector3 =>
    V(ox + lx * c + lz * s, oy + ly, oz - lx * s + lz * c);

  // Base horizontal cornice shelf
  b.addFaceBox(b.graniteTrimBoxes, ox, oy, oz, rotY, 0, -0.1, 0, width + 0.16, 0.22, depth + 0.12);

  // Tympanum fill
  const tPos = toW(0, 0, -0.04);
  b.addMesh(
    createPedimentGeometry(width - 0.18, height - 0.1, depth - 0.12),
    b.pal.graniteWall,
    tPos.x,
    tPos.y,
    tPos.z,
    rotY
  );

  // Raking left/right stone cornice moldings
  const halfW = width * 0.5;
  const slopeLen = Math.hypot(halfW, height) + 0.16;
  const ang = Math.atan2(height, halfW);
  b.addFaceBox(
    b.graniteTrimBoxes,
    ox,
    oy,
    oz,
    rotY,
    -halfW * 0.5,
    height * 0.5,
    0.04,
    slopeLen,
    0.22,
    depth + 0.14,
    0,
    ang
  );
  b.addFaceBox(
    b.graniteTrimBoxes,
    ox,
    oy,
    oz,
    rotY,
    halfW * 0.5,
    height * 0.5,
    0.04,
    slopeLen,
    0.22,
    depth + 0.14,
    0,
    -ang
  );

  // 3D dentil row beneath horizontal cornice
  if (withDentils) {
    const count = Math.max(4, Math.floor(width / 0.34));
    for (let i = 0; i <= count; i++) {
      const lx = -halfW + 0.16 + ((width - 0.32) * i) / count;
      b.addFaceBox(b.graniteDarkBoxes, ox, oy, oz, rotY, lx, -0.28, depth * 0.36, 0.14, 0.16, 0.18);
    }
  }
}

function addTowerWindow(
  b: ChurchBuilder,
  ox: number,
  oy: number,
  oz: number,
  rotY: number,
  width: number,
  height: number,
  isLower: boolean
): void {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const midY = height * 0.5;

  // Molded granite surround + sill
  b.addFaceBox(b.graniteTrimBoxes, ox, oy, oz, rotY, 0, -0.14, 0.16, width + 0.64, 0.28, 0.34);
  b.addFaceBox(b.graniteTrimBoxes, ox, oy, oz, rotY, -(width * 0.5 + 0.18), midY, 0.13, 0.36, height, 0.28);
  b.addFaceBox(b.graniteTrimBoxes, ox, oy, oz, rotY, width * 0.5 + 0.18, midY, 0.13, 0.36, height, 0.28);
  b.addFaceBox(b.graniteTrimBoxes, ox, oy, oz, rotY, 0, height + 0.16, 0.14, width + 0.68, 0.32, 0.3);

  // Colorful mosaic leaded stained glass plane
  const gPos = V(ox + 0.11 * s, oy + midY, oz + 0.11 * c);
  b.addMesh(
    new THREE.PlaneGeometry(width, height),
    b.pal.sideWindowGlass,
    gPos.x,
    gPos.y,
    gPos.z,
    rotY,
    0,
    false
  );

  // Deeply projecting triangular pediment on scrolled corbels
  if (isLower) {
    for (const sx of [-1, 1]) {
      b.addFaceBox(
        b.graniteTrimBoxes,
        ox,
        oy,
        oz,
        rotY,
        sx * (width * 0.5 + 0.22),
        height + 0.08,
        0.34,
        0.3,
        0.88,
        0.48
      );
    }
    addTriangularPediment(
      b,
      ox + 0.32 * s,
      oy + height + 0.56,
      oz + 0.32 * c,
      rotY,
      width + 1.15,
      0.86,
      0.72,
      true
    );
  } else {
    addTriangularPediment(
      b,
      ox + 0.22 * s,
      oy + height + 0.42,
      oz + 0.22 * c,
      rotY,
      width + 0.94,
      0.66,
      0.52,
      true
    );
  }
}

function addDentilRun(
  b: ChurchBuilder,
  ox: number,
  oy: number,
  oz: number,
  rotY: number,
  length: number,
  step = 0.36
): void {
  const count = Math.max(2, Math.floor(length / step));
  for (let i = 0; i <= count; i++) {
    const lx = -length * 0.5 + (length * i) / count;
    b.addFaceBox(b.graniteDarkBoxes, ox, oy, oz, rotY, lx, 0, 0, 0.16, 0.24, 0.22);
  }
}

// ---------- SECTION BUILDERS

function buildPlinthAndStaircase(b: ChurchBuilder, plinthBotY: number): void {
  // Deep solid foundation mass anchoring the entire church & adro platform into Porto's hillside
  b.addWorldUVBox(-10.2, 10.2, plinthBotY, ADRO_Y, -10.8, Z_TOWER_FRONT + 0.2, b.pal.graniteWall, 4.2, 3.0);
  b.addWorldUVBox(-5.2, 5.2, plinthBotY, ADRO_Y, -19.5, -10.6, b.pal.graniteWall, 4.2, 3.0);

  // Elevated granite adro platform extending in front of main facade (z = 11.4 .. 14.8, y = ADRO_Y)
  b.addWorldUVBox(-11.4, 11.4, plinthBotY, ADRO_Y, 11.4, 14.8, b.pal.graniteSteps, 4.0, 2.8);
  b.addWorldUVBox(-11.35, 11.35, ADRO_Y - 0.06, ADRO_Y + 0.04, 11.4, 14.82, b.pal.cobble, 3.0, 3.0, false);

  // Monumental flaring 22-step front granite staircase (z = 14.8 @ y=3.4 down to z = 22.8 @ y=0)
  const steps = 22;
  const run = 8.0 / steps;
  const rise = ADRO_Y / steps;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const stepTop = ADRO_Y - i * rise;
    const stepBot = Math.min(plinthBotY, 0);
    const h = stepTop - stepBot;
    const w = 15.2 + t * 2.4;
    const zCenter = 14.8 + i * run + run * 0.5;
    b.addBox(b.stepBoxes, 0, stepBot + h * 0.5, zCenter, w, h, run + 0.04);
  }

  // Flanking stepped granite cheek/retaining walls beside the stairs + outer adro extensions
  for (const sx of [-1, 1]) {
    const slopeLen = Math.hypot(8.2, ADRO_Y);
    const slopeAng = Math.atan2(ADRO_Y, 8.2);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, slopeLen), b.pal.graniteTrim);
    rail.position.set(sx * 8.65, ADRO_Y * 0.5 + 0.35, 18.8);
    rail.rotation.set(slopeAng, sx * -0.14, 0);
    rail.castShadow = true;
    rail.receiveShadow = true;
    b.root.add(rail);

    // Side adro retaining wall segments outside the staircase
    b.addWorldUVBox(
      sx === -1 ? -11.6 : 8.2,
      sx === -1 ? -8.2 : 11.6,
      plinthBotY,
      ADRO_Y + 0.95,
      14.3,
      15.1,
      b.pal.graniteTrim,
      3.0,
      2.0
    );

    // Stone gate piers crowned with turned granite urn/orb finials (matching front photo!)
    for (const [px, py, pz, pH] of [
      [sx * 4.55, ADRO_Y, 14.7, 2.35],
      [sx * 10.65, ADRO_Y, 14.7, 2.2],
      [sx * 9.3, 0.0, 22.8, 2.2],
    ]) {
      b.addBox(b.graniteTrimBoxes, px, py + pH * 0.5, pz, 0.92, pH, 0.92);
      b.addBox(b.graniteTrimBoxes, px, py + pH + 0.14, pz, 1.12, 0.28, 1.12);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), b.pal.graniteWall);
      orb.position.set(px, py + pH + 0.56, pz);
      orb.castShadow = true;
      b.root.add(orb);
    }

    // Black wrought-iron picket fencing spanning between gate piers on top adro
    const xA = sx * 4.95;
    const xB = sx * 10.25;
    const railY0 = ADRO_Y + 0.95;
    const railY1 = ADRO_Y + 2.05;
    b.ironStruts.addCoords(xA, railY0 + 0.15, 14.7, xB, railY0 + 0.15, 14.7, 0.032);
    b.ironStruts.addCoords(xA, railY1, 14.7, xB, railY1, 14.7, 0.036);
    const nBars = 15;
    for (let k = 1; k < nBars; k++) {
      const bx = xA + ((xB - xA) * k) / nBars;
      b.ironStruts.addCoords(bx, railY0, 14.7, bx, railY1 + 0.1, 14.7, 0.022);
    }

    // Open central iron fence guard rails flanking doorway steps
    b.ironStruts.addCoords(sx * 10.65, ADRO_Y + 0.9, 14.7, sx * 10.65, ADRO_Y + 0.9, 11.4, 0.035);
    b.ironStruts.addCoords(sx * 10.65, ADRO_Y + 2.0, 14.7, sx * 10.65, ADRO_Y + 2.0, 11.4, 0.035);
  }

  // Potted clipped bay-tree planters flanking the main portal door (aerial photo detail!)
  for (const sx of [-1, 1]) {
    const px = sx * 2.15;
    const pz = Z_CENTER_FRONT + 0.72;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.62, 10), b.pal.terracottaPot);
    pot.position.set(px, ADRO_Y + 0.31, pz);
    pot.castShadow = true;
    const shrub = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.55, 10), b.pal.foliageGreen);
    shrub.position.set(px, ADRO_Y + 1.35, pz);
    shrub.castShadow = true;
    b.root.add(pot, shrub);
  }
}

function buildMainLowerFacade(b: ChurchBuilder): void {
  const y0 = ADRO_Y;

  // Main tower lower structural blocks (left & right bays: x = ±9.8 .. ±4.1, z = 6.0 .. 11.6)
  for (const sx of [-1, 1]) {
    const x0 = sx === -1 ? -X_TOWER_OUT : X_CENTER_HALF;
    const x1 = sx === -1 ? -X_CENTER_HALF : X_TOWER_OUT;
    b.addWorldUVBox(x0, x1, y0, y0 + Y_MAIN_BODY_TOP, Z_TOWER_BACK, Z_TOWER_FRONT, b.pal.graniteWall, 4.0, 3.0);

    // Rusticated lower granite socle/plinth
    b.addBox(
      b.graniteTrimBoxes,
      sx * X_TOWER_CENTER,
      y0 + 0.56,
      Z_TOWER_FRONT + 0.14,
      5.86,
      1.12,
      0.32
    );

    // Front Jorge Colaço figurative azulejo panel cladding the full tower face between pilasters
    const frontAzMat = sx === -1 ? b.pal.azulejoTowerLeft : b.pal.azulejoTowerRight;
    b.addMesh(
      new THREE.PlaneGeometry(4.18, 13.75),
      frontAzMat,
      sx * X_TOWER_CENTER,
      y0 + 1.12 + 13.75 * 0.5,
      Z_TOWER_FRONT + 0.06,
      0,
      0,
      false
    );

    // Outer side face azulejo panel (confirmed by photo im2 & Az INFINITUM!)
    const sideX = sx * X_TOWER_OUT;
    const sideRot = sx === -1 ? -Math.PI / 2 : Math.PI / 2;
    b.addMesh(
      new THREE.PlaneGeometry(4.1, 13.75),
      b.pal.azulejoTowerSide,
      sideX + sx * 0.06,
      y0 + 1.12 + 13.75 * 0.5,
      0.5 * (Z_TOWER_BACK + Z_TOWER_FRONT),
      sideRot,
      0,
      false
    );

    // Side lower & upper stained-glass windows
    addTowerWindow(b, sideX, y0 + 3.05, 0.5 * (Z_TOWER_BACK + Z_TOWER_FRONT), sideRot, 1.25, 1.85, true);
    addTowerWindow(b, sideX, y0 + 11.1, 0.5 * (Z_TOWER_BACK + Z_TOWER_FRONT), sideRot, 1.25, 1.72, false);

    // Front lower & upper stained-glass windows + deeply projecting corbeled pediments
    addTowerWindow(b, sx * X_TOWER_CENTER, y0 + 3.05, Z_TOWER_FRONT, 0, 1.44, 2.02, true);
    addTowerWindow(b, sx * X_TOWER_CENTER, y0 + 11.1, Z_TOWER_FRONT, 0, 1.44, 1.88, false);

    // Outer colossal granite corner pilasters framing each tower bay
    for (const px of [sx * (X_TOWER_OUT - 0.36), sx * (X_CENTER_HALF + 0.34)]) {
      b.addBox(b.graniteTrimBoxes, px, y0 + 7.55, Z_TOWER_FRONT + 0.19, 0.82, Y_MAIN_BODY_TOP, 0.42);
      b.addBox(b.graniteTrimBoxes, px, y0 + 0.8, Z_TOWER_FRONT + 0.25, 0.96, 1.6, 0.52);
      b.addBox(b.graniteTrimBoxes, px, y0 + Y_MAIN_BODY_TOP - 0.45, Z_TOWER_FRONT + 0.28, 1.02, 0.52, 0.58);
    }
    // Rear corner pilaster wrapping outer tower side
    b.addBox(
      b.graniteTrimBoxes,
      sideX + sx * 0.08,
      y0 + 7.55,
      Z_TOWER_BACK + 0.38,
      0.42,
      Y_MAIN_BODY_TOP,
      0.82
    );
    b.addBox(
      b.graniteTrimBoxes,
      sideX + sx * 0.08,
      y0 + 7.55,
      Z_TOWER_FRONT - 0.38,
      0.42,
      Y_MAIN_BODY_TOP,
      0.82
    );
  }

  // Projecting central avant-corps (x = -4.1..+4.1, z = 6.0..12.25)
  b.addWorldUVBox(
    -X_CENTER_HALF,
    X_CENTER_HALF,
    y0,
    y0 + Y_MAIN_BODY_TOP,
    Z_TOWER_BACK,
    Z_CENTER_FRONT,
    b.pal.graniteWall,
    4.0,
    3.0
  );

  // Flanking central bay colossal pilasters
  for (const px of [-3.76, 3.76, -1.9, 1.9]) {
    const isOuter = Math.abs(px) > 3.0;
    const pw = isOuter ? 0.78 : 0.48;
    b.addBox(b.graniteTrimBoxes, px, y0 + 7.55, Z_CENTER_FRONT + 0.2, pw, Y_MAIN_BODY_TOP, 0.44);
    b.addBox(b.graniteTrimBoxes, px, y0 + 0.78, Z_CENTER_FRONT + 0.26, pw + 0.16, 1.56, 0.52);
    b.addBox(b.graniteTrimBoxes, px, y0 + Y_MAIN_BODY_TOP - 0.45, Z_CENTER_FRONT + 0.28, pw + 0.22, 0.52, 0.58);
  }

  // Vertical Jorge Colaço medallion azulejo strips (UNUS/DEUS left, TRINUS/CARITAS right)
  b.addMesh(
    new THREE.PlaneGeometry(1.42, 13.55),
    b.pal.azulejoCenterLeft,
    -2.82,
    y0 + 1.12 + 13.55 * 0.5,
    Z_CENTER_FRONT + 0.06,
    0,
    0,
    false
  );
  b.addMesh(
    new THREE.PlaneGeometry(1.42, 13.55),
    b.pal.azulejoCenterRight,
    2.82,
    y0 + 1.12 + 13.55 * 0.5,
    Z_CENTER_FRONT + 0.06,
    0,
    0,
    false
  );

  // Monumental central carved double portal door (sunburst top + rosette panels)
  const doorW = 2.76;
  const doorH = 4.95;
  b.addMesh(
    new THREE.PlaneGeometry(doorW, doorH),
    b.pal.portalDoor,
    0,
    y0 + doorH * 0.5,
    Z_CENTER_FRONT + 0.04,
    0,
    0,
    false
  );
  // Heavy recessed granite portal jambs & lintel
  b.addBox(b.graniteTrimBoxes, -(doorW * 0.5 + 0.24), y0 + doorH * 0.5, Z_CENTER_FRONT + 0.18, 0.48, doorH + 0.2, 0.42);
  b.addBox(b.graniteTrimBoxes, doorW * 0.5 + 0.24, y0 + doorH * 0.5, Z_CENTER_FRONT + 0.18, 0.48, doorH + 0.2, 0.42);
  b.addBox(b.graniteTrimBoxes, 0, y0 + doorH + 0.25, Z_CENTER_FRONT + 0.22, doorW + 1.1, 0.52, 0.5);

  // Carved Latin inscription frieze plaque (.ILDEFONSE.PER.TE.VIVIT.DOMINA.MEA.MDCCXXX.)
  b.addBox(b.graniteTrimBoxes, 0, y0 + 5.75, Z_CENTER_FRONT + 0.2, 3.62, 0.72, 0.34);
  b.addMesh(
    new THREE.PlaneGeometry(3.46, 0.56),
    b.pal.inscriptionFrieze,
    0,
    y0 + 5.75,
    Z_CENTER_FRONT + 0.38,
    0,
    0,
    false
  );

  // Console brackets & Baroque segmental curved pediment crowning the portal
  for (const sx of [-1, 1]) {
    b.addBox(b.graniteTrimBoxes, sx * 1.84, y0 + 5.45, Z_CENTER_FRONT + 0.42, 0.36, 1.55, 0.58);
  }
  b.addBox(b.graniteTrimBoxes, 0, y0 + 6.26, Z_CENTER_FRONT + 0.48, 4.65, 0.28, 0.92);
  b.addMesh(
    createCurvedPedimentGeometry(4.55, 1.05, 0.26, 0.85),
    b.pal.graniteTrim,
    0,
    y0 + 6.38,
    Z_CENTER_FRONT + 0.44,
    0
  );

  // Central tall stained-glass window with Patriarchal double-barred cross
  const winW = 2.34;
  const winH = 4.35;
  const winBot = y0 + 8.75;
  b.addBox(b.graniteTrimBoxes, 0, winBot - 0.14, Z_CENTER_FRONT + 0.18, winW + 0.74, 0.28, 0.38);
  b.addBox(b.graniteTrimBoxes, -(winW * 0.5 + 0.2), winBot + winH * 0.5, Z_CENTER_FRONT + 0.16, 0.4, winH, 0.34);
  b.addBox(b.graniteTrimBoxes, winW * 0.5 + 0.2, winBot + winH * 0.5, Z_CENTER_FRONT + 0.16, 0.4, winH, 0.34);
  b.addBox(b.graniteTrimBoxes, 0, winBot + winH + 0.16, Z_CENTER_FRONT + 0.18, winW + 0.82, 0.32, 0.38);
  b.addMesh(
    new THREE.PlaneGeometry(winW, winH),
    b.pal.centerWindowGlass,
    0,
    winBot + winH * 0.5,
    Z_CENTER_FRONT + 0.08,
    0,
    0,
    false
  );

  // Dentiled cornice & triangular pediment above central stained-glass window
  addTriangularPediment(
    b,
    0,
    winBot + winH + 0.56,
    Z_CENTER_FRONT + 0.32,
    0,
    3.68,
    1.15,
    0.72,
    true
  );

  // Monumental projecting main Baroque entablature + cornice with 3D dentils across full front & tower sides
  const entY = y0 + 15.1;
  // Main architrave & frieze band
  b.addWorldUVBox(-10.05, 10.05, entY, entY + 0.9, Z_TOWER_BACK - 0.15, Z_TOWER_FRONT + 0.32, b.pal.graniteWall, 4.0, 2.0);
  b.addWorldUVBox(-4.35, 4.35, entY, entY + 0.9, Z_TOWER_FRONT, Z_CENTER_FRONT + 0.36, b.pal.graniteWall, 4.0, 2.0);
  // Deeply overhanging cornice cap
  b.addWorldUVBox(-10.55, 10.55, entY + 0.9, y0 + Y_MAIN_CORNICE_TOP, Z_TOWER_BACK - 0.55, Z_TOWER_FRONT + 0.78, b.pal.graniteTrim, 4.0, 2.0);
  b.addWorldUVBox(-4.72, 4.72, entY + 0.9, y0 + Y_MAIN_CORNICE_TOP, Z_TOWER_FRONT, Z_CENTER_FRONT + 0.82, b.pal.graniteTrim, 4.0, 2.0);

  // 3D dentils under front & outer tower cornices
  addDentilRun(b, -X_TOWER_CENTER, entY + 0.78, Z_TOWER_FRONT + 0.44, 0, 5.4, 0.36);
  addDentilRun(b, X_TOWER_CENTER, entY + 0.78, Z_TOWER_FRONT + 0.44, 0, 5.4, 0.36);
  addDentilRun(b, 0, entY + 0.78, Z_CENTER_FRONT + 0.48, 0, 8.2, 0.36);
  addDentilRun(b, -(X_TOWER_OUT + 0.18), entY + 0.78, 0.5 * (Z_TOWER_BACK + Z_TOWER_FRONT), -Math.PI / 2, 5.4, 0.36);
  addDentilRun(b, X_TOWER_OUT + 0.18, entY + 0.78, 0.5 * (Z_TOWER_BACK + Z_TOWER_FRONT), Math.PI / 2, 5.4, 0.36);
}

function buildCentralFrontispieceAndNiche(b: ChurchBuilder): void {
  const yBase = ADRO_Y + Y_MAIN_CORNICE_TOP;
  const zNiche = Z_CENTER_FRONT - 0.85;

  // Rear gable wall tying frontispiece cleanly into the nave roof peak
  b.addWorldUVBox(-4.2, 4.2, yBase - 0.2, yBase + 3.2, Z_TOWER_BACK, zNiche - 0.3, b.pal.graniteWall, 4.0, 3.0);
  b.addMesh(
    createPedimentGeometry(8.6, 3.0, 0.65),
    b.pal.graniteWall,
    0,
    yBase + 1.0,
    zNiche + 0.15,
    0
  );

  // Sloping Baroque gable ramp moldings + flanking ornate urn pinnacles (fogareus)
  for (const sx of [-1, 1]) {
    const rLen = Math.hypot(3.2, 2.35);
    const rAng = Math.atan2(2.35, 3.2);
    b.addBox(b.graniteTrimBoxes, sx * 2.55, yBase + 1.55, zNiche + 0.34, rLen, 0.36, 0.62, 0, -sx * rAng);

    // Tall turned stone pinnacle sitting on square pedestal beside each tower edge
    b.addBox(b.graniteTrimBoxes, sx * 3.85, yBase + 1.05, zNiche + 0.25, 0.92, 2.1, 0.92);
    b.addBox(b.graniteTrimBoxes, sx * 3.85, yBase + 2.18, zNiche + 0.25, 1.12, 0.24, 1.12);
    b.addMesh(createUrnFinialGeometry(), b.pal.graniteWall, sx * 3.85, yBase + 2.3, zNiche + 0.25);
  }

  // Central arched niche pavilion (edícula) housing the statue of Santo Ildefonso
  const nicheW = 3.2;
  const nicheH = 5.2;
  b.addWorldUVBox(-nicheW * 0.5, nicheW * 0.5, yBase, yBase + nicheH, zNiche - 0.55, zNiche + 0.62, b.pal.graniteWall, 3.0, 2.5);
  // Dark arched niche recess backing
  b.addBox(b.graniteDarkBoxes, 0, yBase + 2.55, zNiche + 0.64, 1.32, 2.3, 0.14);
  const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.16, 14, 1, false, 0, Math.PI), b.pal.nicheBack);
  archTop.rotation.z = Math.PI / 2;
  archTop.rotation.y = Math.PI / 2;
  archTop.position.set(0, yBase + 3.7, zNiche + 0.64);
  b.root.add(archTop);

  // Niche granite arch surround & flanking pilasters
  for (const sx of [-1, 1]) {
    b.addBox(b.graniteTrimBoxes, sx * 1.32, yBase + 2.6, zNiche + 0.72, 0.56, nicheH, 0.34);
  }
  b.addMesh(createArchRingGeometry(0.66, 0.88, 0.3), b.pal.graniteTrim, 0, yBase + 3.7, zNiche + 0.72);

  // Robed terracotta statue of Santo Ildefonso with mitre & gilded crozier
  const stBaseY = yBase + 1.48;
  b.addBox(b.graniteTrimBoxes, 0, yBase + 1.32, zNiche + 0.76, 1.38, 0.3, 0.62);
  const robePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.46, 0.45),
    new THREE.Vector2(0.36, 1.25),
    new THREE.Vector2(0.4, 1.65),
    new THREE.Vector2(0.24, 1.85),
    new THREE.Vector2(0.0, 1.88),
  ];
  b.addMesh(new THREE.LatheGeometry(robePts, 10), b.pal.statueTerracotta, 0, stBaseY, zNiche + 0.76);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), b.pal.statueTerracotta);
  head.position.set(0, stBaseY + 2.02, zNiche + 0.78);
  const mitre = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 4), b.pal.statueTerracotta);
  mitre.scale.set(0.85, 1.0, 1.2);
  mitre.position.set(0, stBaseY + 2.3, zNiche + 0.78);
  b.root.add(head, mitre);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6), b.pal.goldTrim);
  staff.position.set(0.34, stBaseY + 1.15, zNiche + 0.88);
  b.root.add(staff);

  // Niche cornice cap + pediment + monumental granite Latin cross + thin lightning rod spire
  const yCap = yBase + nicheH;
  b.addBox(b.graniteTrimBoxes, 0, yCap + 0.16, zNiche + 0.12, nicheW + 0.85, 0.38, 1.95);
  addTriangularPediment(b, 0, yCap + 0.36, zNiche + 0.56, 0, nicheW + 0.5, 1.15, 0.78, true);

  const cross = createCrossGroup(b.pal.graniteTrim, 2.55, 1.48, 0.28);
  cross.position.set(0, yCap + 1.2, zNiche + 0.18);
  b.root.add(cross);

  // Slender lightning rod antenna rising behind central cross (visible in front elevation photo!)
  b.ironStruts.addCoords(0, yCap + 1.0, zNiche - 0.55, 0, yCap + 5.6, zNiche - 0.55, 0.025);
  b.ironStruts.addCoords(0, yCap + 5.4, zNiche - 0.55, -0.55, yCap + 2.0, zNiche - 0.55, 0.015);
  b.ironStruts.addCoords(0, yCap + 5.4, zNiche - 0.55, 0.55, yCap + 2.0, zNiche - 0.55, 0.015);
}

function buildBellTowers(b: ChurchBuilder): void {
  const y0 = ADRO_Y + Y_MAIN_CORNICE_TOP;
  const wallH = Y_BELFRY_TOP - Y_MAIN_CORNICE_TOP;
  const halfW = BELFRY_W * 0.5;
  const wallT = 0.58;
  const openR = 0.78;
  const openW = openR * 2;
  const ySill = y0 + 1.4;
  const ySpring = y0 + 3.6;
  const yWallTop = ADRO_Y + Y_BELFRY_TOP;

  const bellGeom = createBronzeBellGeometry();
  const urnGeom = createUrnFinialGeometry();

  for (const sx of [-1, 1]) {
    const tcx = sx * X_TOWER_CENTER;
    const tcz = Z_BELFRY_CENTER;

    // Belfry chamber floor slab & rear ceiling slab so bells sit in a true shaded chamber
    b.addBox(b.graniteDarkBoxes, tcx, y0 + 0.22, tcz, BELFRY_W - 0.4, 0.44, BELFRY_W - 0.4);
    b.addBox(b.graniteDarkBoxes, tcx, yWallTop - 0.2, tcz, BELFRY_W - 0.4, 0.4, BELFRY_W - 0.4);

    // Build all 4 belfry faces as hollow archways so you can see right through around the hanging bell
    for (const faceRot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const c = Math.cos(faceRot);
      const s = Math.sin(faceRot);
      const zOff = halfW - wallT * 0.5;
      const fx = tcx + zOff * s;
      const fz = tcz + zOff * c;

      // Bottom parapet under bell arch
      b.addFaceBox(b.graniteWallBoxes, fx, y0, fz, faceRot, 0, 0.7, 0, BELFRY_W, 1.4, wallT);
      // Top spandrel lintel above arch crown
      const lintelH = yWallTop - (ySpring + openR);
      b.addFaceBox(
        b.graniteWallBoxes,
        fx,
        ySpring + openR,
        fz,
        faceRot,
        0,
        lintelH * 0.5,
        0,
        BELFRY_W,
        lintelH,
        wallT
      );
      // Left & right solid jamb piers flanking the open bell bay
      const jambW = (BELFRY_W - openW) * 0.5;
      const jambH = ySpring + openR - ySill;
      for (const jx of [-1, 1]) {
        b.addFaceBox(
          b.graniteWallBoxes,
          fx,
          ySill,
          fz,
          faceRot,
          jx * (openR + jambW * 0.5),
          jambH * 0.5,
          0,
          jambW,
          jambH,
          wallT
        );
      }
      // Extruded granite spandrel filling square corners around semicircular arch
      b.addMesh(
        createArchSpandrelGeometry(openW + 0.08, openR + 0.06, openR, wallT),
        b.pal.graniteWall,
        fx,
        ySpring,
        fz,
        faceRot
      );

      // Raised granite arch molding & sill
      b.addFaceBox(b.graniteTrimBoxes, fx, ySill, fz, faceRot, 0, 0.08, wallT * 0.52, openW + 0.5, 0.24, 0.26);
      b.addMesh(
        createArchRingGeometry(openR, openR + 0.18, wallT + 0.1),
        b.pal.graniteTrim,
        fx,
        ySpring,
        fz,
        faceRot
      );
      b.addFaceBox(b.graniteTrimBoxes, fx, ySpring + openR + 0.14, fz, faceRot, 0, 0, wallT * 0.56, 0.28, 0.36, 0.24);

      // Corner colossal belfry pilasters
      b.addFaceBox(
        b.graniteTrimBoxes,
        fx,
        y0,
        fz,
        faceRot,
        -(halfW - 0.3),
        wallH * 0.5,
        wallT * 0.52,
        0.64,
        wallH,
        0.2
      );
      b.addFaceBox(
        b.graniteTrimBoxes,
        fx,
        y0,
        fz,
        faceRot,
        halfW - 0.3,
        wallH * 0.5,
        wallT * 0.52,
        0.64,
        wallH,
        0.2
      );

      // Blue-and-white diamond azulejo border strips framing the belfry arch (photo im1 & im2)
      const stripZ = halfW + 0.04;
      const sxPos = tcx + stripZ * s;
      const szPos = tcz + stripZ * c;
      for (const side of [-1, 1]) {
        const px = sxPos + side * 1.48 * c;
        const pz = szPos - side * 1.48 * s;
        b.addMesh(
          new THREE.PlaneGeometry(0.68, wallH - 0.4),
          b.pal.azulejoBelfryStrip,
          px,
          y0 + wallH * 0.5,
          pz,
          faceRot,
          0,
          false
        );
      }
      // Horizontal top azulejo band above the arch
      const topBand = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.52), b.pal.azulejoBelfryStrip);
      topBand.position.set(sxPos, yWallTop - 0.45, szPos);
      topBand.rotation.set(0, faceRot, Math.PI / 2);
      b.root.add(topBand);
    }

    // Iron safety rail visible on rear/upper corner parapet (detail in im2)
    b.ironStruts.addCoords(
      tcx - sx * (halfW - 0.15),
      y0 + 0.2,
      tcz - halfW - 0.02,
      tcx - sx * (halfW - 0.15),
      y0 + 1.5,
      tcz - halfW - 0.02,
      0.03
    );

    // Dark iron crossbeam yoke & sculpted bronze hanging bell visible from all 4 arches
    const beamY = ySpring + 0.2;
    b.addBox(b.ironBoxes, tcx, beamY, tcz, BELFRY_W - 0.9, 0.24, 0.28);
    b.addMesh(bellGeom, b.pal.bronzeBell, tcx, ySill + 0.35, tcz, sx * 0.15);
    // Clapper ball hanging slightly below lip
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), b.pal.wroughtIron);
    clapper.position.set(tcx, ySill + 0.34, tcz);
    b.root.add(clapper);

    // Projecting belfry cornice with 3D dentils wrapping all 4 faces
    const bCornY = yWallTop;
    b.addWorldUVBox(
      tcx - halfW - 0.22,
      tcx + halfW + 0.22,
      bCornY,
      bCornY + 0.34,
      tcz - halfW - 0.22,
      tcz + halfW + 0.22,
      b.pal.graniteWall,
      3.5,
      1.8
    );
    b.addWorldUVBox(
      tcx - halfW - 0.56,
      tcx + halfW + 0.56,
      bCornY + 0.34,
      ADRO_Y + Y_BELFRY_CORNICE_TOP,
      tcz - halfW - 0.56,
      tcz + halfW + 0.56,
      b.pal.graniteTrim,
      3.5,
      1.8
    );
    for (const faceRot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const c = Math.cos(faceRot);
      const s = Math.sin(faceRot);
      addDentilRun(
        b,
        tcx + (halfW + 0.28) * s,
        bCornY + 0.26,
        tcz + (halfW + 0.28) * c,
        faceRot,
        BELFRY_W + 0.1,
        0.34
      );
    }

    // 4 ornate corner stone urn pinnacles (fogareus) at the corners of each tower terrace
    const yTerrace = ADRO_Y + Y_BELFRY_CORNICE_TOP;
    for (const cxOff of [-1, 1]) {
      for (const czOff of [-1, 1]) {
        const px = tcx + cxOff * (halfW - 0.12);
        const pz = tcz + czOff * (halfW - 0.12);
        b.addBox(b.graniteTrimBoxes, px, yTerrace + 0.28, pz, 0.72, 0.56, 0.72);
        b.addMesh(urnGeom, b.pal.graniteWall, px, yTerrace + 0.54, pz);
      }
    }

    // Stepped Baroque attic turret (dado), miniature pediments on 4 sides, lantern, stone cross & weathervane
    const atticW = 2.75;
    b.addWorldUVBox(
      tcx - atticW * 0.5,
      tcx + atticW * 0.5,
      yTerrace,
      ADRO_Y + Y_ATTIC_TOP,
      tcz - atticW * 0.5,
      tcz + atticW * 0.5,
      b.pal.graniteWall,
      3.0,
      2.0
    );
    // Low granite parapet around the tower roof edge
    for (const faceRot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const c = Math.cos(faceRot);
      const s = Math.sin(faceRot);
      addTriangularPediment(
        b,
        tcx + (atticW * 0.5 + 0.12) * s,
        ADRO_Y + Y_ATTIC_TOP - 0.12,
        tcz + (atticW * 0.5 + 0.12) * c,
        faceRot,
        atticW + 0.34,
        0.72,
        0.38,
        false
      );
    }

    // Slender domed lantern cap & Latin cross finial matching photo im1
    const lanternBase = ADRO_Y + Y_ATTIC_TOP;
    b.addBox(b.graniteTrimBoxes, tcx, lanternBase + 0.45, tcz, 1.38, 0.9, 1.38);
    const pyramid = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.05, 4), b.pal.graniteTrim);
    pyramid.rotation.y = Math.PI / 4;
    pyramid.position.set(tcx, lanternBase + 1.42, tcz);
    pyramid.castShadow = true;
    b.root.add(pyramid);

    const towerCross = createCrossGroup(b.pal.graniteTrim, 1.45, 0.95, 0.2);
    towerCross.position.set(tcx, ADRO_Y + Y_LANTERN_TOP + 0.55, tcz);
    b.root.add(towerCross);

    // Subtle weathervane/pennant pole on right tower (as seen in im1!)
    if (sx === 1) {
      b.ironStruts.addCoords(tcx - 0.45, lanternBase + 0.5, tcz - 0.5, tcx - 0.45, lanternBase + 3.45, tcz - 0.5, 0.024);
      const vane = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.03), b.pal.wroughtIron);
      vane.position.set(tcx - 0.2, lanternBase + 3.2, tcz - 0.5);
      b.root.add(vane);
    }
  }
}

function buildOctagonalNaveAndChancel(b: ChurchBuilder): void {
  const y0 = ADRO_Y;
  const naveH = 13.4;

  // Elongated octagonal nave plan (authentic 1730 Nicolau Nasoni / Luís Pereira da Costa geometry)
  // Shape in (x, y2 = -z), then rotated -PI/2 around X so y_ext goes UP and z = -y2!
  const octPts: Array<[number, number]> = [
    [-5.5, 6.2],
    [5.5, 6.2],
    [8.2, 2.8],
    [8.2, -7.2],
    [5.4, -10.8],
    [-5.4, -10.8],
    [-8.2, -7.2],
    [-8.2, 2.8],
  ];
  const shape = new THREE.Shape();
  octPts.forEach(([px, pz], idx) => {
    const sy = -pz;
    if (idx === 0) shape.moveTo(px, sy);
    else shape.lineTo(px, sy);
  });
  shape.closePath();

  const naveGeom = new THREE.ExtrudeGeometry(shape, { depth: naveH, bevelEnabled: false });
  naveGeom.rotateX(-Math.PI / 2);
  applyWorldBoxUVs(naveGeom, 0, naveH * 0.5, -2.0, 4.5, 3.6);
  b.addMesh(naveGeom, b.pal.redPlaster, 0, y0, 0);

  // Granite cornice band & corner pilasters running around octagonal nave walls
  const corniceGeom = new THREE.ExtrudeGeometry(shape, { depth: 0.58, bevelEnabled: false });
  corniceGeom.rotateX(-Math.PI / 2);
  corniceGeom.scale(1.035, 1.0, 1.028);
  b.addMesh(corniceGeom, b.pal.graniteTrim, 0, y0 + naveH, 0);

  for (const [px, pz] of octPts) {
    if (pz > 5.0) continue;
    b.addBox(b.graniteTrimBoxes, px, y0 + naveH * 0.5, pz, 0.72, naveH, 0.72);
  }

  // Tall arched clerestory windows on both flanks of the nave (visible from aerial & interior shots)
  for (const sx of [-1, 1]) {
    const sideRot = sx === -1 ? -Math.PI / 2 : Math.PI / 2;
    for (const wz of [-0.5, -4.5]) {
      const wx = sx * 8.22;
      b.addFaceBox(b.graniteTrimBoxes, wx, y0 + 8.6, wz, sideRot, 0, 1.6, 0.14, 1.9, 3.2, 0.24);
      b.addMesh(
        new THREE.PlaneGeometry(1.36, 2.6),
        b.pal.naveWindowGlass,
        wx + sx * 0.18,
        y0 + 10.2,
        wz,
        sideRot,
        0,
        false
      );
    }
  }

  // Pitched / hipped terracotta barrel-tile nave roof linking cleanly behind front gable
  const yEave = y0 + naveH + 0.56;
  const yRidge = yEave + 3.4;
  const naveRoofQuads: RoofQuad[] = [
    // East & West long slopes
    { a: [8.45, yEave, 3.0], b: [8.45, yEave, -7.4], c: [0, yRidge, -7.8], d: [0, yRidge, 6.2] },
    { a: [-8.45, yEave, -7.4], b: [-8.45, yEave, 3.0], c: [0, yRidge, 6.2], d: [0, yRidge, -7.8] },
  ];
  const naveRoofTris: RoofTri[] = [
    // Front octagonal shoulder slopes tucking cleanly between bell towers
    [[5.8, yEave, 6.4], [8.45, yEave, 3.0], [0, yRidge, 6.2]],
    [[-8.45, yEave, 3.0], [-5.8, yEave, 6.4], [0, yRidge, 6.2]],
    // Rear hipped facets tapering down toward chancel
    [[8.45, yEave, -7.4], [5.6, yEave, -11.0], [0, yRidge, -7.8]],
    [[5.6, yEave, -11.0], [-5.6, yEave, -11.0], [0, yRidge, -7.8]],
    [[-5.6, yEave, -11.0], [-8.45, yEave, -7.4], [0, yRidge, -7.8]],
  ];
  b.addMesh(buildSlopedRoofGeometry(naveRoofQuads, naveRoofTris), b.pal.roofClay);
  b.addBox(b.ridgeBoxes, 0, yRidge + 0.08, -0.8, 0.28, 0.2, 14.2);

  // Rear rectangular chancel (Capela-Mor: x = ±4.7, z = -19.2 .. -10.5)
  const chH = 11.4;
  b.addWorldUVBox(-4.7, 4.7, y0, y0 + chH, -19.2, -10.5, b.pal.redPlaster, 4.2, 3.4);
  for (const cx of [-4.7, 4.7]) {
    b.addBox(b.graniteTrimBoxes, cx, y0 + chH * 0.5, -19.2, 0.85, chH, 0.85);
  }
  b.addWorldUVBox(-5.05, 5.05, y0 + chH, y0 + chH + 0.45, -19.55, -10.4, b.pal.graniteTrim, 3.5, 1.8);
  addHipRoof(b, -5.05, 5.05, -19.55, -10.3, y0 + chH + 0.45, y0 + chH + 3.0, 3.6);

  // Rear chancel arched stained-glass window & gable cross
  b.addBox(b.graniteTrimBoxes, 0, y0 + 6.8, -19.28, 2.2, 3.6, 0.24);
  b.addMesh(
    new THREE.PlaneGeometry(1.56, 3.0),
    b.pal.sideWindowGlass,
    0,
    y0 + 6.8,
    -19.42,
    Math.PI,
    0,
    false
  );
  const rearCross = createCrossGroup(b.pal.graniteTrim, 1.5, 0.95, 0.16);
  rearCross.position.set(0, y0 + chH + 2.95, -15.8);
  b.root.add(rearCross);
}

function buildFlankingAnnexes(b: ChurchBuilder, plinthBotY: number): void {
  const y0 = ADRO_Y;

  // East crimson-red plaster parish wing (explicitly peeking beside right tower in front photo im1!)
  b.addWorldUVBox(5.2, 10.65, plinthBotY, y0 + 9.2, -13.0, 6.4, b.pal.redPlaster, 4.0, 3.2);
  b.addWorldUVBox(5.1, 10.82, y0 + 9.2, y0 + 9.58, -13.15, 6.55, b.pal.graniteTrim, 3.2, 1.5);
  addHipRoof(b, 5.1, 10.9, -13.25, 6.65, y0 + 9.58, y0 + 11.85, 2.8);

  // East facade windows visible from Rua de Cimo de Vila / side street
  for (const wz of [3.2, -1.0, -5.2, -9.4]) {
    b.addBox(b.graniteTrimBoxes, 10.7, y0 + 2.8, wz, 0.22, 2.2, 1.35);
    b.addBox(b.graniteTrimBoxes, 10.7, y0 + 6.6, wz, 0.22, 2.1, 1.35);
    b.addMesh(new THREE.PlaneGeometry(0.95, 1.7), b.pal.naveWindowGlass, 10.84, y0 + 2.8, wz, Math.PI / 2, 0, false);
    b.addMesh(new THREE.PlaneGeometry(0.95, 1.6), b.pal.naveWindowGlass, 10.84, y0 + 6.6, wz, Math.PI / 2, 0, false);
  }

  // West lower sacristy annex tucked behind west tower (confirmed by aerial photo im4!)
  b.addWorldUVBox(-10.1, -5.2, plinthBotY, y0 + 7.6, -12.6, 0.8, b.pal.redPlaster, 4.0, 3.0);
  b.addWorldUVBox(-10.25, -5.1, y0 + 7.6, y0 + 7.95, -12.75, 0.95, b.pal.graniteTrim, 3.2, 1.5);
  addHipRoof(b, -10.35, -5.0, -12.85, 1.05, y0 + 7.95, y0 + 9.9, 2.4);

  // Side yard low granite retaining wall on West edge matching aerial photo
  b.addWorldUVBox(-11.6, -10.2, plinthBotY, y0 + 1.6, 0.8, 14.3, b.pal.graniteTrim, 3.2, 2.0);
}

// ---------- PUBLIC API / EXPORTS

export function buildIgrejaSantoIldefonso(
  terrain: TerrainSystem,
  _m: CityMaterials
): THREE.Group {
  // Real facade faces Praça da Batalha (SSW ~ 190 deg -> local +Z rotated -0.17 rad)
  const g = placeAtTerrain(-8.60663, 41.14607, terrain, -0.17);
  g.name = 'igreja-santo-ildefonso';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, -11.4, 22.8),
    localTerrainDeltaY(g, terrain, 11.4, 22.8),
    localTerrainDeltaY(g, terrain, -10.8, -19.2),
    localTerrainDeltaY(g, terrain, 10.8, -19.2)
  );
  const plinthBotY = Math.min(-2.8, minLocalDeltaY - 1.2);

  const pal = createIgrejaSantoIldefonsoPalette();
  const b = new ChurchBuilder(g, pal);

  buildPlinthAndStaircase(b, plinthBotY);
  buildMainLowerFacade(b);
  buildCentralFrontispieceAndNiche(b);
  buildBellTowers(b);
  buildOctagonalNaveAndChancel(b);
  buildFlankingAnnexes(b, plinthBotY);

  b.finalize();
  return g;
}
