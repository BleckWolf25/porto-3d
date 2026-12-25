/**
 * @file portWineLodges.ts
 *
 * @version 2.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 replicas of the Port wine lodges of Vila Nova de Gaia.
 *
 * @description
 * Replaces the crude box lodges with terrain-anchored, multi-wing replicas of the thirteen
 * main Gaia cellars along the Douro riverfront: Burmester, Cálem, Kopke, Espaço Porto Cruz,
 * Sandeman, Ferreira, Ramos Pinto, Graham's, Taylor's, Fonseca, Offley, Croft and Cockburn's.
 * Each lodge is composed of plaster/granite wings on deep granite foundation plinths, with
 * tiled hipped or gabled roofs, framed sash windows with shutters and balconies, arched loading
 * doors and portals, granite string courses and cornices, arcaded loggias, custom roof and
 * facade signboards, paved forecourts, boundary walls, iron gates, lamps, garden trees, oak
 * barrels and wooden port vats. Interiors are not modeled (openings are dark recesses).
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { placeAtTerrain, StrutBatch } from '../helpers.ts';
import { createPortWineLodgesPalette, type PortWineLodgesPalette } from './portWineLodgesTextures.ts';

// ---------- TYPES
type Face = 'front' | 'back' | 'left' | 'right';
type RoofKind = 'gableX' | 'gableZ' | 'hip' | 'flat';

interface WingCfg {
  x?: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  wall: THREE.Material;
  roof: RoofKind;
  roofMat?: THREE.Material;
  rise?: number;
  baseY?: number;
  plinthDepth?: number;
  cornice?: boolean;
  bandY?: number;
}

interface Wing {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  baseY: number;
}

interface BoxOpts {
  ry?: number;
  tileU?: number;
  tileV?: number;
  castShadow?: boolean;
}

interface WinOpts {
  shutters?: THREE.Material;
  balcony?: boolean;
  lit?: boolean;
}

// ---------- CONSTANTS
const FACE_RY: Record<Face, number> = {
  front: 0,
  back: Math.PI,
  left: Math.PI / 2,
  right: -Math.PI / 2,
};

// ---------- GEOMETRY HELPERS

function applyWorldBoxUVs(geom: THREE.BufferGeometry, tileU: number, tileV: number): void {
  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const norm = geom.getAttribute('normal') as THREE.BufferAttribute;
  const uv = geom.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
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

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  opts: BoxOpts = {}
): THREE.Mesh {
  const geom = new THREE.BoxGeometry(w, h, d);
  applyWorldBoxUVs(geom, opts.tileU ?? 5.5, opts.tileV ?? 4.0);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = opts.ry ?? 0;
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createArchSpandrelGeometry(
  w: number,
  hTotal: number,
  archR: number,
  springY: number,
  depth: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5, 0);
  shape.lineTo(-archR, 0);
  shape.lineTo(-archR, springY);
  shape.absarc(0, springY, archR, Math.PI, 0, true);
  shape.lineTo(archR, 0);
  shape.lineTo(w * 0.5, 0);
  shape.lineTo(w * 0.5, hTotal);
  shape.lineTo(-w * 0.5, hTotal);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geom.translate(0, 0, -depth * 0.5);
  geom.computeVertexNormals();
  applyWorldBoxUVs(geom, 5.5, 4.0);
  return geom;
}

type P3 = [number, number, number];

function addRoof(
  parent: THREE.Group,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yEave: number,
  rise: number,
  kind: 'gableX' | 'gableZ' | 'hip',
  mat: THREE.Material,
  ridgeMat: THREE.Material,
  gableMat: THREE.Material
): void {
  const ov = 0.45;
  const a0 = x0 - ov;
  const a1 = x1 + ov;
  const b0 = z0 - ov;
  const b1 = z1 + ov;
  const w = a1 - a0;
  const d = b1 - b0;
  const mx = 0.5 * (a0 + a1);
  const mz = 0.5 * (b0 + b1);
  const yR = yEave + rise;
  const hip = kind === 'hip';
  const ridgeX = kind === 'gableX' || (hip && w >= d);
  const inset = hip ? (ridgeX ? Math.min(w * 0.42, d * 0.55) : Math.min(d * 0.42, w * 0.55)) : 0;
  const rA: P3 = ridgeX ? [a0 + inset, yR, mz] : [mx, yR, b0 + inset];
  const rB: P3 = ridgeX ? [a1 - inset, yR, mz] : [mx, yR, b1 - inset];

  const pos: number[] = [];
  const uv: number[] = [];
  const pushTri = (p0: P3, p1: P3, p2: P3, nx: number, ny: number, nz: number): void => {
    const e1x = p1[0] - p0[0];
    const e1y = p1[1] - p0[1];
    const e1z = p1[2] - p0[2];
    const e2x = p2[0] - p0[0];
    const e2y = p2[1] - p0[1];
    const e2z = p2[2] - p0[2];
    const cx = e1y * e2z - e1z * e2y;
    const cy = e1z * e2x - e1x * e2z;
    const cz = e1x * e2y - e1y * e2x;
    const order = cx * nx + cy * ny + cz * nz >= 0 ? [p0, p1, p2] : [p0, p2, p1];
    for (const v of order) {
      pos.push(v[0], v[1], v[2]);
      uv.push(v[0] * 0.32, v[2] * 0.32 + (v[1] - yEave) * 0.16);
    }
  };
  const pushQuad = (p0: P3, p1: P3, p2: P3, p3: P3, nx: number, ny: number, nz: number): void => {
    pushTri(p0, p1, p2, nx, ny, nz);
    pushTri(p0, p2, p3, nx, ny, nz);
  };

  const cNW: P3 = [a0, yEave, b0];
  const cNE: P3 = [a1, yEave, b0];
  const cSE: P3 = [a1, yEave, b1];
  const cSW: P3 = [a0, yEave, b1];

  if (ridgeX) {
    pushQuad(cNW, cNE, rB, rA, 0, 1, 0);
    pushQuad(cSE, cSW, rA, rB, 0, 1, 0);
    if (hip) {
      pushTri(cSW, cNW, rA, 0, 1, 0);
      pushTri(cNE, cSE, rB, 0, 1, 0);
    }
  } else {
    pushQuad(cNE, cSE, rB, rA, 0, 1, 0);
    pushQuad(cSW, cNW, rA, rB, 0, 1, 0);
    if (hip) {
      pushTri(cNW, cNE, rA, 0, 1, 0);
      pushTri(cSE, cSW, rB, 0, 1, 0);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geom.computeVertexNormals();
  const roof = new THREE.Mesh(geom, mat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  parent.add(roof);

  const ridge = new StrutBatch();
  ridge.addCoords(rA[0], rA[1], rA[2], rB[0], rB[1], rB[2], 0.18);
  parent.add(ridge.build(ridgeMat, 6));

  if (!hip) {
    // Triangular gable end walls flush with the wall faces
    const gPos: number[] = [];
    const gUv: number[] = [];
    const gTri = (p0: P3, p1: P3, p2: P3, nx: number, ny: number, nz: number): void => {
      const e1x = p1[0] - p0[0];
      const e1y = p1[1] - p0[1];
      const e1z = p1[2] - p0[2];
      const e2x = p2[0] - p0[0];
      const e2y = p2[1] - p0[1];
      const e2z = p2[2] - p0[2];
      const cx = e1y * e2z - e1z * e2y;
      const cy = e1z * e2x - e1x * e2z;
      const cz = e1x * e2y - e1y * e2x;
      const order = cx * nx + cy * ny + cz * nz >= 0 ? [p0, p1, p2] : [p0, p2, p1];
      for (const v of order) {
        gPos.push(v[0], v[1], v[2]);
        gUv.push(v[0] / 5.5 + v[2] / 5.5, v[1] / 4.0);
      }
    };
    if (ridgeX) {
      gTri([x0, yEave, z0], [x0, yEave, z1], [x0, yR, (z0 + z1) / 2], -1, 0, 0);
      gTri([x1, yEave, z0], [x1, yEave, z1], [x1, yR, (z0 + z1) / 2], 1, 0, 0);
    } else {
      gTri([x0, yEave, z0], [x1, yEave, z0], [(x0 + x1) / 2, yR, z0], 0, 0, -1);
      gTri([x0, yEave, z1], [x1, yEave, z1], [(x0 + x1) / 2, yR, z1], 0, 0, 1);
    }
    const gGeom = new THREE.BufferGeometry();
    gGeom.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
    gGeom.setAttribute('uv', new THREE.Float32BufferAttribute(gUv, 2));
    gGeom.computeVertexNormals();
    const gable = new THREE.Mesh(gGeom, gableMat);
    gable.castShadow = true;
    gable.receiveShadow = true;
    parent.add(gable);
  }
}

function buildWing(parent: THREE.Group, p: PortWineLodgesPalette, cfg: WingCfg): Wing {
  const x = cfg.x ?? 0;
  const z = cfg.z ?? 0;
  const baseY = cfg.baseY ?? 0.5;
  const plinthDepth = cfg.plinthDepth ?? 8;
  const { w, d, h } = cfg;

  // Deep granite foundation plinth hidden into the terrain slope
  addBox(
    parent,
    w + 0.7,
    plinthDepth + baseY,
    d + 0.7,
    x,
    (baseY - plinthDepth) / 2,
    z,
    p.graniteDark
  );
  // Wall body
  addBox(parent, w, h - baseY, d, x, (h + baseY) / 2, z, cfg.wall, { tileU: 6, tileV: 4 });
  if (cfg.bandY !== undefined) {
    addBox(parent, w + 0.28, 0.24, d + 0.28, x, cfg.bandY, z, p.graniteTrim, { tileU: 4, tileV: 4 });
  }
  if (cfg.cornice !== false) {
    addBox(parent, w + 0.6, 0.38, d + 0.6, x, h - 0.16, z, p.graniteTrim, { tileU: 4, tileV: 4 });
  }

  if (cfg.roof === 'flat') {
    addBox(parent, w - 0.3, 0.3, d - 0.3, x, h + 0.16, z, p.greyRoof, { tileU: 3, tileV: 3 });
    const pw = 0.44;
    const ph = 0.8;
    addBox(parent, w, ph, pw, x, h + 0.3 + ph / 2, z - d / 2 + pw / 2, p.graniteTrim, { tileU: 4, tileV: 4 });
    addBox(parent, w, ph, pw, x, h + 0.3 + ph / 2, z + d / 2 - pw / 2, p.graniteTrim, { tileU: 4, tileV: 4 });
    addBox(parent, pw, ph, d, x - w / 2 + pw / 2, h + 0.3 + ph / 2, z, p.graniteTrim, { tileU: 4, tileV: 4 });
    addBox(parent, pw, ph, d, x + w / 2 - pw / 2, h + 0.3 + ph / 2, z, p.graniteTrim, { tileU: 4, tileV: 4 });
  } else {
    const rise = cfg.rise ?? (cfg.roof === 'gableX' ? d * 0.3 : cfg.roof === 'gableZ' ? w * 0.3 : Math.min(w, d) * 0.26);
    addRoof(
      parent,
      x - w / 2,
      x + w / 2,
      z - d / 2,
      z + d / 2,
      h,
      rise,
      cfg.roof,
      cfg.roofMat ?? p.terracottaRoof,
      p.graniteTrim,
      cfg.wall
    );
  }
  return { x, z, w, d, h, baseY };
}

function facePoint(wing: Wing, face: Face, along: number, out: number): { x: number; z: number } {
  switch (face) {
    case 'front':
      return { x: wing.x + along, z: wing.z - wing.d / 2 - out };
    case 'back':
      return { x: wing.x + along, z: wing.z + wing.d / 2 + out };
    case 'left':
      return { x: wing.x - wing.w / 2 - out, z: wing.z + along };
    default:
      return { x: wing.x + wing.w / 2 + out, z: wing.z + along };
  }
}

function addWindow(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  wing: Wing,
  face: Face,
  along: number,
  y: number,
  ww: number,
  wh: number,
  opts: WinOpts = {}
): void {
  const g = new THREE.Group();
  const pt = facePoint(wing, face, along, 0);
  g.position.set(pt.x, y, pt.z);
  g.rotation.y = FACE_RY[face];
  parent.add(g);

  addBox(g, ww, wh, 0.12, 0, 0, -0.03, opts.lit ? p.windowLit : p.windowGlass, { castShadow: false });
  // Granite surround: jambs, lintel and projecting sill
  addBox(g, 0.22, wh + 0.3, 0.3, -ww / 2 - 0.05, 0, -0.12, p.graniteTrim, { tileU: 2, tileV: 2 });
  addBox(g, 0.22, wh + 0.3, 0.3, ww / 2 + 0.05, 0, -0.12, p.graniteTrim, { tileU: 2, tileV: 2 });
  addBox(g, ww + 0.44, 0.24, 0.34, 0, wh / 2 + 0.1, -0.12, p.graniteTrim, { tileU: 2, tileV: 2 });
  addBox(g, ww + 0.6, 0.18, 0.46, 0, -wh / 2 - 0.09, -0.16, p.graniteTrim, { tileU: 2, tileV: 2 });
  // Sash mullions
  addBox(g, 0.07, wh, 0.08, 0, 0, -0.1, p.darkWood, { castShadow: false });
  addBox(g, ww, 0.07, 0.08, 0, 0, -0.1, p.darkWood, { castShadow: false });

  if (opts.shutters) {
    const sw = ww * 0.5;
    for (const sx of [-1, 1]) {
      addBox(g, sw, wh, 0.09, sx * (ww / 2 + sw / 2 + 0.07), 0, -0.15, opts.shutters);
      for (const vy of [-0.22, 0, 0.22]) {
        addBox(g, sw - 0.16, 0.05, 0.05, sx * (ww / 2 + sw / 2 + 0.07), vy * wh, -0.21, p.darkWood, {
          castShadow: false,
        });
      }
    }
  }

  if (opts.balcony) {
    const bw = ww + 1.1;
    addBox(g, bw, 0.16, 1.05, 0, -wh / 2 - 0.34, -0.52, p.graniteTrim, { tileU: 2, tileV: 2 });
    addBox(g, bw, 0.08, 0.08, 0, -wh / 2 + 0.62, -1.02, p.iron);
    const posts = Math.max(5, Math.round(bw / 0.32));
    for (let i = 0; i < posts; i++) {
      const px = -bw / 2 + 0.07 + ((bw - 0.14) * i) / (posts - 1);
      addBox(g, 0.05, 0.95, 0.05, px, -wh / 2 + 0.16, -1.02, p.iron, { castShadow: false });
    }
    for (const sx of [-1, 1]) {
      addBox(g, 0.06, 0.08, 1.0, sx * (bw / 2 - 0.03), -wh / 2 + 0.62, -0.52, p.iron);
      addBox(g, 0.05, 0.95, 0.05, sx * (bw / 2 - 0.03), -wh / 2 + 0.16, -0.98, p.iron, { castShadow: false });
    }
  }
}

function windowRow(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  wing: Wing,
  face: Face,
  count: number,
  y: number,
  ww: number,
  wh: number,
  opts: WinOpts = {},
  span?: number
): void {
  const faceLen = face === 'front' || face === 'back' ? wing.w : wing.d;
  const s = span ?? faceLen - 3.4;
  for (let i = 0; i < count; i++) {
    const along = count === 1 ? 0 : -s / 2 + (s * i) / (count - 1);
    addWindow(parent, p, wing, face, along, y, ww, wh, opts);
  }
}

function addDoor(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  wing: Wing,
  face: Face,
  along: number,
  dw: number,
  dh: number,
  mat: THREE.Material,
  arch = false
): void {
  const g = new THREE.Group();
  const pt = facePoint(wing, face, along, 0);
  g.position.set(pt.x, wing.baseY, pt.z);
  g.rotation.y = FACE_RY[face];
  parent.add(g);

  addBox(g, dw, dh, 0.14, 0, dh / 2, -0.05, mat);
  addBox(g, 0.3, dh + 0.3, 0.38, -dw / 2 - 0.13, dh / 2, -0.14, p.graniteTrim, { tileU: 2, tileV: 2 });
  addBox(g, 0.3, dh + 0.3, 0.38, dw / 2 + 0.13, dh / 2, -0.14, p.graniteTrim, { tileU: 2, tileV: 2 });
  if (arch) {
    const trimArch = new THREE.Mesh(
      new THREE.CircleGeometry(dw / 2 + 0.28, 18, 0, Math.PI),
      p.graniteTrim
    );
    trimArch.position.set(0, dh + 0.06, -0.12);
    trimArch.rotation.y = Math.PI;
    trimArch.castShadow = true;
    g.add(trimArch);
    const archTop = new THREE.Mesh(new THREE.CircleGeometry(dw / 2, 18, 0, Math.PI), mat);
    archTop.position.set(0, dh + 0.06, -0.16);
    archTop.rotation.y = Math.PI;
    g.add(archTop);
    // Far edge of the arched surround
    addBox(g, dw + 0.56, 0.24, 0.44, 0, dh + dw / 2 + 0.22, -0.16, p.graniteTrim, { tileU: 2, tileV: 2 });
  } else {
    addBox(g, dw + 0.8, 0.3, 0.42, 0, dh + 0.15, -0.16, p.graniteTrim, { tileU: 2, tileV: 2 });
  }
}

function addArcade(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  wing: Wing,
  face: Face,
  bays: number,
  bayW: number,
  h: number,
  springY: number,
  mat: THREE.Material
): void {
  const total = bays * bayW;
  const step = total / bays;
  const start = -total / 2 + step / 2;
  const faceLen = face === 'front' || face === 'back' ? wing.w : wing.d;
  const dummy: Wing = { ...wing, w: faceLen, d: wing.d, x: 0, z: 0 };
  for (let i = 0; i < bays; i++) {
    const along = start + step * i;
    const pt = facePoint(dummy, face, along, 0);
    const g = new THREE.Group();
    g.position.set(pt.x, wing.baseY, pt.z);
    g.rotation.y = FACE_RY[face];
    parent.add(g);
    const geom = createArchSpandrelGeometry(bayW, h, bayW / 2 - 0.62, springY, 0.55);
    const spandrel = new THREE.Mesh(geom, mat);
    spandrel.castShadow = true;
    spandrel.receiveShadow = true;
    g.add(spandrel);
    // Dark recessed interior behind the arch
    addBox(g, bayW - 0.7, h - 0.8, 0.2, 0, (h - 0.8) / 2, 1.0, p.darkVoid, { castShadow: false });
    // Threshold step
    addBox(g, bayW - 0.5, 0.16, 1.1, 0, 0.08, -0.55, p.graniteTrim, { tileU: 3, tileV: 3 });
  }
}

function addSign(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  mat: THREE.Material,
  x: number,
  yCenter: number,
  z: number,
  w: number,
  h: number
): void {
  addBox(parent, w + 0.3, h + 0.3, 0.16, x, yCenter, z + 0.12, p.iron, { castShadow: false });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  plane.position.set(x, yCenter, z);
  plane.rotation.y = Math.PI;
  plane.castShadow = true;
  parent.add(plane);
}

function addRoofSign(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  mat: THREE.Material,
  x: number,
  z: number,
  yBottom: number,
  w: number,
  h: number,
  postH = 2.4
): void {
  const yCenter = yBottom + h / 2;
  addSign(parent, p, mat, x, yCenter, z, w, h);
  for (const sx of [-0.36, 0.36]) {
    addBox(parent, 0.18, postH + h * 0.8, 0.18, x + sx * w, yBottom - postH / 2 + h * 0.4, z + 0.2, p.iron);
  }
  addBox(parent, w * 0.92, 0.14, 0.14, x, yBottom - 0.1, z + 0.2, p.iron);
}

function addPaving(
  parent: THREE.Group,
  mat: THREE.Material,
  x: number,
  z: number,
  w: number,
  d: number,
  topY = 0.12,
  ry = 0
): void {
  addBox(parent, w, 0.36, d, x, topY - 0.18, z, mat, { ry, tileU: 5, tileV: 5, castShadow: false });
}

function addWallSegment(
  parent: THREE.Group,
  mat: THREE.Material,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  h: number,
  thick = 0.55
): void {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  addBox(parent, len, h + 0.5, thick, (x0 + x1) / 2, h / 2 - 0.25, (z0 + z1) / 2, mat, {
    ry: Math.atan2(-dz, dx),
    tileU: 5.5,
    tileV: 4.0,
  });
}

function addPillar(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  x: number,
  z: number,
  h = 2.6,
  s = 0.8
): void {
  addBox(parent, s, h + 0.5, s, x, h / 2 - 0.25, z, p.graniteTrim, { tileU: 2.5, tileV: 2.5 });
  addBox(parent, s + 0.26, 0.2, s + 0.26, x, h + 0.05, z, p.graniteTrim, { tileU: 2.5, tileV: 2.5 });
}

function addIronGate(parent: THREE.Group, p: PortWineLodgesPalette, x: number, z: number, w: number, h: number): void {
  // Two low side panels of vertical iron bars
  for (const sx of [-1, 1]) {
    const gx = x + sx * (w / 4 + w * 0.08);
    addBox(parent, w * 0.42, 0.08, 0.08, gx, h, z, p.iron);
    addBox(parent, w * 0.42, 0.08, 0.08, gx, 0.35, z, p.iron);
    const bars = 7;
    for (let i = 0; i < bars; i++) {
      const bx = gx - w * 0.2 + (w * 0.4 * i) / (bars - 1);
      addBox(parent, 0.05, h - 0.15, 0.05, bx, h / 2 + 0.2, z, p.iron, { castShadow: false });
    }
  }
}

function addVat(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  x: number,
  z: number,
  r: number,
  h: number,
  groundY = 0.1
): void {
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 0.94, h, 16), p.barrelWood);
  body.position.set(x, groundY + h / 2, z);
  body.castShadow = true;
  body.receiveShadow = true;
  parent.add(body);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.12, 16), p.darkWood);
  top.position.set(x, groundY + h + 0.03, z);
  parent.add(top);
  for (const fy of [0.16, 0.5, 0.84]) {
    const hoop = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 1.04 + 0.02, r * 1.04 + 0.02, 0.14, 16, 1, true),
      p.iron
    );
    hoop.position.set(x, groundY + h * fy, z);
    parent.add(hoop);
  }
}

function addTun(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  x: number,
  z: number,
  len: number,
  r: number,
  groundY = 0.1
): void {
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18), p.barrelWood);
  body.rotation.z = Math.PI / 2;
  body.position.set(x, groundY + r + 0.7, z);
  body.castShadow = true;
  body.receiveShadow = true;
  parent.add(body);
  for (const sx of [-0.3, 0.3]) {
    addBox(parent, 0.7, r + 0.7, r * 1.7, x + sx * len, groundY + (r + 0.7) / 2, z, p.darkWood, {
      tileU: 2,
      tileV: 2,
    });
  }
  for (const fx of [-0.34, 0, 0.34]) {
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.16, 18, 1, true), p.iron);
    hoop.rotation.z = Math.PI / 2;
    hoop.position.set(x + fx * len, groundY + r + 0.7, z);
    parent.add(hoop);
  }
}

function addBarrels(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  count: number,
  groundY = 0.12
): void {
  const mesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.42, 0.35, 1.12, 10),
    p.barrelWood,
    count
  );
  const d = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    d.position.set(x0 + (x1 - x0) * t, groundY + 0.56, z0 + (z1 - z0) * t);
    d.rotation.set(0, 0, 0);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function addTree(
  parent: THREE.Group,
  p: PortWineLodgesPalette,
  x: number,
  z: number,
  scale = 1,
  groundY = 0.1
): void {
  const trunkH = 2.6 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * scale, 0.32 * scale, trunkH, 8), p.treeTrunk);
  trunk.position.set(x, groundY + trunkH / 2, z);
  trunk.castShadow = true;
  parent.add(trunk);
  const blobs: Array<[number, number, number, number, THREE.Material]> = [
    [0, 3.0, 0, 1.5, p.foliageDark],
    [0.9, 3.8, 0.3, 1.15, p.foliageMid],
    [-0.8, 3.7, -0.4, 1.1, p.foliageMid],
    [0.2, 4.5, -0.5, 0.95, p.foliageDark],
  ];
  for (const [bx, by, bz, br, mat] of blobs) {
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(br * scale, 1), mat);
    blob.position.set(x + bx * scale, groundY + by * scale, z + bz * scale);
    blob.castShadow = true;
    parent.add(blob);
  }
}

function addLamp(parent: THREE.Group, p: PortWineLodgesPalette, x: number, z: number, groundY = 0.1): void {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.4, 8), p.iron);
  post.position.set(x, groundY + 1.7, z);
  post.castShadow = true;
  parent.add(post);
  addBox(parent, 0.36, 0.44, 0.36, x, groundY + 3.6, z, p.windowLit, { castShadow: false });
  addBox(parent, 0.5, 0.1, 0.5, x, groundY + 3.86, z, p.iron);
  addBox(parent, 0.16, 0.14, 0.16, x, groundY + 3.96, z, p.iron);
}

// ---------- LODGE BUILDERS

function buildBurmester(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 34,
    d: 15,
    h: 11.5,
    wall: p.granite,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 4.2,
    bandY: 5.2,
  });
  windowRow(g, p, main, 'front', 6, 8.4, 1.3, 1.9);
  for (const dx of [-10, 0, 10]) addDoor(g, p, main, 'front', dx, 3.0, 4.2, p.darkWood, true);
  windowRow(g, p, main, 'right', 3, 8.2, 1.1, 1.7);
  windowRow(g, p, main, 'back', 6, 8.4, 1.2, 1.7);

  const east = buildWing(g, p, {
    x: 22,
    z: 2,
    w: 12,
    d: 13,
    h: 8.5,
    wall: p.granite,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 3.2,
  });
  windowRow(g, p, east, 'front', 3, 5.9, 1.1, 1.6);
  addDoor(g, p, east, 'front', 0, 2.6, 3.6, p.darkWood, true);

  addRoofSign(g, p, p.burmesterSign, 0, -4.5, 13.1, 16, 2.8);
  addPaving(g, p.calcada, 0, -12.5, 64, 22);
  addTun(g, p, -14, -14, 6, 1.5);
  addBarrels(g, p, 4, -15, 16, -15, 10);
  addLamp(g, p, -19, -10);
  addLamp(g, p, 19, -10);
}

function buildCalem(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 54,
    d: 17,
    h: 9.6,
    wall: p.whitePlaster,
    roof: 'gableX',
    roofMat: p.terracottaRoof,
    rise: 5.0,
    bandY: 4.7,
  });
  for (let i = 0; i < 6; i++) {
    addDoor(g, p, main, 'front', -20 + i * 8, 3.4, 4.2, i % 2 === 0 ? p.doorRed : p.darkWood, true);
  }
  windowRow(g, p, main, 'front', 8, 7.3, 1.2, 1.5, { shutters: p.darkWood }, 46);
  windowRow(g, p, main, 'back', 9, 7.2, 1.2, 1.5);
  windowRow(g, p, main, 'left', 4, 7.2, 1.1, 1.5);
  windowRow(g, p, main, 'right', 4, 7.2, 1.1, 1.5);

  const museum = buildWing(g, p, {
    x: -35,
    z: 1,
    w: 14,
    d: 14,
    h: 7.5,
    wall: p.creamPlaster,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 3.0,
  });
  windowRow(g, p, museum, 'front', 3, 5.0, 1.1, 1.6, { shutters: p.doorGreen });
  addDoor(g, p, museum, 'front', 0, 2.4, 3.2, p.doorRed, true);

  addRoofSign(g, p, p.calemSign, 0, -5, 11.6, 18, 3.2);
  addPaving(g, p.calcada, -2, -14, 86, 36);
  addVat(g, p, -19, -13, 1.4, 2.6);
  addVat(g, p, -14, -14.5, 1.4, 2.6);
  addVat(g, p, -9, -13, 1.4, 2.6);
  addBarrels(g, p, 2, -14, 20, -14, 14);
  addWallSegment(g, p.granite, -44, -30, -44, -2, 2.2);
  addWallSegment(g, p.granite, 30, -30, 30, -6, 2.2);
  addLamp(g, p, -29, -22);
  addLamp(g, p, 25, -22);
}

function buildKopke(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 20,
    d: 15,
    h: 12.5,
    wall: p.granite,
    roof: 'hip',
    roofMat: p.slateRoof,
    rise: 4.0,
    bandY: 5.1,
  });
  // Dark shopfront at ground level
  addBox(g, 11.5, 3.4, 0.3, 0, 2.3, -7.62, p.blackCladding, { tileU: 3, tileV: 3 });
  addBox(g, 3.0, 3.0, 0.35, 0, 2.2, -7.7, p.doorGreen);
  addBox(g, 2.8, 2.4, 0.25, -4.0, 2.2, -7.78, p.windowGlass, { castShadow: false });
  addBox(g, 2.8, 2.4, 0.25, 4.0, 2.2, -7.78, p.windowGlass, { castShadow: false });
  addSign(g, p, p.kopkeSign, 0, 4.55, -7.85, 12, 2.0);

  windowRow(g, p, main, 'front', 4, 7.6, 1.1, 1.6, { shutters: p.doorGreen }, 13);
  addWindow(g, p, main, 'front', -2.2, 10.5, 1.0, 1.4, { shutters: p.doorGreen, balcony: true });
  addWindow(g, p, main, 'front', 2.2, 10.5, 1.0, 1.4, { shutters: p.doorGreen, balcony: true });
  windowRow(g, p, main, 'right', 3, 7.6, 1.1, 1.6, { shutters: p.doorGreen });
  windowRow(g, p, main, 'left', 3, 7.6, 1.1, 1.6, { shutters: p.doorGreen });

  const warehouse = buildWing(g, p, {
    x: 16,
    z: 2,
    w: 14,
    d: 13,
    h: 8.5,
    wall: p.granite,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 3.4,
  });
  windowRow(g, p, warehouse, 'front', 3, 6.0, 1.1, 1.5);
  addDoor(g, p, warehouse, 'front', 0, 2.6, 3.8, p.darkWood, true);
  addPaving(g, p.calcada, 8, -9, 56, 20);
  addBarrels(g, p, 12, -11, 22, -11, 8);
  addLamp(g, p, -9, -11);
}

function buildPortoCruz(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 18,
    d: 18,
    h: 14.5,
    wall: p.blackCladding,
    roof: 'flat',
    cornice: false,
  });
  // Horizontal glazing bands with steel mullions
  for (const y of [4.8, 8.2, 11.6]) {
    addBox(g, 15.4, 1.5, 0.18, 0, y, -9.06, p.windowGlass, { castShadow: false });
    addBox(g, 15.8, 0.16, 0.3, 0, y + 0.83, -9.1, p.steelFrame);
    addBox(g, 15.8, 0.16, 0.3, 0, y - 0.83, -9.1, p.steelFrame);
    for (let i = 0; i <= 6; i++) {
      addBox(g, 0.12, 1.66, 0.22, -7.7 + (15.4 * i) / 6, y, -9.1, p.steelFrame);
    }
  }
  // Ground entrance
  addBox(g, 4.6, 3.2, 0.25, 0, 2.2, -9.08, p.windowGlass, { castShadow: false });
  addBox(g, 4.9, 0.2, 0.34, 0, 3.9, -9.12, p.steelFrame);
  // Rooftop terrace railing
  const tY = 14.95;
  for (const sz of [-1, 1]) {
    addBox(g, 17.4, 0.08, 0.08, 0, tY + 1.0, sz * 8.5, p.iron);
    for (let i = 0; i <= 12; i++) {
      addBox(g, 0.05, 1.0, 0.05, -8.5 + (17 * i) / 12, tY + 0.5, sz * 8.5, p.iron, { castShadow: false });
    }
  }
  for (const sx of [-1, 1]) {
    addBox(g, 0.08, 0.08, 17.2, sx * 8.5, tY + 1.0, 0, p.iron);
    for (let i = 0; i <= 12; i++) {
      addBox(g, 0.05, 1.0, 0.05, sx * 8.5, tY + 0.5, -8.3 + (16.6 * i) / 12, p.iron, { castShadow: false });
    }
  }
  addRoofSign(g, p, p.portoCruzSign, 0, -6.2, 16.0, 14, 2.4, 1.2);

  const old = buildWing(g, p, {
    x: -21,
    z: 0,
    w: 22,
    d: 16,
    h: 9,
    wall: p.creamPlaster,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 3.8,
    bandY: 4.5,
  });
  windowRow(g, p, old, 'front', 5, 6.6, 1.1, 1.5, { shutters: p.doorGreen }, 16);
  addDoor(g, p, old, 'front', 0, 2.8, 3.8, p.doorGreen, true);
  windowRow(g, p, old, 'front', 2, 2.3, 1.2, 1.8, {}, 14);
  addPaving(g, p.flagstone, -10, -12, 68, 22);
  addBarrels(g, p, -26, -13, -14, -13, 10);
  addLamp(g, p, -4, -12);
  addLamp(g, p, 10, -12);
}

function buildSandeman(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 44,
    d: 18,
    h: 11.8,
    wall: p.whitePlaster,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 4.4,
    bandY: 7.3,
  });
  addArcade(g, p, main, 'front', 5, 7.6, 6.0, 3.3, p.whitePlaster);
  windowRow(g, p, main, 'front', 8, 9.5, 1.1, 1.6, { shutters: p.darkWood }, 38);
  windowRow(g, p, main, 'back', 8, 9.4, 1.1, 1.6);
  windowRow(g, p, main, 'left', 4, 9.4, 1.1, 1.6);
  windowRow(g, p, main, 'right', 4, 9.4, 1.1, 1.6);

  const warehouse = buildWing(g, p, {
    z: 24,
    w: 52,
    d: 26,
    h: 8.2,
    wall: p.granite,
    roof: 'gableX',
    roofMat: p.greyRoof,
    rise: 4.6,
  });
  windowRow(g, p, warehouse, 'back', 10, 6.0, 1.2, 1.6);
  for (const dx of [-16, 0, 16]) addDoor(g, p, warehouse, 'front', dx, 3.4, 4.4, p.darkWood, true);
  windowRow(g, p, warehouse, 'front', 8, 6.3, 1.2, 1.5, {}, 44);
  windowRow(g, p, warehouse, 'left', 5, 6.0, 1.2, 1.5);
  windowRow(g, p, warehouse, 'right', 5, 6.0, 1.2, 1.5);

  addRoofSign(g, p, p.sandemanSign, 0, -6, 13.5, 20, 4.0);
  addPaving(g, p.calcada, 0, -13, 62, 22);
  addPaving(g, p.flagstone, 0, 11, 56, 24);
  addBarrels(g, p, -20, 7, 20, 7, 20);
  addBarrels(g, p, -20, 13, 20, 13, 20);
  addVat(g, p, 22, 10, 1.5, 2.8);
  addVat(g, p, 22, 14, 1.5, 2.8);
  // Iron gates and pillars at the forecourt edge
  addPillar(g, p, -18, -22, 3.2, 1.0);
  addPillar(g, p, 18, -22, 3.2, 1.0);
  addIronGate(g, p, 0, -22, 34, 2.6);
  addLamp(g, p, -15, -19);
  addLamp(g, p, 15, -19);
}

function buildFerreira(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 34,
    d: 17,
    h: 10,
    wall: p.whitePlaster,
    roof: 'gableX',
    roofMat: p.terracottaRoof,
    rise: 4.8,
    bandY: 4.9,
  });
  windowRow(g, p, main, 'front', 5, 2.6, 1.2, 1.9, { shutters: p.doorGreen }, 28);
  windowRow(g, p, main, 'front', 5, 7.2, 1.1, 1.6, { shutters: p.doorGreen }, 28);
  for (const dx of [-9, 9]) addDoor(g, p, main, 'front', dx, 2.6, 3.5, p.darkWood, true);
  windowRow(g, p, main, 'back', 5, 7.0, 1.1, 1.5);
  windowRow(g, p, main, 'left', 4, 7.0, 1.1, 1.5);
  windowRow(g, p, main, 'right', 4, 7.0, 1.1, 1.5);

  const wing = buildWing(g, p, {
    x: 25,
    z: 2,
    w: 14,
    d: 14,
    h: 8,
    wall: p.granite,
    roof: 'hip',
    roofMat: p.greyRoof,
    rise: 3.2,
  });
  windowRow(g, p, wing, 'front', 3, 5.6, 1.1, 1.6);
  addDoor(g, p, wing, 'front', 0, 2.8, 3.8, p.darkWood, true);

  addRoofSign(g, p, p.ferreiraSign, 0, -4.5, 11.8, 16, 2.8);
  addPaving(g, p.calcada, 4, -12, 58, 24);
  addWallSegment(g, p.granite, -22, -23, -5, -23, 2.4);
  addWallSegment(g, p.granite, 13, -23, 34, -23, 2.4);
  addWallSegment(g, p.granite, -22, -23, -22, -8, 2.4);
  addPillar(g, p, -5, -23, 2.9, 0.9);
  addPillar(g, p, 13, -23, 2.9, 0.9);
  addIronGate(g, p, 4, -23, 16, 2.3);
  addTree(g, p, -16, -16, 1.1);
  addTree(g, p, 24, -16, 1.0);
  addBarrels(g, p, -12, -13, 0, -13, 8);
  addLamp(g, p, -2, -19);
}

function buildRamosPinto(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 30,
    d: 17,
    h: 12.2,
    wall: p.ochrePlaster,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 4.2,
    bandY: 4.9,
  });
  addDoor(g, p, main, 'front', 0, 3.4, 4.4, p.doorGreen, true);
  windowRow(g, p, main, 'front', 2, 2.6, 1.3, 1.9, { shutters: p.doorGreen }, 12);
  windowRow(g, p, main, 'front', 5, 7.1, 1.1, 1.6, { shutters: p.doorGreen }, 23);
  addWindow(g, p, main, 'front', -2.3, 10.0, 1.0, 1.4, { shutters: p.doorGreen, balcony: true });
  addWindow(g, p, main, 'front', 2.3, 10.0, 1.0, 1.4, { shutters: p.doorGreen, balcony: true });
  windowRow(g, p, main, 'front', 4, 10.0, 1.0, 1.4, { shutters: p.doorGreen }, 23);
  windowRow(g, p, main, 'back', 5, 7.1, 1.1, 1.5);
  windowRow(g, p, main, 'left', 4, 7.1, 1.1, 1.5);
  windowRow(g, p, main, 'right', 4, 7.1, 1.1, 1.5);

  const warehouse = buildWing(g, p, {
    x: -22,
    z: 2,
    w: 14,
    d: 14,
    h: 8.2,
    wall: p.granite,
    roof: 'gableX',
    roofMat: p.greyRoof,
    rise: 3.8,
  });
  windowRow(g, p, warehouse, 'front', 3, 5.8, 1.1, 1.6);
  addDoor(g, p, warehouse, 'front', 0, 2.8, 3.8, p.darkWood, true);

  addRoofSign(g, p, p.ramosPintoSign, 0, -4.5, 13.6, 17, 2.6);
  addPaving(g, p.calcada, -4, -12, 60, 24);
  addVat(g, p, 14, -12, 1.4, 2.6);
  addVat(g, p, 9, -13.5, 1.4, 2.6);
  addBarrels(g, p, -10, -12, 2, -12, 10);
  addTree(g, p, -16, -15, 1.05);
  addTree(g, p, 20, -15, 0.95);
  addLamp(g, p, -6, -18);
  addLamp(g, p, 6, -18);
}

function buildGrahams(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 56,
    d: 22,
    h: 11,
    wall: p.granite,
    roof: 'gableX',
    roofMat: p.greyRoof,
    rise: 5.6,
    bandY: 5.2,
  });
  windowRow(g, p, main, 'front', 10, 8.0, 1.2, 1.8, {}, 48);
  for (const dx of [-17, 0, 17]) addDoor(g, p, main, 'front', dx, 3.2, 4.4, p.darkWood, true);
  addDoor(g, p, main, 'front', -8, 3.2, 4.4, p.darkWood, true);
  addDoor(g, p, main, 'front', 8, 3.2, 4.4, p.darkWood, true);
  windowRow(g, p, main, 'back', 10, 7.9, 1.2, 1.7);
  windowRow(g, p, main, 'left', 5, 7.9, 1.2, 1.7);
  windowRow(g, p, main, 'right', 5, 7.9, 1.2, 1.7);

  const restaurant = buildWing(g, p, {
    x: 37,
    z: 4,
    w: 16,
    d: 15,
    h: 7.6,
    wall: p.creamPlaster,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 3.2,
  });
  windowRow(g, p, restaurant, 'front', 4, 5.4, 1.1, 1.5, { shutters: p.doorGreen });
  addDoor(g, p, restaurant, 'front', 0, 2.4, 3.2, p.doorGreen, true);

  // Raised front terrace with stone balustrade and central steps
  addBox(g, 62, 0.9, 9.5, 0, 0.35, -15.75, p.flagstone, { tileU: 4.5, tileV: 4.5 });
  addBox(g, 62.2, 0.5, 9.7, 0, -0.2, -15.75, p.granite, { tileU: 5.5, tileV: 4 });
  addBox(g, 62, 0.16, 0.5, 0, 1.38, -20.4, p.graniteTrim, { tileU: 2.5, tileV: 2.5 });
  for (let i = 0; i <= 40; i++) {
    const bx = -30.5 + (61 * i) / 40;
    if (Math.abs(bx) < 4.2) continue;
    addBox(g, 0.26, 0.72, 0.26, bx, 0.92, -20.4, p.graniteTrim, { tileU: 2, tileV: 2 });
  }
  for (let s = 0; s < 4; s++) {
    addBox(g, 8.4, 0.24, 1.2, 0, 0.1 + s * 0.22, -17.2 - s * 0.9, p.graniteTrim, { tileU: 2.5, tileV: 2.5 });
  }
  addRoofSign(g, p, p.grahamsSign, 0, -6, 13.2, 20, 3.8);
  addPaving(g, p.calcada, 0, -23, 72, 10, 0.24);
  addBarrels(g, p, -28, -12, -12, -12, 12, 0.8);
  addBarrels(g, p, 12, -12, 28, -12, 12, 0.8);
  addVat(g, p, -8, -12, 1.4, 2.6, 0.8);
  addVat(g, p, 8, -12, 1.4, 2.6, 0.8);
  addTree(g, p, -24, -19, 1.0, 0.8);
  addTree(g, p, 24, -19, 1.0, 0.8);
  addLamp(g, p, -6, -19, 0.8);
  addLamp(g, p, 6, -19, 0.8);
}

function buildTaylors(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 50,
    d: 16,
    h: 10.5,
    wall: p.granite,
    roof: 'gableX',
    roofMat: p.slateRoof,
    rise: 5.0,
    bandY: 5.1,
  });
  windowRow(g, p, main, 'front', 9, 7.6, 1.2, 1.8, {}, 43);
  for (const dx of [-15, 0, 15]) addDoor(g, p, main, 'front', dx, 3.2, 4.4, p.darkWood, true);
  windowRow(g, p, main, 'back', 9, 7.5, 1.2, 1.7);
  windowRow(g, p, main, 'left', 3, 7.5, 1.2, 1.7);
  windowRow(g, p, main, 'right', 3, 7.5, 1.2, 1.7);

  const rear = buildWing(g, p, {
    z: 28,
    w: 54,
    d: 20,
    h: 8.4,
    wall: p.granite,
    roof: 'gableX',
    roofMat: p.greyRoof,
    rise: 5.0,
  });
  windowRow(g, p, rear, 'front', 9, 5.9, 1.2, 1.5, {}, 46);
  for (const dx of [-18, 0, 18]) addDoor(g, p, rear, 'front', dx, 3.4, 4.2, p.darkWood, true);
  windowRow(g, p, rear, 'back', 10, 5.9, 1.2, 1.5);
  windowRow(g, p, rear, 'left', 4, 5.9, 1.2, 1.5);
  windowRow(g, p, rear, 'right', 4, 5.9, 1.2, 1.5);

  const sideL = buildWing(g, p, {
    x: -24,
    z: 14,
    w: 6,
    d: 12,
    h: 8.6,
    wall: p.granite,
    roof: 'hip',
    roofMat: p.slateRoof,
    rise: 2.4,
  });
  addDoor(g, p, sideL, 'front', 0, 3.0, 4.0, p.darkWood, true);
  const sideR = buildWing(g, p, {
    x: 24,
    z: 14,
    w: 6,
    d: 12,
    h: 8.6,
    wall: p.granite,
    roof: 'hip',
    roofMat: p.slateRoof,
    rise: 2.4,
  });
  addDoor(g, p, sideR, 'front', 0, 3.0, 4.0, p.darkWood, true);

  addRoofSign(g, p, p.taylorsSign, 0, -5, 12.8, 22, 4.2);
  addPaving(g, p.calcada, 0, -11, 66, 8);
  addPaving(g, p.flagstone, 0, 10, 44, 22);
  addBarrels(g, p, -18, 4, 18, 4, 22);
  addBarrels(g, p, -18, 8, 18, 8, 22);
  addBarrels(g, p, -18, 12, 18, 12, 22);
  addVat(g, p, -14, 16, 1.6, 2.9);
  addVat(g, p, -8, 16, 1.6, 2.9);
  // Front boundary wall with central gate
  addWallSegment(g, p.granite, -34, -14, -7, -14, 2.6);
  addWallSegment(g, p.granite, 7, -14, 34, -14, 2.6);
  addPillar(g, p, -7, -14, 3.2, 1.0);
  addPillar(g, p, 7, -14, 3.2, 1.0);
  addIronGate(g, p, 0, -14, 13, 2.6);
  addTree(g, p, -28, -11, 1.15);
  addTree(g, p, 28, -11, 1.15);
  addLamp(g, p, -12, -10);
  addLamp(g, p, 12, -10);
}

function buildFonseca(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 32,
    d: 16,
    h: 10,
    wall: p.creamPlaster,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 4.2,
    bandY: 4.9,
  });
  addDoor(g, p, main, 'front', 0, 3.2, 4.4, p.doorGreen, true);
  windowRow(g, p, main, 'front', 5, 2.6, 1.2, 1.9, { shutters: p.doorGreen }, 25);
  windowRow(g, p, main, 'front', 5, 7.2, 1.1, 1.6, { shutters: p.doorGreen }, 25);
  windowRow(g, p, main, 'back', 5, 7.0, 1.1, 1.5);
  windowRow(g, p, main, 'left', 4, 7.0, 1.1, 1.5);
  windowRow(g, p, main, 'right', 4, 7.0, 1.1, 1.5);

  const wing = buildWing(g, p, {
    x: -23,
    z: 2,
    w: 12,
    d: 13,
    h: 7.5,
    wall: p.creamPlaster,
    roof: 'gableX',
    roofMat: p.terracottaRoof,
    rise: 3.6,
  });
  windowRow(g, p, wing, 'front', 3, 5.2, 1.1, 1.5, { shutters: p.doorGreen });
  addDoor(g, p, wing, 'front', 0, 2.4, 3.2, p.doorGreen, true);

  addRoofSign(g, p, p.fonsecaSign, 0, -4.5, 11.9, 15, 2.6);
  addPaving(g, p.calcada, -4, -10, 56, 20);
  addVat(g, p, 14, -10, 1.3, 2.4);
  addBarrels(g, p, -14, -11, -2, -11, 8);
  addTree(g, p, 21, -9, 1.0);
  addLamp(g, p, 8, -10);
}

function buildOffley(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 38,
    d: 15,
    h: 9,
    wall: p.whitePlaster,
    roof: 'gableX',
    roofMat: p.terracottaRoof,
    rise: 4.4,
    bandY: 4.6,
  });
  windowRow(g, p, main, 'front', 6, 2.4, 1.2, 1.8, { shutters: p.darkWood }, 30);
  windowRow(g, p, main, 'front', 6, 6.4, 1.1, 1.5, { shutters: p.darkWood }, 30);
  for (const dx of [-10, 10]) addDoor(g, p, main, 'front', dx, 2.4, 3.3, p.darkWood, true);
  windowRow(g, p, main, 'back', 6, 6.2, 1.1, 1.5);
  windowRow(g, p, main, 'left', 4, 6.2, 1.1, 1.5);
  windowRow(g, p, main, 'right', 4, 6.2, 1.1, 1.5);

  const wing = buildWing(g, p, {
    x: 27,
    z: 2,
    w: 13,
    d: 13,
    h: 8,
    wall: p.granite,
    roof: 'hip',
    roofMat: p.greyRoof,
    rise: 3.2,
  });
  windowRow(g, p, wing, 'front', 3, 5.6, 1.1, 1.5);
  addDoor(g, p, wing, 'front', 0, 2.6, 3.6, p.darkWood, true);

  addRoofSign(g, p, p.offleySign, 0, -4, 10.9, 14, 2.8);
  addPaving(g, p.calcada, 6, -10, 60, 20);
  addBarrels(g, p, 12, -10, 24, -10, 9);
  addLamp(g, p, -6, -10);
  addLamp(g, p, 8, -10);
}

function buildCroft(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 32,
    d: 17,
    h: 10,
    wall: p.creamPlaster,
    roof: 'hip',
    roofMat: p.terracottaRoof,
    rise: 4.4,
    bandY: 4.9,
  });
  addDoor(g, p, main, 'front', 0, 3.2, 4.4, p.doorGreen, true);
  for (const dx of [-10, 10]) addDoor(g, p, main, 'front', dx, 2.6, 3.5, p.darkWood, true);
  windowRow(g, p, main, 'front', 4, 2.6, 1.2, 1.9, { shutters: p.doorGreen }, 24);
  windowRow(g, p, main, 'front', 5, 7.2, 1.1, 1.6, { shutters: p.doorGreen }, 25);
  windowRow(g, p, main, 'back', 5, 7.0, 1.1, 1.5);
  windowRow(g, p, main, 'left', 4, 7.0, 1.1, 1.5);
  windowRow(g, p, main, 'right', 4, 7.0, 1.1, 1.5);

  addRoofSign(g, p, p.croftSign, 0, -4.5, 12.4, 13, 2.8);
  addPaving(g, p.calcada, 0, -12, 46, 24);
  addWallSegment(g, p.granite, -22, -24, -4, -24, 2.6);
  addWallSegment(g, p.granite, 4, -24, 22, -24, 2.6);
  addWallSegment(g, p.granite, -22, -24, -22, -8, 2.6);
  addWallSegment(g, p.granite, 22, -24, 22, -8, 2.6);
  addPillar(g, p, -4, -24, 3.2, 0.95);
  addPillar(g, p, 4, -24, 3.2, 0.95);
  addIronGate(g, p, 0, -24, 7, 2.5);
  addTree(g, p, -15, -17, 1.15);
  addTree(g, p, 15, -17, 1.15);
  addTree(g, p, -14, -9, 0.9);
  addBarrels(g, p, 6, -13, 16, -13, 8);
  addLamp(g, p, -3, -19);
}

function buildCockburns(g: THREE.Group, p: PortWineLodgesPalette): void {
  const main = buildWing(g, p, {
    w: 40,
    d: 20,
    h: 10,
    wall: p.granite,
    roof: 'gableX',
    roofMat: p.greyRoof,
    rise: 5.2,
    bandY: 5.0,
  });
  windowRow(g, p, main, 'front', 9, 7.4, 1.2, 1.7, {}, 34);
  for (const dx of [-12, 0, 12]) addDoor(g, p, main, 'front', dx, 3.4, 4.6, p.darkWood, true);
  windowRow(g, p, main, 'back', 9, 7.2, 1.2, 1.6);
  windowRow(g, p, main, 'left', 5, 7.2, 1.2, 1.6);
  windowRow(g, p, main, 'right', 5, 7.2, 1.2, 1.6);

  const cellar = buildWing(g, p, {
    x: 28,
    z: 3,
    w: 14,
    d: 15,
    h: 7.8,
    wall: p.granite,
    roof: 'hip',
    roofMat: p.greyRoof,
    rise: 3.2,
  });
  windowRow(g, p, cellar, 'front', 3, 5.5, 1.1, 1.5);
  addDoor(g, p, cellar, 'front', 0, 2.8, 3.8, p.darkWood, true);

  addRoofSign(g, p, p.cockburnsSign, 0, -5, 12.2, 19, 3.0);
  addPaving(g, p.flagstone, 2, -13, 66, 24);
  addBarrels(g, p, -18, -12, 0, -12, 14);
  addBarrels(g, p, -18, -16, 0, -16, 14);
  addVat(g, p, 10, -14, 1.5, 2.8);
  addVat(g, p, 16, -14, 1.5, 2.8);
  addLamp(g, p, -8, -18);
  addLamp(g, p, 6, -18);
}

// ---------- PUBLIC API / EXPORTS

export function buildPortWineLodges(terrain: TerrainSystem, materials: CityMaterials): THREE.Group {
  void materials;
  const p = createPortWineLodgesPalette();
  const root = new THREE.Group();
  root.name = 'gaia-port-wine-lodges';

  const lodges: Array<{ name: string; lon: number; lat: number; rot: number; build: (g: THREE.Group) => void }> = [
    { name: 'port-wine-burmester', lon: -8.60881, lat: 41.13917, rot: -0.35, build: (g) => buildBurmester(g, p) },
    { name: 'port-wine-calem', lon: -8.6109182, lat: 41.1381447, rot: -0.2, build: (g) => buildCalem(g, p) },
    { name: 'port-wine-kopke', lon: -8.6114003, lat: 41.1380153, rot: -0.2, build: (g) => buildKopke(g, p) },
    { name: 'port-wine-porto-cruz', lon: -8.6129788, lat: 41.1376135, rot: -0.15, build: (g) => buildPortoCruz(g, p) },
    { name: 'port-wine-sandeman', lon: -8.61245, lat: 41.13763, rot: -0.05, build: (g) => buildSandeman(g, p) },
    { name: 'port-wine-ferreira', lon: -8.619275, lat: 41.136925, rot: 0.02, build: (g) => buildFerreira(g, p) },
    { name: 'port-wine-ramos-pinto', lon: -8.615278, lat: 41.137111, rot: 0.02, build: (g) => buildRamosPinto(g, p) },
    { name: 'port-wine-grahams', lon: -8.625111, lat: 41.1380513, rot: -0.12, build: (g) => buildGrahams(g, p) },
    { name: 'port-wine-taylors', lon: -8.61435, lat: 41.13394, rot: 0.05, build: (g) => buildTaylors(g, p) },
    { name: 'port-wine-fonseca', lon: -8.6143, lat: 41.13525, rot: 0.05, build: (g) => buildFonseca(g, p) },
    { name: 'port-wine-offley', lon: -8.614138, lat: 41.1355484, rot: 0.05, build: (g) => buildOffley(g, p) },
    { name: 'port-wine-croft', lon: -8.6151, lat: 41.13474, rot: 0.1, build: (g) => buildCroft(g, p) },
    { name: 'port-wine-cockburns', lon: -8.6134, lat: 41.1357, rot: 0.08, build: (g) => buildCockburns(g, p) },
  ];

  for (const l of lodges) {
    const g = placeAtTerrain(l.lon, l.lat, terrain, l.rot);
    g.name = l.name;
    l.build(g);
    root.add(g);
  }

  return root;
}
