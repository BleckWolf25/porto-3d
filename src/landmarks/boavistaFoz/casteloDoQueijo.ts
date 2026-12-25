/**
 * @file casteloDoQueijo.ts
 *
 * @version 3.0.3
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 exterior replica of Castelo do Queijo traced from orthophoto.
 *
 * @description
 * Rebuilt directly from the top-down orthophoto and street/parapet photographs: exact 9-vertex
 * asymmetric pentagonal bastioned footprint (NO island moat, NO floating potato boulders!)
 * rotated -0.502 rad so the recessed East gatehouse and bridge point ESE straight into Praça
 * Gonçalves Zarco; tight concrete V-shaped dry landward ditch with counterscarp walkway; arched
 * radial-voussoir Portão de Armas with studded double doors, brass Comandos plaque, Baroque
 * Royal Coat of Arms + stone orb, recessed chain slots, twin taut iron drawbridge chains, and
 * timber plank drawbridge; 4 open-doorway hollow domed bartizans (guaritas) on their true
 * corners; ONE continuous linear inner courtyard roof block (NNE trapezoidal terracotta wedge +
 * central ribbed skylight roof with clerestory knee-wall + SSW square terracotta wing); 9
 * embrasured black iron naval cannons (including both gate-flank shoulder guns); and creeping
 * olive/burgundy carpobrotus ice-plant parapet cushions.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { placeAtTerrain, StrutBatch } from '../helpers.ts';
import { createCasteloDoQueijoPalette, type CasteloDoQueijoPalette } from './casteloDoQueijoTextures.ts';

// ---------- CONSTANTS

// Exact 9-vertex plan traced from orthophoto (local +X = gate/bridge ESE, +Z = SSW beach)
const FORT_TOP_PTS: Array<[number, number]> = [
  [15.87, -27.0],  // 0: NNE demi-bastion tip (bartizan)
  [-6.63, -21.32], // 1: WNW smooth shoulder (no bartizan)
  [-16.88, -5.57], // 2: WSW seaward prow (bartizan)
  [-11.37, 18.83], // 3: SW obtuse corner (bartizan)
  [16.82, 27.0],   // 4: SSE demi-bastion tip (bartizan)
  [11.01, 12.08],  // 5: SSE inner bastion flank
  [6.39, 10.18],   // 6: Gate curtain S
  [6.39, -9.83],   // 7: Gate curtain N
  [10.66, -11.72], // 8: NNE inner bastion flank
];

const Y_TERRACE = 5.4;
const Y_PARAPET = 6.72;
const Y_SILL = 6.12;
const PLINTH_BOT = -2.6;
const BATTER_OFFSET = 1.65;

// ---------- HELPER FUNCTIONS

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

function applyWorldBoxUVs(
  geom: THREE.BufferGeometry,
  tileU: number,
  tileV: number
): void {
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

function addTexturedBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  ry: number,
  mat: THREE.Material,
  tileU = 4.6,
  tileV = 3.2
): THREE.Mesh {
  const geom = new THREE.BoxGeometry(w, h, d);
  applyWorldBoxUVs(geom, tileU, tileV);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function offsetOutward(poly: Array<[number, number]>, d: number): Array<[number, number]> {
  const n = poly.length;
  const out: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const prev = poly[(i - 1 + n) % n];
    const curr = poly[i];
    const next = poly[(i + 1) % n];
    const e1x = curr[0] - prev[0];
    const e1z = curr[1] - prev[1];
    const l1 = Math.hypot(e1x, e1z);
    const n1x = -e1z / l1;
    const n1z = e1x / l1;

    const e2x = next[0] - curr[0];
    const e2z = next[1] - curr[1];
    const l2 = Math.hypot(e2x, e2z);
    const n2x = -e2z / l2;
    const n2z = e2x / l2;

    const bx = n1x + n2x;
    const bz = n1z + n2z;
    const bl = Math.hypot(bx, bz);
    if (bl < 1e-4) {
      out.push([curr[0] + n1x * d, curr[1] + n1z * d]);
    } else {
      const ux = bx / bl;
      const uz = bz / bl;
      const cosH = Math.max(0.45, ux * n1x + uz * n1z);
      const sc = Math.min(d * 1.8, d / cosH);
      out.push([curr[0] + ux * sc, curr[1] + uz * sc]);
    }
  }
  return out;
}

function buildBatteredWallGeometry(
  topPts: Array<[number, number]>,
  botPts: Array<[number, number]>,
  yTop: number,
  yBot: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const n = topPts.length;
  const h = yTop - yBot;

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const aT = topPts[i];
    const bT = topPts[next];
    const aB = botPts[i];
    const bB = botPts[next];
    const segLen = Math.hypot(bT[0] - aT[0], bT[1] - aT[1]);
    const uSpan = segLen / 5.5;
    const vSpan = h / 4.2;

    positions.push(
      aB[0], yBot, aB[1],
      bB[0], yBot, bB[1],
      bT[0], yTop, bT[1],
      aB[0], yBot, aB[1],
      bT[0], yTop, bT[1],
      aT[0], yTop, aT[1]
    );
    uvs.push(0, 0, uSpan, 0, uSpan, vSpan, 0, 0, uSpan, vSpan, 0, vSpan);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function createPolygonCapGeometry(
  pts: Array<[number, number]>,
  y: number,
  uvScale = 0.08
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  pts.forEach(([x, z], idx) => {
    const sy = -z;
    if (idx === 0) shape.moveTo(x, sy);
    else shape.lineTo(x, sy);
  });
  shape.closePath();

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

function createBartizanGroup(pal: CasteloDoQueijoPalette, rotYOut: number): THREE.Group {
  const g = new THREE.Group();
  g.rotation.y = rotYOut;

  const corbelPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.25),
    new THREE.Vector2(0.58, 0.52),
    new THREE.Vector2(0.95, 0.92),
    new THREE.Vector2(1.24, 1.15),
    new THREE.Vector2(1.42, 1.35),
    new THREE.Vector2(1.36, 1.48),
    new THREE.Vector2(0.0, 1.48),
  ];
  const corbel = new THREE.Mesh(new THREE.LatheGeometry(corbelPts, 6), pal.graniteTrim);
  corbel.castShadow = true;
  corbel.receiveShadow = true;
  g.add(corbel);

  const r = 1.18;
  const h = 2.45;
  const wallT = 0.26;
  const innerFloor = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 6), pal.darkVoid);
  innerFloor.position.set(0, 1.5, 0);
  g.add(innerFloor);

  for (let side = 0; side < 6; side++) {
    if (side === 3) continue;
    const ang = (side / 6) * Math.PI * 2;
    const wall = addTexturedBox(
      g,
      1.3,
      h,
      wallT,
      Math.sin(ang) * (r - wallT * 0.4),
      1.48 + h * 0.5,
      Math.cos(ang) * (r - wallT * 0.4),
      ang,
      pal.fortWall,
      2.6,
      2.4
    );
    wall.castShadow = true;
    if (side === 0 || side === 1 || side === 5) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.3), pal.darkVoid);
      slit.position.set(Math.sin(ang) * r, 2.75, Math.cos(ang) * r);
      slit.rotation.y = ang;
      g.add(slit);
    }
  }

  const eaves = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.32, 0.22, 12), pal.graniteTrim);
  eaves.position.set(0, 3.96, 0);
  eaves.castShadow = true;
  g.add(eaves);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    pal.bartizanDome
  );
  dome.position.set(0, 4.02, 0);
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.44, 8), pal.graniteTrim);
  finial.position.set(0, 5.46, 0);
  g.add(finial);

  return g;
}

function createNavalCannonGroup(pal: CasteloDoQueijoPalette): THREE.Group {
  const g = new THREE.Group();

  for (const sx of [-0.42, 0.42]) {
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.94, 1.05), pal.carriageOak);
    step1.position.set(sx, 0.68, 0.52);
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.7), pal.carriageOak);
    step2.position.set(sx, 0.56, -0.18);
    const step3 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.66), pal.carriageOak);
    step3.position.set(sx, 0.44, -0.78);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.96, 0.1), pal.cannonIron);
    strap.position.set(sx, 0.68, 0.48);
    for (const part of [step1, step2, step3, strap]) {
      part.castShadow = true;
      part.receiveShadow = true;
      g.add(part);
    }
  }
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 1.85), pal.carriageOak);
  bed.position.set(0, 0.36, 0.05);
  g.add(bed);

  for (const [wx, wz] of [
    [-0.56, 0.65],
    [0.56, 0.65],
    [-0.56, -0.68],
    [0.56, -0.68],
  ]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12), pal.carriageOak);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.24, wz);
    wheel.castShadow = true;
    g.add(wheel);
  }

  const barrelPts = [
    new THREE.Vector2(0.0, -1.2),
    new THREE.Vector2(0.12, -1.1),
    new THREE.Vector2(0.09, -1.0),
    new THREE.Vector2(0.24, -0.92),
    new THREE.Vector2(0.25, -0.45),
    new THREE.Vector2(0.22, 0.25),
    new THREE.Vector2(0.18, 1.42),
    new THREE.Vector2(0.24, 1.64),
    new THREE.Vector2(0.12, 1.66),
    new THREE.Vector2(0.0, 1.32),
  ];
  const barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 12), pal.cannonIron);
  barrel.rotation.x = Math.PI * 0.5 - 0.06;
  barrel.position.set(0, 1.18, 0.54);
  barrel.castShadow = true;
  g.add(barrel);

  return g;
}

function addEmbrasureCannon(
  g: THREE.Group,
  pal: CasteloDoQueijoPalette,
  pStart: [number, number],
  pEnd: [number, number],
  frac: number,
  inwardOff = 2.1
): { gx: number; gz: number; gapHalf: number; nx: number; nz: number; ry: number } {
  const dx = pEnd[0] - pStart[0];
  const dz = pEnd[1] - pStart[1];
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  const nx = -uz;
  const nz = ux;
  const ry = Math.atan2(nx, nz);

  const gx = pStart[0] + dx * frac - nx * 0.65;
  const gz = pStart[1] + dz * frac - nz * 0.65;

  const cannon = createNavalCannonGroup(pal);
  cannon.position.set(gx - nx * inwardOff, Y_TERRACE, gz - nz * inwardOff);
  cannon.rotation.y = ry;
  g.add(cannon);

  return { gx, gz, gapHalf: 0.85, nx, nz, ry };
}

function addIcePlantTuft(
  g: THREE.Group,
  pal: CasteloDoQueijoPalette,
  x: number,
  z: number,
  len: number,
  ry: number,
  useRed: boolean
): void {
  const tuft = new THREE.Mesh(
    new THREE.BoxGeometry(len, 0.16, 0.92),
    useRed ? pal.icePlantRed : pal.icePlantGreen
  );
  tuft.position.set(x, Y_PARAPET + 0.05, z);
  tuft.rotation.y = ry;
  tuft.receiveShadow = true;
  g.add(tuft);
}

// ---------- SECTION BUILDERS

function buildBastionedWallsAndCannons(g: THREE.Group, pal: CasteloDoQueijoPalette): void {
  const botPts = offsetOutward(FORT_TOP_PTS, BATTER_OFFSET);

  const wallsMesh = new THREE.Mesh(
    buildBatteredWallGeometry(FORT_TOP_PTS, botPts, Y_TERRACE, PLINTH_BOT),
    pal.fortWall
  );
  wallsMesh.castShadow = true;
  wallsMesh.receiveShadow = true;
  g.add(wallsMesh);

  const terrace = new THREE.Mesh(
    createPolygonCapGeometry(FORT_TOP_PTS, Y_TERRACE, 0.07),
    pal.terraplenoPaving
  );
  terrace.receiveShadow = true;
  g.add(terrace);

  const cordon = new StrutBatch();
  const rand = seededRandom(1661);

  const edgeCannons = new Map<number, number[]>([
    [0, [0.24, 0.56, 0.82]],
    [1, [0.68]],
    [2, [0.26, 0.72]],
    [3, [0.56]],
    [5, [0.52]],
    [7, [0.48]],
  ]);

  for (let i = 0; i < FORT_TOP_PTS.length; i++) {
    const a = FORT_TOP_PTS[i];
    const b = FORT_TOP_PTS[(i + 1) % FORT_TOP_PTS.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const ry = -Math.atan2(dz, dx);
    const nx = -uz;
    const nz = ux;

    cordon.addCoords(a[0], Y_TERRACE, a[1], b[0], Y_TERRACE, b[1], 0.24);

    const fracs = edgeCannons.get(i);
    if (!fracs) {
      addTexturedBox(
        g,
        len + 0.35,
        Y_PARAPET - Y_TERRACE,
        1.25,
        0.5 * (a[0] + b[0]) - nx * 0.62,
        0.5 * (Y_TERRACE + Y_PARAPET),
        0.5 * (a[1] + b[1]) - nz * 0.62,
        ry,
        pal.fortRubble,
        4.0,
        2.6
      );
      continue;
    }

    const gapHalf = 0.88;
    let cursor = 0;
    for (const frac of fracs) {
      const centerDist = frac * len;
      const gStart = Math.max(cursor + 0.8, centerDist - gapHalf);
      const gEnd = Math.min(len - 0.8, centerDist + gapHalf);
      const mLen = gStart - cursor;
      if (mLen > 0.35) {
        const dm = cursor + mLen * 0.5;
        const px = a[0] + ux * dm - nx * 0.65;
        const pz = a[1] + uz * dm - nz * 0.65;
        addTexturedBox(g, mLen, Y_PARAPET - Y_TERRACE, 1.3, px, 0.5 * (Y_TERRACE + Y_PARAPET), pz, ry, pal.fortRubble, 4.0, 2.6);
        if (mLen > 2.2 && rand() > 0.25) {
          addIcePlantTuft(g, pal, px, pz, mLen * 0.65, ry, rand() > 0.62);
        }
      }
      const gm = 0.5 * (gStart + gEnd);
      addTexturedBox(
        g,
        gEnd - gStart + 0.1,
        Y_SILL - Y_TERRACE,
        1.3,
        a[0] + ux * gm - nx * 0.65,
        0.5 * (Y_TERRACE + Y_SILL),
        a[1] + uz * gm - nz * 0.65,
        ry,
        pal.fortRubble,
        2.8,
        1.8
      );
      addEmbrasureCannon(g, pal, a, b, gm / len, i === 5 || i === 7 ? 1.85 : 2.15);
      cursor = gEnd;
    }

    const tailLen = len - cursor;
    if (tailLen > 0.35) {
      const dm = cursor + tailLen * 0.5;
      const px = a[0] + ux * dm - nx * 0.65;
      const pz = a[1] + uz * dm - nz * 0.65;
      addTexturedBox(g, tailLen, Y_PARAPET - Y_TERRACE, 1.3, px, 0.5 * (Y_TERRACE + Y_PARAPET), pz, ry, pal.fortRubble, 4.0, 2.6);
      if (tailLen > 2.2 && rand() > 0.25) {
        addIcePlantTuft(g, pal, px, pz, tailLen * 0.65, ry, rand() > 0.62);
      }
    }

    if (i !== 5 && i !== 7) {
      addTexturedBox(
        g,
        len - 2.6,
        0.46,
        0.85,
        0.5 * (a[0] + b[0]) - nx * 1.65,
        Y_TERRACE + 0.23,
        0.5 * (a[1] + b[1]) - nz * 1.65,
        ry,
        pal.graniteTrim,
        3.8,
        2.0
      );
    }
  }

  g.add(cordon.build(pal.graniteTrim, 8));

  for (const idx of [0, 2, 3, 4]) {
    const [bx, bz] = FORT_TOP_PTS[idx];
    const rotOut = Math.atan2(bx, bz);
    const b = createBartizanGroup(pal, rotOut);
    b.position.set(bx + Math.sin(rotOut) * 0.28, Y_TERRACE - 1.15, bz + Math.cos(rotOut) * 0.28);
    g.add(b);
  }
}

function buildGatehouseDrawbridgeAndDitch(g: THREE.Group, pal: CasteloDoQueijoPalette): void {
  const ditchShape = new THREE.Shape();
  ditchShape.moveTo(6.0, 10.5);
  ditchShape.lineTo(17.2, 27.6);
  ditchShape.lineTo(24.0, 27.6);
  ditchShape.lineTo(20.5, 11.2);
  ditchShape.lineTo(14.5, 8.8);
  ditchShape.lineTo(14.5, -8.8);
  ditchShape.lineTo(20.5, -11.2);
  ditchShape.lineTo(23.5, -27.6);
  ditchShape.lineTo(16.2, -27.6);
  ditchShape.lineTo(6.0, -10.2);
  ditchShape.closePath();

  const ditchGeom = new THREE.ShapeGeometry(ditchShape);
  ditchGeom.rotateX(-Math.PI / 2);
  ditchGeom.translate(0, -0.15, 0);
  const ditchMesh = new THREE.Mesh(ditchGeom, pal.ditchConcrete);
  ditchMesh.receiveShadow = true;
  g.add(ditchMesh);

  const counterscarp = new StrutBatch();
  counterscarp.addCoords(23.5, 0.35, 27.6, 14.5, 0.35, 8.8, 0.36);
  counterscarp.addCoords(23.5, 0.35, -27.6, 14.5, 0.35, -8.8, 0.36);
  g.add(counterscarp.build(pal.ditchConcrete, 6));

  const gateX = 7.72;
  const rGate = 1.08;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 2.75), pal.gateDoor);
  door.rotation.y = Math.PI / 2;
  door.position.set(gateX - 0.05, 1.45, 0);
  g.add(door);

  for (const sz of [-1.26, 1.26]) {
    addTexturedBox(g, 0.45, 2.05, 0.44, gateX + 0.14, 1.02, sz, 0, pal.graniteTrim, 1.8, 1.8);
  }
  const arch = new THREE.Mesh(createArchRingGeometry(rGate - 0.04, rGate + 0.4, 0.46), pal.graniteTrim);
  arch.rotation.y = Math.PI / 2;
  arch.position.set(gateX + 0.14, 2.05, 0);
  arch.castShadow = true;
  g.add(arch);

  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.5), pal.brassPlaque);
  plaque.rotation.y = Math.PI / 2;
  plaque.position.set(gateX - 0.02, 2.25, -2.35);
  g.add(plaque);

  const arms = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.88), pal.coatOfArms);
  arms.rotation.y = Math.PI / 2;
  arms.position.set(6.58, Y_TERRACE + 0.58, 0);
  g.add(arms);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), pal.graniteTrim);
  orb.position.set(6.48, Y_TERRACE + 1.66, 0);
  orb.castShadow = true;
  g.add(orb);

  for (const sz of [-1.52, 1.52]) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.28), pal.darkVoid);
    slot.position.set(6.46, Y_TERRACE + 0.46, sz);
    g.add(slot);
  }

  const plankLen = 3.5;
  const drawbridge = new THREE.Mesh(
    new THREE.BoxGeometry(plankLen, 0.24, 3.2),
    pal.drawbridgeWood
  );
  drawbridge.position.set(gateX + plankLen * 0.5 - 0.05, 0.08, 0);
  drawbridge.receiveShadow = true;
  g.add(drawbridge);

  const chains = new StrutBatch();
  for (const sz of [-1.52, 1.52]) {
    chains.addCoords(6.52, Y_TERRACE + 0.36, sz, gateX + plankLen - 0.1, 0.18, sz * 1.05, 0.032);
  }
  g.add(chains.build(pal.chainIron, 5));

  const fixedLen = 21.5;
  const fixedBridge = new THREE.Mesh(
    new THREE.BoxGeometry(fixedLen, 0.38, 3.6),
    pal.ditchConcrete
  );
  fixedBridge.position.set(gateX + plankLen + fixedLen * 0.5 - 0.1, 0.14, 0);
  fixedBridge.rotation.z = Math.atan2(0.28, fixedLen);
  fixedBridge.castShadow = true;
  fixedBridge.receiveShadow = true;
  g.add(fixedBridge);
  for (const sz of [-1.72, 1.72]) {
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(fixedLen, 0.28, 0.22),
      pal.graniteTrim
    );
    curb.position.set(gateX + plankLen + fixedLen * 0.5 - 0.1, 0.36, sz);
    curb.rotation.z = Math.atan2(0.28, fixedLen);
    g.add(curb);
  }

  const fenceX = gateX + plankLen + fixedLen - 0.2;
  const fence = new StrutBatch();
  for (const [z0, z1] of [
    [-11.0, -2.0],
    [2.0, 11.0],
  ]) {
    fence.addCoords(fenceX, 1.32, z0, fenceX, 1.32, z1, 0.05);
    fence.addCoords(fenceX, 0.35, z0, fenceX, 0.35, z1, 0.04);
    for (let z = z0; z <= z1; z += 0.85) {
      fence.addCoords(fenceX, 0.0, z, fenceX, 1.32, z, 0.035);
    }
  }
  g.add(fence.build(pal.fenceWhite, 5));

  const poles = new StrutBatch();
  for (const pz of [-5.2, 0.0, 5.2]) {
    addTexturedBox(g, 0.36, 0.25, 0.36, 6.1, Y_PARAPET + 0.06, pz, 0, pal.graniteTrim, 1.0, 1.0);
    poles.addCoords(6.1, Y_PARAPET, pz, 6.1, Y_PARAPET + (pz === 0 ? 7.6 : 6.2), pz, 0.05);
  }
  g.add(poles.build(pal.steelPole, 5));
}

function buildContinuousInnerCourtyardBlock(g: THREE.Group, pal: CasteloDoQueijoPalette): void {
  // 1) NNE trapezoidal wedge wing (shape y = -z so rotateX(-PI/2) places it at z = -5.2 .. -14.2)
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(-4.7, 5.2);
  wedgeShape.lineTo(2.7, 5.2);
  wedgeShape.lineTo(2.7, 14.2);
  wedgeShape.lineTo(-1.4, 14.2);
  wedgeShape.closePath();

  const wedgeH = 2.0;
  const wedgeGeom = new THREE.ExtrudeGeometry(wedgeShape, { depth: wedgeH, bevelEnabled: false });
  wedgeGeom.rotateX(-Math.PI / 2);
  applyWorldBoxUVs(wedgeGeom, 4.0, 2.8);
  const wedgeWalls = new THREE.Mesh(wedgeGeom, pal.fortWall);
  wedgeWalls.position.set(0, Y_TERRACE, 0);
  wedgeWalls.castShadow = true;
  wedgeWalls.receiveShadow = true;
  g.add(wedgeWalls);

  const yeW = Y_TERRACE + wedgeH;
  const yrW = yeW + 1.55;
  const wRoofPos = new Float32Array([
    -4.8, yeW, -5.1,   2.8, yeW, -5.1,   0.4, yrW, -6.2,
    -4.8, yeW, -5.1,   0.4, yrW, -6.2,   0.2, yrW, -12.6,
     2.8, yeW, -5.1,   2.8, yeW, -14.3,  0.2, yrW, -12.6,
     2.8, yeW, -5.1,   0.2, yrW, -12.6,  0.4, yrW, -6.2,
     2.8, yeW, -14.3, -1.5, yeW, -14.3,  0.2, yrW, -12.6,
    -1.5, yeW, -14.3, -4.8, yeW, -5.1,   0.2, yrW, -12.6,
  ]);
  const wUv = new Float32Array((wRoofPos.length / 3) * 2);
  for (let i = 0; i < wRoofPos.length / 3; i++) {
    wUv[i * 2] = wRoofPos[i * 3] * 0.35;
    wUv[i * 2 + 1] = wRoofPos[i * 3 + 2] * 0.35;
  }
  const wRoofGeom = new THREE.BufferGeometry();
  wRoofGeom.setAttribute('position', new THREE.BufferAttribute(wRoofPos, 3));
  wRoofGeom.setAttribute('uv', new THREE.BufferAttribute(wUv, 2));
  wRoofGeom.computeVertexNormals();
  const wRoof = new THREE.Mesh(wRoofGeom, pal.roofTerracotta);
  wRoof.castShadow = true;
  wRoof.receiveShadow = true;
  g.add(wRoof);
  addTexturedBox(g, 0.56, 1.5, 0.56, 0.2, yrW + 0.1, -8.5, 0, pal.graniteTrim, 2.0, 2.0);

  // 2) Central ribbed translucent skylight covering the sunken inner courtyard
  const skyZ0 = -5.2;
  const skyZ1 = 6.5;
  const skyMidZ = 0.5 * (skyZ0 + skyZ1);
  addTexturedBox(g, 7.5, 1.25, skyZ1 - skyZ0, -1.05, Y_TERRACE + 0.62, skyMidZ, 0, pal.fortWall, 4.0, 2.4);
  const clerestory = new THREE.Mesh(new THREE.PlaneGeometry(skyZ1 - skyZ0 - 0.8, 0.45), pal.darkVoid);
  clerestory.rotation.y = -Math.PI / 2;
  clerestory.position.set(-4.84, Y_TERRACE + 0.92, skyMidZ);
  g.add(clerestory);

  const skyX0 = -4.9;
  const skyX1 = 2.8;
  const skyXMid = -1.05;
  const skyPos = new Float32Array([
    skyX0, Y_TERRACE + 1.25, skyZ0,   skyX0, Y_TERRACE + 1.25, skyZ1,   skyXMid, Y_TERRACE + 2.05, skyZ1,
    skyX0, Y_TERRACE + 1.25, skyZ0,   skyXMid, Y_TERRACE + 2.05, skyZ1, skyXMid, Y_TERRACE + 2.05, skyZ0,
    skyXMid, Y_TERRACE + 2.05, skyZ0, skyXMid, Y_TERRACE + 2.05, skyZ1, skyX1, Y_TERRACE + 1.35, skyZ1,
    skyXMid, Y_TERRACE + 2.05, skyZ0, skyX1, Y_TERRACE + 1.35, skyZ1,   skyX1, Y_TERRACE + 1.35, skyZ0,
  ]);
  const skyUv = new Float32Array([
    0, 0, 0, 1, 0.5, 1,
    0, 0, 0.5, 1, 0.5, 0,
    0.5, 0, 0.5, 1, 1, 1,
    0.5, 0, 1, 1, 1, 0,
  ]);
  const skyGeom = new THREE.BufferGeometry();
  skyGeom.setAttribute('position', new THREE.BufferAttribute(skyPos, 3));
  skyGeom.setAttribute('uv', new THREE.BufferAttribute(skyUv, 2));
  skyGeom.computeVertexNormals();
  const skyMesh = new THREE.Mesh(skyGeom, pal.skylightGlass);
  skyMesh.receiveShadow = true;
  g.add(skyMesh);

  // 3) SSW square terracotta hipped wing (z = +6.5 .. +12.8)
  const sqX0 = -3.4;
  const sqX1 = 2.7;
  const sqZ0 = 6.5;
  const sqZ1 = 12.8;
  const sqMidX = 0.5 * (sqX0 + sqX1);
  const sqMidZ = 0.5 * (sqZ0 + sqZ1);
  addTexturedBox(g, sqX1 - sqX0, wedgeH, sqZ1 - sqZ0, sqMidX, Y_TERRACE + wedgeH * 0.5, sqMidZ, 0, pal.fortWall, 4.0, 2.5);

  const sRoofPos = new Float32Array([
    sqX0 - 0.1, yeW, sqZ1 + 0.1,  sqX1 + 0.1, yeW, sqZ1 + 0.1,  sqMidX, yrW, sqMidZ,
    sqX1 + 0.1, yeW, sqZ1 + 0.1,  sqX1 + 0.1, yeW, sqZ0 - 0.1,  sqMidX, yrW, sqMidZ,
    sqX1 + 0.1, yeW, sqZ0 - 0.1,  sqX0 - 0.1, yeW, sqZ0 - 0.1,  sqMidX, yrW, sqMidZ,
    sqX0 - 0.1, yeW, sqZ0 - 0.1,  sqX0 - 0.1, yeW, sqZ1 + 0.1,  sqMidX, yrW, sqMidZ,
  ]);
  const sUv = new Float32Array((sRoofPos.length / 3) * 2);
  for (let i = 0; i < sRoofPos.length / 3; i++) {
    sUv[i * 2] = sRoofPos[i * 3] * 0.35;
    sUv[i * 2 + 1] = sRoofPos[i * 3 + 2] * 0.35;
  }
  const sRoofGeom = new THREE.BufferGeometry();
  sRoofGeom.setAttribute('position', new THREE.BufferAttribute(sRoofPos, 3));
  sRoofGeom.setAttribute('uv', new THREE.BufferAttribute(sUv, 2));
  sRoofGeom.computeVertexNormals();
  const sRoof = new THREE.Mesh(sRoofGeom, pal.roofTerracotta);
  sRoof.castShadow = true;
  sRoof.receiveShadow = true;
  g.add(sRoof);

  addTexturedBox(g, 0.56, 1.5, 0.56, sqMidX, yrW + 0.1, sqMidZ - 0.8, 0, pal.graniteTrim, 2.0, 2.0);
}

// ---------- PUBLIC API / EXPORTS

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function buildCasteloDoQueijo(terrain: TerrainSystem, _m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.68990, 41.16840, terrain, -0.502);
  g.name = 'castelo-do-queijo';

  const pal = createCasteloDoQueijoPalette();
  buildBastionedWallsAndCannons(g, pal);
  buildGatehouseDrawbridgeAndDitch(g, pal);
  buildContinuousInnerCourtyardBlock(g, pal);

  return g;
}
