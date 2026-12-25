/**
 * @file forteDeSaoJoaoBaptista.ts
 *
 * @version 2.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 replica of Forte de São João Baptista da Foz (Castelo da Foz, Porto).
 *
 * @description
 * Rebuilt from all four Google Earth aerial elevations and six ground/drone/interior photographs,
 * calibrated against the adjacent regulation tennis courts (10.97 m × 23.77 m) and anchored at
 * the true WGS84 monument centroid (-8.67444, 41.14889, rotY = -0.18). Includes the battered
 * 24-vertex inner four-bastion Renaissance citadel (SW guarita bastion, NW rubble bastion, SE
 * annex bastion, NE diamond bastion), the surrounding 26-vertex outer falsa-braga star rampart
 * with rounded NW battery, WSW sloped-glacis casemate counterguard, North loophole curtain,
 * South ivy-draped embrasure wall with three-column stone bench niche, sunken dry moat with
 * casemate bunker and dividing traverse wall, 1798 Reinaldo Oudinot Neoclassical East gatehouse
 * with approach causeway, 3-arch East granite arcade screen, U-shaped cream-plaster terracotta
 * barracks complex, sunken inner Nave Courtyard with staircase and blind-arch gallery wall,
 * Francesco de Cremona's octagonal white-domed church (hollow interior, open West triumphal arch,
 * stone altar steps, tall wooden cross, and splayed clerestory windows), twin SW flagpoles with
 * waving Portuguese flag, key courtyard trees, and the 18 preserved Passeio Alegre palm trees.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { lonLatToXZ } from '../../geo/projection.ts';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { placeAtTerrain, StrutBatch } from '../helpers.ts';
import { createForteDeSaoJoaoBaptistaPalette, type ForteDeSaoJoaoBaptistaPalette } from './forteDeSaoJoaoBaptistaTextures.ts';

// ---------- CONSTANTS

type PtXZ = [number, number];

const FORT_LON = -8.67444;
const FORT_LAT = 41.14889;
const FORT_ROT_Y = -0.18;

const Y_BASE = -3.2;
const Y_MOAT = 0.05;
const Y_EAST_PLAZA = 0.24;
const Y_OUTER_TOP = 3.7;
const Y_COURT = 4.8;
const Y_TERRACE = 8.4;
const Y_PARAPET = 10.05;
const Y_SILL = 9.05;

// CW in top-down (X right = East, Z down = South; -Z = North, -X = West) -> verified 0 self-intersections
const INNER_TOP: PtXZ[] = [
  [-23.0, -9.0],  // 0: W curtain N flank
  [-26.5, -9.0],  // 1: NW bastion inner S gorge
  [-35.5, -12.0], // 2: NW bastion WSW shoulder
  [-38.5, -19.5], // 3: NW bastion W salient tip
  [-29.5, -26.5], // 4: NW bastion N tip
  [-21.5, -23.0], // 5: NW bastion E flank
  [-21.0, -17.0], // 6: N curtain W join
  [15.0, -17.0],  // 7: N curtain E join
  [15.5, -25.0],  // 8: NE bastion W flank
  [27.0, -26.5],  // 9: NE bastion N salient
  [36.0, -18.0],  // 10: NE bastion E salient
  [33.0, -10.5],  // 11: NE bastion SE shoulder
  [19.0, -10.0],  // 12: E curtain N join
  [19.0, 11.0],   // 13: E curtain S join
  [28.5, 11.5],   // 14: SE bastion N face
  [28.5, 22.5],   // 15: SE bastion SE corner
  [13.5, 23.0],   // 16: SE bastion SW flank
  [13.0, 16.5],   // 17: S curtain E join
  [-21.0, 16.5],  // 18: S curtain W join
  [-21.5, 25.5],  // 19: SW bastion E flank
  [-37.5, 25.5],  // 20: SW bastion SW tip (Guarita)
  [-38.0, 14.0],  // 21: SW bastion W face
  [-27.0, 9.5],   // 22: SW bastion N flank
  [-23.0, 9.0],   // 23: W curtain S join
];

// Outer falsa-braga star rampart perimeter (CW in top-down X, Z)
const OUTER_WALL: PtXZ[] = [
  [46.5, 14.5],   // 0: E gate S jamb
  [46.5, 28.0],   // 1: SE outer court wall turn
  [33.0, 31.0],   // 2: SE court re-entrant
  [30.5, 26.8],   // 3: step back along SE court
  [13.0, 29.0],   // 4: South salient chevron
  [-19.0, 33.5],  // 5: SW inner bend
  [-31.0, 36.5],  // 6: SW horn S tip
  [-36.0, 29.5],  // 7: SW re-entrant notch
  [-57.0, 22.0],  // 8: West outer counterguard salient
  [-52.5, 5.5],   // 9: West outer retreat
  [-48.0, 3.0],   // 10: W moat traverse join
  [-48.0, -14.0], // 11: W straight wall to NW battery
  [-55.0, -18.0], // 12: NW rounded battery arc
  [-57.0, -25.0], // 13
  [-54.0, -32.0], // 14
  [-46.0, -35.5], // 15
  [-37.0, -34.0], // 16
  [-31.0, -29.0], // 17
  [-13.0, -28.0], // 18: N curtain outer W
  [-11.0, -23.5], // 19: N central inward pocket W
  [5.0, -23.5],   // 20: N central inward pocket E
  [7.0, -28.0],   // 21: N curtain outer E
  [36.0, -30.5],  // 22: NE outer flank
  [46.5, -26.0],  // 23: NE outer horn
  [50.0, -10.0],  // 24: E outer wing behind giant tree
  [46.5, 7.5],    // 25: E gate N jamb
];

// ---------- GEOMETRY HELPERS

function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function offsetOutwardCW(poly: PtXZ[], d: number): PtXZ[] {
  const n = poly.length;
  const out: PtXZ[] = [];
  for (let i = 0; i < n; i++) {
    const prev = poly[(i - 1 + n) % n];
    const curr = poly[i];
    const next = poly[(i + 1) % n];
    const e1x = curr[0] - prev[0];
    const e1z = curr[1] - prev[1];
    const l1 = Math.hypot(e1x, e1z);
    const n1x = e1z / l1;
    const n1z = -e1x / l1;

    const e2x = next[0] - curr[0];
    const e2z = next[1] - curr[1];
    const l2 = Math.hypot(e2x, e2z);
    const n2x = e2z / l2;
    const n2z = -e2x / l2;

    const bx = n1x + n2x;
    const bz = n1z + n2z;
    const bl = Math.hypot(bx, bz);
    if (bl < 1e-4) {
      out.push([curr[0] + n1x * d, curr[1] + n1z * d]);
    } else {
      const ux = bx / bl;
      const uz = bz / bl;
      const cosH = Math.max(0.42, ux * n1x + uz * n1z);
      const sc = Math.min(Math.abs(d) * 1.9, Math.abs(d) / cosH) * Math.sign(d);
      out.push([curr[0] + ux * sc, curr[1] + uz * sc]);
    }
  }
  return out;
}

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
  ry = 0,
  tileU = 4.6,
  tileV = 3.4,
  castShadow = true
): THREE.Mesh {
  const geom = new THREE.BoxGeometry(w, h, d);
  applyWorldBoxUVs(geom, tileU, tileV);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildBatteredWallCW(
  topPts: PtXZ[],
  botPts: PtXZ[],
  yTop: number,
  yBot: number,
  tileU = 5.4,
  tileV = 4.4
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const n = topPts.length;
  const h = yTop - yBot;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const aT = topPts[i];
    const bT = topPts[j];
    const aB = botPts[i];
    const bB = botPts[j];
    const uSpan = Math.hypot(bT[0] - aT[0], bT[1] - aT[1]) / tileU;
    const vSpan = h / tileV;

    // Verified outward winding for CW polygons in (X right, Z down)
    pos.push(
      aB[0], yBot, aB[1],
      aT[0], yTop, aT[1],
      bT[0], yTop, bT[1],
      aB[0], yBot, aB[1],
      bT[0], yTop, bT[1],
      bB[0], yBot, bB[1]
    );
    uv.push(0, 0, 0, vSpan, uSpan, vSpan, 0, 0, uSpan, vSpan, uSpan, 0);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geom.computeVertexNormals();
  return geom;
}

function buildFlatWallStripSegment(
  a: PtXZ,
  b: PtXZ,
  yBot: number,
  yTop: number,
  thickness: number,
  mat: THREE.Material,
  parent: THREE.Group,
  tileU = 4.8,
  tileV = 3.6
): THREE.Mesh {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const ry = -Math.atan2(dz, dx);
  const nx = dz / len;
  const nz = -dx / len;
  return addBox(
    parent,
    len + 0.3,
    yTop - yBot,
    thickness,
    0.5 * (a[0] + b[0]) - nx * (thickness * 0.5),
    0.5 * (yBot + yTop),
    0.5 * (a[1] + b[1]) - nz * (thickness * 0.5),
    mat,
    ry,
    tileU,
    tileV
  );
}

function buildPolygonCapXZ(
  pts: PtXZ[],
  y: number,
  uvScale = 0.08,
  holes: PtXZ[][] = []
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  pts.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  for (const h of holes) {
    const holePath = new THREE.Path();
    h.forEach(([x, z], i) => {
      if (i === 0) holePath.moveTo(x, -z);
      else holePath.lineTo(x, -z);
    });
    holePath.closePath();
    shape.holes.push(holePath);
  }

  const geom = new THREE.ShapeGeometry(shape);
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, y, 0);

  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const uv = geom.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * uvScale, pos.getZ(i) * uvScale);
  }
  uv.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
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
  applyWorldBoxUVs(geom, 3.6, 3.2);
  return geom;
}

function addHippedRoof(
  parent: THREE.Group,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yEave: number,
  rise: number,
  mat: THREE.Material,
  ridgeMat: THREE.Material,
  overhang = 0.25
): void {
  const a0 = x0 - overhang;
  const a1 = x1 + overhang;
  const b0 = z0 - overhang;
  const b1 = z1 + overhang;
  const w = a1 - a0;
  const d = b1 - b0;
  const mx = 0.5 * (a0 + a1);
  const mz = 0.5 * (b0 + b1);
  const yR = yEave + rise;

  const isLongX = w >= d;
  const inset = isLongX ? Math.min(w * 0.45, d * 0.5) : Math.min(d * 0.45, w * 0.5);
  const rA: [number, number, number] = isLongX ? [a0 + inset, yR, mz] : [mx, yR, b0 + inset];
  const rB: [number, number, number] = isLongX ? [a1 - inset, yR, mz] : [mx, yR, b1 - inset];

  const pos: number[] = [];
  const uv: number[] = [];
  const pushFace = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3?: [number, number, number]
  ): void => {
    const e1x = p1[0] - p0[0];
    const e1z = p1[2] - p0[2];
    const e2x = p2[0] - p0[0];
    const e2z = p2[2] - p0[2];
    const ny = e1z * e2x - e1x * e2z;
    const verts: Array<[number, number, number]> = ny >= 0 ? [p0, p1, p2] : [p0, p2, p1];
    const tile = 0.34;
    const projectUV = (v: [number, number, number]): [number, number] => {
      const slopeHoriz = Math.hypot(e1x, e1z) > Math.hypot(p2[0] - p0[0], p2[2] - p0[2])
        ? v[0] * tile
        : v[2] * tile;
      const alongSlope = isLongX ? (Math.abs(e1x) > Math.abs(e1z) ? v[2] * tile : v[0] * tile) : (Math.abs(e1z) > Math.abs(e1x) ? v[0] * tile : v[2] * tile);
      return [slopeHoriz, alongSlope + (v[1] - yEave) * tile * 0.4];
    };
    for (const v of verts) {
      pos.push(v[0], v[1], v[2]);
      const [u, vv] = projectUV(v);
      uv.push(u, vv);
    }
    if (p3) {
      const verts2: Array<[number, number, number]> = ny >= 0 ? [p0, p2, p3] : [p0, p3, p2];
      for (const v of verts2) {
        pos.push(v[0], v[1], v[2]);
        const [u, vv] = projectUV(v);
        uv.push(u, vv);
      }
    }
  };

  const cNW: [number, number, number] = [a0, yEave, b0];
  const cNE: [number, number, number] = [a1, yEave, b0];
  const cSE: [number, number, number] = [a1, yEave, b1];
  const cSW: [number, number, number] = [a0, yEave, b1];

  if (isLongX) {
    pushFace(cNW, cNE, rB, rA);
    pushFace(cSE, cSW, rA, rB);
    pushFace(cSW, cNW, rA);
    pushFace(cNE, cSE, rB);
  } else {
    pushFace(cNE, cSE, rB, rA);
    pushFace(cSW, cNW, rA, rB);
    pushFace(cNW, cNE, rA);
    pushFace(cSE, cSW, rB);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geom.computeVertexNormals();
  const roof = new THREE.Mesh(geom, mat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  parent.add(roof);

  // Subtle rounded ridge cap along hipped spine
  const ridge = new StrutBatch();
  ridge.addCoords(rA[0], rA[1], rA[2], rB[0], rB[1], rB[2], 0.14);
  parent.add(ridge.build(ridgeMat, 5));
}

function addFramedWindow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rotY: number,
  pal: ForteDeSaoJoaoBaptistaPalette,
  isRedDoor = false,
  withBalcony = false
): void {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;

  // Granite jambs + lintel + sill sitting proud of plaster wall
  const surround = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, h + 0.34, 0.16), pal.graniteTrim);
  surround.position.set(0, 0, 0.04);
  surround.castShadow = true;
  grp.add(surround);

  const paneMat = isRedDoor ? pal.doorRed : pal.windowGlass;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paneMat);
  pane.position.set(0, 0, 0.135);
  grp.add(pane);

  if (!isRedDoor) {
    // Window mullion cross
    const mv = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.04), pal.creamPlaster);
    mv.position.set(0, 0, 0.15);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.04), pal.creamPlaster);
    mh.position.set(0, h * 0.12, 0.15);
    grp.add(mv, mh);
  }

  if (withBalcony) {
    // Red shutters flanking French balcony + classical cornice hood + wrought-iron railing
    const hood = new THREE.Mesh(new THREE.BoxGeometry(w + 0.62, 0.24, 0.42), pal.graniteTrim);
    hood.position.set(0, h * 0.5 + 0.24, 0.18);
    hood.castShadow = true;
    grp.add(hood);

    const doorPanel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.94), pal.doorRed);
    doorPanel.position.set(0, 0, 0.14);
    grp.add(doorPanel);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.72, 0.18, 0.52), pal.graniteTrim);
    sill.position.set(0, -h * 0.5 - 0.14, 0.24);
    sill.castShadow = true;
    grp.add(sill);

    const rail = new StrutBatch();
    const ry = -h * 0.5 + 0.02;
    const rh = 0.88;
    const rw = w * 0.5 + 0.26;
    const rz = 0.44;
    rail.addCoords(-rw, ry + rh, rz, rw, ry + rh, rz, 0.032);
    rail.addCoords(-rw, ry + rh, 0.08, -rw, ry + rh, rz, 0.032);
    rail.addCoords(rw, ry + rh, 0.08, rw, ry + rh, rz, 0.032);
    for (let bx = -rw; bx <= rw + 0.01; bx += 0.22) {
      rail.addCoords(bx, ry, rz, bx, ry + rh, rz, 0.02);
    }
    grp.add(rail.build(pal.wroughtIron, 4));
  }

  parent.add(grp);
}

// ---------- SECTION BUILDERS

function buildOuterFalsaBragaAndMoat(g: THREE.Group, pal: ForteDeSaoJoaoBaptistaPalette): void {
  const outerBot = offsetOutwardCW(OUTER_WALL, 0.95);
  const outerIn = offsetOutwardCW(OUTER_WALL, -1.7);

  // Sunken grass moat floor & dry coastal earth patches matching aerial photos
  const moatMesh = new THREE.Mesh(buildPolygonCapXZ(OUTER_WALL, Y_MOAT, 0.06), pal.moatGrass);
  moatMesh.receiveShadow = true;
  g.add(moatMesh);

  // Pale granite paved East entrance parade courtyard (crop_9 foreground)
  const eastCourtShape: PtXZ[] = [
    [18.5, -10.5],
    [45.8, -10.5],
    [45.8, 27.2],
    [32.5, 29.8],
    [28.5, 25.5],
    [18.5, 23.0],
  ];
  const eastCourt = new THREE.Mesh(
    buildPolygonCapXZ(eastCourtShape, Y_EAST_PLAZA, 0.08),
    pal.eastPlazaStone
  );
  eastCourt.receiveShadow = true;
  g.add(eastCourt);

  // Dry sandy earth terrace filling the NW rounded battery & West counterguard (crop_6, crop_8)
  const nwBatteryEarth: PtXZ[] = [
    [-46.5, -13.5],
    [-53.8, -18.5],
    [-55.6, -24.8],
    [-52.6, -31.0],
    [-45.8, -34.2],
    [-37.5, -32.8],
    [-31.5, -27.8],
    [-38.5, -19.5],
  ];
  const nwEarth = new THREE.Mesh(
    buildPolygonCapXZ(nwBatteryEarth, Y_OUTER_TOP - 0.85, 0.08),
    pal.dryEarth
  );
  nwEarth.receiveShadow = true;
  g.add(nwEarth);

  const wCounterguardEarth: PtXZ[] = [
    [-47.0, 4.0],
    [-51.4, 6.2],
    [-55.6, 21.2],
    [-36.2, 28.4],
    [-31.6, 35.0],
    [-25.5, 31.5],
    [-37.5, 25.0],
    [-38.0, 14.0],
  ];
  const wEarth = new THREE.Mesh(
    buildPolygonCapXZ(wCounterguardEarth, Y_OUTER_TOP - 0.85, 0.08),
    pal.dryEarth
  );
  wEarth.receiveShadow = true;
  g.add(wEarth);

  // Outer star wall battered exterior shell & inner face
  const outerShell = new THREE.Mesh(
    buildBatteredWallCW(OUTER_WALL, outerBot, Y_OUTER_TOP, Y_BASE, 5.2, 3.6),
    pal.outerRubble
  );
  outerShell.castShadow = true;
  outerShell.receiveShadow = true;
  g.add(outerShell);

  // Wall parapet segments with thickness around the entire perimeter + embrasures + ivy draping
  const rand = seededRandom(1646);
  const loopEmbrasures = new Set<number>([1, 2, 4, 5, 6, 8, 9, 18, 20, 21, 22, 23]);

  for (let i = 0; i < OUTER_WALL.length; i++) {
    // Leave main East gatehouse aperture cleanly open (edge 25 -> 0)
    if (i === 25) continue;
    const a = OUTER_WALL[i];
    const b = OUTER_WALL[(i + 1) % OUTER_WALL.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const ry = -Math.atan2(dz, dx);
    const nx = dz / len;
    const nz = -dx / len;

    buildFlatWallStripSegment(a, b, Y_MOAT - 0.5, Y_OUTER_TOP, 1.75, pal.outerRubble, g, 4.4, 3.0);

    // Subtle weathered stone coping rim
    addBox(
      g,
      len + 0.35,
      0.22,
      1.92,
      0.5 * (a[0] + b[0]) - nx * 0.86,
      Y_OUTER_TOP + 0.1,
      0.5 * (a[1] + b[1]) - nz * 0.86,
      pal.graniteTrim,
      ry,
      3.8,
      1.8
    );

    // Characteristic dark loophole / rectangular casemate embrasures (crop_6, crop_8, input_file_1/2)
    if (loopEmbrasures.has(i) && len > 6.5) {
      const count = i === 18 || i === 21 || i === 4 || i === 5 ? Math.max(3, Math.floor(len / 4.2)) : Math.max(1, Math.floor(len / 5.5));
      for (let k = 0; k < count; k++) {
        const f = (k + 0.5) / count;
        const ex = a[0] + dx * f + nx * 0.18;
        const ez = a[1] + dz * f + nz * 0.18;
        const isLarge = i === 4 || i === 5 || i === 6 || i === 8 || i === 1;
        const holeW = isLarge ? 1.55 : 0.72;
        const holeH = isLarge ? 1.05 : 0.58;
        const holeY = isLarge ? 2.45 : 2.25;
        const slot = new THREE.Mesh(new THREE.BoxGeometry(holeW, holeH, 0.72), pal.darkVoid);
        slot.position.set(ex, holeY, ez);
        slot.rotation.y = ry;
        g.add(slot);
      }
    }

    // Lush trailing olive/russet ivy draping on the South & SW falsa-braga walls (input_file_1 & 2)
    if (i >= 4 && i <= 9 && len > 5) {
      const tufts = Math.max(2, Math.floor(len / 6.2));
      for (let t = 0; t < tufts; t++) {
        if (rand() < 0.2) continue;
        const f = (t + 0.35 + rand() * 0.3) / tufts;
        const ix = a[0] + dx * f + nx * 0.12;
        const iz = a[1] + dz * f + nz * 0.12;
        const drapeH = 1.0 + rand() * 1.45;
        const mat = rand() > 0.4 ? pal.ivyGreen : pal.ivyRusset;
        const ivy = new THREE.Mesh(new THREE.BoxGeometry(1.8 + rand() * 1.6, drapeH, 0.45), mat);
        ivy.position.set(ix, Y_OUTER_TOP - drapeH * 0.42, iz);
        ivy.rotation.y = ry;
        ivy.castShadow = true;
        g.add(ivy);
      }
    }
  }

  // Sloped battered granite glacis apron along WSW outer counterguard (input_file_1 left side!)
  const glacisTop: PtXZ[] = [OUTER_WALL[6], OUTER_WALL[7], OUTER_WALL[8]];
  const glacisBot = offsetOutwardCW(glacisTop, 2.5);
  const glacisMesh = new THREE.Mesh(
    buildBatteredWallCW(glacisTop, glacisBot, 1.85, Y_BASE, 4.2, 2.6),
    pal.graniteTrim
  );
  glacisMesh.receiveShadow = true;
  g.add(glacisMesh);

  // Inner backing ledge around the dry outer walls
  const innerRing = new THREE.Mesh(buildPolygonCapXZ(outerIn, 0.0, 0.08), pal.moatGrass);
  innerRing.visible = false;
  g.add(innerRing);

  // Characteristic 3-column granite lintel bench niche on South falsa-braga wall (input_file_2 bottom right!)
  const benchGrp = new THREE.Group();
  benchGrp.position.set(-14.0, Y_MOAT, 32.8);
  benchGrp.rotation.y = -0.14;
  for (const bx of [-1.8, 0, 1.8]) {
    addBox(benchGrp, 0.45, 1.65, 0.45, bx, 0.85, 0.65, pal.graniteTrim, 0, 2, 2);
  }
  addBox(benchGrp, 4.7, 0.55, 1.15, 0, 1.9, 0.45, pal.graniteTrim, 0, 2.6, 1.6);
  g.add(benchGrp);

  // Narrow stone dividing traverse wall crossing the West grass moat (input_file_0 bottom-center!)
  buildFlatWallStripSegment([-36.5, 22.0], [-48.5, 28.0], Y_BASE, 2.4, 1.5, pal.outerRubble, g, 3.6, 2.2);

  // Low vaulted stone casemate bunker tucked inside the South moat (crop_6 bottom-center!)
  addBox(g, 13.5, 3.2, 6.2, -3.5, 1.6, 20.8, pal.outerRubble, 0, 4.2, 2.8);
  const bunkerDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.9, 0.4), pal.darkVoid);
  bunkerDoor.position.set(-9.6, 1.0, 23.85);
  g.add(bunkerDoor);

  // 1798 Reinaldo Oudinot Neoclassical East Gatehouse (crop_9 bottom-center!)
  buildOudinotGatehouse(g, pal);
}

function buildOudinotGatehouse(g: THREE.Group, pal: ForteDeSaoJoaoBaptistaPalette): void {
  const gate = new THREE.Group();
  gate.position.set(46.2, Y_EAST_PLAZA, 11.0);

  // Blockbody pierced with arched gateway
  const spandrel = new THREE.Mesh(createArchSpandrelGeometry(7.2, 6.2, 1.55, 2.5, 6.8), pal.graniteTrim);
  spandrel.rotation.y = Math.PI / 2;
  spandrel.castShadow = true;
  spandrel.receiveShadow = true;
  gate.add(spandrel);

  // Recessed dark timber double doors inside gatehouse tunnel
  const gateDoor = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 4.0), pal.gateWoodDark);
  gateDoor.rotation.y = Math.PI / 2;
  gateDoor.position.set(1.2, 2.0, 0);
  gate.add(gateDoor);

  // Neoclassical projecting pilasters, frieze & cornice facing outward (+X)
  for (const sz of [-2.4, 2.4]) {
    addBox(gate, 0.55, 5.4, 0.72, 3.42, 2.7, sz, pal.graniteTrim, 0, 2.4, 2.4);
  }
  addBox(gate, 0.78, 0.65, 7.6, 3.35, 5.85, 0, pal.graniteTrim, 0, 3.2, 1.6);
  // Roof slab with slight parapet lip
  addBox(gate, 6.8, 0.45, 7.1, 0, 6.32, 0, pal.rubbleDeck, 0, 3.5, 3.5);

  // Paved exterior approach causeway ramp with low granite curb parapets (+X outward!)
  addBox(gate, 12.0, 0.45, 5.6, 9.2, -0.1, 0, pal.eastPlazaStone, 0, 4.0, 4.0, false);
  for (const sz of [-2.85, 2.85]) {
    addBox(gate, 12.0, 0.85, 0.62, 9.2, 0.35, sz, pal.graniteTrim, 0, 3.6, 1.8);
  }

  g.add(gate);
}

function buildInnerBastionedCitadel(g: THREE.Group, pal: ForteDeSaoJoaoBaptistaPalette): void {
  const innerBot = offsetOutwardCW(INNER_TOP, 1.35);

  // Monumental battered Atlantic-grey granite citadel walls
  const wallsMesh = new THREE.Mesh(
    buildBatteredWallCW(INNER_TOP, innerBot, Y_TERRACE, Y_BASE, 5.6, 4.4),
    pal.innerGranite
  );
  wallsMesh.castShadow = true;
  wallsMesh.receiveShadow = true;
  g.add(wallsMesh);

  // Terrace floor punched open around the sunken Old Church Nave Courtyard (x=-13.2..+1.5, z=-14.2..+1.6)
  const courtHole: PtXZ[] = [
    [-13.2, 1.6],
    [1.8, 1.6],
    [1.8, -14.2],
    [-13.2, -14.2],
  ];
  const terrace = new THREE.Mesh(
    buildPolygonCapXZ(INNER_TOP, Y_TERRACE, 0.08, [courtHole]),
    pal.flagstonePaving
  );
  terrace.receiveShadow = true;
  g.add(terrace);

  // Sunken Nave Courtyard floor & retaining walls (Y_COURT = 4.8 m)
  const courtFloor = new THREE.Mesh(
    buildPolygonCapXZ(courtHole, Y_COURT, 0.09),
    pal.eastPlazaStone
  );
  courtFloor.receiveShadow = true;
  g.add(courtFloor);
  for (let i = 0; i < courtHole.length; i++) {
    const a = courtHole[i];
    const b = courtHole[(i + 1) % courtHole.length];
    buildFlatWallStripSegment(b, a, Y_COURT - 0.5, Y_TERRACE, 0.65, pal.innerGranite, g, 4.4, 3.4);
  }
  // Stone staircase descending from NW terrace into sunken Nave Courtyard (crop_7!)
  for (let s = 0; s < 10; s++) {
    addBox(g, 0.45, 0.36, 2.2, -11.4 + s * 0.42, Y_TERRACE - 0.2 - s * 0.34, -12.8, pal.graniteTrim, 0, 2, 1);
  }

  // Rough exposed rubble deck patches on NW bastion & NE bastion (crop_7, crop_8, crop_9)
  const nwRubble: PtXZ[] = [
    [-36.5, -18.8],
    [-29.2, -24.8],
    [-23.2, -21.5],
    [-23.5, -11.8],
    [-33.8, -13.2],
  ];
  const nwCap = new THREE.Mesh(buildPolygonCapXZ(nwRubble, Y_TERRACE + 0.08, 0.14), pal.rubbleDeck);
  nwCap.receiveShadow = true;
  g.add(nwCap);

  const neRubble: PtXZ[] = [
    [17.2, -23.4],
    [26.2, -24.6],
    [33.8, -17.6],
    [31.0, -11.8],
    [20.2, -11.5],
  ];
  const neCap = new THREE.Mesh(buildPolygonCapXZ(neRubble, Y_TERRACE + 0.08, 0.14), pal.moatGrass);
  neCap.receiveShadow = true;
  g.add(neCap);

  // Horizontal proud stone cordon molding wrapping the entire citadel at Y_TERRACE
  const cordon = new StrutBatch();
  const embrasureMap = new Map<number, number[]>([
    [23, [0.18, 0.42, 0.66, 0.88]], // West curtain: 4 crisp embrasures (crop_7 & input_file_0!)
    [20, [0.28, 0.72]],             // SW bastion West face: 2 splayed cannon embrasures!
    [19, [0.22, 0.54, 0.84]],       // SW bastion South face: 3 thick merlon openings (input_file_2!)
    [2, [0.5]],                     // NW bastion WSW face
    [3, [0.55]],                    // NW bastion NW face
    [9, [0.45]],                    // NE bastion NE face
    [10, [0.5]],                    // NE bastion E face
  ]);

  for (let i = 0; i < INNER_TOP.length; i++) {
    const a = INNER_TOP[i];
    const b = INNER_TOP[(i + 1) % INNER_TOP.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const nx = dz / len;
    const nz = -dx / len;
    const ry = -Math.atan2(dz, dx);

    cordon.addCoords(a[0], Y_TERRACE, a[1], b[0], Y_TERRACE, b[1], 0.22);

    // Skip parapet across East barracks facade wall (edge 12->13) where 2-story building rises directly
    if (i === 12) continue;

    const fracs = embrasureMap.get(i);
    const thick = i === 19 || i === 20 || i === 23 ? 1.55 : 1.15;
    if (!fracs) {
      buildFlatWallStripSegment(a, b, Y_TERRACE - 0.1, Y_PARAPET - 0.35, thick, pal.innerGranite, g, 4.4, 2.4);
      continue;
    }

    const gapHalf = 0.88;
    let cursor = 0;
    for (const frac of fracs) {
      const mid = frac * len;
      const gStart = Math.max(cursor + 0.9, mid - gapHalf);
      const gEnd = Math.min(len - 0.9, mid + gapHalf);
      const mLen = gStart - cursor;
      if (mLen > 0.35) {
        const dm = cursor + mLen * 0.5;
        addBox(
          g,
          mLen,
          Y_PARAPET - Y_TERRACE,
          thick,
          a[0] + ux * dm - nx * (thick * 0.5),
          0.5 * (Y_TERRACE + Y_PARAPET),
          a[1] + uz * dm - nz * (thick * 0.5),
          pal.innerGranite,
          ry,
          4.0,
          2.6
        );
      }
      const gm = 0.5 * (gStart + gEnd);
      addBox(
        g,
        gEnd - gStart + 0.15,
        Y_SILL - Y_TERRACE,
        thick,
        a[0] + ux * gm - nx * (thick * 0.5),
        0.5 * (Y_TERRACE + Y_SILL),
        a[1] + uz * gm - nz * (thick * 0.5),
        pal.graniteTrim,
        ry,
        3.2,
        1.8
      );
      cursor = gEnd;
    }
    const tailLen = len - cursor;
    if (tailLen > 0.35) {
      const dm = cursor + tailLen * 0.5;
      addBox(
        g,
        tailLen,
        Y_PARAPET - Y_TERRACE,
        thick,
        a[0] + ux * dm - nx * (thick * 0.5),
        0.5 * (Y_TERRACE + Y_PARAPET),
        a[1] + uz * dm - nz * (thick * 0.5),
        pal.innerGranite,
        ry,
        4.0,
        2.6
      );
    }
  }
  g.add(cordon.build(pal.graniteTrim, 8));

  // North curtain wall base arched casemate portals + rectangular doorway (crop_8 center!)
  for (const px of [-2.0, 5.2]) {
    const portal = new THREE.Mesh(createArchSpandrelGeometry(4.2, 4.0, 1.3, 1.6, 0.9), pal.graniteTrim);
    portal.position.set(px, Y_MOAT, -18.0);
    g.add(portal);
    const voidArch = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.7, 0.6), pal.darkVoid);
    voidArch.position.set(px, Y_MOAT + 1.35, -17.6);
    g.add(voidArch);
  }
  const nDoor = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.6), pal.darkVoid);
  nDoor.position.set(-10.2, Y_MOAT + 1.3, -18.05);
  g.add(nDoor);

  // Iconic circular dark cannon-port hole on the NE granite shoulder (crop_9 right of 3 arches!)
  const oculusHole = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.6, 16), pal.darkVoid);
  oculusHole.rotation.z = Math.PI / 2;
  oculusHole.position.set(20.1, 7.6, -5.8);
  g.add(oculusHole);

  // Iconic Atlantic-facing Guarita (bartizan) perched on the SW bastion tip (input_file_3!)
  buildGuarita(g, pal, -36.8, Y_TERRACE - 0.1, 24.8, -Math.PI * 0.72);

  // Twin tall steel flagpoles + waving Portuguese flag (input_file_0, 1, 2!)
  buildFlagpoles(g, pal);
}

function buildGuarita(
  g: THREE.Group,
  pal: ForteDeSaoJoaoBaptistaPalette,
  x: number,
  y: number,
  z: number,
  rotY: number
): void {
  const b = new THREE.Group();
  b.position.set(x, y, z);
  b.rotation.y = rotY;

  // Tapered molded granite corbel pedestal projecting cleanly over the bastion corner
  const corbelPts = [
    new THREE.Vector2(0.0, -1.65),
    new THREE.Vector2(0.35, -1.3),
    new THREE.Vector2(0.75, -0.82),
    new THREE.Vector2(1.12, -0.45),
    new THREE.Vector2(1.42, -0.15),
    new THREE.Vector2(1.48, 0.08),
    new THREE.Vector2(0.0, 0.08),
  ];
  const corbel = new THREE.Mesh(new THREE.LatheGeometry(corbelPts, 16), pal.graniteTrim);
  corbel.castShadow = true;
  corbel.receiveShadow = true;
  b.add(corbel);

  // Dark hollow interior cylinder so lookout window reveals genuine depth (input_file_3!)
  const innerFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 2.55, 16), pal.darkVoid);
  innerFloor.position.set(0, 1.32, 0);
  b.add(innerFloor);

  // Open weathered cylindrical shell built as vertical strips leaving rectangular Atlantic window gap
  const r = 1.32;
  const h = 2.65;
  const segs = 16;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const isWindowCol = i === 0 || i === 1;
    const colW = (2 * Math.PI * r) / segs + 0.06;
    if (isWindowCol) {
      // Wall below & above window opening
      addBox(b, colW, 1.25, 0.28, Math.sin(a) * r, 0.68, Math.cos(a) * r, pal.innerGranite, a, 2.5, 2.2);
      addBox(b, colW, 0.45, 0.28, Math.sin(a) * r, 2.48, Math.cos(a) * r, pal.innerGranite, a, 2.5, 2.2);
    } else {
      addBox(b, colW, h, 0.28, Math.sin(a) * r, 1.38, Math.cos(a) * r, pal.innerGranite, a, 2.5, 2.2);
    }
  }

  // Chamfered granite window frame facing the ocean/jetty (input_file_3!)
  const wa = (0.5 / segs) * Math.PI * 2;
  const wFrame = new THREE.Group();
  wFrame.position.set(Math.sin(wa) * (r + 0.08), 1.82, Math.cos(wa) * (r + 0.08));
  wFrame.rotation.y = wa;
  addBox(wFrame, 1.24, 0.16, 0.36, 0, 0.48, 0, pal.graniteTrim, 0, 1.5, 1.5);
  addBox(wFrame, 1.24, 0.16, 0.36, 0, -0.48, 0, pal.graniteTrim, 0, 1.5, 1.5);
  addBox(wFrame, 0.16, 0.88, 0.36, -0.54, 0, 0, pal.graniteTrim, 0, 1.5, 1.5);
  addBox(wFrame, 0.16, 0.88, 0.36, 0.54, 0, 0, pal.graniteTrim, 0, 1.5, 1.5);
  b.add(wFrame);

  // Prominent rounded torus molding eaves ring + hemispherical stone dome + finial
  const eaves = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.16, 8, 20), pal.graniteTrim);
  eaves.rotation.x = Math.PI / 2;
  eaves.position.set(0, 2.74, 0);
  eaves.castShadow = true;
  b.add(eaves);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    pal.graniteTrim
  );
  dome.position.set(0, 2.78, 0);
  dome.castShadow = true;
  dome.receiveShadow = true;
  b.add(dome);

  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 8), pal.graniteTrim);
  finial.position.set(0, 4.35, 0);
  b.add(finial);

  g.add(b);
}

function buildFlagpoles(g: THREE.Group, pal: ForteDeSaoJoaoBaptistaPalette): void {
  const poles = new StrutBatch();
  // Tall main Portuguese flag pole & secondary halyard pole on SW bastion parapet (input_file_1 & 2)
  poles.addCoords(-30.0, Y_TERRACE, 22.8, -30.0, Y_TERRACE + 9.8, 22.8, 0.07);
  poles.addCoords(-24.2, Y_TERRACE, 17.8, -24.2, Y_TERRACE + 7.2, 17.8, 0.055);
  g.add(poles.build(pal.steelPole, 6));

  // Slightly rippled waving Portuguese flag cloth (input_file_0!)
  const fGeom = new THREE.PlaneGeometry(3.2, 2.1, 10, 4);
  const fPos = fGeom.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    const px = fPos.getX(i) + 1.6;
    const t = px / 3.2;
    fPos.setX(i, px);
    fPos.setZ(i, Math.sin(t * Math.PI * 2.2) * 0.16 * t);
  }
  fPos.needsUpdate = true;
  fGeom.computeVertexNormals();
  const flag = new THREE.Mesh(fGeom, pal.portugueseFlag);
  flag.position.set(-30.0, Y_TERRACE + 8.6, 22.8);
  flag.rotation.y = 0.25;
  flag.castShadow = true;
  g.add(flag);
}

function buildUShapedBarracksAndEastFacade(g: THREE.Group, pal: ForteDeSaoJoaoBaptistaPalette): void {
  // 1) LONG SOUTH BARRACKS WING (x = -21.0 .. +13.0, z = +2.0 .. +9.0, 1 tall story on Y_TERRACE)
  addBox(g, 34.0, 4.6, 7.0, -4.0, Y_TERRACE + 2.3, 5.5, pal.creamPlaster, 0, 5.5, 4.0);
  addHippedRoof(g, -21.0, 13.0, 2.0, 9.0, Y_TERRACE + 4.6, 3.0, pal.roofTerracotta, pal.roofRidge);

  // South facade rhythm: alternating recessed windows and deep burgundy doors (crop_6 center!)
  const sBays: Array<[number, boolean]> = [
    [-17.2, false],
    [-13.0, true],
    [-8.8, false],
    [-4.6, false],
    [-0.4, true],
    [3.8, false],
    [8.0, true],
  ];
  for (const [wx, isDoor] of sBays) {
    addFramedWindow(
      g,
      wx,
      isDoor ? Y_TERRACE + 1.35 : Y_TERRACE + 2.35,
      9.02,
      isDoor ? 1.25 : 1.15,
      isDoor ? 2.45 : 1.55,
      0,
      pal,
      isDoor
    );
  }

  // North courtyard face: weathered granite blind-arch gallery wall dropping to Y_COURT (crop_8 center!)
  addBox(g, 16.5, Y_TERRACE - Y_COURT + 0.1, 0.9, -5.2, 0.5 * (Y_TERRACE + Y_COURT), 1.8, pal.innerGranite, 0, 4.8, 3.6);
  for (let i = 0; i < 4; i++) {
    const ax = -11.0 + i * 3.8;
    const archVoid = new THREE.Mesh(createArchSpandrelGeometry(2.6, 3.4, 1.0, 1.5, 0.45), pal.graniteTrim);
    archVoid.position.set(ax, Y_COURT, 1.25);
    g.add(archVoid);
    const dark = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.4, 0.35), pal.darkVoid);
    dark.position.set(ax, Y_COURT + 1.2, 1.48);
    g.add(dark);
  }

  // 2) WEST CROSS-WING (1-story facing W curtain in crop_7; 2.5-story manor facade facing E courtyard in crop_9!)
  addBox(g, 8.2, Y_TERRACE + 4.8 - Y_COURT, 15.2, -17.4, 0.5 * (Y_COURT + Y_TERRACE + 4.8), -5.6, pal.creamPlaster, 0, 5.2, 4.0);
  addHippedRoof(g, -21.5, -13.3, -13.2, 2.0, Y_TERRACE + 4.8, 3.2, pal.roofTerracotta, pal.roofRidge);
  // West face (crop_7 foreground: 2 square granite-framed windows + 1 red door!)
  addFramedWindow(g, -21.52, Y_TERRACE + 2.25, -9.2, 1.25, 1.4, -Math.PI / 2, pal, false);
  addFramedWindow(g, -21.52, Y_TERRACE + 2.25, -4.6, 1.25, 1.4, -Math.PI / 2, pal, false);
  addFramedWindow(g, -21.52, Y_TERRACE + 1.35, -0.4, 1.3, 2.45, -Math.PI / 2, pal, true);
  // East courtyard face (crop_9 top-center: 3 cols × 3 rows of windows!)
  for (const wz of [-10.0, -5.8, -1.6]) {
    addFramedWindow(g, -13.28, Y_COURT + 1.8, wz, 1.1, 1.35, Math.PI / 2, pal, wz === -1.6);
    addFramedWindow(g, -13.28, Y_COURT + 4.4, wz, 1.1, 1.35, Math.PI / 2, pal, false);
    addFramedWindow(g, -13.28, Y_COURT + 6.9, wz, 1.1, 1.35, Math.PI / 2, pal, false);
  }

  // 3) EAST 2-STORY ENTRANCE WING (crop_9 dead center!)
  addBox(g, 7.6, 9.0, 14.0, 16.0, 8.3, 2.2, pal.creamPlaster, 0, 5.2, 4.0);
  // Multi-hipped East roof with 3 rhythmic transverse cross-hips (crop_9 signature detail!)
  addHippedRoof(g, 12.2, 19.8, -4.8, 9.2, 12.8, 3.2, pal.roofTerracotta, pal.roofRidge);
  for (const hz of [-2.2, 2.2, 6.6]) {
    addHippedRoof(g, 14.0, 20.1, hz - 2.2, hz + 2.2, 12.75, 2.95, pal.roofTerracotta, pal.roofRidge, 0.16);
  }

  // Iconic 3 tall French balcony windows + ground arched doorway & 2 square windows facing East (+X)
  const eBaysZ = [-1.8, 2.2, 6.2];
  for (const wz of eBaysZ) {
    addFramedWindow(g, 19.82, 10.3, wz, 1.35, 2.65, Math.PI / 2, pal, false, true);
    addFramedWindow(g, 19.82, 6.2, wz, 1.25, wz === 6.2 ? 2.15 : 1.35, Math.PI / 2, pal, wz === 6.2);
  }

  // Iconic 3-ARCH GRANITE ARCADE SCREEN at East plaza floor level (crop_9 bottom-center!)
  for (let i = 0; i < 3; i++) {
    const az = -1.8 + i * 4.0;
    const archBlock = new THREE.Mesh(
      createArchSpandrelGeometry(4.0, 4.2, 1.35, 1.85, 1.15),
      pal.graniteTrim
    );
    archBlock.rotation.y = Math.PI / 2;
    archBlock.position.set(21.4, Y_EAST_PLAZA, az);
    archBlock.castShadow = true;
    archBlock.receiveShadow = true;
    g.add(archBlock);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 3.6), pal.darkVoid);
    backing.position.set(19.95, Y_EAST_PLAZA + 1.8, az);
    g.add(backing);
  }
  addBox(g, 1.45, 0.35, 12.6, 21.4, Y_EAST_PLAZA + 4.35, 2.2, pal.graniteTrim, 0, 3.8, 1.4);

  // 4) NE CORNER 2-STORY WING projecting Eastward (crop_9 right side of 3 balconies!)
  addBox(g, 8.6, 9.2, 8.2, 16.5, 8.4, -8.8, pal.creamPlaster, 0, 5.2, 4.0);
  addHippedRoof(g, 12.2, 20.8, -12.9, -4.7, 13.0, 3.1, pal.roofTerracotta, pal.roofRidge);
  addFramedWindow(g, 20.82, 10.2, -10.5, 1.2, 1.5, Math.PI / 2, pal, false);
  addFramedWindow(g, 20.82, 10.2, -7.1, 1.2, 1.5, Math.PI / 2, pal, false);

  // 5) SE ANNEX + SE BASTION GUARDHOUSE COTTAGE (crop_6 right & crop_9 left!)
  addBox(g, 9.2, 5.2, 6.2, 17.5, Y_TERRACE + 1.8, 12.2, pal.creamPlaster, 0, 5.0, 3.8);
  addHippedRoof(g, 12.9, 22.1, 9.1, 15.3, Y_TERRACE + 4.4, 2.6, pal.roofTerracotta, pal.roofRidge);
  // Vaulted dark passage arch on South face of SE annex (crop_6 center-right!)
  const passArch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.0, 0.8), pal.darkVoid);
  passArch.position.set(14.5, Y_TERRACE + 1.2, 15.1);
  g.add(passArch);
  addFramedWindow(g, 22.12, Y_TERRACE + 2.1, 10.8, 1.15, 1.35, Math.PI / 2, pal, false);
  addFramedWindow(g, 22.12, Y_TERRACE + 2.1, 13.6, 1.15, 1.35, Math.PI / 2, pal, false);

  // Guardhouse cottage perched cleanly on the SE bastion flank (crop_6 far right!)
  addBox(g, 6.6, 3.4, 5.0, 23.2, Y_TERRACE + 1.7, 15.6, pal.creamPlaster, 0, 4.4, 3.2);
  addHippedRoof(g, 19.9, 26.5, 13.1, 18.1, Y_TERRACE + 3.4, 2.1, pal.roofTerracotta, pal.roofRidge);
  addFramedWindow(g, 21.8, Y_TERRACE + 1.85, 18.12, 1.05, 1.2, 0, pal, false);
  addFramedWindow(g, 24.8, Y_TERRACE + 1.2, 18.12, 1.15, 2.25, 0, pal, true);
}

function buildOctagonalRenaissanceChurch(g: THREE.Group, pal: ForteDeSaoJoaoBaptistaPalette): void {
  const ch = new THREE.Group();
  ch.position.set(4.8, Y_COURT, -6.5);

  const rExt = 6.95;
  const wallT = 1.05;
  const rInt = rExt - wallT;
  const hDrum = 11.8; // Y_COURT (4.8) -> 16.6 m
  const sides = 8;

  // Solid base anchor reaching safely down below Y_COURT
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(rExt + 0.12, rExt + 0.25, Y_COURT + 0.5, sides),
    pal.churchDrum
  );
  plinth.position.set(0, -0.5 * (Y_COURT + 0.5), 0);
  plinth.rotation.y = Math.PI / 8;
  plinth.receiveShadow = true;
  ch.add(plinth);

  // Build 8 real thick ashlar walls leaving side 4 (West, -X facing courtyard!) open as a triumphal arch!
  const apothem = rExt * Math.cos(Math.PI / 8);
  const faceW = 2 * rExt * Math.sin(Math.PI / 8);

  for (let i = 0; i < sides; i++) {
    // Rotate so i = 0 points East (+X), i = 4 points West (-X, facing Nave Courtyard!)
    const ang = (i / sides) * Math.PI * 2;
    const wallGrp = new THREE.Group();
    wallGrp.rotation.y = -ang;

    if (i === 4) {
      // Monumental open West Renaissance triumphal arch (crop_7 dead center!)
      const archWall = new THREE.Mesh(
        createArchSpandrelGeometry(faceW + 0.45, hDrum, 2.35, 5.2, wallT),
        pal.churchDrum
      );
      archWall.position.set(0, 0, -apothem + wallT * 0.5);
      // Local +Z faces outward when rotated by -ang: wait, for ang = PI, -ang points +Z to -X?
      // Better: align using rotation.y = ang + PI/2 so local +Z faces radially outward (+X for i=0, -X for i=4)!
      wallGrp.rotation.y = Math.PI / 2 - ang;
      archWall.position.set(0, 0, apothem - wallT * 0.5);
      archWall.castShadow = true;
      archWall.receiveShadow = true;
      wallGrp.add(archWall);

      // Flanking pilasters & Renaissance arch pediment molding
      for (const sx of [-faceW * 0.42, faceW * 0.42]) {
        addBox(wallGrp, 0.52, 8.2, 0.35, sx, 4.1, apothem + 0.14, pal.graniteTrim, 0, 2, 3);
      }
      addBox(wallGrp, faceW + 0.35, 0.55, 0.48, 0, 8.5, apothem + 0.22, pal.graniteTrim, 0, 3, 1.5);
    } else {
      wallGrp.rotation.y = Math.PI / 2 - ang;
      // Solid thick masonry wall with warm ashlar interior face
      addBox(
        wallGrp,
        faceW + 0.4,
        hDrum,
        wallT,
        0,
        hDrum * 0.5,
        apothem - wallT * 0.5,
        pal.churchDrum,
        0,
        4.2,
        3.6
      );
      const innerPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(faceW - 0.3, hDrum - 0.2),
        pal.churchInterior
      );
      innerPanel.rotation.y = Math.PI;
      innerPanel.position.set(0, hDrum * 0.5, apothem - wallT - 0.02);
      wallGrp.add(innerPanel);

      // Lower splayed recessed clerestory windows on N/S/SE/NE facets (input_file_5!)
      if (i === 1 || i === 2 || i === 6 || i === 7) {
        const winOut = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.55, 0.32), pal.windowGlass);
        winOut.position.set(0, 6.2, apothem + 0.02);
        const winIn = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.55), pal.windowLit);
        winIn.rotation.y = Math.PI;
        winIn.position.set(0, 6.2, apothem - wallT - 0.04);
        wallGrp.add(winOut, winIn);
      }
    }

    ch.add(wallGrp);
  }

  // Hollow interior granite altar steps & tall dark wooden cross on East (+X) wall (input_file_5!)
  for (let s = 0; s < 3; s++) {
    addBox(ch, 1.8 - s * 0.35, 0.24, 5.2, apothem - wallT - 0.9 + s * 0.35, 0.12 + s * 0.24, 0, pal.graniteTrim, 0, 2, 1);
  }
  const crossPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.9, 0.18), pal.crossWood);
  crossPost.position.set(apothem - wallT - 0.22, 3.1, 0);
  const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 2.35), pal.crossWood);
  crossArm.position.set(apothem - wallT - 0.22, 4.15, 0);
  ch.add(crossPost, crossArm);

  // Inner warm stone floor
  const inFloor = new THREE.Mesh(new THREE.CircleGeometry(rInt + 0.3, sides), pal.eastPlazaStone);
  inFloor.rotation.x = -Math.PI / 2;
  inFloor.position.set(0, 0.06, 0);
  ch.add(inFloor);

  // Projecting octagonal molded granite cornice eaves ring (crisp white-grey overhang in crop_7 & crop_9!)
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(7.75, 7.25, 0.72, sides), pal.graniteTrim);
  cornice.position.set(0, hDrum + 0.32, 0);
  cornice.rotation.y = Math.PI / 8;
  cornice.castShadow = true;
  cornice.receiveShadow = true;
  ch.add(cornice);

  // Iconic pale chalk-white 8-faceted ribbed Renaissance dome (crop_6, 7, 8, 9!)
  const domePts: THREE.Vector2[] = [];
  const dSegs = 12;
  const rDome = 6.8;
  const hDome = 7.4;
  for (let s = 0; s <= dSegs; s++) {
    const t = s / dSegs;
    const phi = t * Math.PI * 0.48;
    domePts.push(new THREE.Vector2(Math.max(0.05, rDome * Math.cos(phi)), hDrum + 0.65 + hDome * Math.sin(phi)));
  }
  const domeMesh = new THREE.Mesh(new THREE.LatheGeometry(domePts, sides), pal.churchDome);
  domeMesh.rotation.y = Math.PI / 8;
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  ch.add(domeMesh);

  // 8 proud meridian vertical stone ribs accentuating the octagonal dome silhouette
  const ribs = new StrutBatch();
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2 + Math.PI / 8;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    for (let k = 0; k < dSegs; k++) {
      const p0 = domePts[k];
      const p1 = domePts[k + 1];
      ribs.addCoords(c * p0.x, p0.y, s * p0.x, c * p1.x, p1.y, s * p1.x, 0.13);
    }
  }
  ch.add(ribs.build(pal.graniteTrim, 5));

  // Clerestory rectangular dark windows centered on alternating lower dome facets (crop_9 & input_file_5!)
  for (let i = 0; i < sides; i += 2) {
    const ang = (i / sides) * Math.PI * 2;
    const winGrp = new THREE.Group();
    winGrp.rotation.y = Math.PI / 2 - ang;
    const winDrum = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.48, 0.25), pal.windowGlass);
    winDrum.position.set(0, hDrum + 2.35, rDome * 0.89);
    winDrum.rotation.x = -0.22;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.72, 0.14), pal.graniteTrim);
    frame.position.set(0, hDrum + 2.35, rDome * 0.875);
    frame.rotation.x = -0.22;
    winGrp.add(frame, winDrum);
    ch.add(winGrp);
  }

  // Small stone oculus cap & pinnacle finial peaking at Y = 25.5 m
  const oculusCap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.45, sides), pal.graniteTrim);
  oculusCap.position.set(0, hDrum + 0.65 + hDome + 0.12, 0);
  const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.88, 8), pal.graniteTrim);
  pinnacle.position.set(0, hDrum + 0.65 + hDome + 0.72, 0);
  ch.add(oculusCap, pinnacle);

  g.add(ch);
}

function buildCourtyardTreesAndShrubs(g: THREE.Group, pal: ForteDeSaoJoaoBaptistaPalette): void {
  const addClusterTree = (
    x: number,
    z: number,
    trunkH: number,
    crownR: number,
    flattenY: number,
    mat: THREE.Material
  ): void => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, trunkH, 7), pal.treeTrunk);
    trunk.position.set(x, trunkH * 0.5, z);
    trunk.castShadow = true;
    g.add(trunk);

    const lobes: Array<[number, number, number, number]> = [
      [0, trunkH + crownR * flattenY * 0.45, 0, 1.0],
      [-0.45 * crownR, trunkH + crownR * flattenY * 0.25, 0.35 * crownR, 0.68],
      [0.48 * crownR, trunkH + crownR * flattenY * 0.22, -0.28 * crownR, 0.65],
      [0.12 * crownR, trunkH + crownR * flattenY * 0.32, 0.52 * crownR, 0.6],
      [-0.22 * crownR, trunkH + crownR * flattenY * 0.3, -0.46 * crownR, 0.62],
    ];
    for (const [lx, ly, lz, sc] of lobes) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(crownR * sc, 1), mat);
      m.scale.set(1.12, flattenY, 1.05);
      m.position.set(x + lx, ly, z + lz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
  };

  // Iconic giant East entrance courtyard tree right North of Oudinot Gatehouse (crop_6, 8, 9!)
  addClusterTree(35.8, -0.5, 4.4, 7.6, 0.62, pal.treeCanopyMid);
  // Dense dark-green foliage mound covering South moat casemate (crop_6 center-bottom!)
  addClusterTree(-4.2, 21.5, 1.2, 5.8, 0.48, pal.treeCanopyDark);
  // SE moat clump tucked cleanly inside the outer wall corner (crop_6 & crop_7!)
  addClusterTree(28.5, 22.0, 1.4, 4.9, 0.52, pal.treeCanopyDark);
  // North moat pocket shrubs + red-flowering bush (crop_8 bottom center!)
  addClusterTree(-2.5, -20.6, 0.9, 2.8, 0.52, pal.treeCanopyDark);
  const redBush = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 1), pal.flowerRed);
  redBush.scale.set(1.3, 0.48, 0.95);
  redBush.position.set(-7.5, 1.0, -21.2);
  redBush.castShadow = true;
  g.add(redBush);
}

function buildPreservedPromenadePalms(
  foz: THREE.Group,
  terrain: TerrainSystem,
  m: CityMaterials
): void {
  // Preserve the 18 Avenida Dom Carlos I / Passeio Alegre palms with corrected Three.js rotation.y inverse!
  const cosR = Math.cos(foz.rotation.y);
  const sinR = Math.sin(foz.rotation.y);
  for (let i = 0; i < 18; i++) {
    const lon = -8.6655 - i * 0.00042;
    const lat = 41.1476 + Math.sin(i * 0.2) * 0.0001;
    const xz = lonLatToXZ(lon, lat);
    const y = terrain.sampleElevation(xz.x, xz.z);
    if (y < 0.8) continue;

    const dx = xz.x - foz.position.x;
    const dz = xz.z - foz.position.z;
    const localX = dx * cosR - dz * sinR;
    const localZ = dx * sinR + dz * cosR;
    const localY = y - foz.position.y;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 7.5, 7), m.palmTrunk);
    trunk.position.set(localX, localY + 3.75, localZ);
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(2.8, 8, 6), m.palmLeaf);
    crown.scale.set(1.2, 0.65, 1.2);
    crown.position.set(localX, localY + 7.8, localZ);
    crown.castShadow = true;
    foz.add(trunk, crown);
  }
}

// ---------- PUBLIC API / EXPORTS

export function buildForteDeSaoJoaoBaptista(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const foz = placeAtTerrain(FORT_LON, FORT_LAT, terrain, FORT_ROT_Y);
  foz.name = 'forte-de-sao-joao-baptista';

  const pal = createForteDeSaoJoaoBaptistaPalette();
  buildOuterFalsaBragaAndMoat(foz, pal);
  buildInnerBastionedCitadel(foz, pal);
  buildUShapedBarracksAndEastFacade(foz, pal);
  buildOctagonalRenaissanceChurch(foz, pal);
  buildCourtyardTreesAndShrubs(foz, pal);
  buildPreservedPromenadePalms(foz, terrain, m);

  return foz;
}
