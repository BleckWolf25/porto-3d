/**
 * @file serraDoPilar.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 replica of Mosteiro da Serra do Pilar (Vila Nova de Gaia, Porto).
 *
 * @description
 * Rebuilt directly from all 9 reference photographs (input_file_16..24) and calibrated against
 * the true top-down orthophoto (input_file_21.png) using Ponte Dom Luís I (9.2 m upper deck)
 * as the metric scale bar. Anchored at (-8.60755, 41.13815, groundY = 96, rotY = -0.18).
 * Replaces the generic cylinder/cone placeholder with the monumental 3-tier arched granite
 * Miradouro retaining substructure (7×3 North & 8×3 West recessed loggia bays + SW viaduct),
 * the circular Renaissance church (R = 13.6 m, 8 pilaster pairs with obelisk pinnacles,
 * tall clerestory windows, balustrade gallery, Mannerist/Baroque West Ionic portal with
 * scrolled volute pediment, hemispherical 8-ribbed terracotta dome, 8-arched open stone
 * lantern, and iron cross), the square granite bell tower (twin bell openings per face,
 * visible bronze bells, corner pinnacles, stone cupola dome) and gabled white entrance chapel,
 * the Capela-Mor chancel wing with baroque corner finials, the iconic circular cloister
 * (36 Ionic columns in 4 groups of 9, warm ochre ambulatory wall, standing-seam pale grey-
 * green zinc roof, 36 obelisk roof pinnacles, twin mini lead dome turrets, and central tazza
 * fountain), the 182 m whitewashed riverside Quartel barracks wing with 4 projecting gable
 * dormer bays, the 2-story South courtyard L-wing, parade ground, garden parterres, and trees.
 *
 * @since 09/12/2026
 * @updated 24/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { placeAtTerrain, StrutBatch } from '../helpers.ts';
import { createSerraDoPilarPalette, type SerraDoPilarPalette } from './serraDoPilarTextures.ts';

// ---------- CONSTANTS
const MON_LON = -8.60755;
const MON_LAT = 41.13815;
const MON_ROT_Y = -0.18;

const CHURCH_X = -18.0;
const CHURCH_Z = 0.5;
const CLOISTER_X = 27.5;
const CLOISTER_Z = -3.0;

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
  ry = 0,
  tileU = 5.4,
  tileV = 4.2,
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

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  geom.translate(0, 0, -depth * 0.5);
  geom.computeVertexNormals();
  applyWorldBoxUVs(geom, 4.2, 3.6);
  return geom;
}

function addPitchedOrHippedRoof(
  parent: THREE.Group,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yEave: number,
  rise: number,
  mat: THREE.Material,
  ridgeMat: THREE.Material,
  hipped = true,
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
  const inset = hipped ? (isLongX ? Math.min(w * 0.42, d * 0.5) : Math.min(d * 0.42, w * 0.5)) : 0;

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
    const tile = 0.30;
    const project = (v: [number, number, number]): [number, number] => [
      isLongX ? v[0] * tile : v[2] * tile,
      (isLongX ? v[2] : v[0]) * tile + (v[1] - yEave) * tile * 0.4,
    ];
    const tris: Array<[number, number, number]> = ny >= 0 ? [p0, p1, p2] : [p0, p2, p1];
    for (const v of tris) {
      pos.push(v[0], v[1], v[2]);
      const [u, vv] = project(v);
      uv.push(u, vv);
    }
    if (p3) {
      const tris2: Array<[number, number, number]> = ny >= 0 ? [p0, p2, p3] : [p0, p3, p2];
      for (const v of tris2) {
        pos.push(v[0], v[1], v[2]);
        const [u, vv] = project(v);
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
    if (hipped) {
      pushFace(cSW, cNW, rA);
      pushFace(cNE, cSE, rB);
    }
  } else {
    pushFace(cNE, cSE, rB, rA);
    pushFace(cSW, cNW, rA, rB);
    if (hipped) {
      pushFace(cNW, cNE, rA);
      pushFace(cSE, cSW, rB);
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
  ridge.addCoords(rA[0], rA[1], rA[2], rB[0], rB[1], rB[2], 0.16);
  parent.add(ridge.build(ridgeMat, 5));
}

function addPinnacle(
  parent: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  scale: number,
  mat: THREE.Material
): void {
  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.46 * scale, 0.45 * scale, 0.46 * scale), mat);
  ped.position.set(x, yBase + 0.22 * scale, z);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24 * scale, 1.45 * scale, 4), mat);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(x, yBase + 1.15 * scale, z);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14 * scale, 6, 5), mat);
  ball.position.set(x, yBase + 1.92 * scale, z);
  for (const m of [ped, spire, ball]) {
    m.castShadow = true;
    parent.add(m);
  }
}

// ---------- SECTION BUILDERS

function buildMiradouroSubstructure(g: THREE.Group, pal: SerraDoPilarPalette): void {
  // 1) Monumental 52 m × 56 m Miradouro flagstone terrace deck (y = 0.0, world Y = 96 m)
  addBox(g, 52.0, 0.65, 56.0, -30.0, -0.32, 1.0, pal.miradouroPaving, 0, 8.0, 8.0, false);

  // Solid recessed cliffside granite core anchored cleanly to y = -28.0 m
  addBox(g, 48.0, 27.6, 52.0, -29.0, -14.2, 1.0, pal.graniteDark, 0, 6.0, 5.0);

  // Low granite perimeter parapet wall along West, North & SW rims (input_file_16, 18, 24)
  addBox(g, 0.78, 1.05, 56.4, -55.6, 0.52, 1.0, pal.graniteTrim, 0, 4.5, 2.2);
  addBox(g, 52.0, 1.05, 0.78, -30.0, 0.52, -26.6, pal.graniteTrim, 0, 4.5, 2.2);
  // Subtle carved granite curb benches along South terrace rim (input_file_24 bottom!)
  for (let x = -48; x <= -12; x += 6.2) {
    addBox(g, 2.6, 0.45, 0.72, x, 0.22, 28.4, pal.graniteTrim, 0, 2.5, 1.2);
  }

  // 2) Iconic 3-TIER ARCHED GRANITE RETAINING LOGGIA — North cliff (7×3) & West cliff (8×3) (input_file_16 & 18!)
  const addRetainingGrid = (
    count: number,
    spanLen: number,
    faceX: number,
    faceZ: number,
    rotY: number
  ): void => {
    const grp = new THREE.Group();
    grp.position.set(faceX, 0, faceZ);
    grp.rotation.y = rotY;
    const bayW = spanLen / count;
    const tiers = 3;
    const tierH = 7.4;

    // Horizontal bold stone stringcourse cornices across all 3 tiers
    for (let t = 0; t <= tiers; t++) {
      addBox(grp, spanLen + 1.4, 0.88, 2.5, 0, -t * tierH - 0.35, 0.35, pal.graniteTrim, 0, 5.0, 1.8);
    }
    // Vertical buttress piers separating deep dark recessed arched bays
    for (let i = 0; i <= count; i++) {
      const px = -spanLen * 0.5 + i * bayW;
      addBox(grp, 1.35, tiers * tierH + 0.5, 2.35, px, -0.5 * tiers * tierH, 0.3, pal.graniteAshlar, 0, 4.0, 4.5);
    }
    // Arched spandrel lintels + dark loggia recesses inside every bay
    for (let t = 0; t < tiers; t++) {
      const yTop = -t * tierH - 0.75;
      const yBot = -(t + 1) * tierH + 0.1;
      const hBay = yTop - yBot;
      for (let i = 0; i < count; i++) {
        const bx = -spanLen * 0.5 + (i + 0.5) * bayW;
        const arch = new THREE.Mesh(
          createArchSpandrelGeometry(bayW - 0.8, hBay, (bayW - 1.9) * 0.5, hBay - 2.2, 1.25),
          pal.graniteAshlar
        );
        arch.position.set(bx, yBot, 0.7);
        arch.castShadow = true;
        arch.receiveShadow = true;
        grp.add(arch);

        const recess = new THREE.Mesh(new THREE.BoxGeometry(bayW - 1.6, hBay - 0.6, 0.4), pal.darkVoid);
        recess.position.set(bx, 0.5 * (yTop + yBot), -0.35);
        grp.add(recess);
      }
    }
    g.add(grp);
  };

  // North cliff face (7 bays × 3 tiers facing -Z Douro bluff — input_file_18!)
  addRetainingGrid(7, 48.0, -31.0, -26.4, Math.PI);
  // West cliff face (8 bays × 3 tiers facing -X Ribeira/Ponte Dom Luís I — input_file_16!)
  addRetainingGrid(8, 53.0, -55.4, 1.2, -Math.PI / 2);

  // SW stepped side arched viaduct wing (input_file_16 far right!)
  for (let i = 0; i < 5; i++) {
    const vx = -51.0 + i * 5.2;
    const arch = new THREE.Mesh(createArchSpandrelGeometry(5.2, 10.5, 1.75, 7.2, 2.2), pal.graniteAshlar);
    arch.position.set(vx, -10.5, 29.0);
    arch.castShadow = true;
    g.add(arch);
    const dark = new THREE.Mesh(new THREE.BoxGeometry(3.5, 8.8, 1.4), pal.darkVoid);
    dark.position.set(vx, -6.1, 28.1);
    g.add(dark);
  }

  // Wide gravel/granite parade ground East of the Miradouro (y = -0.1 m)
  addBox(g, 198.0, 2.0, 56.0, 94.0, -1.08, 4.0, pal.paradeGround, 0, 12.0, 12.0, false);
  // Cliffside granite foundation apron beneath the long riverside barracks wing
  addBox(g, 232.0, 14.0, 16.0, 106.0, -7.2, -23.0, pal.graniteDark, 0, 6.0, 5.0);
}

function buildCircularChurch(g: THREE.Group, pal: SerraDoPilarPalette): void {
  const ch = new THREE.Group();
  ch.position.set(CHURCH_X, 0, CHURCH_Z);

  const rDrum = 13.6;
  const hDrum = 18.0;
  const segs = 40;

  // 1) Granite base plinth & whitewashed circular Renaissance drum (input_file_22 & 24)
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(rDrum + 0.45, rDrum + 0.65, 1.35, segs),
    pal.graniteAshlar
  );
  plinth.position.set(0, 0.68, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  ch.add(plinth);

  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(rDrum, rDrum, hDrum, segs),
    pal.whitePlaster
  );
  drum.position.set(0, hDrum * 0.5, 0);
  drum.castShadow = true;
  drum.receiveShadow = true;
  ch.add(drum);

  // Mid-level granite entablature belt dividing lower & clerestory drum orders (input_file_24!)
  const midBelt = new THREE.Mesh(
    new THREE.CylinderGeometry(rDrum + 0.52, rDrum + 0.42, 0.92, segs),
    pal.graniteTrim
  );
  midBelt.position.set(0, 8.9, 0);
  midBelt.castShadow = true;
  ch.add(midBelt);

  // Upper projecting cornice slab + circular granite balustrade ring (varandim, input_file_22!)
  const cornice = new THREE.Mesh(
    new THREE.CylinderGeometry(rDrum + 1.05, rDrum + 0.55, 0.95, segs),
    pal.graniteTrim
  );
  cornice.position.set(0, hDrum + 0.35, 0);
  cornice.castShadow = true;
  ch.add(cornice);

  const balWall = new THREE.Mesh(
    new THREE.CylinderGeometry(rDrum + 0.85, rDrum + 0.85, 1.25, 32, 1, true),
    pal.graniteTrim
  );
  balWall.material = pal.graniteTrim.clone();
  balWall.material.side = THREE.DoubleSide;
  balWall.position.set(0, hDrum + 1.42, 0);
  ch.add(balWall);

  // 2) 8 Radial Granite Pilasters, Dramatic Pinnacles & Tall Recessed Clerestory Windows!
  for (let i = 0; i < 8; i++) {
    // Pilasters offset by 22.5° so bay 4 faces straight West (-X) for the Baroque Portal!
    const pilAng = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const pilGrp = new THREE.Group();
    pilGrp.rotation.y = Math.PI / 2 - pilAng;
    addBox(pilGrp, 1.35, hDrum, 0.95, 0, hDrum * 0.5, rDrum + 0.15, pal.graniteTrim, 0, 2.5, 4.0);
    // Iconic stone obelisk pinnacle crowning every pilaster pier around the dome!
    addPinnacle(pilGrp, 0, hDrum + 1.65, rDrum + 0.55, 1.35, pal.graniteTrim);
    ch.add(pilGrp);

    // Bay center windows (tall recessed upper clerestory window in every bay!)
    const bayAng = (i / 8) * Math.PI * 2;
    const bayGrp = new THREE.Group();
    bayGrp.rotation.y = Math.PI / 2 - bayAng;
    // Upper recessed clerestory frame + mullioned glazing (input_file_24!)
    addBox(bayGrp, 3.2, 5.2, 0.42, 0, 13.4, rDrum - 0.05, pal.graniteTrim, 0, 2.8, 3.2);
    const winUp = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.2), pal.windowTall);
    winUp.position.set(0, 13.4, rDrum + 0.19);
    bayGrp.add(winUp);

    // Smaller lower square windows flanking the West portal
    if (i === 3 || i === 5) {
      addBox(bayGrp, 1.9, 1.75, 0.35, 0, 5.6, rDrum - 0.02, pal.graniteTrim, 0, 2.0, 2.0);
      const winLo = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.15), pal.windowMullioned);
      winLo.position.set(0, 5.6, rDrum + 0.18);
      bayGrp.add(winLo);
    }
    ch.add(bayGrp);
  }

  // 3) Mannerist / Baroque West Portal Frontispiece (-X facing Ponte Dom Luís I, input_file_24!)
  const portal = new THREE.Group();
  portal.rotation.y = -Math.PI / 2;
  portal.position.set(0, 0, 0);
  // Stepped dressed granite surround + arch door
  addBox(portal, 8.6, 8.2, 1.45, 0, 4.1, rDrum + 0.55, pal.graniteAshlar, 0, 3.4, 3.4);
  const archDoor = new THREE.Mesh(
    createArchSpandrelGeometry(4.4, 5.8, 1.55, 3.2, 0.72),
    pal.graniteTrim
  );
  archDoor.position.set(0, 0.4, rDrum + 1.05);
  portal.add(archDoor);
  const woodDoor = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.6), pal.doorWood);
  woodDoor.position.set(0, 2.7, rDrum + 0.96);
  portal.add(woodDoor);

  // 4 Ionic fluted granite columns flanking the arched portal
  for (const cx of [-3.4, -2.15, 2.15, 3.4]) {
    addBox(portal, 0.78, 1.65, 0.78, cx, 0.82, rDrum + 1.48, pal.graniteTrim, 0, 1.5, 1.5);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 5.2, 12), pal.graniteTrim);
    col.position.set(cx, 4.25, rDrum + 1.48);
    col.castShadow = true;
    portal.add(col);
    addBox(portal, 0.82, 0.48, 0.82, cx, 7.05, rDrum + 1.48, pal.graniteTrim, 0, 1.5, 1.0);
  }
  // Scrolled Mannerist pediment crowning the portal
  addBox(portal, 9.2, 0.95, 1.85, 0, 7.75, rDrum + 0.9, pal.graniteTrim, 0, 3.8, 1.5);
  addBox(portal, 4.8, 3.2, 0.95, 0, 9.75, rDrum + 0.75, pal.graniteAshlar, 0, 2.6, 2.6);
  const pedCap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.45, 4), pal.graniteTrim);
  pedCap.rotation.y = Math.PI / 4;
  pedCap.scale.set(1.25, 1.0, 0.45);
  pedCap.position.set(0, 11.9, rDrum + 0.75);
  portal.add(pedCap);
  ch.add(portal);

  // 4) Iconic Pantheon-Profile Hemispherical 8-Ribbed Terracotta Dome (input_file_22 & ortho_21_core!)
  const rDome = 11.4;
  const hDome = 8.6;
  const dSegs = 14;
  const domePts: THREE.Vector2[] = [];
  for (let i = 0; i <= dSegs; i++) {
    const t = i / dSegs;
    const phi = t * Math.PI * 0.48;
    domePts.push(
      new THREE.Vector2(Math.max(0.7, rDome * Math.cos(phi)), hDrum + 0.55 + hDome * Math.sin(phi))
    );
  }
  const domeMesh = new THREE.Mesh(new THREE.LatheGeometry(domePts, 32), pal.roofTerracotta);
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  ch.add(domeMesh);

  // 8 bold pale-white dressed-granite radial meridian ribs slicing the dome into 8 orange slices!
  const ribs = new StrutBatch();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    for (let k = 0; k < dSegs; k++) {
      const p0 = domePts[k];
      const p1 = domePts[k + 1];
      ribs.addCoords(c * p0.x, p0.y, s * p0.x, c * p1.x, p1.y, s * p1.x, 0.34);
    }
  }
  ch.add(ribs.build(pal.domeRibWhite, 6));

  // Upper collar + 8-arched open stone lantern (lanternim) + stone cupola + iron cross!
  const yLan = hDrum + 0.55 + hDome;
  const lanCollar = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.95, 0.65, 16), pal.graniteTrim);
  lanCollar.position.set(0, yLan + 0.15, 0);
  ch.add(lanCollar);

  const lanCore = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 3.6, 12), pal.darkVoid);
  lanCore.position.set(0, yLan + 2.25, 0);
  ch.add(lanCore);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const px = Math.cos(ang) * 2.18;
    const pz = Math.sin(ang) * 2.18;
    addBox(ch, 0.55, 3.7, 0.55, px, yLan + 2.25, pz, pal.graniteTrim, -ang, 1.5, 2.5);
  }
  const lanCap = new THREE.Mesh(
    new THREE.SphereGeometry(2.45, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    pal.graniteAshlar
  );
  lanCap.scale.set(1.0, 0.85, 1.0);
  lanCap.position.set(0, yLan + 4.15, 0);
  lanCap.castShadow = true;
  ch.add(lanCap);

  // Iron cross finial peaking at y = 34.8 m
  const cross = new StrutBatch();
  cross.addCoords(0, yLan + 6.1, 0, 0, yLan + 7.7, 0, 0.06);
  cross.addCoords(-0.55, yLan + 7.2, 0, 0.55, yLan + 7.2, 0, 0.05);
  ch.add(cross.build(pal.ironCross, 4));

  // Small circular NE roof-access stair turret perched on the outer balustrade (input_file_22!)
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 3.4, 14), pal.graniteAshlar);
  turret.position.set(rDrum * 0.72, hDrum + 1.85, -rDrum * 0.68);
  turret.castShadow = true;
  const turretCap = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 0.35, 14), pal.graniteTrim);
  turretCap.position.set(rDrum * 0.72, hDrum + 3.65, -rDrum * 0.68);
  ch.add(turret, turretCap);

  g.add(ch);
}

function buildBellTowerAndEntranceChapel(g: THREE.Group, pal: SerraDoPilarPalette): void {
  // 1) Whitewashed Gabled Side Entrance Chapel tucked snugly NW of Church (input_file_24 left!)
  const chapelX = -13.5;
  const chapelZ = -15.8;
  addBox(g, 11.2, 8.2, 7.6, chapelX, 4.1, chapelZ, pal.whitePlaster, 0, 4.6, 3.8);
  addPitchedOrHippedRoof(g, chapelX - 5.6, chapelX + 5.6, chapelZ - 3.8, chapelZ + 3.8, 8.2, 3.4, pal.roofTerracotta, pal.roofRidge, false);
  // Crisp triangular West gable facade wall facing Miradouro (-X)
  const gShape = new THREE.Shape();
  gShape.moveTo(-3.8, 0);
  gShape.lineTo(3.8, 0);
  gShape.lineTo(0, 3.4);
  gShape.closePath();
  const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(gShape, { depth: 0.65, bevelEnabled: false }), pal.whitePlaster);
  gable.rotation.y = Math.PI / 2;
  gable.position.set(chapelX - 5.8, 8.2, chapelZ);
  g.add(gable);
  // Corner stone pilasters, arched teal entrance door & twin square windows
  addBox(g, 0.45, 8.3, 0.72, chapelX - 5.65, 4.15, chapelZ - 3.6, pal.graniteTrim, 0, 1.5, 3.0);
  addBox(g, 0.45, 8.3, 0.72, chapelX - 5.65, 4.15, chapelZ + 3.6, pal.graniteTrim, 0, 1.5, 3.0);
  const cDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.9), pal.doorTeal);
  cDoor.rotation.y = -Math.PI / 2;
  cDoor.position.set(chapelX - 5.65, 1.45, chapelZ);
  g.add(cDoor);
  for (const sz of [-2.1, 2.1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.25), pal.windowMullioned);
    win.rotation.y = -Math.PI / 2;
    win.position.set(chapelX - 5.65, 4.2, chapelZ + sz);
    g.add(win);
  }

  // 2) Square Weathered Granite Bell Tower (Torre Sineira, 1548–1552, input_file_18 & 24!)
  const tx = -12.5;
  const tz = -23.0;
  const tw = 6.6;
  // Solid lower shaft (y = -2.0 .. 11.4 m)
  addBox(g, tw, 13.4, tw, tx, 4.7, tz, pal.graniteDark, 0, 4.2, 4.2);
  addBox(g, tw + 0.55, 0.55, tw + 0.55, tx, 11.4, tz, pal.graniteTrim, 0, 3.6, 1.5);
  // Slit windows on lower West face
  for (const wy of [4.8, 8.2]) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 0.85), pal.darkVoid);
    slit.position.set(tx - tw * 0.5 - 0.04, wy, tz);
    g.add(slit);
  }

  // Open belfry chamber (y = 11.6 .. 16.0 m) with TWIN arched openings on all 4 faces + bronze bells!
  const belfryCore = new THREE.Mesh(new THREE.BoxGeometry(tw - 2.4, 4.2, tw - 2.4), pal.darkVoid);
  belfryCore.position.set(tx, 13.7, tz);
  g.add(belfryCore);

  for (let side = 0; side < 4; side++) {
    const faceGrp = new THREE.Group();
    faceGrp.position.set(tx, 11.6, tz);
    faceGrp.rotation.y = (side * Math.PI) / 2;
    for (const ax of [-1.25, 1.25]) {
      const arch = new THREE.Mesh(
        createArchSpandrelGeometry(2.6, 4.3, 0.85, 2.35, 0.88),
        pal.graniteAshlar
      );
      arch.position.set(ax, 0, tw * 0.5 - 0.44);
      arch.castShadow = true;
      faceGrp.add(arch);
      // Visible hanging bronze bell inside opening!
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 0.88, 10), pal.bronzeBell);
      bell.position.set(ax, 2.3, tw * 0.5 - 1.15);
      faceGrp.add(bell);
    }
    // Corner masonry piers
    addBox(faceGrp, 0.9, 4.4, 0.9, -tw * 0.5 + 0.45, 2.2, tw * 0.5 - 0.45, pal.graniteAshlar, 0, 2.2, 2.8);
    g.add(faceGrp);
  }

  // Belfry cornice + 4 corner obelisk pinnacles + hemispherical stone cupola dome (input_file_24!)
  addBox(g, tw + 0.72, 0.65, tw + 0.72, tx, 16.0, tz, pal.graniteTrim, 0, 3.8, 1.6);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPinnacle(g, tx + sx * 2.95, 16.3, tz + sz * 2.95, 0.72, pal.graniteTrim);
    }
  }
  const cupola = new THREE.Mesh(
    new THREE.SphereGeometry(2.85, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    pal.graniteAshlar
  );
  cupola.scale.set(1.0, 0.9, 1.0);
  cupola.position.set(tx, 16.25, tz);
  cupola.castShadow = true;
  g.add(cupola);
  const bFinial = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 8), pal.graniteTrim);
  bFinial.position.set(tx, 19.15, tz);
  g.add(bFinial);
}

function buildCapelaMorAndCircularCloister(g: THREE.Group, pal: SerraDoPilarPalette): void {
  // 1) Rectangular Capela-Mor / Sacristy wing bridging Church -> Circular Cloister (input_file_23!)
  addBox(g, 15.6, 11.4, 14.4, 3.8, 5.7, 0.0, pal.whitePlaster, 0, 5.2, 4.2);
  addPitchedOrHippedRoof(g, -4.0, 11.6, -7.2, 7.2, 11.4, 4.4, pal.roofTerracotta, pal.roofRidge, false);
  // Iconic twin carved granite gable parapet walls & 4 corner baroque finials (input_file_23 center!)
  for (const gx of [-4.0, 11.4]) {
    const gable = new THREE.Shape();
    gable.moveTo(-7.2, 0);
    gable.lineTo(7.2, 0);
    gable.lineTo(0, 4.5);
    gable.closePath();
    const gMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: 0.65, bevelEnabled: false }), pal.graniteTrim);
    gMesh.rotation.y = Math.PI / 2;
    gMesh.position.set(gx - 0.3, 11.4, 0);
    gMesh.castShadow = true;
    g.add(gMesh);
    for (const sz of [-7.0, 7.0]) {
      addPinnacle(g, gx, 11.6, sz, 1.05, pal.graniteTrim);
    }
  }
  // Windows & door along South courtyard facade (input_file_23 bottom-center!)
  for (const wx of [0.2, 4.0]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.2), pal.windowMullioned);
    win.position.set(wx, 3.8, 7.22);
    g.add(win);
  }
  const sDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 2.9), pal.doorWood);
  sDoor.position.set(8.2, 1.5, 7.22);
  g.add(sDoor);

  // 2) THE CROWN JEWEL: Circular Renaissance Cloister (Claustro Redondo, input_file_19 & 23!)
  const cl = new THREE.Group();
  cl.position.set(CLOISTER_X, 0, CLOISTER_Z);

  const rIn = 9.8;
  const rOut = 15.6;

  // Warm cream-tan flagstone circular courtyard floor
  const floor = new THREE.Mesh(new THREE.CircleGeometry(rOut + 0.1, 48), pal.cloisterFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.08, 0);
  floor.receiveShadow = true;
  cl.add(floor);

  // Warm ochre-terracotta circular ambulatory gallery back wall (visible behind columns in input_file_19!)
  const backWall = new THREE.Mesh(
    new THREE.CylinderGeometry(rOut - 0.55, rOut - 0.55, 6.2, 40, 1, true),
    pal.cloisterOchre
  );
  backWall.position.set(0, 3.1, 0);
  cl.add(backWall);

  // 4 Quadrant curved dwarf parapet walls + EXACT 36 Ionic granite columns (4 groups of 9!)
  const colShaftGeom = new THREE.CylinderGeometry(0.22, 0.27, 3.7, 12);
  const colCapGeom = new THREE.BoxGeometry(0.68, 0.32, 0.68);
  const colBaseGeom = new THREE.BoxGeometry(0.64, 0.34, 0.64);
  const colShafts = new THREE.InstancedMesh(colShaftGeom, pal.graniteTrim, 36);
  const colCaps = new THREE.InstancedMesh(colCapGeom, pal.graniteTrim, 36);
  const colBases = new THREE.InstancedMesh(colBaseGeom, pal.graniteTrim, 36);
  const dummy = new THREE.Object3D();
  let cIdx = 0;

  for (let q = 0; q < 4; q++) {
    const startA = q * (Math.PI * 0.5) + 0.16;
    const endA = (q + 1) * (Math.PI * 0.5) - 0.16;
    // Curved dwarf wall beneath each group of 9 columns (y = 0 .. 1.05 m)
    const arcLen = endA - startA;
    const dwarf = new THREE.Mesh(
      new THREE.CylinderGeometry(rIn + 0.32, rIn + 0.32, 1.05, 14, 1, true, startA, arcLen),
      pal.graniteAshlar
    );
    dwarf.material = pal.graniteAshlar.clone();
    dwarf.material.side = THREE.DoubleSide;
    dwarf.position.set(0, 0.52, 0);
    cl.add(dwarf);

    // 9 evenly spaced Ionic columns per quadrant (total = 36!)
    for (let k = 0; k < 9; k++) {
      const a = startA + (k / 8) * arcLen;
      const cx = Math.sin(a) * rIn;
      const cz = Math.cos(a) * rIn;
      dummy.rotation.set(0, a, 0);
      dummy.position.set(cx, 1.22, cz);
      dummy.updateMatrix();
      colBases.setMatrixAt(cIdx, dummy.matrix);
      dummy.position.set(cx, 3.22, cz);
      dummy.updateMatrix();
      colShafts.setMatrixAt(cIdx, dummy.matrix);
      dummy.position.set(cx, 5.15, cz);
      dummy.updateMatrix();
      colCaps.setMatrixAt(cIdx, dummy.matrix);
      cIdx++;
    }
  }
  colBases.instanceMatrix.needsUpdate = true;
  colShafts.instanceMatrix.needsUpdate = true;
  colCaps.instanceMatrix.needsUpdate = true;
  colShafts.castShadow = true;
  cl.add(colBases, colShafts, colCaps);

  // Circular entablature frieze & cornice ring (y = 5.3 .. 6.2 m)
  const frieze = new THREE.Mesh(
    new THREE.TorusGeometry(rIn + 0.05, 0.45, 8, 48),
    pal.graniteTrim
  );
  frieze.rotation.x = Math.PI / 2;
  frieze.position.set(0, 5.72, 0);
  frieze.castShadow = true;
  cl.add(frieze);

  // Ornate baroque roof balustrade bristling with 36 carved stone obelisk pinnacles (input_file_19 & 23!)
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    addPinnacle(cl, Math.sin(a) * (rIn + 0.15), 6.08, Math.cos(a) * (rIn + 0.15), 0.56, pal.graniteTrim);
  }

  // Authentic sloped pale grey-green standing-seam zinc/copper cloister ring roof (NOT terracotta!)
  const roofProfile: THREE.Vector2[] = [
    new THREE.Vector2(rOut + 0.25, 6.12),
    new THREE.Vector2(rIn - 0.1, 7.65),
  ];
  const zincRoof = new THREE.Mesh(new THREE.LatheGeometry(roofProfile, 48), pal.zincCloisterRoof);
  zincRoof.castShadow = true;
  zincRoof.receiveShadow = true;
  cl.add(zincRoof);

  // Twin miniature weathered grey-lead dome turrets on outer NE/SE shoulders (input_file_23!)
  for (const ang of [Math.PI * 0.25, -Math.PI * 0.72]) {
    const tx = Math.cos(ang) * (rOut - 1.0);
    const tz = Math.sin(ang) * (rOut - 1.0);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      pal.zincCloisterRoof
    );
    cap.scale.set(1.0, 0.72, 1.0);
    cap.position.set(tx, 6.15, tz);
    cap.castShadow = true;
    cl.add(cap);
  }

  // Iconic central stepped circular granite fountain (Fontanário quinhentista, input_file_19 & 23!)
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.05, 0.62, 20), pal.graniteAshlar);
  basin.position.set(0, 0.36, 0);
  basin.castShadow = true;
  basin.receiveShadow = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.25, 12), pal.graniteTrim);
  stem.position.set(0, 1.22, 0);
  const tazza = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 0.46, 0.36, 16), pal.graniteTrim);
  tazza.position.set(0, 1.88, 0);
  const topCross = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 6), pal.graniteTrim);
  topCross.position.set(0, 2.35, 0);
  cl.add(basin, stem, tazza, topCross);

  g.add(cl);
}

function buildQuartelAndSouthWing(g: THREE.Group, pal: SerraDoPilarPalette): void {
  // 1) Long North Riverside Barracks Wing (Quartel da Serra do Pilar, L = 182 m, input_file_16, 17, 18, 21!)
  const nwX0 = -10.0;
  const nwX1 = 172.0;
  const nwLen = nwX1 - nwX0;
  const nwMidX = 0.5 * (nwX0 + nwX1);
  const nwZ = -23.0;
  const nwD = 11.4;
  const nwH = 7.8;

  addBox(g, nwLen, nwH, nwD, nwMidX, nwH * 0.5, nwZ, pal.whitePlaster, 0, 7.0, 4.4);
  addPitchedOrHippedRoof(g, nwX0, nwX1, nwZ - nwD * 0.5, nwZ + nwD * 0.5, nwH, 4.0, pal.roofTerracotta, pal.roofRidge, true);

  // Far-East wider extension block visible in ortho_21_core.png (x = 172..224 m)
  addBox(g, 52.0, 8.6, 14.4, 198.0, 4.3, -24.5, pal.whitePlaster, 0, 7.0, 4.4);
  addPitchedOrHippedRoof(g, 172.0, 224.0, -31.7, -17.3, 8.6, 4.4, pal.roofTerracotta, pal.roofRidge, true);

  // Continuous granite cornice & rhythmic square dark-framed windows on North & South faces
  addBox(g, nwLen + 0.4, 0.45, nwD + 0.55, nwMidX, nwH - 0.12, nwZ, pal.graniteTrim, 0, 5.0, 1.5);
  const winGeom = new THREE.PlaneGeometry(1.55, 1.85);
  const winPositions: number[] = [];
  for (let wx = nwX0 + 6; wx <= nwX1 - 6; wx += 6.2) {
    winPositions.push(wx);
  }
  const winInst = new THREE.InstancedMesh(winGeom, pal.windowMullioned, winPositions.length * 2);
  const dummy = new THREE.Object3D();
  let wi = 0;
  for (const wx of winPositions) {
    // North river face (-Z)
    dummy.position.set(wx, 4.6, nwZ - nwD * 0.5 - 0.04);
    dummy.rotation.set(0, Math.PI, 0);
    dummy.updateMatrix();
    winInst.setMatrixAt(wi++, dummy.matrix);
    // South courtyard face (+Z)
    dummy.position.set(wx, 4.6, nwZ + nwD * 0.5 + 0.04);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    winInst.setMatrixAt(wi++, dummy.matrix);
  }
  winInst.instanceMatrix.needsUpdate = true;
  g.add(winInst);

  // 4 Iconic Projected Granite-Framed Gable Dormer Bays (input_file_16, 17, 18!)
  for (const dx of [16.0, 62.0, 106.0, 148.0]) {
    addBox(g, 5.8, nwH + 2.4, nwD + 1.2, dx, 0.5 * (nwH + 2.4), nwZ, pal.whitePlaster, 0, 4.0, 4.2);
    // Granite pilasters framing the North riverfront dormer facade
    for (const px of [-2.4, 2.4]) {
      addBox(g, 0.65, nwH + 2.4, 0.5, dx + px, 0.5 * (nwH + 2.4), nwZ - nwD * 0.5 - 0.55, pal.graniteTrim, 0, 1.5, 4.0);
    }
    const ped = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2.4, 4), pal.graniteTrim);
    ped.rotation.y = Math.PI / 4;
    ped.scale.set(1.0, 1.0, 0.35);
    ped.position.set(dx, nwH + 3.6, nwZ - nwD * 0.5 - 0.45);
    g.add(ped);
    addPitchedOrHippedRoof(g, dx - 2.9, dx + 2.9, nwZ - nwD * 0.5 - 0.8, nwZ + nwD * 0.5 + 0.4, nwH + 1.2, 2.9, pal.roofTerracotta, pal.roofRidge, false, 0.12);
  }

  // 2) South Courtyard L-Wing (56 m × 12 m, 2 stories facing parade ground, input_file_22 & 23!)
  addBox(g, 56.0, 9.8, 12.2, 24.0, 4.9, 19.6, pal.whitePlaster, 0, 6.0, 4.5);
  addPitchedOrHippedRoof(g, -4.0, 52.0, 13.5, 25.7, 9.8, 4.2, pal.roofTerracotta, pal.roofRidge, true);
  // North return block connecting cleanly to Capela-Mor
  addBox(g, 15.0, 9.6, 6.8, 3.5, 4.8, 10.4, pal.whitePlaster, 0, 5.0, 4.2);
  addPitchedOrHippedRoof(g, -4.0, 11.0, 7.0, 13.8, 9.6, 3.4, pal.roofTerracotta, pal.roofRidge, true);
  // Distinct dressed granite ground-floor ashlar bays on West face facing Miradouro (input_file_22 center!)
  addBox(g, 0.55, 9.8, 12.4, -4.1, 4.9, 19.6, pal.graniteAshlar, 0, 4.0, 4.0);
  for (let i = 0; i < 6; i++) {
    const wz = 14.8 + i * 1.9;
    if (i % 2 === 0) {
      const wLo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.4), pal.windowTall);
      wLo.rotation.y = -Math.PI / 2;
      wLo.position.set(-4.4, 3.2, wz);
      const wHi = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.4), pal.windowTall);
      wHi.rotation.y = -Math.PI / 2;
      wHi.position.set(-4.4, 7.0, wz);
      g.add(wLo, wHi);
    }
  }
  for (let wx = 2.0; wx <= 48.0; wx += 5.4) {
    const wHi = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.2), pal.windowMullioned);
    wHi.position.set(wx, 6.9, 25.74);
    const wLo = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.2), pal.windowMullioned);
    wLo.position.set(wx, 3.0, 25.74);
    g.add(wHi, wLo);
  }
}

function buildGardensAndTrees(g: THREE.Group, pal: SerraDoPilarPalette): void {
  // Formal clipped green lawn garden parterres East of the Circular Cloister (ortho_21_core!)
  addBox(g, 74.0, 0.22, 16.0, 92.0, 0.04, -8.5, pal.gardenGrass, 0, 8.0, 8.0, false);

  const addTree = (x: number, z: number, r: number, h: number): void => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, h * 0.55, 6), pal.treeTrunk);
    trunk.position.set(x, h * 0.27, z);
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), pal.treeCanopy);
    crown.scale.set(1.08, 0.85, 1.08);
    crown.position.set(x, h * 0.65, z);
    crown.castShadow = true;
    crown.receiveShadow = true;
    g.add(trunk, crown);
  };

  // Iconic row of rounded green plane trees along the SW Miradouro terrace edge (input_file_22 & 24!)
  for (let i = 0; i < 6; i++) {
    addTree(-48.0 + i * 7.8, 30.8, 3.4, 8.2);
  }
  // Trees lining the East garden walk behind the cloister (ortho_21_core!)
  for (let i = 0; i < 7; i++) {
    addTree(62.0 + i * 11.2, 4.0, 3.2, 7.6);
  }
}

// ---------- PUBLIC API / EXPORTS

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function buildSerraDoPilar(terrain: TerrainSystem, _m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(MON_LON, MON_LAT, terrain, MON_ROT_Y);
  g.name = 'serra-do-pilar';

  const pal = createSerraDoPilarPalette();
  buildMiradouroSubstructure(g, pal);
  buildCircularChurch(g, pal);
  buildBellTowerAndEntranceChapel(g, pal);
  buildCapelaMorAndCircularCloister(g, pal);
  buildQuartelAndSouthWing(g, pal);
  buildGardensAndTrees(g, pal);

  return g;
}
