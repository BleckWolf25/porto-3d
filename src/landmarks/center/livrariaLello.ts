/**
 * @file livrariaLello.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 exterior replica of Livraria Lello (Rua das Carmelitas 144, Porto).
 *
 * @description
 * Builds the 1906 Francisco Xavier Esteves neo-Gothic & Art Nouveau landmark facing Rua das
 * Carmelitas / Praça de Lisboa (local +Z, rotY = 0.14). Fixes the closed front gable wall,
 * watertight zinc-curbed skylight lantern with triangular end caps and right-side-up UVs,
 * grounded pierced openwork Gothic tracery with rings centered cleanly between spokes,
 * angled pinnacle crockets, recessed 4-sided rear window frames, and complete Juliet balcony
 * side return rails.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { instancedBoxes, placeAtTerrain, StrutBatch, V } from '../helpers.ts';
import {
  createLivrariaLelloPalette,
  type LivrariaLelloPalette,
} from './livrariaLelloTextures.ts';

// ---------- CONSTANTS

const HALF_W = 4.6;
const Z_FRONT = 11.0;
const Z_SHOPFRONT = 10.42;
const Z_BACK = -10.85;
const Z_ROOF_FRONT = 5.6;
const Y_EAVE = 13.88;
const Y_ROOF_RIDGE = 16.35;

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

class LelloBuilder {
  public readonly root: THREE.Group;
  public readonly pal: LivrariaLelloPalette;
  public readonly stoneBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly shadowBoxes: BoxItem[] = [];
  public readonly ridgeBoxes: BoxItem[] = [];
  public readonly curbBoxes: BoxItem[] = [];
  public readonly woodBoxes: BoxItem[] = [];
  public readonly stoneStruts = new StrutBatch();
  public readonly ironStruts = new StrutBatch();

  constructor(root: THREE.Group, pal: LivrariaLelloPalette) {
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
    const batches: Array<[BoxItem[], THREE.Material, boolean]> = [
      [this.stoneBoxes, this.pal.facadeStone, true],
      [this.trimBoxes, this.pal.facadeTrim, true],
      [this.shadowBoxes, this.pal.facadeShadow, true],
      [this.ridgeBoxes, this.pal.roofRidge, true],
      [this.curbBoxes, this.pal.skylightCurb, true],
      [this.woodBoxes, this.pal.darkWood, true],
    ];
    for (const [items, mat, shadows] of batches) {
      if (items.length > 0) {
        this.root.add(instancedBoxes(mat, items, shadows));
      }
    }
    this.root.add(this.stoneStruts.build(this.pal.facadeTrim, 6));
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

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geom;
}

function createTudorArchSpandrelGeometry(
  width: number,
  height: number,
  archHalf: number,
  springY: number,
  crownY: number,
  depth: number
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-archHalf, 0);
  shape.lineTo(-archHalf, springY);
  shape.bezierCurveTo(
    -archHalf,
    springY + (crownY - springY) * 0.72,
    -archHalf * 0.35,
    crownY - 0.08,
    0,
    crownY
  );
  shape.bezierCurveTo(
    archHalf * 0.35,
    crownY - 0.08,
    archHalf,
    springY + (crownY - springY) * 0.72,
    archHalf,
    springY
  );
  shape.lineTo(archHalf, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function createGableCapGeometry(
  halfW: number,
  yBase: number,
  yPeak: number,
  depth: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, yBase);
  shape.lineTo(halfW, yBase);
  shape.lineTo(0, yPeak);
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

function addCrocketedPinnacle(
  b: LelloBuilder,
  x: number,
  yBase: number,
  z: number,
  totalHeight: number,
  baseWidth: number
): void {
  const pedH = totalHeight * 0.24;
  const shaftH = totalHeight * 0.32;
  const spireH = totalHeight * 0.44;

  b.addBox(b.trimBoxes, x, yBase + pedH * 0.5, z, baseWidth, pedH, baseWidth);
  b.addBox(b.trimBoxes, x, yBase + pedH, z, baseWidth * 1.18, 0.16, baseWidth * 1.18);

  const yShaft = yBase + pedH;
  b.addBox(b.stoneBoxes, x, yShaft + shaftH * 0.5, z, baseWidth * 0.72, shaftH, baseWidth * 0.72);
  b.addBox(b.trimBoxes, x, yShaft + shaftH, z, baseWidth * 0.88, 0.12, baseWidth * 0.88);

  const ySpire = yShaft + shaftH;
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(baseWidth * 0.34, spireH, 6),
    b.pal.facadeTrim
  );
  spire.position.set(x, ySpire + spireH * 0.5, z);
  spire.castShadow = true;
  b.root.add(spire);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(baseWidth * 0.12, 8, 6), b.pal.facadeTrim);
  finial.position.set(x, ySpire + spireH + baseWidth * 0.08, z);
  finial.castShadow = true;
  b.root.add(finial);

  // Subtle angled Gothic crocket buds hugging the spire ribs (no protruding ladder bars)
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const cy = ySpire + t * spireH * 0.84;
    const spread = baseWidth * (0.31 * (1 - t * 0.78) + 0.03);
    for (const sx of [-1, 1]) {
      b.addBox(b.trimBoxes, x + sx * spread, cy, z, 0.065, 0.075, 0.065, 0, sx * -0.55);
    }
  }
}

// ---------- SECTION BUILDERS

function buildShellAndSideWalls(b: LelloBuilder, plinthBotY: number): void {
  // Main structural block running flush from Z_BACK to Z_SHOPFRONT
  b.addWorldUVBox(
    -HALF_W,
    HALF_W,
    plinthBotY,
    Y_EAVE - 0.15,
    Z_BACK,
    Z_SHOPFRONT,
    b.pal.plasterSide,
    4.8,
    3.6
  );

  // Ground threshold & stone apron sealing into sloping Rua das Carmelitas
  b.addWorldUVBox(
    -HALF_W - 0.04,
    HALF_W + 0.04,
    plinthBotY,
    0.04,
    Z_SHOPFRONT - 0.2,
    Z_FRONT + 0.1,
    b.pal.facadeShadow,
    3.5,
    2.0,
    false
  );

  // Continuous unbroken side party-wall parapets & coping running full depth (no step gap!)
  for (const sx of [-1, 1]) {
    const wx = sx * (HALF_W - 0.16);
    b.addBox(b.stoneBoxes, wx, Y_EAVE - 0.02, 0.5 * (Z_BACK + Z_FRONT), 0.34, 0.52, Z_FRONT - Z_BACK);
    b.addBox(b.trimBoxes, wx, Y_EAVE + 0.28, 0.5 * (Z_BACK + Z_FRONT), 0.42, 0.16, Z_FRONT - Z_BACK + 0.08);
  }
}

function buildGroundPortal(b: LelloBuilder): void {
  b.addMesh(
    new THREE.PlaneGeometry(1.74, 2.95),
    b.pal.shopWindowLeft,
    -2.25,
    2.58,
    Z_SHOPFRONT + 0.04,
    0,
    0,
    false
  );
  b.addMesh(
    new THREE.PlaneGeometry(1.74, 2.95),
    b.pal.shopWindowRight,
    2.25,
    2.58,
    Z_SHOPFRONT + 0.04,
    0,
    0,
    false
  );
  b.addMesh(
    new THREE.PlaneGeometry(1.86, 3.65),
    b.pal.portalDoor,
    0,
    1.85,
    Z_SHOPFRONT + 0.03,
    0,
    0,
    false
  );

  for (const sx of [-1, 1]) {
    b.addBox(b.trimBoxes, sx * 2.25, 0.56, Z_SHOPFRONT + 0.16, 1.98, 1.12, 0.3);
    b.addBox(b.woodBoxes, sx * 2.25, 1.14, Z_SHOPFRONT + 0.14, 1.88, 0.1, 0.28);
  }
  for (const mx of [-3.22, -1.04, 1.04, 3.22]) {
    b.addBox(b.trimBoxes, mx, 2.25, Z_SHOPFRONT + 0.22, 0.28, 4.5, 0.38);
  }
  b.addBox(b.woodBoxes, 0, 4.18, Z_SHOPFRONT + 0.18, 6.85, 0.2, 0.32);

  b.addMesh(
    new THREE.PlaneGeometry(6.72, 1.85),
    b.pal.chardronTransom,
    0,
    5.15,
    Z_SHOPFRONT + 0.05,
    0,
    0,
    false
  );

  b.addMesh(
    createTudorArchSpandrelGeometry(HALF_W * 2, 7.05, 3.38, 4.35, 6.08, 0.58),
    b.pal.facadeStone,
    0,
    0,
    Z_FRONT - 0.26,
    0
  );

  for (const sx of [-1, 1]) {
    b.addBox(b.trimBoxes, sx * 4.24, 3.45, Z_FRONT + 0.08, 0.72, 6.9, 0.26);
    b.addBox(b.trimBoxes, sx * 4.24, 0.55, Z_FRONT + 0.14, 0.84, 1.1, 0.32);
    b.addBox(b.shadowBoxes, sx * 3.55, 3.4, Z_FRONT + 0.08, 0.22, 6.8, 0.2);
  }

  const archPts = 14;
  for (let i = 0; i < archPts; i++) {
    const t0 = i / archPts;
    const t1 = (i + 1) / archPts;
    const xAt = (t: number): number => -3.55 + t * 7.1;
    const yAt = (t: number): number => 4.88 + 1.56 * Math.sin(t * Math.PI);
    b.stoneStruts.addCoords(xAt(t0), yAt(t0), Z_FRONT + 0.12, xAt(t1), yAt(t1), Z_FRONT + 0.12, 0.09);
    if (i > 0 && i < archPts) {
      b.addBox(b.trimBoxes, xAt(t0), yAt(t0) - 0.14, Z_FRONT + 0.14, 0.1, 0.1, 0.12);
    }
  }
  b.addBox(b.trimBoxes, 0, 6.68, Z_FRONT + 0.14, 0.24, 0.44, 0.18);
  b.addBox(b.trimBoxes, 0, 6.98, Z_FRONT + 0.16, HALF_W * 2 + 0.12, 0.24, 0.4);
}

function buildFriezeAndUpperFloor(b: LelloBuilder): void {
  b.addWorldUVBox(
    -HALF_W,
    HALF_W,
    7.0,
    Y_EAVE,
    Z_SHOPFRONT,
    Z_FRONT - 0.1,
    b.pal.facadeStone,
    3.5,
    3.0
  );

  b.addMesh(
    new THREE.PlaneGeometry(8.56, 1.32),
    b.pal.lelloFrieze,
    0,
    7.74,
    Z_FRONT + 0.04,
    0,
    0,
    false
  );
  b.addBox(b.trimBoxes, 0, 8.48, Z_FRONT + 0.16, HALF_W * 2 + 0.1, 0.26, 0.36);

  const winYBot = 8.66;
  const winLowH = 1.46;
  const winUpH = 2.24;
  b.addMesh(
    new THREE.PlaneGeometry(4.8, winLowH),
    b.pal.tripleWindowLower,
    0,
    winYBot + winLowH * 0.5,
    Z_FRONT - 0.02,
    0,
    0,
    false
  );
  b.addMesh(
    new THREE.PlaneGeometry(4.8, winUpH),
    b.pal.tripleWindowUpper,
    0,
    winYBot + winLowH + winUpH * 0.5,
    Z_FRONT - 0.02,
    0,
    0,
    false
  );

  for (const mx of [-2.44, -0.82, 0.82, 2.44]) {
    const mw = Math.abs(mx) > 2 ? 0.24 : 0.18;
    b.addBox(b.trimBoxes, mx, winYBot + (winLowH + winUpH) * 0.5, Z_FRONT + 0.08, mw, winLowH + winUpH + 0.1, 0.3);
  }
  b.addBox(b.trimBoxes, 0, winYBot + winLowH, Z_FRONT + 0.08, 5.05, 0.14, 0.28);
  b.addBox(b.trimBoxes, 0, winYBot + winLowH + winUpH + 0.06, Z_FRONT + 0.14, 5.2, 0.22, 0.36);

  b.addMesh(
    new THREE.PlaneGeometry(1.36, 3.82),
    b.pal.panelArte,
    -3.2,
    10.52,
    Z_FRONT + 0.03,
    0,
    0,
    false
  );
  b.addMesh(
    new THREE.PlaneGeometry(1.36, 3.82),
    b.pal.panelCiencia,
    3.2,
    10.52,
    Z_FRONT + 0.03,
    0,
    0,
    false
  );

  for (const sx of [-1, 1]) {
    b.addBox(b.trimBoxes, sx * 4.24, 10.52, Z_FRONT + 0.1, 0.68, 6.8, 0.26);
    b.addBox(b.shadowBoxes, sx * 3.9, 10.52, Z_FRONT + 0.06, 0.12, 6.8, 0.14);
  }
  b.ironStruts.addCoords(4.5, 0.0, Z_FRONT + 0.1, 4.5, 13.7, Z_FRONT + 0.1, 0.055);

  b.addMesh(
    new THREE.PlaneGeometry(8.92, 1.38),
    b.pal.floralFrieze,
    0,
    13.18,
    Z_FRONT + 0.04,
    0,
    0,
    false
  );
  b.addBox(b.trimBoxes, 0, Y_EAVE + 0.08, Z_FRONT + 0.18, HALF_W * 2 + 0.18, 0.26, 0.48);
}

function buildOpenworkGothicCrown(b: LelloBuilder): void {
  const zCrown = Z_FRONT - 0.12;
  const yLedge = Y_EAVE + 0.2;

  // Row of 9 sculpted rosette medallion bosses on the base parapet ledge
  b.addBox(b.stoneBoxes, 0, yLedge + 0.3, zCrown, 6.18, 0.56, 0.36);
  for (let i = 0; i < 9; i++) {
    const mx = -2.56 + (5.12 * i) / 8;
    const boss = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.055, 6, 12),
      b.pal.facadeTrim
    );
    boss.position.set(mx, yLedge + 0.3, zCrown + 0.2);
    boss.castShadow = true;
    b.root.add(boss);
  }

  for (const sx of [-1, 1]) {
    addCrocketedPinnacle(b, sx * 4.22, yLedge, zCrown, 2.88, 0.72);
  }

  // Pierced 3D openwork Gothic tracery: EVERY spoke anchored solidly & rings centered BETWEEN spokes
  const yBot = yLedge + 0.58;
  const yTop = 17.55;
  const halfSpan = 2.92;
  const yArchSpring = yBot + 0.04;
  const yArchCrown = 16.96;

  for (const sx of [-1, 1]) {
    b.addBox(b.trimBoxes, sx * halfSpan, 0.5 * (yBot + yTop), zCrown, 0.34, yTop - yBot, 0.36);
  }
  b.addBox(b.trimBoxes, 0, yTop - 0.1, zCrown, halfSpan * 2 + 0.36, 0.28, 0.42);
  b.addBox(b.trimBoxes, 0, yBot + 0.05, zCrown, halfSpan * 2 + 0.2, 0.16, 0.34);
  b.addBox(b.trimBoxes, 0, yArchCrown, zCrown, halfSpan * 2, 0.16, 0.28);

  const outerRX = 2.75;
  const outerRY = 2.22;
  const innerRX = 1.88;
  const innerRY = 1.48;
  const hubRX = 1.05;
  const hubRY = 0.8;

  // Draw three continuous concentric arch ribs grounded straight on yBot
  const archSegs = 24;
  for (let i = 0; i < archSegs; i++) {
    const a0 = (i / archSegs) * Math.PI;
    const a1 = ((i + 1) / archSegs) * Math.PI;
    b.stoneStruts.addCoords(
      Math.cos(a0) * outerRX,
      yArchSpring + Math.sin(a0) * outerRY,
      zCrown,
      Math.cos(a1) * outerRX,
      yArchSpring + Math.sin(a1) * outerRY,
      zCrown,
      0.088
    );
    b.stoneStruts.addCoords(
      Math.cos(a0) * innerRX,
      yArchSpring + Math.sin(a0) * innerRY,
      zCrown,
      Math.cos(a1) * innerRX,
      yArchSpring + Math.sin(a1) * innerRY,
      zCrown,
      0.064
    );
    b.stoneStruts.addCoords(
      Math.cos(a0) * hubRX,
      yArchSpring + Math.sin(a0) * hubRY,
      zCrown,
      Math.cos(a1) * hubRX,
      yArchSpring + Math.sin(a1) * hubRY,
      zCrown,
      0.052
    );
  }

  // 8 equal radial sectors: 7 spokes connecting hub -> outer arch, 8 pierced rings centered BETWEEN spokes
  const sectors = 8;
  for (let i = 1; i < sectors; i++) {
    const a = (i / sectors) * Math.PI;
    b.stoneStruts.addCoords(
      Math.cos(a) * hubRX,
      yArchSpring + Math.sin(a) * hubRY,
      zCrown,
      Math.cos(a) * outerRX,
      yArchSpring + Math.sin(a) * outerRY,
      zCrown,
      0.048
    );
    // Continue straight vertical mullion inside inner hub straight down to base ledge yBot
    const hx = Math.cos(a) * hubRX;
    const hy = yArchSpring + Math.sin(a) * hubRY;
    b.stoneStruts.addCoords(hx, yBot + 0.04, zCrown, hx, hy, zCrown, 0.04);
  }

  for (let i = 0; i < sectors; i++) {
    const aMid = ((i + 0.5) / sectors) * Math.PI;
    const rx = 0.5 * (innerRX + outerRX);
    const ry = 0.5 * (innerRY + outerRY);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.042, 6, 12),
      b.pal.facadeTrim
    );
    ring.position.set(Math.cos(aMid) * rx, yArchSpring + Math.sin(aMid) * ry, zCrown);
    ring.castShadow = true;
    b.root.add(ring);
  }

  // Grounded vertical spandrel mullions bridging outer arch up to cornice bar & top crenellation
  for (let i = -6; i <= 6; i++) {
    const lx = (i / 6) * (halfSpan - 0.16);
    const ratio = Math.abs(lx) / outerRX;
    const yStart =
      ratio < 1.0 ? yArchSpring + outerRY * Math.sqrt(Math.max(0, 1 - ratio * ratio)) : yBot + 0.04;
    if (yArchCrown - yStart > 0.08) {
      b.stoneStruts.addCoords(lx, yStart, zCrown, lx, yArchCrown, zCrown, 0.042);
    }
    b.stoneStruts.addCoords(lx, yArchCrown, zCrown, lx, yTop - 0.1, zCrown, 0.042);
  }

  // Center vertical spine anchored solidly from base ledge to top beam
  b.stoneStruts.addCoords(0, yBot + 0.04, zCrown, 0, yTop, zCrown, 0.072);

  addCrocketedPinnacle(b, -halfSpan, yTop, zCrown, 1.98, 0.54);
  addCrocketedPinnacle(b, 0, yTop, zCrown, 2.15, 0.6);
  addCrocketedPinnacle(b, halfSpan, yTop, zCrown, 1.98, 0.54);

  b.ironStruts.addCoords(0, yTop + 0.5, zCrown - 0.24, 0, 20.55, zCrown - 0.24, 0.025);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), b.pal.flagRed);
  flag.position.set(0.32, 20.32, zCrown - 0.24);
  flag.rotation.y = 0.25;
  b.root.add(flag);
}

function buildRoofSkylightAndRear(b: LelloBuilder): void {
  // Recessed standing-seam zinc front terrace sitting flush behind the tracery parapet
  b.addWorldUVBox(
    -HALF_W + 0.08,
    HALF_W - 0.08,
    Y_EAVE - 0.35,
    Y_EAVE - 0.06,
    Z_ROOF_FRONT - 0.1,
    Z_SHOPFRONT + 0.12,
    b.pal.roofTerrace,
    3.0,
    3.0
  );

  // Double-pitched gabled terracotta barrel-tile roof (z = Z_BACK .. Z_ROOF_FRONT)
  const roofQuads: RoofQuad[] = [
    {
      a: [-HALF_W - 0.06, Y_EAVE - 0.08, Z_BACK],
      b: [-HALF_W - 0.06, Y_EAVE - 0.08, Z_ROOF_FRONT],
      c: [0, Y_ROOF_RIDGE, Z_ROOF_FRONT],
      d: [0, Y_ROOF_RIDGE, Z_BACK],
    },
    {
      a: [HALF_W + 0.06, Y_EAVE - 0.08, Z_ROOF_FRONT],
      b: [HALF_W + 0.06, Y_EAVE - 0.08, Z_BACK],
      c: [0, Y_ROOF_RIDGE, Z_BACK],
      d: [0, Y_ROOF_RIDGE, Z_ROOF_FRONT],
    },
  ];
  b.addMesh(buildSlopedRoofGeometry(roofQuads), b.pal.roofClay);

  // Close BOTH front (z = Z_ROOF_FRONT) and rear (z = Z_BACK) roof gables watertight!
  b.addMesh(
    createGableCapGeometry(HALF_W, Y_EAVE - 0.22, Y_ROOF_RIDGE - 0.02, 0.36),
    b.pal.plasterSide,
    0,
    0,
    Z_ROOF_FRONT - 0.18,
    0
  );
  b.addMesh(
    createGableCapGeometry(HALF_W, Y_EAVE - 0.22, Y_ROOF_RIDGE - 0.02, 0.38),
    b.pal.plasterRear,
    0,
    0,
    Z_BACK + 0.19,
    0
  );

  // Iconic 8.0 m × 3.5 m raised stained-glass skylight lantern ("Decus in Labore")
  const skyHalfW = 1.78;
  const skyZ0 = -5.5;
  const skyZ1 = 2.5;
  const skyMidZ = 0.5 * (skyZ0 + skyZ1);
  const skyCurbBot = 15.18;
  const skyCurbTop = 16.4;
  const skyRidgeY = 17.05;

  // Split terracotta ridge tiles around the skylight footprint so nothing pokes inside
  b.addBox(b.ridgeBoxes, 0, Y_ROOF_RIDGE + 0.06, 0.5 * (Z_BACK + skyZ0), 0.24, 0.16, skyZ0 - Z_BACK);
  b.addBox(
    b.ridgeBoxes,
    0,
    Y_ROOF_RIDGE + 0.06,
    0.5 * (skyZ1 + Z_ROOF_FRONT),
    0.24,
    0.16,
    Z_ROOF_FRONT - skyZ1
  );

  // Watertight weathered-zinc perimeter curb box seated into terracotta tiles (top kept below glass)
  const curbH = skyCurbTop - 0.04 - skyCurbBot;
  b.addBox(
    b.curbBoxes,
    0,
    skyCurbBot + curbH * 0.5,
    skyMidZ,
    skyHalfW * 2,
    curbH,
    skyZ1 - skyZ0
  );
  for (const sx of [-1, 1]) {
    b.addBox(b.curbBoxes, sx * (skyHalfW + 0.04), skyCurbTop - 0.04, skyMidZ, 0.14, 0.14, skyZ1 - skyZ0 + 0.14);
  }

  // Solid zinc triangular gable end caps sealing north & south ends of the skylight glass
  b.addMesh(
    createGableCapGeometry(skyHalfW, skyCurbTop - 0.04, skyRidgeY, 0.14),
    b.pal.skylightCurb,
    0,
    0,
    skyZ1 - 0.07,
    0
  );
  b.addMesh(
    createGableCapGeometry(skyHalfW, skyCurbTop - 0.04, skyRidgeY, 0.14),
    b.pal.skylightCurb,
    0,
    0,
    skyZ0 + 0.07,
    0
  );

  // Outward-facing pitched stained-glass skylight slopes with verified right-side-up UVs
  const skyPositions = new Float32Array([
    // West slope (normal points -X, +Y)
    -skyHalfW, skyCurbTop, skyZ0,
    -skyHalfW, skyCurbTop, skyZ1,
    0, skyRidgeY, skyZ1,
    -skyHalfW, skyCurbTop, skyZ0,
    0, skyRidgeY, skyZ1,
    0, skyRidgeY, skyZ0,
    // East slope (normal points +X, +Y)
    0, skyRidgeY, skyZ0,
    0, skyRidgeY, skyZ1,
    skyHalfW, skyCurbTop, skyZ1,
    0, skyRidgeY, skyZ0,
    skyHalfW, skyCurbTop, skyZ1,
    skyHalfW, skyCurbTop, skyZ0,
  ]);
  const skyUvs = new Float32Array([
    // Viewed from south looking north: left=-X (u=0), right=+X (u=1), up=-Z (v=1), down=+Z (v=0)
    0.0, 1.0, 0.0, 0.0, 0.5, 0.0,
    0.0, 1.0, 0.5, 0.0, 0.5, 1.0,
    0.5, 1.0, 0.5, 0.0, 1.0, 0.0,
    0.5, 1.0, 1.0, 0.0, 1.0, 1.0,
  ]);
  const skyGeom = new THREE.BufferGeometry();
  skyGeom.setAttribute('position', new THREE.BufferAttribute(skyPositions, 3));
  skyGeom.setAttribute('uv', new THREE.BufferAttribute(skyUvs, 2));
  skyGeom.computeVertexNormals();
  b.addMesh(skyGeom, b.pal.skylightGlass, 0, 0, 0, 0, 0, false);

  b.ironStruts.addCoords(0, skyRidgeY + 0.03, skyZ0, 0, skyRidgeY + 0.03, skyZ1, 0.05);
  for (let z = skyZ0; z <= skyZ1; z += 1.6) {
    b.ironStruts.addCoords(-skyHalfW, skyCurbTop + 0.02, z, 0, skyRidgeY + 0.02, z, 0.03);
    b.ironStruts.addCoords(skyHalfW, skyCurbTop + 0.02, z, 0, skyRidgeY + 0.02, z, 0.03);
  }

  // Rear / north plastered wall cornice & 4-sided recessed window surrounds (zero sticker overlap!)
  b.addBox(b.trimBoxes, 0, Y_EAVE - 0.16, Z_BACK - 0.12, HALF_W * 2 + 0.16, 0.3, 0.3);
  for (const wx of [-2.4, 0, 2.4]) {
    for (const wy of [4.2, 9.6]) {
      const ww = 1.06;
      const wh = 2.1;
      const ft = 0.16;
      // Dark recessed glass flush against wall + thin wooden cross mullions
      b.addMesh(
        new THREE.PlaneGeometry(ww, wh),
        b.pal.rearWindowGlass,
        wx,
        wy,
        Z_BACK - 0.04,
        Math.PI,
        0,
        false
      );
      b.ironStruts.addCoords(wx, wy - wh * 0.5, Z_BACK - 0.06, wx, wy + wh * 0.5, Z_BACK - 0.06, 0.025);
      b.ironStruts.addCoords(wx - ww * 0.5, wy, Z_BACK - 0.06, wx + ww * 0.5, wy, Z_BACK - 0.06, 0.025);
      // 4-sided hollow granite frame proudly surrounding the recessed glass
      b.addBox(b.trimBoxes, wx, wy - (wh * 0.5 + ft * 0.5), Z_BACK - 0.11, ww + ft * 2 + 0.08, ft, 0.22);
      b.addBox(b.trimBoxes, wx, wy + (wh * 0.5 + ft * 0.5), Z_BACK - 0.11, ww + ft * 2 + 0.08, ft, 0.22);
      b.addBox(b.trimBoxes, wx - (ww * 0.5 + ft * 0.5), wy, Z_BACK - 0.09, ft, wh, 0.18);
      b.addBox(b.trimBoxes, wx + (ww * 0.5 + ft * 0.5), wy, Z_BACK - 0.09, ft, wh, 0.18);
    }
  }

  // Upper rear Juliet iron balcony with complete left & right return rails anchored into the wall
  const balY = 8.42;
  const balZOut = Z_BACK - 0.68;
  b.addBox(b.trimBoxes, 0, balY, Z_BACK - 0.36, 2.1, 0.16, 0.72);
  b.ironStruts.addCoords(-1.02, balY + 0.96, balZOut, 1.02, balY + 0.96, balZOut, 0.03);
  b.ironStruts.addCoords(-1.02, balY + 0.96, Z_BACK - 0.02, -1.02, balY + 0.96, balZOut, 0.03);
  b.ironStruts.addCoords(1.02, balY + 0.96, Z_BACK - 0.02, 1.02, balY + 0.96, balZOut, 0.03);
  b.ironStruts.addCoords(-1.02, balY + 0.14, Z_BACK - 0.02, -1.02, balY + 0.14, balZOut, 0.025);
  b.ironStruts.addCoords(1.02, balY + 0.14, Z_BACK - 0.02, 1.02, balY + 0.14, balZOut, 0.025);
  for (let i = -4; i <= 4; i++) {
    b.ironStruts.addCoords(i * 0.25, balY + 0.08, balZOut, i * 0.25, balY + 0.96, balZOut, 0.02);
  }
}

// ---------- PUBLIC API / EXPORTS

export function buildLivrariaLello(
  terrain: TerrainSystem,
  _m: CityMaterials
): THREE.Group {
  const g = placeAtTerrain(-8.61472, 41.14681, terrain, 0.14);
  g.name = 'livraria-lello';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, -HALF_W, Z_FRONT),
    localTerrainDeltaY(g, terrain, HALF_W, Z_FRONT),
    localTerrainDeltaY(g, terrain, -HALF_W, Z_BACK),
    localTerrainDeltaY(g, terrain, HALF_W, Z_BACK)
  );
  const plinthBotY = Math.min(-2.2, minLocalDeltaY - 1.2);

  const pal = createLivrariaLelloPalette();
  const b = new LelloBuilder(g, pal);

  buildShellAndSideWalls(b, plinthBotY);
  buildGroundPortal(b);
  buildFriezeAndUpperFloor(b);
  buildOpenworkGothicCrown(b);
  buildRoofSkylightAndRear(b);

  b.finalize();
  return g;
}
