/**
 * @file farolimDeFelgueiras.ts
 *
 * @version 2.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 replica of Farolim de Felgueiras and Molhe de Felgueiras pier head.
 *
 * @description
 * Rebuilt directly from six reference photographs (input_file_10..15) and official Marinha /
 * Autoridade Marítima Nacional specifications (1886, 10 m hexagonal granite masonry tower,
 * 17 m focal plane, anchored flush to river.ts molheCoords at world Y = 5.0 m and rotated
 * +0.2240 rad so local +X runs ENE toward Praia do Carneiro). Features the two-stepped
 * hexagonal plinth, gently tapering ashlar shaft, 2 East red-framed stacked mullioned windows,
 * pale-framed seaward windows, 3-tier corbeled gallery, signal-red X-braced wrought-iron
 * gallery railing, L-shaped anemometer mast, lightning stay wire, fog-siren box, red cylindrical
 * lantern pedestal, glazed lantern room with 6 astragals and internal red Fresnel optic drum,
 * red hemispherical cupola, ball finial, ornate cross weathercock, whitewashed ogee-peaked
 * vaulted annex with signal-red double door and side vents, the 18.0 m-diameter horseshoe
 * granite pier head (intertidal seaweed + golden-ochre algae + torus cornice + curved seawall
 * parapet + irregular flagstones), and the approach breakwater continuation with North wave-
 * break wall and South cast-iron stanchion double-rail balustrade.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { lonLatToXZ } from '../../geo/projection.ts';
import type { CityMaterials } from '../../world/materials.ts';
import { StrutBatch, V } from '../helpers.ts';
import { createFarolimDeFelgueirasPalette, type FarolimDeFelgueirasPalette } from './farolimDeFelgueirasTextures.ts';

// ---------- CONSTANTS

type PtXZ = [number, number];

const FAROL_LON = -8.67729;
const FAROL_LAT = 41.14674;
const DECK_WORLD_Y = 5.0; // Flush with river.ts molheCoords top (6.5 * 0.5 - 1.5 + 3.25 = 5.0)
const MOLHE_ROT_Y = 0.2240; // Local +X points ENE straight along molheCoords to shore!

const R_PIER_OUTER = 9.0;
const PIER_HALF_W = 5.5; // Matches river.ts 11.0 m molhe width
const X_NECK_JOIN = 12.5;
const X_PIER_END = 176.0;
const Y_DRUM_BOT = -9.5; // Reaches world Y = -4.5 m well below tides
const PARAPET_H = 1.15;
const PARAPET_T = 1.05;

// Tower geometry calibrated to elev_11.png & official 10 m height spec
const R_BASE_SHAFT = 1.44; // flat-to-flat = 2.49 m
const R_TOP_SHAFT = 1.24;  // flat-to-flat = 2.15 m
const Y_PLINTH_TOP = 0.56;
const Y_SHAFT_TOP = 7.80;
const Y_GALLERY_TOP = 8.52;
const R_GALLERY = 2.02;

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
  tileU = 3.2,
  tileV = 2.6,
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

function buildOpenWallStripCW(
  pts: PtXZ[],
  yBot: number,
  yTop: number,
  flipNormal: boolean,
  tileU: number,
  stretchV: boolean
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const h = yTop - yBot;
  let uAcc = 0;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u0 = uAcc / tileU;
    const u1 = (uAcc + segLen) / tileU;
    const vTop = stretchV ? 1.0 : h / 2.2;

    if (!flipNormal) {
      pos.push(
        a[0], yBot, a[1],
        a[0], yTop, a[1],
        b[0], yTop, b[1],
        a[0], yBot, a[1],
        b[0], yTop, b[1],
        b[0], yBot, b[1]
      );
      uv.push(u0, 0, u0, vTop, u1, vTop, u0, 0, u1, vTop, u1, 0);
    } else {
      pos.push(
        a[0], yBot, a[1],
        b[0], yTop, b[1],
        a[0], yTop, a[1],
        a[0], yBot, a[1],
        b[0], yBot, b[1],
        b[0], yTop, b[1]
      );
      uv.push(u0, 0, u1, vTop, u0, vTop, u0, 0, u1, 0, u1, vTop);
    }
    uAcc += segLen;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geom.computeVertexNormals();
  return geom;
}

function buildCapStripXZ(outerPts: PtXZ[], innerPts: PtXZ[], y: number, uvScale = 0.28): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < outerPts.length - 1; i++) {
    const o0 = outerPts[i];
    const o1 = outerPts[i + 1];
    const i0 = innerPts[i];
    const i1 = innerPts[i + 1];
    // Upward (+Y) winding for CW outer curve paired with inner inset curve
    pos.push(
      o0[0], y, o0[1],
      i0[0], y, i0[1],
      i1[0], y, i1[1],
      o0[0], y, o0[1],
      i1[0], y, i1[1],
      o1[0], y, o1[1]
    );
    uv.push(
      o0[0] * uvScale, o0[1] * uvScale,
      i0[0] * uvScale, i0[1] * uvScale,
      i1[0] * uvScale, i1[1] * uvScale,
      o0[0] * uvScale, o0[1] * uvScale,
      i1[0] * uvScale, i1[1] * uvScale,
      o1[0] * uvScale, o1[1] * uvScale
    );
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geom.computeVertexNormals();
  return geom;
}

function buildPolygonCapXZ(pts: PtXZ[], y: number, uvScale = 0.16): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  pts.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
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

// ---------- SECTION BUILDERS

function buildPierHeadAndApproachMolhe(g: THREE.Group, pal: FarolimDeFelgueirasPalette): void {
  // 1) Horseshoe outer contour (CW in X-right, Z-down: South join -> West tip -> North join)
  const arcSegs = 28;
  const outerContour: PtXZ[] = [[X_NECK_JOIN, PIER_HALF_W], [8.4, 6.2]];
  for (let i = 0; i <= arcSegs; i++) {
    const deg = 52 + (i / arcSegs) * (308 - 52);
    const a = THREE.MathUtils.degToRad(deg);
    outerContour.push([R_PIER_OUTER * Math.cos(a), R_PIER_OUTER * Math.sin(a)]);
  }
  outerContour.push([8.4, -6.2], [X_NECK_JOIN, -PIER_HALF_W]);

  // 2) Full keyhole pier-head vertical seawall drum with 3-zone Atlantic tide patina (stretchV = true!)
  const drumMesh = new THREE.Mesh(
    buildOpenWallStripCW(outerContour, Y_DRUM_BOT, 0.0, false, 6.4, true),
    pal.pierDrumWall
  );
  drumMesh.castShadow = true;
  drumMesh.receiveShadow = true;
  g.add(drumMesh);

  // Molded protruding stone torus/cornice belt right below deck coping (input_file_10 & 15)
  const cornicePts = outerContour.map(([x, z]): PtXZ => {
    const r = Math.hypot(x, z);
    return x < 8.0 ? [x * ((r + 0.24) / r), z * ((r + 0.24) / r)] : [x, z + Math.sign(z) * 0.24];
  });
  const corniceWall = new THREE.Mesh(
    buildOpenWallStripCW(cornicePts, -0.34, 0.06, false, 4.5, false),
    pal.towerTrim
  );
  corniceWall.castShadow = true;
  corniceWall.receiveShadow = true;
  g.add(corniceWall);
  const corniceTop = new THREE.Mesh(
    buildCapStripXZ(cornicePts, outerContour, 0.06, 0.25),
    pal.parapetGranite
  );
  corniceTop.receiveShadow = true;
  g.add(corniceTop);

  // Large irregular flagstone circular deck paving (slightly +0.06 m above river.ts molhe top!)
  const headCapPts: PtXZ[] = [
    ...outerContour,
    [X_PIER_END, -PIER_HALF_W],
    [X_PIER_END, PIER_HALF_W],
  ];
  const deckMesh = new THREE.Mesh(buildPolygonCapXZ(headCapPts, 0.06, 0.14), pal.deckFlagstone);
  deckMesh.receiveShadow = true;
  g.add(deckMesh);

  // Curved thick granite seawall parapet around the horseshoe head
  // Notice on South/Douro side (+Z) the masonry parapet terminates cleanly around x = 6.2 m (input_file_10 & 15!)
  const paraOuter: PtXZ[] = [];
  const paraInner: PtXZ[] = [];
  for (let i = 0; i <= arcSegs; i++) {
    const deg = 46 + (i / arcSegs) * (308 - 46);
    const a = THREE.MathUtils.degToRad(deg);
    paraOuter.push([R_PIER_OUTER * Math.cos(a), R_PIER_OUTER * Math.sin(a)]);
    paraInner.push([(R_PIER_OUTER - PARAPET_T) * Math.cos(a), (R_PIER_OUTER - PARAPET_T) * Math.sin(a)]);
  }
  paraOuter.push([8.4, -6.2], [X_NECK_JOIN, -PIER_HALF_W]);
  paraInner.push([8.2, -6.2 + PARAPET_T], [X_NECK_JOIN, -PIER_HALF_W + PARAPET_T]);

  const paraOutMesh = new THREE.Mesh(
    buildOpenWallStripCW(paraOuter, 0.02, PARAPET_H, false, 4.8, false),
    pal.parapetGranite
  );
  const paraInMesh = new THREE.Mesh(
    buildOpenWallStripCW(paraInner, 0.02, PARAPET_H, true, 4.8, false),
    pal.parapetGranite
  );
  const paraTopMesh = new THREE.Mesh(
    buildCapStripXZ(paraOuter, paraInner, PARAPET_H, 0.25),
    pal.parapetGranite
  );
  for (const m of [paraOutMesh, paraInMesh, paraTopMesh]) {
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }

  // End-cap the South termination of the curved granite parapet cleanly
  addBox(g, 0.42, PARAPET_H, PARAPET_T + 0.04, 5.88, PARAPET_H * 0.5 + 0.02, 6.26, pal.parapetGranite, -0.78, 2.2, 2.0);

  // 3) Straight approach breakwater trunk (reaches ENE matching river.ts molheCoords, also solid in Landmarks-Only!)
  const straightLen = X_PIER_END - X_NECK_JOIN;
  const straightMidX = 0.5 * (X_NECK_JOIN + X_PIER_END);
  const northSide: PtXZ[] = [[X_PIER_END, -PIER_HALF_W], [X_NECK_JOIN, -PIER_HALF_W]];
  const southSide: PtXZ[] = [[X_NECK_JOIN, PIER_HALF_W], [X_PIER_END, PIER_HALF_W]];
  const nShell = new THREE.Mesh(
    buildOpenWallStripCW(northSide, Y_DRUM_BOT, 0.06, false, 6.8, true),
    pal.pierDrumWall
  );
  const sShell = new THREE.Mesh(
    buildOpenWallStripCW(southSide, Y_DRUM_BOT, 0.06, false, 6.8, true),
    pal.pierDrumWall
  );
  nShell.receiveShadow = true;
  sShell.receiveShadow = true;
  g.add(nShell, sShell);

  // High continuous North (Atlantic wave-break) granite parapet wall (input_file_10 & 12!)
  addBox(
    g,
    straightLen + 0.4,
    PARAPET_H,
    PARAPET_T,
    straightMidX,
    PARAPET_H * 0.5 + 0.04,
    -PIER_HALF_W + PARAPET_T * 0.5,
    pal.parapetGranite,
    0,
    5.0,
    2.2
  );

  // Iconic South (Douro-side) cast-iron stanchion posts & twin steel safety rails (input_file_12 & 11!)
  const railZ = PIER_HALF_W - 0.35;
  const rails = new StrutBatch();
  const posts: THREE.Vector3[] = [];
  // Short chamfered transition segment hugging horseshoe shoulder from (6.3, 6.4) -> (X_NECK_JOIN, railZ)
  rails.addCoords(6.2, 1.04, 6.28, X_NECK_JOIN, 1.04, railZ, 0.026);
  rails.addCoords(6.2, 0.56, 6.28, X_NECK_JOIN, 0.56, railZ, 0.022);
  posts.push(V(6.2, 0.06, 6.28), V(9.35, 0.06, 5.72));

  // Long straight pier balustrade posts every 3.6 m
  for (let x = X_NECK_JOIN; x <= X_PIER_END - 0.5; x += 3.6) {
    posts.push(V(x, 0.06, railZ));
  }
  rails.addCoords(X_NECK_JOIN, 1.04, railZ, X_PIER_END - 0.5, 1.04, railZ, 0.026);
  rails.addCoords(X_NECK_JOIN, 0.56, railZ, X_PIER_END - 0.5, 0.56, railZ, 0.022);

  for (const p of posts) {
    rails.addCoords(p.x, p.y, p.z, p.x, p.y + 1.02, p.z, 0.044);
  }
  g.add(rails.build(pal.ironRailDark, 6));

  // Instanced cast-iron round ball finials capping every stanchion post (input_file_12!)
  const knobGeom = new THREE.SphereGeometry(0.068, 8, 6);
  const knobs = new THREE.InstancedMesh(knobGeom, pal.ironRailDark, posts.length);
  const dummy = new THREE.Object3D();
  posts.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 1.08, p.z);
    dummy.updateMatrix();
    knobs.setMatrixAt(idx, dummy.matrix);
  });
  knobs.instanceMatrix.needsUpdate = true;
  g.add(knobs);
}

function buildHexagonalTower(g: THREE.Group, pal: FarolimDeFelgueirasPalette): void {
  // 1) Two-stepped hexagonal granite plinth base widening cleanly to deck (input_file_10!)
  const plinth1 = new THREE.Mesh(
    new THREE.CylinderGeometry(1.72, 1.84, 0.28, 6),
    pal.towerTrim
  );
  plinth1.position.set(0, 0.20, 0);
  plinth1.castShadow = true;
  plinth1.receiveShadow = true;
  g.add(plinth1);

  const plinth2 = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.66, 0.28, 6),
    pal.towerTrim
  );
  plinth2.position.set(0, 0.48, 0);
  plinth2.castShadow = true;
  plinth2.receiveShadow = true;
  g.add(plinth2);

  // 2) Gently tapering hexagonal dressed granite masonry shaft (flat faces point East +X and West -X!)
  const shaftH = Y_SHAFT_TOP - Y_PLINTH_TOP;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(R_TOP_SHAFT, R_BASE_SHAFT, shaftH, 6),
    pal.towerGranite
  );
  shaft.position.set(0, Y_PLINTH_TOP + shaftH * 0.5, 0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // 3) Stacked windows matching both pre-2021 red East face (input_file_11/12/14) and seaward face (input_file_10)
  const addShaftWindow = (
    faceDeg: number,
    yCenter: number,
    mat: THREE.Material
  ): void => {
    const t = (yCenter - Y_PLINTH_TOP) / shaftH;
    const rAtY = R_BASE_SHAFT + (R_TOP_SHAFT - R_BASE_SHAFT) * t;
    const apothem = rAtY * Math.cos(Math.PI / 6);
    const rad = THREE.MathUtils.degToRad(faceDeg);
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.12, 0.12), mat);
    wMesh.position.set(Math.sin(rad) * (apothem + 0.02), yCenter, Math.cos(rad) * (apothem + 0.02));
    wMesh.rotation.y = rad;
    g.add(wMesh);
  };

  // East (+X, 90°) landward face: 2 stacked signal-red granite-framed mullioned windows
  addShaftWindow(90, 4.46, pal.windowRedFrame);
  addShaftWindow(90, 6.72, pal.windowRedFrame);
  // WSW (330°) and WNW (210°) seaward flanks: pale-framed mullioned window visible in input_file_10
  addShaftWindow(330, 6.0, pal.windowPaleFrame);
  addShaftWindow(210, 6.0, pal.windowPaleFrame);

  // 4) Three-tier corbeled hexagonal gallery cornice flaring out to R_GALLERY = 2.02 m (elev_11.png!)
  const corbel1 = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.24, 0.24, 6), pal.towerTrim);
  corbel1.position.set(0, 7.92, 0);
  const corbel2 = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.50, 0.24, 6), pal.towerTrim);
  corbel2.position.set(0, 8.16, 0);
  const deckSlab = new THREE.Mesh(new THREE.CylinderGeometry(R_GALLERY, 1.92, 0.26, 6), pal.parapetGranite);
  deckSlab.position.set(0, 8.40, 0);
  for (const c of [corbel1, corbel2, deckSlab]) {
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  }
}

function buildLanternAndRailing(g: THREE.Group, pal: FarolimDeFelgueirasPalette): void {
  // 1) Signal-red wrought-iron X-braced hexagonal gallery railing (elev_11.png!)
  const railH = 1.02;
  const rRail = R_GALLERY - 0.12;
  const rails = new StrutBatch();
  const y0 = Y_GALLERY_TOP + 0.02;
  const y1 = y0 + railH;

  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2;
    const a1 = ((i + 1) / 6) * Math.PI * 2;
    const x0 = Math.sin(a0) * rRail;
    const z0 = Math.cos(a0) * rRail;
    const x1 = Math.sin(a1) * rRail;
    const z1 = Math.cos(a1) * rRail;
    const xm = 0.5 * (x0 + x1);
    const zm = 0.5 * (z0 + z1);

    rails.addCoords(x0, y0, z0, x0, y1, z0, 0.032);
    rails.addCoords(xm, y0, zm, xm, y1, zm, 0.022);
    rails.addCoords(x0, y1, z0, x1, y1, z1, 0.03);
    rails.addCoords(x0, y0 + 0.06, z0, x1, y0 + 0.06, z1, 0.024);
    // Crisp X-brace diagonal crossbars matching elev_11.png!
    rails.addCoords(x0, y0 + 0.08, z0, x1, y1 - 0.04, z1, 0.016);
    rails.addCoords(x1, y0 + 0.08, z1, x0, y1 - 0.04, z0, 0.016);
  }
  g.add(rails.build(pal.signalRed, 5));

  // 2) Signal-red cylindrical lantern pedestal base + drip lip flange
  const basePed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.90, 1.06, 20),
    pal.signalRed
  );
  basePed.position.set(0, Y_GALLERY_TOP + 0.53, 0);
  basePed.castShadow = true;
  basePed.receiveShadow = true;
  g.add(basePed);

  const pedLip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.92, 0.12, 20),
    pal.signalRed
  );
  pedLip.position.set(0, Y_GALLERY_TOP + 1.08, 0);
  g.add(pedLip);

  // 3) Internal red Fresnel optic pedestal & glowing marine red beacon lens (elev_11.png!)
  const opticBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 0.34, 12),
    pal.signalRed
  );
  opticBase.position.set(0, Y_GALLERY_TOP + 1.32, 0);
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.42, 12),
    pal.beaconCore
  );
  beacon.position.set(0, Y_GALLERY_TOP + 1.66, 0);
  g.add(opticBase, beacon);

  // 4) Glazed cylindrical lantern room + 6 slender vertical astragals
  const yGlassBot = Y_GALLERY_TOP + 1.12;
  const hGlass = 0.82;
  const rGlass = 0.78;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(rGlass, rGlass, hGlass, 24, 1, true),
    pal.lanternGlass
  );
  glass.position.set(0, yGlassBot + hGlass * 0.5, 0);
  g.add(glass);

  const mullions = new StrutBatch();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mullions.addCoords(
      Math.sin(a) * (rGlass + 0.02),
      yGlassBot,
      Math.cos(a) * (rGlass + 0.02),
      Math.sin(a) * (rGlass + 0.02),
      yGlassBot + hGlass,
      Math.cos(a) * (rGlass + 0.02),
      0.024
    );
  }
  g.add(mullions.build(pal.steelSilver, 5));

  // 5) Red cupola eaves ring, hemispherical dome, red ball finial & weathervane cross!
  const yDomeBase = yGlassBot + hGlass;
  const domeEaves = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.90, 0.10, 24),
    pal.signalRed
  );
  domeEaves.position.set(0, yDomeBase + 0.04, 0);
  g.add(domeEaves);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.86, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    pal.signalRed
  );
  dome.scale.set(1.0, 0.78, 1.0);
  dome.position.set(0, yDomeBase + 0.06, 0);
  dome.castShadow = true;
  g.add(dome);

  // Turned red neck & sphere finial ball
  const ballPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.10, 0.22),
    new THREE.Vector2(0.19, 0.36),
    new THREE.Vector2(0.15, 0.50),
    new THREE.Vector2(0.05, 0.58),
    new THREE.Vector2(0.0, 0.60),
  ];
  const finial = new THREE.Mesh(new THREE.LatheGeometry(ballPts, 14), pal.signalRed);
  finial.position.set(0, yDomeBase + 0.72, 0);
  finial.castShadow = true;
  g.add(finial);

  // Delicate metal lightning rod, compass cross-arms, L-mast anemometer & stay wire (elev_11.png!)
  const gear = new StrutBatch();
  gear.addCoords(0, yDomeBase + 1.30, 0, 0, yDomeBase + 2.28, 0, 0.016);
  // Cross arms
  gear.addCoords(-0.42, yDomeBase + 1.92, 0, 0.42, yDomeBase + 1.92, 0, 0.012);
  gear.addCoords(0, yDomeBase + 1.92, -0.42, 0, yDomeBase + 1.92, 0.42, 0.012);
  gear.addCoords(-0.28, yDomeBase + 1.62, 0, 0.28, yDomeBase + 1.62, 0, 0.01);
  // Tall L-shaped North anemometer mast arm (right edge in elev_11.png -> local -Z!)
  gear.addCoords(0.12, Y_GALLERY_TOP + 0.85, -1.78, 0.12, yDomeBase + 0.72, -1.78, 0.022);
  gear.addCoords(0.12, yDomeBase + 0.72, -1.78, 0.12, yDomeBase + 0.76, -3.05, 0.015);
  // Lightning conductor cable sloping down on South rail side (left edge in elev_11.png!)
  gear.addCoords(0, yDomeBase + 1.0, 0.2, 0, Y_GALLERY_TOP + 0.96, 1.82, 0.008);
  g.add(gear.build(pal.steelSilver, 4));

  // Compact grey acoustic fog-siren box perched on SW gallery rail (elev_11.png left side!)
  const hornBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.44), pal.steelSilver);
  hornBox.position.set(0.32, Y_GALLERY_TOP + 1.15, 0.95);
  g.add(hornBox);
}

function buildWhiteOgeeAnnex(g: THREE.Group, pal: FarolimDeFelgueirasPalette): void {
  // Exact whitewashed annex cross-section from elev_11.png: vertical sides -> barrel shoulder -> ogee crest
  const wHalf = 1.40;
  const yWall = 2.04;
  const yPeak = 3.48;
  const xStart = 1.05; // Embedded cleanly inside East flat face of hexagonal tower!
  const xEnd = 4.65;
  const len = xEnd - xStart;

  const shape = new THREE.Shape();
  shape.moveTo(-wHalf, 0);
  shape.lineTo(wHalf, 0);
  shape.lineTo(wHalf, yWall);

  // Right-side barrel-to-ogee curve up to ridge apex (0, yPeak)
  const curveSegs = 14;
  const rightPts: Array<[number, number]> = [];
  for (let i = 1; i <= curveSegs; i++) {
    const t = i / curveSegs;
    let px: number;
    let py: number;
    if (t < 0.78) {
      const u = t / 0.78;
      const ang = u * THREE.MathUtils.degToRad(74);
      px = wHalf * Math.cos(ang);
      py = yWall + (yPeak - yWall - 0.14) * Math.sin(ang);
    } else {
      const u = (t - 0.78) / 0.22;
      const x0 = wHalf * Math.cos(THREE.MathUtils.degToRad(74));
      const y0 = yWall + (yPeak - yWall - 0.14) * Math.sin(THREE.MathUtils.degToRad(74));
      px = x0 * (1 - u);
      py = y0 + (yPeak - y0) * (0.5 * u * u + 0.5 * u);
    }
    rightPts.push([px, py]);
    shape.lineTo(px, py);
  }
  // Mirror back down left side
  for (let i = rightPts.length - 2; i >= 0; i--) {
    shape.lineTo(-rightPts[i][0], rightPts[i][1]);
  }
  shape.lineTo(-wHalf, yWall);
  shape.closePath();

  const annexGeom = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
  // Orient extrusion along +X (shape X -> local Z, shape Y -> local Y)
  annexGeom.rotateY(Math.PI / 2);
  annexGeom.translate(xStart, 0.06, 0);
  applyWorldBoxUVs(annexGeom, 3.0, 2.5);
  const annex = new THREE.Mesh(annexGeom, pal.annexPlaster);
  annex.castShadow = true;
  annex.receiveShadow = true;
  g.add(annex);

  // Wider stepped base plinth apron wrapping the annex (elev_11.png & input_file_10!)
  addBox(g, len + 0.22, 0.34, wHalf * 2 + 0.30, 0.5 * (xStart + xEnd) + 0.04, 0.22, 0, pal.annexPlaster, 0, 3.0, 1.5);
  // Subtle horizontal molded cornice stringcourse at vault spring line
  addBox(g, len + 0.08, 0.09, wHalf * 2 + 0.10, 0.5 * (xStart + xEnd), 2.08, 0, pal.annexPlaster, 0, 3.0, 1.2);

  // Recessed dark granite doorstep slab in front of the East door (elev_11.png!)
  addBox(g, 0.42, 0.16, 1.48, xEnd + 0.20, 0.14, 0, pal.parapetGranite, 0, 2.0, 1.0);

  // Signal-red double paneled entrance door + tiny brass handle facing East (+X)
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 2.02), pal.redDoor);
  door.rotation.y = Math.PI / 2;
  door.position.set(xEnd + 0.02, 1.18, 0);
  g.add(door);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), pal.brassKnob);
  knob.position.set(xEnd + 0.05, 1.12, 0.08);
  g.add(knob);

  // Two small dark rectangular ventilation slots on the South (+Z) & North (-Z) annex walls (aerial_10.png!)
  for (const sz of [-1, 1]) {
    for (const vx of [2.5, 3.6]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.08), pal.darkVoid);
      vent.position.set(vx, 1.56, sz * (wHalf + 0.01));
      g.add(vent);
    }
  }
}

// ---------- PUBLIC API / EXPORTS

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function buildFarolimDeFelgueiras(_m: CityMaterials): THREE.Group {
  const farolPos = lonLatToXZ(FAROL_LON, FAROL_LAT);
  const farolim = new THREE.Group();
  farolim.name = 'farolim-de-felgueiras';
  farolim.position.set(farolPos.x, DECK_WORLD_Y, farolPos.z);
  farolim.rotation.y = MOLHE_ROT_Y;

  const pal = createFarolimDeFelgueirasPalette();
  buildPierHeadAndApproachMolhe(farolim, pal);
  buildHexagonalTower(farolim, pal);
  buildLanternAndRailing(farolim, pal);
  buildWhiteOgeeAnnex(farolim, pal);

  return farolim;
}
