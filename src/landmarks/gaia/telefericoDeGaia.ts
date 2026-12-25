/**
 * @file telefericoDeGaia.ts
 *
 * @version 2.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 replica of the Teleférico de Gaia (Vila Nova de Gaia, Porto).
 *
 * @description
 * Rebuilds the 562 m monocable detachable gondola lift from the real OSM footprints and tower
 * coordinates: the lower Cais de Gaia tension station (glass and aluminium-slat box cantilevered
 * on a board-formed concrete keel, with a fitted ticket hall, counter, machines and stair, plus
 * the boarded hall with its red tension bullwheel and sheave trains), the upper Jardim do Morro
 * drive station (concrete bunker with recessed glazed bays, cable portal, roof belvedere, white
 * steel trellis canopy and belvedere stairs, plus the boarding hall with red drive bullwheel,
 * gearbox, motor and info booth), the three white tubular steel pylons with rocker sheave trains,
 * service platforms, ladders, floodlights, anemometer masts and flags, one closed haul-rope loop
 * with parabolic sag, and the twelve CWA Omega style cabins with detailed interiors (benches,
 * floor, ceiling, grab rails, lighting and solar-panelled roofs).
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { lonLatToXZ } from '../../geo/projection.ts';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { mergeStaticMeshes, StrutBatch } from '../helpers.ts';
import { createTelefericoDeGaiaPalette, type TelefericoDeGaiaPalette } from './telefericoDeGaiaTextures.ts';

// ---------- TYPES
interface BoxOpts {
  ry?: number;
  rx?: number;
  rz?: number;
  tileU?: number;
  tileV?: number;
  shadow?: boolean;
  name?: string;
}

interface InstBox {
  p: [number, number, number];
  s: [number, number, number];
  ry?: number;
  rx?: number;
  rz?: number;
}

interface InstCyl {
  p: [number, number, number];
  r: number;
  h: number;
  axis?: 'x' | 'y' | 'z';
}

interface PylonSpec {
  x: number;
  z: number;
  groundY: number;
  cableY: number;
  inSlope: number;
  outSlope: number;
  flag: boolean;
  mast: boolean;
}

// ---------- CONSTANTS
const LOWER_LON = -8.61621;
const LOWER_LAT = 41.137333;
const UPPER_LON = -8.609599;
const UPPER_LAT = 41.137912;
const PYLON_COORDS: Array<[number, number]> = [
  [-8.615989, 41.137351],
  [-8.614531, 41.137479],
  [-8.60985, 41.137878],
];
const PYLON_HEIGHTS = [13.6, 32.4, 11.4];

const STRAND_HALF = 2.8;
const WHEEL_R = 2.8;
const L_PLAT = 4.7;
const U_PLAT = 0.4;
const CABLE_ABOVE = 5.0;
const L_HX = 11.0;
const L_HZ = 6.8;
const U_HX = 14.5;
const U_HZ = 9.0;
const L_WHEEL_X = -8.0;
const U_WHEEL_LOCAL = 10.5;
const SAG_COEF = 0.000055;
const CABIN_FLOOR_DROP = 4.8;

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
    if (nx >= ny && nx >= nz) uv.setXY(i, pz / tileU, py / tileV);
    else if (nz >= ny && nz >= nx) uv.setXY(i, px / tileU, py / tileV);
    else uv.setXY(i, px / tileU, pz / tileU);
  }
  uv.needsUpdate = true;
}

function addBox(
  parent: THREE.Object3D,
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
  if (opts.tileU !== undefined || opts.tileV !== undefined) {
    applyWorldBoxUVs(geom, opts.tileU ?? 5.5, opts.tileV ?? 3.6);
  }
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(opts.rx ?? 0, opts.ry ?? 0, opts.rz ?? 0);
  mesh.castShadow = opts.shadow ?? true;
  mesh.receiveShadow = true;
  if (opts.name) mesh.name = opts.name;
  parent.add(mesh);
  return mesh;
}

function addCyl(
  parent: THREE.Object3D,
  rTop: number,
  rBot: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  opts: { seg?: number; rx?: number; ry?: number; rz?: number; shadow?: boolean; name?: string } = {}
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, opts.seg ?? 14), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(opts.rx ?? 0, opts.ry ?? 0, opts.rz ?? 0);
  mesh.castShadow = opts.shadow ?? true;
  mesh.receiveShadow = true;
  if (opts.name) mesh.name = opts.name;
  parent.add(mesh);
  return mesh;
}

function addTorus(
  parent: THREE.Object3D,
  radius: number,
  tube: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  opts: { rx?: number; ry?: number; tubeSeg?: number; radSeg?: number; shadow?: boolean } = {}
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, opts.radSeg ?? 8, opts.tubeSeg ?? 40),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.rotation.set(opts.rx ?? Math.PI / 2, opts.ry ?? 0, 0);
  mesh.castShadow = opts.shadow ?? true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addPlane(
  parent: THREE.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  ry = 0,
  rx = 0,
  name?: string
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, 0);
  mesh.castShadow = false;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function instBoxes(
  parent: THREE.Object3D,
  mat: THREE.Material,
  items: InstBox[],
  cast = true
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, Math.max(1, items.length));
  mesh.count = items.length;
  const d = new THREE.Object3D();
  items.forEach((it, i) => {
    d.position.set(it.p[0], it.p[1], it.p[2]);
    d.rotation.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
    d.scale.set(it.s[0], it.s[1], it.s[2]);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function instCylinders(
  parent: THREE.Object3D,
  mat: THREE.Material,
  items: InstCyl[],
  seg = 12,
  cast = true
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1, 1, seg),
    mat,
    Math.max(1, items.length)
  );
  mesh.count = items.length;
  const d = new THREE.Object3D();
  items.forEach((it, i) => {
    d.position.set(it.p[0], it.p[1], it.p[2]);
    d.rotation.set(it.axis === 'z' ? Math.PI / 2 : 0, 0, it.axis === 'x' ? Math.PI / 2 : 0);
    const s = it.axis === 'y' || it.axis === undefined ? [it.r, it.h, it.r] : [it.r, it.h, it.r];
    d.scale.set(s[0], s[1], s[2]);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function roundedPrismGeometry(w: number, d: number, r: number, h: number): THREE.ExtrudeGeometry {
  const geom = new THREE.ExtrudeGeometry(roundedRectShape(w, d, r), {
    depth: h,
    bevelEnabled: false,
    curveSegments: 7,
  });
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

function addPrism(
  parent: THREE.Object3D,
  w: number,
  d: number,
  r: number,
  h: number,
  x: number,
  yBottom: number,
  z: number,
  mat: THREE.Material,
  shadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(roundedPrismGeometry(w, d, r, h), mat);
  mesh.position.set(x, yBottom, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// ---------- SHARED COMPONENT BUILDERS

function addBench(parent: THREE.Object3D, p: TelefericoDeGaiaPalette, x: number, y: number, z: number, ry = 0): void {
  const b = new THREE.Group();
  b.position.set(x, y, z);
  b.rotation.y = ry;
  addBox(b, 2.2, 0.08, 0.52, 0, 0.46, 0, p.wood);
  addBox(b, 2.2, 0.46, 0.07, 0, 0.74, -0.26, p.wood);
  for (const sx of [-0.85, 0.85]) {
    addBox(b, 0.07, 0.45, 0.5, sx, 0.225, 0, p.steelDark);
    addBox(b, 0.07, 0.5, 0.07, sx, 0.6, -0.27, p.steelDark);
  }
  parent.add(b);
}

function addTicketMachine(
  parent: THREE.Object3D,
  p: TelefericoDeGaiaPalette,
  x: number,
  y: number,
  z: number,
  ry: number
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  addBox(g, 0.64, 1.92, 0.86, 0, 0.96, 0, p.steelDark);
  addBox(g, 0.7, 0.08, 0.92, 0, 0.04, 0, p.cabinDark);
  addBox(g, 0.56, 0.42, 0.04, 0, 1.46, 0.44, p.cabinDark);
  addPlane(g, 0.48, 0.34, 0, 1.46, 0.466, p.ticketScreen);
  addBox(g, 0.44, 0.16, 0.05, 0, 1.06, 0.44, p.cabinSilver);
  addBox(g, 0.26, 0.3, 0.04, 0.08, 0.72, 0.445, p.steelRed);
  addPlane(g, 0.2, 0.05, 0, 1.82, 0.437, p.light);
  parent.add(g);
}

function addBullwheel(
  parent: THREE.Object3D,
  p: TelefericoDeGaiaPalette,
  cx: number,
  cableY: number,
  cz: number,
  R: number,
  drive: boolean
): void {
  const ringY = cableY - 0.24;
  addTorus(parent, R - 0.1, 0.16, cx, ringY, cz, p.steelRed, { tubeSeg: 44 });
  addTorus(parent, R + 0.06, 0.055, cx, ringY - 0.06, cz, p.rubber, { tubeSeg: 44 });
  // Wide spokes + web
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const mid = (R - 0.45) * 0.5;
    addBox(parent, R - 0.55, 0.12, 0.42, cx + Math.cos(a) * mid, ringY, cz + Math.sin(a) * mid, p.steelRed, {
      ry: -a,
    });
  }
  addCyl(parent, 0.46, 0.46, 0.62, cx, ringY - 0.05, cz, p.steelRed, { seg: 16 });
  addCyl(parent, 0.24, 0.24, 1.25, cx, ringY - 0.62, cz, p.steelDark, { seg: 12 });
  // Carriage cradle
  for (const sz of [-1.5, 1.5]) {
    addBox(parent, 5.6, 0.26, 0.3, cx - 0.4, ringY - 1.05, cz + sz, p.steelRed);
  }
  for (const sx of [-2.9, 0, 2.6]) {
    addBox(parent, 0.28, 0.24, 3.3, cx + sx - 0.4, ringY - 1.05, cz, p.steelRed);
  }
  for (const sz of [-1.5, 1.5]) {
    for (const sx of [-2.6, -1.2, 0.2, 1.6]) {
      addCyl(parent, 0.16, 0.16, 0.22, cx + sx - 0.4, ringY - 0.78, cz + sz, p.steelDark, {
        rx: Math.PI / 2,
        seg: 10,
      });
    }
  }
  if (!drive) {
    // Hydraulic tensioning cylinders behind the lower bullwheel
    for (const sz of [-1.5, 1.5]) {
      addCyl(parent, 0.24, 0.24, 1.25, cx - 2.85, ringY - 1.05, cz + sz, p.steelGalv, { rz: Math.PI / 2, seg: 12 });
      addCyl(parent, 0.11, 0.11, 1.5, cx - 1.55, ringY - 1.05, cz + sz, p.steelWhite, { rz: Math.PI / 2, seg: 10 });
      addBox(parent, 0.5, 0.6, 0.55, cx - 3.6, ringY - 1.05, cz + sz, p.concreteDark);
    }
  } else {
    // Drive: vertical shaft, gearbox, brake disc and electric motor
    addCyl(parent, 0.26, 0.26, 1.7, cx, ringY - 1.72, cz, p.steelDark, { seg: 12 });
    addBox(parent, 1.7, 1.25, 1.4, cx + 1.0, ringY - 2.55, cz, p.steelBlue);
    addCyl(parent, 0.62, 0.62, 0.12, cx + 1.0, ringY - 1.86, cz, p.steelDark, { seg: 20 });
    addCyl(parent, 0.46, 0.46, 1.55, cx + 2.65, ringY - 2.55, cz, p.steelDark, { rz: Math.PI / 2, seg: 16 });
    addBox(parent, 0.8, 0.5, 0.7, cx + 2.1, ringY - 2.55, cz + 0.95, p.steelBlue);
  }
}

function addStationTrack(
  parent: THREE.Object3D,
  p: TelefericoDeGaiaPalette,
  tires: InstCyl[],
  x0: number,
  x1: number,
  z: number,
  cableY: number
): void {
  const len = x1 - x0;
  const mid = (x0 + x1) * 0.5;
  addBox(parent, len, 0.16, 0.36, mid, cableY + 0.68, z, p.steelGalv);
  addBox(parent, len, 0.1, 0.18, mid, cableY + 0.56, z, p.steelDark);
  const nH = Math.max(2, Math.round(len / 1.9));
  for (let i = 0; i < nH; i++) {
    const hx = x0 + 0.3 + ((len - 0.6) * i) / (nH - 1);
    addBox(parent, 0.1, 0.36, 0.16, hx, cableY + 0.44, z, p.steelGalv);
  }
  for (const ex of [x0 - 0.16, x1 + 0.16]) {
    addCyl(parent, 0.4, 0.4, 0.15, ex, cableY + 0.1, z, p.steelDark, { rx: Math.PI / 2, seg: 18 });
    addCyl(parent, 0.16, 0.16, 0.22, ex, cableY + 0.1, z, p.steelGalv, { rx: Math.PI / 2, seg: 10 });
  }
  const nT = Math.floor((len - 0.9) / 0.52);
  for (let i = 0; i < nT; i++) {
    const tx = x0 + 0.55 + i * ((len - 1.1) / Math.max(1, nT - 1));
    for (const dz of [-0.2, 0.2]) {
      tires.push({ p: [tx, cableY + 0.26, z + dz], r: 0.2, h: 0.14, axis: 'z' });
    }
  }
}

function addPlatformRailings(
  parent: THREE.Object3D,
  p: TelefericoDeGaiaPalette,
  lines: Array<{ z: number; segs: Array<[number, number]> }>,
  plat: number
): void {
  const glass: InstBox[] = [];
  const rails: InstBox[] = [];
  const posts: InstBox[] = [];
  const shoes: InstBox[] = [];
  for (const line of lines) {
    for (const [xa, xb] of line.segs) {
      const len = xb - xa;
      const mid = (xa + xb) * 0.5;
      glass.push({ p: [mid, plat + 0.64, line.z], s: [len - 0.08, 1.02, 0.035] });
      rails.push({ p: [mid, plat + 1.18, line.z], s: [len, 0.055, 0.075] });
      shoes.push({ p: [mid, plat + 0.08, line.z], s: [len, 0.12, 0.12] });
      const n = Math.max(2, Math.round(len / 1.7));
      for (let i = 0; i <= n; i++) {
        const px = xa + (len * i) / n;
        posts.push({ p: [px, plat + 0.62, line.z], s: [0.075, 1.24, 0.075] });
      }
    }
  }
  instBoxes(parent, p.glassRail, glass, false);
  instBoxes(parent, p.steelGalv, rails);
  instBoxes(parent, p.steelDark, posts);
  instBoxes(parent, p.steelDark, shoes);
}

function addLinearLights(parent: THREE.Object3D, p: TelefericoDeGaiaPalette, xs: number[], zs: number[], y: number): void {
  const items: InstBox[] = [];
  for (const x of xs) {
    for (const z of zs) {
      items.push({ p: [x, y, z], s: [2.3, 0.08, 0.22] });
    }
  }
  instBoxes(parent, p.light, items, false);
}

// ---------- LOWER STATION (CAIS DE GAIA - TENSION)

function buildLowerStation(p: TelefericoDeGaiaPalette): THREE.Group {
  const g = new THREE.Group();
  g.name = 'teleferico-lower-station';
  const PLAT = L_PLAT;
  const CABY = PLAT + CABLE_ABOVE;
  const CEIL = 9.1;
  const HX = L_HX;
  const HZ = L_HZ;

  // --- Board-formed concrete keel, wing walls and plinth
  addBox(g, 14.4, 10.4, 6.8, 0, -1.0, 0, p.concrete, { tileU: 5.6, tileV: 3.6 });
  for (const sx of [-1, 1]) {
    addBox(g, 1.0, 8.8, 9.0, sx * 7.9, -0.4, 0, p.concrete, { tileU: 5.6, tileV: 3.6 });
    addBox(g, 1.3, 1.2, 9.4, sx * 7.9, 4.0, 0, p.concreteSmooth, { tileU: 5.6, tileV: 3.6 });
  }
  // Slim steel posts at the platform corners (under the console ends)
  const posts: InstBox[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) posts.push({ p: [sx * 10.25, 2.06, sz * 6.0], s: [0.26, 4.12, 0.26] });
  }
  instBoxes(g, p.steelGalv, posts);

  // --- Ground floor ticket hall (glazed perimeter around the concrete keel)
  addBox(g, 20.9, 0.14, 12.8, 0, 0.13, 0, p.floorHall, { tileU: 4.2, tileV: 4.2 });
  addBox(g, 21.0, 0.08, 12.7, 0, 4.1, 0, p.steelDark);
  // Glass storefront, mullions and doors
  for (const sz of [-1, 1]) {
    addBox(g, 20.7, 3.85, 0.06, 0, 2.12, sz * 6.3, p.glass, { shadow: false });
    addBox(g, 20.8, 0.14, 0.16, 0, 0.24, sz * 6.3, p.cabinDark);
    addBox(g, 20.8, 0.12, 0.16, 0, 3.96, sz * 6.3, p.cabinDark);
    for (let x = -10.2; x <= 10.21; x += 2.55) {
      addBox(g, 0.1, 3.85, 0.14, x, 2.12, sz * 6.3, p.cabinDark);
    }
  }
  for (const sx of [-1, 1]) {
    addBox(g, 0.06, 3.85, 12.5, sx * 10.38, 2.12, 0, p.glass, { shadow: false });
    addBox(g, 0.16, 0.14, 12.6, sx * 10.38, 0.24, 0, p.cabinDark);
    addBox(g, 0.16, 0.12, 12.6, sx * 10.38, 3.96, 0, p.cabinDark);
    for (let z = -5.1; z <= 5.11; z += 2.55) {
      addBox(g, 0.14, 3.85, 0.1, sx * 10.38, 2.12, z, p.cabinDark);
    }
    // Entrance door frame between the keel and the end wall
    addBox(g, 0.22, 3.2, 2.3, sx * 10.44, 1.74, 0, p.cabinDark);
    addBox(g, 0.1, 2.9, 0.95, sx * 10.5, 1.66, -0.5, p.glass, { shadow: false });
    addBox(g, 0.1, 2.9, 0.95, sx * 10.5, 1.66, 0.5, p.glass, { shadow: false });
    addBox(g, 0.06, 0.85, 0.06, sx * 10.58, 1.65, -0.14, p.steelWhite);
    addBox(g, 0.06, 0.85, 0.06, sx * 10.58, 1.65, 0.14, p.steelWhite);
  }
  // Ticket counter on the keel north face
  addBox(g, 6.0, 1.04, 0.64, -2.5, 0.72, -3.06, p.concreteSmooth, { tileU: 3.5, tileV: 3.0 });
  addBox(g, 6.2, 0.08, 0.78, -2.5, 1.28, -3.04, p.wood);
  addBox(g, 6.2, 0.06, 0.1, -2.5, 1.34, -2.68, p.steelGalv);
  for (const wx of [-4.6, -2.5, -0.4]) {
    addBox(g, 1.08, 1.24, 0.08, wx, 2.12, -3.36, p.cabinDark);
    addBox(g, 0.92, 1.08, 0.05, wx, 2.12, -3.3, p.warmWindow);
    addBox(g, 1.0, 0.05, 0.3, wx, 1.36, -2.95, p.steelGalv);
  }
  addBox(g, 5.8, 1.2, 0.04, -2.5, 1.92, -2.98, p.glassRail, { shadow: false });
  for (const px of [-5.35, -3.6, -1.5, 0.35, 1.2]) {
    addBox(g, 0.06, 1.24, 0.08, px, 1.92, -2.98, p.steelGalv);
  }
  addBox(g, 5.85, 0.06, 0.09, -2.5, 2.54, -2.98, p.steelGalv);
  addPlane(g, 3.3, 0.69, -2.5, 3.28, -3.34, p.signTickets);
  // Info board on the keel south face
  addBox(g, 2.7, 1.72, 0.08, 2.2, 2.25, 3.38, p.cabinDark);
  addPlane(g, 2.5, 1.56, 2.2, 2.25, 3.43, p.infoBoard);
  // Ticket machines on the east side of the keel
  addTicketMachine(g, p, 7.52, 0.2, -1.55, Math.PI / 2);
  addTicketMachine(g, p, 7.52, 0.2, 1.55, Math.PI / 2);
  // Benches in the north strip
  addBench(g, p, 4.4, 0.2, -5.72, 0);
  addBench(g, p, 7.3, 0.2, -5.72, 0);
  // Logo and info screen on the keel east face
  addPlane(g, 1.35, 1.35, 7.28, 2.85, 0.0, p.logoSign, Math.PI / 2);
  addBox(g, 0.08, 1.6, 2.4, 7.26, 2.2, -2.2, p.cabinDark);
  addPlane(g, 2.2, 1.4, 7.31, 2.2, -2.2, p.infoBoard, Math.PI / 2);
  // Ticket hall downlights
  addLinearLights(g, p, [-8, -4.4, -0.8, 2.8, 6.4], [-4.85, 4.85], 4.0);

  // --- Stair from the ticket hall up to the platform (south strip)
  const stairSteps: InstBox[] = [];
  const stairN = 23;
  const stairRise = (PLAT - 0.2) / stairN;
  const stairRun = 0.278;
  const stairX0 = -1.62;
  for (let i = 0; i < stairN; i++) {
    const topY = 0.2 + stairRise * (i + 1);
    stairSteps.push({
      p: [stairX0 + stairRun * (i + 0.5), topY - stairRise * 0.5, 4.85],
      s: [stairRun + 0.02, stairRise, 1.45],
    });
  }
  instBoxes(g, p.concreteSmooth, stairSteps);
  // Stair stringers and glass balustrade
  addBox(g, 0.18, 0.4, 1.5, stairX0 - 0.12, 0.35, 4.85, p.steelDark);
  addBox(g, 6.6, 0.06, 0.08, 1.48, 2.75, 4.08, p.steelGalv, { rz: 0.61 });
  addBox(g, 6.6, 1.0, 0.04, 1.48, 3.0, 4.05, p.glassRail, { rz: 0.61, shadow: false });
  for (const px of [-1.85, 4.95]) {
    addBox(g, 0.08, 1.08, 0.08, px, 2.46, 4.05, p.steelGalv);
  }
  // Ceiling edge around the stair opening
  addBox(g, 7.0, 0.14, 0.12, 1.48, 2.86, 6.72, p.steelGalv);

  // --- Platform slab with the stair opening
  addBox(g, 22.0, 0.55, 10.65, 0, PLAT - 0.275, -1.475, p.floorPlatform, { tileU: 3.4, tileV: 3.4 });
  addBox(g, 9.1, 0.55, 2.95, -6.45, PLAT - 0.275, 5.325, p.floorPlatform, { tileU: 3.4, tileV: 3.4 });
  addBox(g, 6.05, 0.55, 2.95, 7.975, PLAT - 0.275, 5.325, p.floorPlatform, { tileU: 3.4, tileV: 3.4 });
  // Dark fascia strips
  addBox(g, 22.2, 0.22, 0.12, 0, PLAT - 0.38, -HZ - 0.02, p.steelDark);
  addBox(g, 22.2, 0.22, 0.12, 0, PLAT - 0.38, HZ + 0.02, p.steelDark);
  for (const sx of [-1, 1]) {
    addBox(g, 0.12, 0.22, 13.75, sx * (HX + 0.02), PLAT - 0.38, 0, p.steelDark);
  }
  // Yellow safety lines on the platform edge
  const yellow: InstBox[] = [];
  for (const z of [-1.62, 1.62, -3.95, 3.95]) {
    yellow.push({ p: [0, PLAT + 0.012, z], s: [21.2, 0.016, 0.11] });
  }
  instBoxes(g, p.yellow, yellow, false);

  // --- Upper hall glazing, steel frame, ceiling and roof
  addBox(g, 21.9, 4.45, 0.06, 0, PLAT + 2.24, -HZ + 0.08, p.glass, { shadow: false });
  addBox(g, 21.9, 4.45, 0.06, 0, PLAT + 2.24, HZ - 0.08, p.glass, { shadow: false });
  addBox(g, 0.06, 4.45, 13.4, -HX + 0.08, PLAT + 2.24, 0, p.glass, { shadow: false });
  addBox(g, 0.06, 4.45, 13.4, HX - 0.08, PLAT + 2.24, 0, p.glass, { shadow: false });
  const cols: InstBox[] = [];
  for (const cx of [-8.25, -2.75, 2.75, 8.25]) {
    for (const sz of [-1, 1]) cols.push({ p: [cx, PLAT + 2.2, sz * 6.22], s: [0.28, 4.4, 0.28] });
  }
  for (const sz of [-1, 1]) cols.push({ p: [10.55, PLAT + 2.2, sz * 3.3], s: [0.28, 4.4, 0.28] });
  instBoxes(g, p.steelGalv, cols);
  // Ceiling deck, beams and roof slab
  addBox(g, 22.3, 0.12, 13.8, 0, CEIL + 0.24, 0, p.ceilingDeck, { tileU: 3.2, tileV: 3.2 });
  const beams: InstBox[] = [];
  for (const bx of [-8.25, -4.12, 0, 4.12, 8.25]) {
    beams.push({ p: [bx, CEIL - 0.06, 0], s: [0.26, 0.46, 13.5] });
  }
  for (const bz of [-2.8, 0, 2.8]) {
    beams.push({ p: [0, CEIL + 0.02, bz], s: [21.9, 0.3, 0.28] });
  }
  instBoxes(g, p.steelGalv, beams);
  addBox(g, 22.8, 0.34, 14.0, 0, 9.76, 0, p.aluminum);
  addBox(g, 22.9, 0.24, 0.1, 0, 9.7, -7.05, p.steelDark);
  addBox(g, 22.9, 0.24, 0.1, 0, 9.7, 7.05, p.steelDark);
  addBox(g, 0.1, 0.24, 14.1, -11.45, 9.7, 0, p.steelDark);
  addBox(g, 0.1, 0.24, 14.1, 11.45, 9.7, 0, p.steelDark);
  // Roof plant
  addBox(g, 2.1, 0.9, 1.4, -4.2, 10.38, -3.0, p.steelGalv);
  addBox(g, 0.5, 0.06, 1.0, 2.2, 10.0, 2.6, p.steelDark);
  addBox(g, 2.1, 0.9, 1.4, 4.8, 10.38, 2.6, p.steelGalv);
  // Vertical aluminium fins around the hall (instanced)
  const fins: InstBox[] = [];
  const finBottom = PLAT - 0.72;
  const finTop = 11.3;
  const finH = finTop - finBottom;
  const finMid = (finTop + finBottom) * 0.5;
  for (let x = -10.85; x <= 10.86; x += 0.62) {
    fins.push({ p: [x, finMid, -6.98], s: [0.085, finH, 0.46] });
    fins.push({ p: [x, finMid, 6.98], s: [0.085, finH, 0.46] });
  }
  for (let z = -6.72; z <= 6.73; z += 0.62) {
    fins.push({ p: [-11.22, finMid, z], s: [0.46, finH, 0.085] });
    fins.push({ p: [11.22, finMid, z], s: [0.46, finH, 0.085] });
  }
  instBoxes(g, p.aluminum, fins);

  // --- Platform barriers and safety lines
  const segs: Array<[number, number]> = [
    [-10.4, -7.2],
    [-3.3, 3.3],
    [7.2, 10.4],
  ];
  addPlatformRailings(
    g,
    p,
    [
      { z: -1.52, segs },
      { z: 1.52, segs },
      { z: -4.05, segs },
      { z: 4.05, segs },
    ],
    PLAT
  );

  // --- Sheave trains, bullwheel and cable machinery
  const tires: InstCyl[] = [];
  addStationTrack(g, p, tires, L_WHEEL_X + WHEEL_R + 0.3, 10.75, -STRAND_HALF, CABY);
  addStationTrack(g, p, tires, L_WHEEL_X + WHEEL_R + 0.3, 10.75, STRAND_HALF, CABY);
  instCylinders(g, p.rubber, tires, 10);
  addBullwheel(g, p, L_WHEEL_X, CABY, 0, WHEEL_R, false);

  // Entry portal frame at the east face
  addBox(g, 0.35, 0.55, 10.4, HX - 0.2, CABY + 1.85, 0, p.steelGalv);
  for (const sz of [-1, 1]) {
    addBox(g, 0.35, 3.9, 0.35, HX - 0.2, CABY - 0.05, sz * 5.1, p.steelGalv);
  }

  // --- Interior lighting and signage
  addLinearLights(g, p, [-8, -4, 0, 4, 8], [-3.8, 3.8], CEIL - 0.16);
  addLinearLights(g, p, [-6, 0, 6], [0], CEIL - 0.16);
  // Hanging station name sign
  addPlane(g, 5.8, 0.98, 2.0, 7.35, 0, p.signLower);
  addBox(g, 0.05, 0.05, 0.05, 0, 7.8, 0, p.steelGalv);
  for (const sx of [-0.4, 4.4]) {
    addCyl(g, 0.02, 0.02, 1.6, sx, 8.3, 0, p.steelGalv, { seg: 6 });
  }
  addPlane(g, 1.45, 1.45, 9.85, 7.55, 0, p.logoSign, Math.PI / 2);
  addCyl(g, 0.02, 0.02, 1.0, 9.85, 8.27, 0, p.steelGalv, { seg: 6 });
  // Exterior station signage on the east crown
  addPlane(g, 5.8, 0.98, HX + 0.47, 10.5, 0, p.signInfo, Math.PI / 2);
  addPlane(g, 4.8, 0.86, -HX - 0.47, 10.2, 0, p.signLower, -Math.PI / 2);
  // Contact wiring conduits under the platform
  addCyl(g, 0.05, 0.05, 14.4, 0, 3.92, -3.4, p.steelGalv, { rz: Math.PI / 2, seg: 6 });
  addCyl(g, 0.05, 0.05, 14.4, 0, 3.92, 3.4, p.steelGalv, { rz: Math.PI / 2, seg: 6 });

  return g;
}

// ---------- UPPER STATION (JARDIM DO MORRO - DRIVE)

function buildUpperStation(p: TelefericoDeGaiaPalette): THREE.Group {
  const g = new THREE.Group();
  g.name = 'teleferico-upper-station';
  const PLAT = U_PLAT;
  const CABY = PLAT + CABLE_ABOVE; // 5.4
  const CEIL = 8.55;
  const HX = U_HX;
  const HZ = U_HZ;
  const WT = 0.65;
  const WALL_TOP = 15.4;
  const ROOF_TOP = 15.95;
  const BOT = -7;

  // --- Floor slab and inner finished floor
  addBox(g, 29.0, 6.6, 18.0, 0, PLAT - 0.3 - 3.3, 0, p.concrete, { tileU: 6.0, tileV: 3.8 });
  addBox(g, 28.8, 0.1, 17.8, 0, PLAT - 0.05, 0, p.floorPlatform, { tileU: 3.4, tileV: 3.4 });

  // --- NORTH WALL (river side) with three recessed glazed bays and balconies
  const nz = -(HZ - WT * 0.5);
  addBox(g, 29.0, 9.2, WT, 0, -7 + 4.6, nz, p.concrete, { tileU: 6.0, tileV: 3.8 }); // base -7..2.2
  addBox(g, 29.0, WALL_TOP - 7.4, WT, 0, (WALL_TOP + 7.4) * 0.5, nz, p.concrete, { tileU: 6.0, tileV: 3.8 }); // header
  const nPiers: Array<[number, number]> = [
    [-14.5, -11.2],
    [-5.8, -2.7],
    [2.7, 5.8],
    [11.2, 14.5],
  ];
  for (const [xa, xb] of nPiers) {
    addBox(g, xb - xa, 5.4, WT, (xa + xb) * 0.5, 4.7, nz, p.concrete, { tileU: 6.0, tileV: 3.8 });
  }
  const winX = [-8.5, 0, 8.5];
  const mullions: InstBox[] = [];
  const balconyGlass: InstBox[] = [];
  const balconySlab: InstBox[] = [];
  const balconyPosts: InstBox[] = [];
  for (const wx of winX) {
    addBox(g, 5.4, 5.4, 0.07, wx, 4.7, nz + 0.14, p.glass, { shadow: false });
    for (const dx of [-1.8, 0, 1.8]) mullions.push({ p: [wx + dx, 4.7, nz + 0.2], s: [0.1, 5.4, 0.14] });
    // Balcony on north face
    balconySlab.push({ p: [wx, 2.08, -9.36], s: [5.9, 0.24, 1.0] });
    balconyGlass.push({ p: [wx, 2.68, -9.8], s: [5.65, 0.95, 0.04] });
    for (const dx of [-2.7, 0, 2.7]) balconyPosts.push({ p: [wx + dx, 2.52, -9.8], s: [0.07, 1.02, 0.07] });
  }
  instBoxes(g, p.cabinDark, mullions);
  instBoxes(g, p.concreteSmooth, balconySlab);
  instBoxes(g, p.glassRail, balconyGlass, false);
  instBoxes(g, p.steelGalv, balconyPosts);

  // --- SOUTH WALL (hillside / Jardim do Morro entrance) with two bays, central door and transom
  const sz0 = HZ - WT * 0.5;
  for (const sx of [-1, 1]) {
    addBox(g, 12.5, 9.2, WT, sx * 8.25, -2.4, sz0, p.concrete, { tileU: 6.0, tileV: 3.8 });
  }
  addBox(g, 29.0, WALL_TOP - 7.4, WT, 0, (WALL_TOP + 7.4) * 0.5, sz0, p.concrete, { tileU: 6.0, tileV: 3.8 });
  const sPiers: Array<[number, number]> = [
    [-14.5, -11.2],
    [-5.8, -2.0],
    [2.0, 5.8],
    [11.2, 14.5],
  ];
  for (const [xa, xb] of sPiers) {
    addBox(g, xb - xa, 5.4, WT, (xa + xb) * 0.5, 4.7, sz0, p.concrete, { tileU: 6.0, tileV: 3.8 });
  }
  // Wall band above the door (3.78..7.4) with a tall transom window
  addBox(g, 4.0, 0.44, WT, 0, 4.0, sz0, p.concrete, { tileU: 6.0, tileV: 3.8 });
  addBox(g, 4.0, 0.3, WT, 0, 7.25, sz0, p.concrete, { tileU: 6.0, tileV: 3.8 });
  addBox(g, 3.6, 2.9, 0.07, 0, 5.65, sz0 - 0.14, p.glass, { shadow: false });
  for (const dx of [-1.1, 0, 1.1]) mullions.push({ p: [dx, 5.65, sz0 - 0.2], s: [0.1, 2.95, 0.14] });
  // South glazed bays and balconies
  for (const wx of [-8.5, 8.5]) {
    addBox(g, 5.4, 5.4, 0.07, wx, 4.7, sz0 - 0.14, p.glass, { shadow: false });
    for (const dx of [-1.8, 0, 1.8]) mullions.push({ p: [wx + dx, 4.7, sz0 - 0.2], s: [0.1, 5.4, 0.14] });
    balconySlab.push({ p: [wx, 2.08, 9.36], s: [5.9, 0.24, 1.0] });
    balconyGlass.push({ p: [wx, 2.68, 9.8], s: [5.65, 0.95, 0.04] });
    for (const dx of [-2.7, 0, 2.7]) balconyPosts.push({ p: [wx + dx, 2.52, 9.8], s: [0.07, 1.02, 0.07] });
  }
  instBoxes(g, p.steelGalv, balconyPosts);
  // Entrance doors and frame at floor level
  for (const dx of [-0.48, 0.48]) {
    addBox(g, 0.92, 3.2, 0.06, dx, PLAT + 1.6, sz0, p.glass, { shadow: false });
  }
  addBox(g, 4.1, 0.18, 0.22, 0, 3.69, sz0, p.cabinDark);
  addBox(g, 0.16, 3.3, 0.22, -1.95, PLAT + 1.65, sz0, p.cabinDark);
  addBox(g, 0.16, 3.3, 0.22, 1.95, PLAT + 1.65, sz0, p.cabinDark);
  addBox(g, 0.1, 3.3, 0.16, 0, PLAT + 1.65, sz0, p.cabinDark);
  addBox(g, 0.05, 0.9, 0.1, -0.18, PLAT + 1.5, sz0 + 0.13, p.steelWhite);
  addBox(g, 0.05, 0.9, 0.1, 0.18, PLAT + 1.5, sz0 + 0.13, p.steelWhite);
  // Entrance canopy with lighting and station sign
  addBox(g, 5.8, 0.24, 2.1, 0, 3.92, 9.55, p.concreteSmooth, { tileU: 5.0, tileV: 3.4 });
  for (const sx of [-2.45, 2.45]) {
    addBox(g, 0.2, 3.8, 0.2, sx, 1.9, 10.35, p.steelGalv);
  }
  addBox(g, 1.3, 0.05, 0.16, -1.2, 3.77, 9.75, p.light, { shadow: false });
  addBox(g, 1.3, 0.05, 0.16, 1.2, 3.77, 9.75, p.light, { shadow: false });
  addPlane(g, 5.2, 0.98, 0, 4.72, 9.62, p.signUpper);

  // --- WEST WALL with the cable portal
  const wx0 = -(HX - WT * 0.5);
  for (const sz of [-1, 1]) {
    addBox(g, WT, WALL_TOP + 7, 4.7, wx0, (WALL_TOP - 7) * 0.5, sz * 6.65, p.concrete, { tileU: 6.0, tileV: 3.8 });
  }
  addBox(g, WT, WALL_TOP - 7.8, 8.6, wx0, (WALL_TOP + 7.8) * 0.5, 0, p.concrete, { tileU: 6.0, tileV: 3.8 });
  // Protruding portal frame and buttress fins
  addBox(g, 0.4, 0.62, 9.7, -HX - 0.26, CABY + 2.66, 0, p.concreteSmooth, { tileU: 5.4, tileV: 3.4 });
  for (const sz of [-1, 1]) {
    addBox(g, 0.4, 7.6, 0.55, -HX - 0.26, 4.1, sz * 4.62, p.concreteSmooth, { tileU: 5.4, tileV: 3.4 });
    addBox(g, 0.22, 7.3, 0.22, -HX + 0.14, 4.1, sz * 4.34, p.hazard);
    addBox(g, 2.4, 20.0, 0.55, -HX - 1.0, 3.2, sz * 5.05, p.concrete, { tileU: 6.0, tileV: 3.8 });
  }

  // --- EAST WALL
  addBox(g, WT, WALL_TOP + 7, 18.0, HX - WT * 0.5, (WALL_TOP - 7) * 0.5, 0, p.concrete, { tileU: 6.0, tileV: 3.8 });
  for (const sz of [-4.4, 0, 4.4]) {
    addBox(g, 0.14, 5.2, 1.3, HX + 0.05, 5.4, sz, p.cabinDark);
    addBox(g, 0.08, 4.8, 0.95, HX + 0.12, 5.4, sz, p.glass, { shadow: false });
  }

  // --- Roof slab, belvedere railing, deck furniture and trellis canopy
  addBox(g, 30.4, 0.55, 19.6, 0, WALL_TOP + 0.275, 0, p.roofDeck, { tileU: 4.2, tileV: 4.2 });
  addBox(g, 30.6, 0.26, 0.12, 0, WALL_TOP + 0.2, -9.86, p.steelDark);
  addBox(g, 30.6, 0.26, 0.12, 0, WALL_TOP + 0.2, 9.86, p.steelDark);
  addBox(g, 0.12, 0.26, 19.8, -15.26, WALL_TOP + 0.2, 0, p.steelDark);
  addBox(g, 0.12, 0.26, 19.8, 15.26, WALL_TOP + 0.2, 0, p.steelDark);
  // Belvedere glass balustrade
  const railGlass: InstBox[] = [];
  const railPosts: InstBox[] = [];
  const railBars: InstBox[] = [];
  const addRailRun = (x0: number, z0: number, x1: number, z1: number, alongX: boolean, len: number): void => {
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const y = ROOF_TOP;
    if (alongX) {
      railGlass.push({ p: [cx, y + 0.58, cz], s: [len - 0.15, 1.0, 0.04] });
      railBars.push({ p: [cx, y + 1.12, cz], s: [len, 0.06, 0.08] });
      for (let i = 0; i <= 2; i++) railPosts.push({ p: [x0 + ((x1 - x0) * i) / 2, y + 0.56, cz], s: [0.07, 1.12, 0.07] });
    } else {
      railGlass.push({ p: [cx, y + 0.58, cz], s: [0.04, 1.0, len - 0.15] });
      railBars.push({ p: [cx, y + 1.12, cz], s: [0.08, 0.06, len] });
      for (let i = 0; i <= 2; i++) railPosts.push({ p: [cx, y + 0.56, z0 + ((z1 - z0) * i) / 2], s: [0.07, 1.12, 0.07] });
    }
  };
  for (let i = 0; i < 6; i++) addRailRun(-15.15 + i * 5.05, -9.82, -10.1 + i * 5.05, -9.82, true, 5.05);
  for (let i = 0; i < 5; i++) addRailRun(-10.1 + i * 5.05, 9.82, -5.05 + i * 5.05, 9.82, true, 5.05);
  for (let i = 0; i < 4; i++) {
    addRailRun(-15.15, -9.82 + i * 4.91, -15.15, -4.91 + i * 4.91, false, 4.91);
    addRailRun(15.15, -9.82 + i * 4.91, 15.15, -4.91 + i * 4.91, false, 4.91);
  }
  instBoxes(g, p.glassRail, railGlass, false);
  instBoxes(g, p.steelGalv, railBars);
  instBoxes(g, p.steelGalv, railPosts);
  // Roof deck furniture
  for (const bx of [-5.2, 5.2]) {
    addBench(g, p, bx, ROOF_TOP, -0.4, -Math.PI / 2);
  }
  const planters: InstBox[] = [];
  for (const bx of [-11.5, -2.0, 7.5]) {
    planters.push({ p: [bx, ROOF_TOP + 0.28, -8.3], s: [1.9, 0.56, 0.62] });
  }
  instBoxes(g, p.concreteSmooth, planters);
  const shrubs: InstBox[] = [];
  for (const bx of [-11.5, -2.0, 7.5]) {
    for (const dx of [-0.6, 0, 0.6]) {
      shrubs.push({ p: [bx + dx, ROOF_TOP + 0.82, -8.3], s: [0.62, 0.62, 0.56] });
    }
  }
  instBoxes(g, p.foliage, shrubs);
  // White steel trellis canopy (pergola)
  const trellisPosts: InstBox[] = [];
  for (const px of [-9, -3, 3, 9]) {
    for (const pz of [-5, 5]) trellisPosts.push({ p: [px, ROOF_TOP + 1.45, pz], s: [0.17, 2.9, 0.17] });
  }
  instBoxes(g, p.steelWhite, trellisPosts);
  for (const pz of [-5, 5]) {
    addBox(g, 18.8, 0.2, 0.2, 0, ROOF_TOP + 2.98, pz, p.steelWhite);
  }
  const slats: InstBox[] = [];
  for (let x = -9.2; x <= 9.21; x += 0.62) {
    slats.push({ p: [x, ROOF_TOP + 3.1, 0], s: [0.06, 0.1, 10.5] });
  }
  instBoxes(g, p.steelWhite, slats);
  // Roof mechanical plant
  addBox(g, 4.4, 1.5, 2.8, 10.4, ROOF_TOP + 0.75, -6.4, p.steelGalv);
  addBox(g, 3.7, 0.36, 0.08, 10.4, ROOF_TOP + 1.0, -4.96, p.cabinDark);
  addCyl(g, 0.28, 0.28, 0.8, -11.8, ROOF_TOP + 0.4, 4.8, p.steelGalv, { seg: 12 });
  addCyl(g, 0.28, 0.28, 0.8, -9.2, ROOF_TOP + 0.4, 4.8, p.steelGalv, { seg: 12 });

  // --- West lower annex wing (south-west of the cable portal so the cable stays clear)
  addBox(g, 9.0, 15.6, 6.4, -19.0, 0.8, 8.8, p.concrete, { tileU: 6.0, tileV: 3.8 });
  addBox(g, 9.7, 0.42, 7.0, -19.0, 8.82, 8.8, p.roofDeck, { tileU: 4.2, tileV: 4.2 });
  // Big recessed opening on annex west face
  addBox(g, 0.5, 5.4, 4.8, -23.35, 3.6, 8.8, p.cabinDark);
  addBox(g, 0.08, 4.6, 4.0, -23.62, 3.6, 8.8, p.glass, { shadow: false });
  addBox(g, 0.2, 4.9, 0.24, -23.66, 3.6, 6.5, p.concreteSmooth);
  addBox(g, 0.2, 4.9, 0.24, -23.66, 3.6, 11.1, p.concreteSmooth);
  addBox(g, 0.2, 0.24, 4.8, -23.66, 6.1, 8.8, p.concreteSmooth);
  addBox(g, 0.2, 0.24, 4.8, -23.66, 1.0, 8.8, p.concreteSmooth);
  // Annex roof terrace railing
  const annexGlass: InstBox[] = [];
  const annexPosts: InstBox[] = [];
  for (let i = 0; i < 2; i++) {
    annexGlass.push({ p: [-23.72, 9.6, 7.3 + i * 3.0], s: [0.04, 0.95, 2.8] });
    annexPosts.push({ p: [-23.72, 9.1, 5.9 + i * 3.0], s: [0.07, 1.0, 0.07] });
  }
  annexPosts.push({ p: [-23.72, 9.1, 11.9], s: [0.07, 1.0, 0.07] });
  for (let i = 0; i < 3; i++) {
    annexGlass.push({ p: [-22.15 + i * 3.15, 9.6, 12.12], s: [2.9, 0.95, 0.04] });
    annexPosts.push({ p: [-23.6 + i * 3.15, 9.1, 12.12], s: [0.07, 1.0, 0.07] });
    annexGlass.push({ p: [-22.15 + i * 3.15, 9.6, 5.58], s: [2.9, 0.95, 0.04] });
  }
  instBoxes(g, p.glassRail, annexGlass, false);
  instBoxes(g, p.steelGalv, annexPosts);

  // --- Exterior belvedere staircase on the south face
  const steps: InstBox[] = [];
  const flight1N = 39;
  const rise1 = 7.8 / flight1N;
  const run1 = 10.0 / flight1N;
  for (let i = 0; i < flight1N; i++) {
    steps.push({
      p: [13.6 - run1 * (i + 0.5), rise1 * (i + 0.5), 10.45],
      s: [run1 + 0.02, rise1, 1.45],
    });
  }
  // Landing
  addBox(g, 2.3, 0.36, 3.3, 2.6, 7.62, 11.37, p.concreteSmooth, { tileU: 5.0, tileV: 3.4 });
  const flight2N = 41;
  const top2 = ROOF_TOP - 7.8;
  const rise2 = top2 / flight2N;
  const run2 = 10.0 / flight2N;
  for (let i = 0; i < flight2N; i++) {
    steps.push({
      p: [3.6 + run2 * (i + 0.5), 7.8 + rise2 * (i + 0.5), 12.25],
      s: [run2 + 0.02, rise2, 1.45],
    });
  }
  instBoxes(g, p.concreteSmooth, steps);
  // Top bridge to the roof deck
  addBox(g, 4.0, 0.36, 3.5, 12.55, ROOF_TOP - 0.18, 11.3, p.concreteSmooth, { tileU: 5.0, tileV: 3.4 });
  // Concrete side walls and steel handrails along both flights
  const slope1 = Math.atan2(7.8, 10.0);
  const slope2 = Math.atan2(top2, 10.0);
  for (const zz of [9.72, 11.18]) {
    addBox(g, 12.7, 1.0, 0.18, 8.6, 3.55, zz, p.concrete, { rz: slope1, tileU: 5.4, tileV: 3.4 });
  }
  for (const zz of [11.52, 12.98]) {
    addBox(g, 12.7, 1.0, 0.18, 8.6, 7.8 + 3.68, zz, p.concrete, { rz: slope2, tileU: 5.4, tileV: 3.4 });
  }
  addBox(g, 12.7, 0.08, 0.08, 8.6, 4.72, 11.24, p.steelGalv, { rz: slope1 });
  addBox(g, 12.7, 0.08, 0.08, 8.6, 7.8 + 4.85, 12.9, p.steelGalv, { rz: slope2 });

  // --- Hall interior: ceiling beams, deck, columns
  addBox(g, 29.0, 0.16, 18.0, 0, CEIL + 0.1, 0, p.ceilingDeck, { tileU: 3.2, tileV: 3.2 });
  const beams: InstBox[] = [];
  for (const bx of [-11, -6.6, -2.2, 2.2, 6.6, 11]) {
    beams.push({ p: [bx, CEIL - 0.22, 0], s: [0.3, 0.55, 18.2] });
  }
  for (const bz of [-2.8, 0, 2.8]) {
    beams.push({ p: [0, CEIL - 0.12, bz], s: [29.0, 0.32, 0.3] });
  }
  instBoxes(g, p.steelGalv, beams);
  const cols: InstBox[] = [];
  for (const cx of [-9.5, -3.2, 3.2, 9.5]) {
    for (const sz of [-1, 1]) {
      cols.push({ p: [cx, (PLAT + CEIL) * 0.5 + 0.05, sz * 5.3], s: [0.85, CEIL - PLAT - 0.1, 0.85] });
    }
  }
  instBoxes(g, p.concrete, cols);
  // Interior yellow safety lines
  const yellow: InstBox[] = [];
  for (const z of [-1.62, 1.62, -3.98, 3.98]) {
    yellow.push({ p: [0, PLAT + 0.012, z], s: [28.2, 0.016, 0.11] });
  }
  instBoxes(g, p.yellow, yellow, false);

  // --- Hall interior: track sheave trains, drive bullwheel and drive train
  const tires: InstCyl[] = [];
  addStationTrack(g, p, tires, -14.15, 8.1, -STRAND_HALF, CABY);
  addStationTrack(g, p, tires, -14.15, 8.1, STRAND_HALF, CABY);
  instCylinders(g, p.rubber, tires, 10);
  addBullwheel(g, p, U_WHEEL_LOCAL, CABY, 0, WHEEL_R, true);
  // Extra portal guide sheaves
  for (const sz of [-STRAND_HALF, STRAND_HALF]) {
    addCyl(g, 0.55, 0.55, 0.18, -13.9, CABY - 0.05, sz, p.steelDark, { rx: Math.PI / 2, seg: 18 });
  }
  // Platform barriers
  const segs: Array<[number, number]> = [
    [-13.6, -7.3],
    [-3.3, 3.3],
    [7.3, 13.6],
  ];
  addPlatformRailings(
    g,
    p,
    [
      { z: -1.52, segs },
      { z: 1.52, segs },
      { z: -4.05, segs },
      { z: 4.05, segs },
    ],
    PLAT
  );

  // --- Info / ticket booth on the south-west platform
  const bx0 = -10.4;
  const bz0 = 6.85;
  addBox(g, 3.7, 0.14, 2.8, bx0, 3.34, bz0, p.steelDark);
  addBox(g, 3.7, 0.14, 2.8, bx0, PLAT - 0.05, bz0, p.floorPlatform);
  addBox(g, 3.4, 2.95, 0.06, bx0, PLAT + 1.48, bz0 + 1.36, p.glass, { shadow: false });
  addBox(g, 0.06, 2.95, 2.66, bx0 - 1.82, PLAT + 1.48, bz0, p.glass, { shadow: false });
  addBox(g, 0.06, 2.95, 2.66, bx0 + 1.82, PLAT + 1.48, bz0, p.glass, { shadow: false });
  addBox(g, 1.0, 2.95, 0.06, bx0 - 1.2, PLAT + 1.48, bz0 - 1.36, p.glass, { shadow: false });
  addBox(g, 1.0, 2.95, 0.06, bx0 + 1.2, PLAT + 1.48, bz0 - 1.36, p.glass, { shadow: false });
  for (const px of [-1.86, -0.68, 0.68, 1.86]) {
    addBox(g, 0.09, 3.0, 0.09, bx0 + px, PLAT + 1.5, bz0 - 1.38, p.steelGalv);
    addBox(g, 0.09, 3.0, 0.09, bx0 + px, PLAT + 1.5, bz0 + 1.38, p.steelGalv);
  }
  addBox(g, 2.6, 1.04, 0.62, bx0, PLAT + 0.54, bz0 - 0.35, p.concreteSmooth, { tileU: 3.5, tileV: 3.0 });
  addBox(g, 2.72, 0.08, 0.74, bx0, PLAT + 1.1, bz0 - 0.35, p.wood);
  addBox(g, 0.52, 0.36, 0.05, bx0 - 0.55, PLAT + 1.45, bz0 - 0.2, p.cabinDark);
  addPlane(g, 0.46, 0.3, bx0 - 0.55, PLAT + 1.45, bz0 - 0.17, p.screen);
  addBox(g, 0.52, 0.36, 0.05, bx0 + 0.55, PLAT + 1.45, bz0 - 0.2, p.cabinDark);
  addPlane(g, 0.46, 0.3, bx0 + 0.55, PLAT + 1.45, bz0 - 0.17, p.screen);
  addPlane(g, 3.0, 0.56, bx0, PLAT + 3.75, bz0 - 1.42, p.signInfo, Math.PI);

  // Entrance interior: ticket machines, benches, info frames
  addTicketMachine(g, p, -4.3, PLAT, 8.25, Math.PI);
  addTicketMachine(g, p, -3.1, PLAT, 8.25, Math.PI);
  addBench(g, p, 3.4, PLAT, 8.25, Math.PI);
  addBench(g, p, 6.4, PLAT, 8.25, Math.PI);
  addBench(g, p, 3.0, PLAT, -8.15, 0);
  addBench(g, p, 6.2, PLAT, -8.15, 0);
  // Wall info screens on the north wall piers
  for (const ix of [-4.5, 4.5]) {
    addBox(g, 2.1, 1.4, 0.08, ix, 4.9, -HZ + WT + 0.06, p.cabinDark);
    addPlane(g, 1.95, 1.25, ix, 4.9, -HZ + WT + 0.11, p.infoBoard);
  }
  // Hanging station name sign and logos
  addPlane(g, 6.6, 1.12, -1.0, 6.9, 0, p.signUpper);
  for (const sx of [-3.9, 1.9]) addCyl(g, 0.025, 0.025, 2.0, sx, 8.1, 0, p.steelGalv, { seg: 6 });
  addPlane(g, 1.6, 1.6, -11.5, 6.9, 0, p.logoSign, Math.PI / 2);
  addCyl(g, 0.025, 0.025, 1.5, -11.5, 8.0, 0, p.steelGalv, { seg: 6 });

  // --- Interior lighting
  addLinearLights(g, p, [-12, -8, -4, 0, 4, 8], [-3.8, 3.8], CEIL - 0.36);
  addLinearLights(g, p, [-6, 0, 6], [0], CEIL - 0.36);

  return g;
}

// ---------- PYLONS

function makeRockerTrain(p: TelefericoDeGaiaPalette, len: number): THREE.Group {
  const g = new THREE.Group();
  addBox(g, len, 0.13, 0.34, 0, 0.62, 0, p.steelGalv);
  addBox(g, len * 0.92, 0.1, 0.2, 0, 0.5, 0, p.steelDark);
  for (const ex of [-len / 2 - 0.14, len / 2 + 0.14]) {
    addCyl(g, 0.36, 0.36, 0.15, ex, 0.03, 0, p.steelDark, { rx: Math.PI / 2, seg: 16 });
    addCyl(g, 0.14, 0.14, 0.22, ex, 0.03, 0, p.steelGalv, { rx: Math.PI / 2, seg: 10 });
  }
  const nT = Math.floor((len - 0.8) / 0.46);
  const tires: InstCyl[] = [];
  for (let i = 0; i < nT; i++) {
    const tx = -len / 2 + 0.6 + i * ((len - 1.2) / Math.max(1, nT - 1));
    for (const dz of [-0.2, 0.2]) {
      tires.push({ p: [tx, 0.24, dz], r: 0.19, h: 0.14, axis: 'z' });
    }
  }
  instCylinders(g, p.rubber, tires, 10);
  return g;
}

function buildPylon(p: TelefericoDeGaiaPalette, spec: PylonSpec): THREE.Group {
  const g = new THREE.Group();
  g.name = 'teleferico-pylon';
  const { x, z, groundY, cableY, inSlope, outSlope } = spec;
  const colBottom = groundY + 0.35;
  const colTop = cableY + 0.22;

  // Foundation and flared bolted base
  addCyl(g, 1.75, 1.9, 4.6, x, groundY - 2.0, z, p.concrete, { seg: 20 });
  addCyl(g, 1.35, 1.62, 0.35, x, groundY + 0.18, z, p.concreteSmooth, { seg: 20 });
  addCyl(g, 0.95, 1.22, 0.85, x, groundY + 0.78, z, p.steelWhite, { seg: 20 });
  const bolts: InstCyl[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    bolts.push({
      p: [x + Math.cos(a) * 1.28, groundY + 0.42, z + Math.sin(a) * 1.28],
      r: 0.07,
      h: 0.22,
      axis: 'y',
    });
  }
  instCylinders(g, p.steelDark, bolts, 8);
  // Column
  const colH = colTop - colBottom;
  addCyl(g, 0.7, 0.88, colH, x, colBottom + colH * 0.5, z, p.steelWhite, { seg: 20 });
  // Weld rings on the column
  for (let k = 1; k <= 4; k++) {
    const ry = colBottom + (colH * k) / 5;
    const rr = 0.88 - (0.18 * (ry - colBottom)) / colH;
    addCyl(g, rr + 0.03, rr + 0.03, 0.08, x, ry, z, p.steelGalv, { seg: 20 });
  }

  // Service platform and ladder
  const platY = cableY - 0.92;
  addBox(g, 3.3, 0.12, 9.2, x, platY, z, p.steelGalv);
  addBox(g, 3.3, 0.06, 9.2, x, platY + 0.09, z, p.steelDark);
  const rail = new StrutBatch();
  const rx0 = x - 1.65;
  const rx1 = x + 1.65;
  const rz0 = z - 4.6;
  const rz1 = z + 4.6;
  const railY = platY + 1.06;
  const midY = platY + 0.55;
  rail.addCoords(rx0, railY, rz0, rx1, railY, rz0, 0.035);
  rail.addCoords(rx0, railY, rz1, rx1, railY, rz1, 0.035);
  rail.addCoords(rx0, railY, rz0, rx0, railY, rz1, 0.035);
  rail.addCoords(rx1, railY, rz0, rx1, railY, rz1, 0.035);
  rail.addCoords(rx0, midY, rz0, rx1, midY, rz0, 0.025);
  rail.addCoords(rx0, midY, rz1, rx1, midY, rz1, 0.025);
  rail.addCoords(rx0, midY, rz0, rx0, midY, rz1, 0.025);
  rail.addCoords(rx1, midY, rz0, rx1, midY, rz1, 0.025);
  for (const px of [rx0, (rx0 + x) * 0.5, (x + rx1) * 0.5, rx1]) {
    for (const pz of [rz0, (rz0 + z) * 0.5, (z + rz1) * 0.5, rz1]) {
      if (px === rx0 || px === rx1 || pz === rz0 || pz === rz1) {
        rail.addCoords(px, platY, pz, px, railY, pz, 0.035);
      }
    }
  }
  g.add(rail.build(p.steelGalv, 6));

  // Ladder up the column (instanced rungs + rails)
  const ladTop = platY;
  const ladBot = groundY + 2.2;
  const ladX = x - 0.96;
  for (const dz of [-0.27, 0.27]) {
    addBox(g, 0.06, ladTop - ladBot + 0.9, 0.06, ladX, (ladTop + ladBot) * 0.5 + 0.45, z + dz, p.steelGalv);
  }
  const rungs: InstBox[] = [];
  for (let ry = ladBot + 0.2; ry < ladTop; ry += 0.36) {
    rungs.push({ p: [ladX, ry, z], s: [0.05, 0.045, 0.58] });
  }
  instBoxes(g, p.steelGalv, rungs);

  // Cross-arm and rocker sheave trains
  const armY = cableY + 0.4;
  addBox(g, 0.62, 0.64, 9.3, x, armY, z, p.steelWhite);
  addBox(g, 0.74, 0.12, 9.5, x, armY + 0.38, z, p.steelWhite);
  for (const sz of [-1, 1]) {
    addBox(g, 0.5, 0.5, 0.5, x, armY, z + sz * 4.5, p.steelWhite);
    addCyl(g, 0.44, 0.44, 0.16, x, armY + 0.52, z + sz * 4.48, p.steelDark, { rx: Math.PI / 2, seg: 18 });
  }
  const trainLen = 4.4;
  for (const sz of [-STRAND_HALF, STRAND_HALF]) {
    const zz = z + sz;
    const aIn = Math.atan(inSlope);
    const aOut = Math.atan(outSlope);
    const tIn = makeRockerTrain(p, trainLen);
    tIn.position.set(x - Math.cos(aIn) * 2.35, cableY - Math.sin(aIn) * 2.35, zz);
    tIn.rotation.z = aIn;
    g.add(tIn);
    const tOut = makeRockerTrain(p, trainLen);
    tOut.position.set(x + Math.cos(aOut) * 2.35, cableY + Math.sin(aOut) * 2.35, zz);
    tOut.rotation.z = aOut;
    g.add(tOut);
    // Pivot bracket from the arm up to the rocker
    addBox(g, 0.5, 0.62, 0.34, x, cableY + 0.86, zz, p.steelGalv);
  }

  // Top guide beam, big guide pulley, mast, flag and floodlights
  addBox(g, 3.4, 0.2, 0.3, x, cableY + 1.52, z, p.steelWhite);
  addCyl(g, 0.5, 0.5, 0.18, x, cableY + 1.88, z, p.steelDark, { rx: Math.PI / 2, seg: 20 });
  addCyl(g, 0.5, 0.5, 0.18, x, cableY + 1.88, z, p.steelGalv, { rx: Math.PI / 2, seg: 20 });
  addBox(g, 0.16, 0.5, 0.22, x, cableY + 1.72, z, p.steelWhite);
  if (spec.mast) {
    addCyl(g, 0.055, 0.07, 2.1, x + 1.05, armY + 1.35, z, p.steelGalv, { seg: 8 });
    addBox(g, 0.9, 0.06, 0.06, x + 1.05, armY + 2.4, z, p.steelGalv);
    for (const dx of [-0.42, 0.42]) {
      addCyl(g, 0.13, 0.13, 0.2, x + 1.05 + dx, armY + 2.46, z, p.steelDark, { seg: 10 });
    }
    // Wind vane
    addBox(g, 0.05, 0.36, 0.24, x + 1.05, armY + 2.74, z + 0.12, p.steelDark);
  }
  if (spec.flag) {
    const fx = x - 1.15;
    addCyl(g, 0.045, 0.055, 2.6, fx, armY + 1.55, z, p.steelGalv, { seg: 8 });
    addBox(g, 0.95, 0.62, 0.035, fx + 0.5, armY + 2.52, z, p.foliage);
    addBox(g, 1.35, 0.62, 0.036, fx + 1.65, armY + 2.52, z, p.steelRed);
    addBox(g, 0.2, 0.2, 0.038, fx + 0.38, armY + 2.62, z, p.yellow);
  }
  // Floodlights
  for (const sz of [-1, 1]) {
    addBox(g, 0.28, 0.22, 0.34, x - 0.95, cableY + 0.98, z + sz * 3.9, p.steelDark);
    addPlane(g, 0.24, 0.18, x - 1.1, cableY + 0.98, z + sz * 3.9, p.light, -Math.PI / 2);
  }
  return g;
}

// ---------- CABINS (CWA OMEGA STYLE, WITH INTERIOR)

function buildCabinTemplate(p: TelefericoDeGaiaPalette): THREE.Group {
  const g = new THREE.Group();
  g.name = 'teleferico-cabin';
  const FLOOR = -CABIN_FLOOR_DROP; // -4.8
  const GLASS_BOT = FLOOR + 0.04;
  const GLASS_H = 1.82;
  const GLASS_TOP = GLASS_BOT + GLASS_H; // -2.94
  const ROOF_TOP_Y = GLASS_TOP + 0.24; // -2.70

  // Glass shell, roof, skirt and underframe
  addPrism(g, 2.26, 2.26, 0.42, GLASS_H, 0, GLASS_BOT, 0, p.glassCabin, false);
  addPrism(g, 2.34, 2.34, 0.45, 0.34, 0, FLOOR - 0.3, 0, p.cabinSilver);
  addPrism(g, 2.2, 2.2, 0.4, 0.12, 0, FLOOR - 0.42, 0, p.cabinDark);
  addPrism(g, 2.36, 2.36, 0.45, 0.24, 0, GLASS_TOP, 0, p.cabinSilver);
  addPrism(g, 2.0, 2.0, 0.38, 0.06, 0, ROOF_TOP_Y, 0, p.cabinDark);
  // Roof equipment and solar panel
  addBox(g, 1.12, 0.04, 1.0, 0, ROOF_TOP_Y + 0.05, 0, p.solar);
  addBox(g, 0.32, 0.12, 0.32, -0.64, ROOF_TOP_Y + 0.08, -0.6, p.cabinSilver);
  addBox(g, 0.32, 0.12, 0.32, 0.64, ROOF_TOP_Y + 0.08, -0.6, p.cabinSilver);
  addBox(g, 0.46, 0.1, 0.3, 0.64, ROOF_TOP_Y + 0.07, 0.6, p.cabinDark);
  // Frame rings
  addPrism(g, 2.3, 2.3, 0.43, 0.06, 0, GLASS_TOP - 0.04, 0, p.cabinDark);
  addPrism(g, 2.3, 2.3, 0.43, 0.07, 0, GLASS_BOT - 0.06, 0, p.cabinDark);
  // Corner posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(g, 0.1, GLASS_H, 0.11, sx * 0.93, GLASS_BOT + GLASS_H * 0.5, sz * 0.93, p.cabinDark);
    }
  }
  // Door frames on the x ends and slim dividers on the z sides
  for (const sx of [-1, 1]) {
    for (const dz of [-0.62, 0.62]) {
      addBox(g, 0.07, GLASS_H, 0.1, sx * 1.13, GLASS_BOT + GLASS_H * 0.5, dz, p.cabinDark);
    }
    addBox(g, 0.05, 0.34, 0.06, sx * 1.16, FLOOR + 1.05, 0.2, p.steelWhite);
    addBox(g, 0.05, 0.34, 0.06, sx * 1.16, FLOOR + 1.05, -0.2, p.steelWhite);
  }
  for (const sz of [-1, 1]) {
    for (const dx of [-0.58, 0.58]) {
      addBox(g, 0.08, GLASS_H, 0.06, dx, GLASS_BOT + GLASS_H * 0.5, sz * 1.13, p.cabinDark);
    }
  }
  // Livery band on all four faces
  addPlane(g, 1.38, 0.23, 0, FLOOR - 0.13, 1.176, p.cabinBand, 0);
  addPlane(g, 1.38, 0.23, 0, FLOOR - 0.13, -1.176, p.cabinBand, Math.PI);
  addPlane(g, 1.38, 0.23, 1.176, FLOOR - 0.13, 0, p.cabinBand, Math.PI / 2);
  addPlane(g, 1.38, 0.23, -1.176, FLOOR - 0.13, 0, p.cabinBand, -Math.PI / 2);
  // Cabin number plates on the two broad faces
  addPlane(g, 0.2, 0.2, -0.7, FLOOR + 0.46, 1.14, p.cabinNumbers[0], 0, 0, 'cabin-number');
  addPlane(g, 0.2, 0.2, -0.7, FLOOR + 0.46, -1.14, p.cabinNumbers[0], Math.PI, 0, 'cabin-number');

  // --- Interior
  addPrism(g, 2.08, 2.08, 0.36, 0.06, 0, FLOOR - 0.02, 0, p.floorPlatform);
  addPrism(g, 2.08, 2.08, 0.36, 0.05, 0, GLASS_TOP - 0.09, 0, p.cabinInner);
  addBox(g, 0.92, 0.05, 0.18, 0, GLASS_TOP - 0.11, 0, p.light, { shadow: false });
  // Two facing benches (4 wood slats each for seat and backrest)
  const woodSlats: InstBox[] = [];
  const benchFrame: InstBox[] = [];
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      woodSlats.push({ p: [sx * (0.47 + k * 0.112), FLOOR + 0.44, 0], s: [0.095, 0.03, 1.72] });
      woodSlats.push({ p: [sx * 1.0, FLOOR + 0.6 + k * 0.105, 0], s: [0.03, 0.088, 1.72] });
    }
    for (const dz of [-0.72, 0.72]) {
      benchFrame.push({ p: [sx * 0.68, FLOOR + 0.36, dz], s: [0.56, 0.055, 0.055] });
      benchFrame.push({ p: [sx * 0.46, FLOOR + 0.19, dz], s: [0.055, 0.36, 0.055] });
      benchFrame.push({ p: [sx * 0.92, FLOOR + 0.19, dz], s: [0.055, 0.36, 0.055] });
      benchFrame.push({ p: [sx * 1.015, FLOOR + 0.66, dz], s: [0.055, 0.86, 0.055] });
    }
  }
  instBoxes(g, p.wood, woodSlats, false);
  instBoxes(g, p.steelWhite, benchFrame, false);
  // Grab poles and overhead handrails
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addCyl(g, 0.026, 0.026, 1.86, sx * 0.83, GLASS_BOT + 0.93, sz * 0.82, p.steelWhite, { seg: 8 });
    }
  }
  for (const sx of [-0.42, 0.42]) {
    addCyl(g, 0.024, 0.024, 1.75, sx, GLASS_TOP - 0.24, 0, p.steelWhite, { rx: Math.PI / 2, seg: 8 });
    for (const dz of [-0.6, 0.6]) {
      addBox(g, 0.04, 0.22, 0.04, sx, GLASS_TOP - 0.13, dz, p.steelWhite);
    }
  }

  // --- Curved hanger arm and detachable grip
  addBox(g, 0.56, 0.12, 0.44, 0, ROOF_TOP_Y + 0.04, 0, p.cabinDark);
  const armPts = [
    new THREE.Vector3(0, ROOF_TOP_Y - 0.02, 0),
    new THREE.Vector3(0, -2.05, 0),
    new THREE.Vector3(0.03, -1.5, 0),
    new THREE.Vector3(0.2, -1.02, 0),
    new THREE.Vector3(0.52, -0.62, 0),
    new THREE.Vector3(0.82, -0.38, 0),
    new THREE.Vector3(0.9, -0.14, 0),
  ];
  const armCurve = new THREE.CatmullRomCurve3(armPts);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 24, 0.105, 8, false), p.cabinSilver);
  arm.castShadow = true;
  g.add(arm);
  addBox(g, 0.06, 0.7, 0.3, 0.02, -1.95, 0, p.cabinSilver);
  addBox(g, 0.62, 0.24, 0.28, 0.9, 0.0, 0, p.cabinDark);
  addBox(g, 0.46, 0.07, 0.1, 0.9, 0.15, -0.1, p.cabinSilver);
  addBox(g, 0.46, 0.07, 0.1, 0.9, 0.15, 0.1, p.cabinSilver);
  addCyl(g, 0.09, 0.09, 0.18, 0.7, 0.01, 0, p.cabinSilver, { rx: Math.PI / 2, seg: 12 });
  addCyl(g, 0.09, 0.09, 0.18, 1.08, 0.01, 0, p.cabinSilver, { rx: Math.PI / 2, seg: 12 });
  addBox(g, 0.26, 0.06, 0.3, 0.9, -0.14, 0, p.cabinSilver);
  // Small roof antenna
  addCyl(g, 0.015, 0.015, 0.5, -0.85, ROOF_TOP_Y + 0.3, 0.72, p.steelDark, { seg: 6 });

  return g;
}

// ---------- PUBLIC API / EXPORTS

export function buildTelefericoDeGaia(terrain: TerrainSystem, materials: CityMaterials): THREE.Group {
  void materials;
  const p = createTelefericoDeGaiaPalette();
  const root = new THREE.Group();
  root.name = 'teleferico-de-gaia';

  const lowerXZ = lonLatToXZ(LOWER_LON, LOWER_LAT);
  const upperXZ = lonLatToXZ(UPPER_LON, UPPER_LAT);
  const dx = upperXZ.x - lowerXZ.x;
  const dz = upperXZ.z - lowerXZ.z;
  const lineLen = Math.hypot(dx, dz);
  const yaw = Math.atan2(-dz, dx);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const toLocal = (wx: number, wz: number): { x: number; z: number } => {
    const ax = wx - lowerXZ.x;
    const az = wz - lowerXZ.z;
    return { x: ax * cosY - az * sinY, z: ax * sinY + az * cosY };
  };

  const line = new THREE.Group();
  line.name = 'teleferico-line';
  line.position.set(lowerXZ.x, 0, lowerXZ.z);
  line.rotation.y = yaw;
  root.add(line);

  const lowerGround = terrain.sampleElevation(lowerXZ.x, lowerXZ.z);
  const upperGround = terrain.sampleElevation(upperXZ.x, upperXZ.z);
  const lowerCableY = lowerGround + L_PLAT + CABLE_ABOVE;
  const upperCableY = upperGround + U_PLAT + CABLE_ABOVE;

  // Pylon anchors from real OSM tower coordinates
  const pylons = PYLON_COORDS.map(([lon, lat], i) => {
    const w = lonLatToXZ(lon, lat);
    const l = toLocal(w.x, w.z);
    const ground = terrain.sampleElevation(w.x, w.z);
    return { x: l.x, z: l.z, ground, cableY: ground + PYLON_HEIGHTS[i] };
  });

  const anchors: Array<[number, number]> = [
    [L_HX, lowerCableY],
    [pylons[0].x, pylons[0].cableY],
    [pylons[1].x, pylons[1].cableY],
    [pylons[2].x, pylons[2].cableY],
    [lineLen - U_HX, upperCableY],
  ];

  const cableYAt = (x: number): number => {
    if (x <= anchors[0][0]) return lowerCableY;
    if (x >= anchors[anchors.length - 1][0]) return upperCableY;
    for (let i = 0; i < anchors.length - 1; i++) {
      const [xa, ya] = anchors[i];
      const [xb, yb] = anchors[i + 1];
      if (x >= xa && x <= xb) {
        const t = (x - xa) / (xb - xa);
        const sag = SAG_COEF * (xb - xa) * (xb - xa);
        return ya + (yb - ya) * t - 4 * sag * t * (1 - t);
      }
    }
    return upperCableY;
  };

  // --- Stations
  const lower = buildLowerStation(p);
  lower.position.set(0, lowerGround, 0);
  line.add(lower);
  const upper = buildUpperStation(p);
  upper.position.set(lineLen, upperGround, 0);
  line.add(upper);

  // --- Pylons
  const pylonGroup = new THREE.Group();
  pylonGroup.name = 'teleferico-pylons';
  for (let i = 0; i < pylons.length; i++) {
    const pd = pylons[i];
    const prev = i === 0 ? { x: L_HX, y: lowerCableY } : { x: pylons[i - 1].x, y: pylons[i - 1].cableY };
    const next =
      i === pylons.length - 1
        ? { x: lineLen - U_HX, y: upperCableY }
        : { x: pylons[i + 1].x, y: pylons[i + 1].cableY };
    const pg = buildPylon(p, {
      x: pd.x,
      z: pd.z,
      groundY: pd.ground,
      cableY: pd.cableY,
      inSlope: (pd.cableY - prev.y) / (pd.x - prev.x),
      outSlope: (next.y - pd.cableY) / (next.x - pd.x),
      flag: i === 0 || i === 1,
      mast: i === 0 || i === 1,
    });
    pg.name = `teleferico-pylon-${i + 1}`;
    pylonGroup.add(pg);
  }
  line.add(pylonGroup);

  // --- Closed haul-rope loop with parabolic sag between towers
  const L_WHEEL = L_WHEEL_X;
  const U_WHEEL = lineLen + U_WHEEL_LOCAL;
  const loopPts: THREE.Vector3[] = [];
  const arcSteps = 10;
  for (let k = 0; k <= arcSteps; k++) {
    const a = Math.PI * 0.5 + (Math.PI * k) / arcSteps;
    loopPts.push(new THREE.Vector3(L_WHEEL + Math.cos(a) * WHEEL_R, lowerCableY, Math.sin(a) * WHEEL_R));
  }
  const addStrandPoints = (zOff: number, reverse: boolean): void => {
    const xs: number[] = [];
    for (let x = L_WHEEL; x < L_HX; x += 3.8) xs.push(x);
    for (let i = 0; i < anchors.length - 1; i++) {
      const [xa] = anchors[i];
      const [xb] = anchors[i + 1];
      const n = Math.max(2, Math.ceil((xb - xa) / 9));
      for (let k = 0; k <= n; k++) {
        const x = xa + ((xb - xa) * k) / n;
        if (k === 0 && xs.length > 0 && Math.abs(xs[xs.length - 1] - x) < 0.5) continue;
        xs.push(x);
      }
    }
    for (let x = lineLen - U_HX + 3.8; x < U_WHEEL; x += 3.8) xs.push(x);
    xs.push(U_WHEEL);
    if (reverse) xs.reverse();
    for (const x of xs) loopPts.push(new THREE.Vector3(x, cableYAt(x), zOff));
  };
  addStrandPoints(-STRAND_HALF, false);
  for (let k = 0; k <= arcSteps; k++) {
    const a = -Math.PI * 0.5 + (Math.PI * k) / arcSteps;
    loopPts.push(new THREE.Vector3(U_WHEEL + Math.cos(a) * WHEEL_R, upperCableY, Math.sin(a) * WHEEL_R));
  }
  addStrandPoints(STRAND_HALF, true);
  const loopCurve = new THREE.CatmullRomCurve3(loopPts, true, 'centripetal', 0.5);
  const cableGeom = new THREE.TubeGeometry(loopCurve, 820, 0.055, 6, true);
  const cableMesh = new THREE.Mesh(cableGeom, p.cable);
  cableMesh.name = 'teleferico-haul-rope';
  cableMesh.castShadow = false;
  cableMesh.receiveShadow = true;
  line.add(cableMesh);

  // --- Twelve cabins (six per direction)
  const cabinGroup = new THREE.Group();
  cabinGroup.name = 'teleferico-cabins';
  const template = buildCabinTemplate(p);
  const cabinPositions: Array<{ x: number; z: number; dir: number }> = [
    { x: 34, z: STRAND_HALF, dir: -1 },
    { x: 80, z: STRAND_HALF, dir: -1 },
    { x: 154, z: STRAND_HALF, dir: -1 },
    { x: 242, z: STRAND_HALF, dir: -1 },
    { x: 362, z: STRAND_HALF, dir: -1 },
    { x: 486, z: STRAND_HALF, dir: -1 },
    { x: 56, z: -STRAND_HALF, dir: 1 },
    { x: 112, z: -STRAND_HALF, dir: 1 },
    { x: 190, z: -STRAND_HALF, dir: 1 },
    { x: 282, z: -STRAND_HALF, dir: 1 },
    { x: 414, z: -STRAND_HALF, dir: 1 },
    { x: 512, z: -STRAND_HALF, dir: 1 },
  ];
  cabinPositions.forEach((cp, i) => {
    const cabin = i === 0 ? template : template.clone(true);
    cabin.name = `teleferico-cabin-${i + 1}`;
    cabin.position.set(cp.x, cableYAt(cp.x), cp.z);
    cabin.rotation.y = cp.dir < 0 ? Math.PI : 0;
    cabin.traverse((obj) => {
      if (obj.name === 'cabin-number') {
        (obj as THREE.Mesh).material = p.cabinNumbers[i];
      }
    });
    cabinGroup.add(cabin);
  });
  line.add(cabinGroup);

  mergeStaticMeshes(lower);
  mergeStaticMeshes(upper);
  mergeStaticMeshes(pylonGroup);
  for (const cabin of cabinGroup.children) {
    if (cabin instanceof THREE.Group) mergeStaticMeshes(cabin);
  }

  return root;
}
