/**
 * @file palacioDaBolsa.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Palácio da Bolsa (Stock Exchange Palace) and Monument to Infante D. Henrique.
 *
 * @description
 * Builds the 1842–1910 Neoclassical / Neo-Palladian monument oriented accurately toward Praça do
 * Infante Dom Henrique (rotY = -0.22): terrain-anchored rusticated granite plinth; symmetrical
 * 15-bay East main facade (projecting 2-bay corner pavilions, 4+4 recessed wing bays, central
 * 3-arch entrance portal, double lateral granite staircases with balustrades, 4-column giant
 * portico with carved triangular 1834 pediment and central oculus, Piano Nobile triangular
 * window pediments with wrought-iron Juliet balconies, and square attic windows); 11-bay side
 * facades and 13-bay West rear facade; bright terracotta courtyard roof ring; central Clock
 * Tower with arched lancets, 4 clock dials, and weathervane spire; octagonal iron-and-glass
 * Pátio das Nações dome; Escadaria Nobre clerestory skylight lantern; and Monument to Infante
 * Dom Henrique in Praça do Infante Dom Henrique.
 *
 * @since 09/12/2026
 * @updated 10/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { lonLatToXZ } from '../../geo/projection.ts';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { instancedBoxes, placeAtTerrain, StrutBatch, V } from '../helpers.ts';

// ---------- TYPES
interface BoxItem {
  p: THREE.Vector3;
  ry?: number;
  rz?: number;
  s: [number, number, number];
}

interface BolsaPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  domeGlass: THREE.MeshPhysicalMaterial;
  domeZinc: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  bronze: THREE.Material;
  ironWork: THREE.Material;
  clockDial: THREE.Material;
}

class BolsaBuilder {
  public readonly root: THREE.Group;
  public readonly pal: BolsaPalette;
  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly bronzeBoxes: BoxItem[] = [];
  public readonly roofTileBoxes: BoxItem[] = [];

  public readonly ironStruts = new StrutBatch();
  public readonly mullionStruts = new StrutBatch();
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly columnMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: BolsaPalette) {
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

  public addBaluster(x: number, yBottom: number, z: number, height = 1.0, radiusScale = 0.82): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.balusterMatrices.push(this.dummy.matrix.clone());
  }

  public addColumn(x: number, yBottom: number, z: number, radius: number, height: number): void {
    this.dummy.position.set(x, yBottom + height * 0.5, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radius, height, radius);
    this.dummy.updateMatrix();
    this.columnMatrices.push(this.dummy.matrix.clone());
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
      [this.bronzeBoxes, this.pal.bronze, true],
      [this.roofTileBoxes, this.pal.roofClay, true],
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

    if (this.columnMatrices.length > 0) {
      const colInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.86, 1.04, 1, 14),
        this.pal.graniteTrim,
        this.columnMatrices.length
      );
      this.columnMatrices.forEach((m4, idx) => colInst.setMatrixAt(idx, m4));
      colInst.instanceMatrix.needsUpdate = true;
      colInst.castShadow = true;
      colInst.receiveShadow = true;
      this.root.add(colInst);
    }

    this.root.add(this.ironStruts.build(this.pal.ironWork, 6));
    const mullions = this.mullionStruts.build(this.pal.plasterWall, 4);
    mullions.castShadow = false;
    this.root.add(mullions);
  }
}

// ---------- CONSTANTS

const X_WEST = -21.0;
const X_EAST = 25.0;
const HALF_Z = 30.0;
const COURT_X0 = -5.0;
const COURT_X1 = 11.0;
const COURT_HZ = 10.5;
const CORNICE_Y = 19.1;

// ---------- HELPER FUNCTIONS

function createPalette(m: CityMaterials): BolsaPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#c9c1b4');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#ded7c9');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#968e82');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f1ece3');
  plasterWall.roughness = 0.82;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#be5738');
  roofClay.roughness = 0.8;

  const domeGlass = m.stadiumTranslucent.clone();
  domeGlass.color.set('#a7c1d1');
  domeGlass.roughness = 0.2;
  domeGlass.metalness = 0.16;
  domeGlass.opacity = 0.72;
  domeGlass.side = THREE.DoubleSide;

  const domeZinc = m.saoBentoZinc.clone();
  domeZinc.color.set('#9baaa5');
  domeZinc.roughness = 0.48;
  domeZinc.metalness = 0.3;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2d38');
  windowGlass.roughness = 0.24;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#171615',
    roughness: 0.94,
    metalness: 0.04,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    roofClay,
    domeGlass,
    domeZinc,
    windowGlass,
    recessDark,
    bronze: m.bronze,
    ironWork: m.wroughtIron,
    clockDial: m.clockDial,
  };
}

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

function rescaleUVs(geom: THREE.BufferGeometry, scale = 0.14): void {
  const uv = geom.getAttribute('uv') as THREE.BufferAttribute | undefined;
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * scale, uv.getY(i) * scale);
  }
  uv.needsUpdate = true;
}

function createBalusterGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.14, 0.12),
    new THREE.Vector2(0.085, 0.22),
    new THREE.Vector2(0.155, 0.42),
    new THREE.Vector2(0.14, 0.58),
    new THREE.Vector2(0.075, 0.78),
    new THREE.Vector2(0.135, 0.9),
    new THREE.Vector2(0.135, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 10);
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
  shape.moveTo(-hw, impostY);
  shape.lineTo(-r, impostY);
  shape.absarc(0, impostY, r, Math.PI, 0, true);
  shape.lineTo(hw, impostY);
  shape.lineTo(hw, topY);
  shape.lineTo(-hw, topY);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  geom.translate(0, 0, -depth * 0.5);
  rescaleUVs(geom, 0.14);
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
  rescaleUVs(geom, 0.18);
  return geom;
}

function createPedimentWithOculusGeometry(
  width: number,
  height: number,
  oculusR: number,
  depth: number
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, height * 0.42, oculusR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geom.translate(0, 0, -depth * 0.5);
  rescaleUVs(geom, 0.14);
  return geom;
}

function createOctagonalDomeProfile(baseR: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(baseR, 0.0),
    new THREE.Vector2(baseR * 0.95, height * 0.28),
    new THREE.Vector2(baseR * 0.78, height * 0.62),
    new THREE.Vector2(baseR * 0.48, height * 0.88),
    new THREE.Vector2(baseR * 0.24, height),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

function buildCourtyardTerracottaRoof(
  outerRing: Array<[number, number]>,
  ridgeRing: Array<[number, number]>,
  innerRing: Array<[number, number]>,
  eaveY: number,
  ridgeY: number,
  tileScale = 0.24
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number]
  ): void => {
    const edgeLen = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const slope0 = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const slope1 = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    positions.push(
      a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
      a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]
    );
    uvs.push(
      0, 0, edgeLen * tileScale, 0, edgeLen * tileScale * 0.82, slope1 * tileScale,
      0, 0, edgeLen * tileScale * 0.82, slope1 * tileScale, edgeLen * tileScale * 0.18, slope0 * tileScale
    );
  };

  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushQuad(
      [outerRing[i][0], eaveY, outerRing[i][1]],
      [outerRing[j][0], eaveY, outerRing[j][1]],
      [ridgeRing[j][0], ridgeY, ridgeRing[j][1]],
      [ridgeRing[i][0], ridgeY, ridgeRing[i][1]]
    );
    pushQuad(
      [innerRing[j][0], eaveY, innerRing[j][1]],
      [innerRing[i][0], eaveY, innerRing[i][1]],
      [ridgeRing[i][0], ridgeY, ridgeRing[i][1]],
      [ridgeRing[j][0], ridgeY, ridgeRing[j][1]]
    );
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function addNeoclassicalWindow(
  b: BolsaBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  ly: number,
  lz: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
  opts: { triangularPediment?: boolean; julietBalcony?: boolean } = {}
): void {
  const ft = 0.2;
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.03, w, h, 0.14);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + ft * 0.5), ly, lz + 0.08, ft, h + 0.2, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + ft * 0.5), ly, lz + 0.08, ft, h + 0.2, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly - (h * 0.5 + 0.12), lz + 0.12, w + ft * 2.4, 0.24, 0.28);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly + (h * 0.5 + 0.12), lz + 0.12, w + ft * 2.4, 0.24, 0.28);

  const mZ = lz + 0.1;
  for (let c = 1; c < cols; c++) {
    const ux = lx - w * 0.5 + (c / cols) * w;
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, ux, ly - h * 0.48, mZ, ux, ly + h * 0.48, mZ, 0.028);
  }
  for (let r = 1; r < rows; r++) {
    const uy = ly - h * 0.5 + (r / rows) * h;
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - w * 0.48, uy, mZ, lx + w * 0.48, uy, mZ, 0.028);
  }

  if (opts.triangularPediment) {
    const pedY = ly + h * 0.5 + 0.42;
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, pedY - 0.12, lz + 0.16, w + 0.65, 0.2, 0.34);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - w * 0.3, pedY + 0.2, lz + 0.18, w * 0.72, 0.22, 0.34, 0, 0.42);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + w * 0.3, pedY + 0.2, lz + 0.18, w * 0.72, 0.22, 0.34, 0, -0.42);
  }

  if (opts.julietBalcony) {
    const bY = ly - h * 0.5;
    const bzOut = lz + 0.28;
    b.addFaceStrut(b.ironStruts, ox, oy, oz, faceRotY, lx - w * 0.55, bY + 0.75, bzOut, lx + w * 0.55, bY + 0.75, bzOut, 0.032);
    b.addFaceStrut(b.ironStruts, ox, oy, oz, faceRotY, lx - w * 0.55, bY, bzOut, lx - w * 0.55, bY + 0.75, bzOut, 0.026);
    b.addFaceStrut(b.ironStruts, ox, oy, oz, faceRotY, lx + w * 0.55, bY, bzOut, lx + w * 0.55, bY + 0.75, bzOut, 0.026);
    for (let k = -2; k <= 2; k++) {
      const bx = lx + k * (w * 0.22);
      b.addFaceStrut(b.ironStruts, ox, oy, oz, faceRotY, bx, bY, bzOut, bx, bY + 0.75, bzOut, 0.02);
    }
  }
}

function addArchedPortalOrWindow(
  b: BolsaBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  sillY: number,
  impostY: number,
  lz: number,
  w: number,
  opts: { isGate?: boolean; isSegmental?: boolean } = {}
): void {
  const r = w * 0.5;
  const rectH = impostY - sillY;
  const rectMidY = sillY + rectH * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (px: number, py: number, pz: number): THREE.Vector3 =>
    V(ox + px * c + pz * s, oy + py, oz - px * s + pz * c);

  const backing = opts.isGate ? b.recessBoxes : b.glassBoxes;
  b.addFaceBox(backing, ox, oy, oz, faceRotY, lx, rectMidY, lz + 0.03, w, rectH, 0.16);

  const archFill = new THREE.CylinderGeometry(r, r, 0.14, 14, 1, false, 0, Math.PI);
  archFill.rotateZ(Math.PI / 2);
  archFill.rotateY(Math.PI / 2);
  const afPos = toWorld(lx, impostY, lz + 0.03);
  b.addMesh(
    archFill,
    opts.isGate ? b.pal.recessDark : b.pal.windowGlass,
    afPos.x,
    afPos.y,
    afPos.z,
    faceRotY,
    0,
    false
  );

  const spPos = toWorld(lx, sillY, lz + 0.12);
  b.addMesh(
    createArchSpandrelGeometry(w + 0.65, rectH + r + 0.45, w, rectH, 0.24),
    b.pal.graniteBody,
    spPos.x,
    spPos.y,
    spPos.z,
    faceRotY
  );

  const ringPos = toWorld(lx, impostY, lz + 0.18);
  b.addMesh(createArchRingGeometry(r, r + 0.34, 0.28), b.pal.graniteTrim, ringPos.x, ringPos.y, ringPos.z, faceRotY);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, impostY + r + 0.2, lz + 0.22, 0.4, 0.52, 0.3);

  const batch = opts.isGate ? b.ironStruts : b.mullionStruts;
  const mZ = lz + 0.1;
  for (const frac of [-0.26, 0, 0.26]) {
    b.addFaceStrut(batch, ox, oy, oz, faceRotY, lx + w * frac, sillY + 0.06, mZ, lx + w * frac, impostY, mZ, 0.03);
  }
  b.addFaceStrut(batch, ox, oy, oz, faceRotY, lx - r + 0.05, impostY, mZ, lx + r - 0.05, impostY, mZ, 0.034);
  if (!opts.isSegmental) {
    b.addFaceStrut(batch, ox, oy, oz, faceRotY, lx - r + 0.05, sillY + rectH * 0.5, mZ, lx + r - 0.05, sillY + rectH * 0.5, mZ, 0.028);
  }
}

function buildMainPalaceWings(b: BolsaBuilder, plinthBotY: number): void {
  const plinthH = 0.2 - plinthBotY;
  const wallH = CORNICE_Y;

  b.addBox(b.darkBoxes, 2.0, plinthBotY + plinthH * 0.5, 0, 46.8, plinthH, 60.8);

  b.addBox(b.bodyBoxes, 18.0, wallH * 0.5, 0, 14.0, wallH, 60.0);
  b.addBox(b.bodyBoxes, -13.0, wallH * 0.5, 0, 16.0, wallH, 60.0);
  b.addBox(b.bodyBoxes, 3.0, wallH * 0.5, 20.25, 16.0, wallH, 19.5);
  b.addBox(b.bodyBoxes, 3.0, wallH * 0.5, -20.25, 16.0, wallH, 19.5);

  b.addBox(b.trimBoxes, 2.0, 8.55, 0, 46.9, 0.65, 60.9);
  b.addBox(b.trimBoxes, 2.0, 14.55, 0, 46.6, 0.42, 60.6);
  b.addBox(b.trimBoxes, 2.0, 18.85, 0, 47.4, 0.85, 61.4);

  b.addBox(b.trimBoxes, 2.0, 19.38, 0, 46.8, 0.35, 60.8);
  b.addBox(b.trimBoxes, 2.0, 20.48, 0, 46.8, 0.25, 60.8);

  b.addBox(b.darkBoxes, 3.0, 1.8, 0, 16.4, 0.4, 21.4);
  for (const xSign of [-1, 1]) {
    const cx = xSign === -1 ? COURT_X0 : COURT_X1;
    for (const wz of [-6.8, -2.2, 2.2, 6.8]) {
      b.addBox(b.glassBoxes, cx, 6.2, wz, 0.16, 4.2, 2.0);
      b.addBox(b.glassBoxes, cx, 12.6, wz, 0.16, 3.8, 1.9);
    }
  }
}

function buildEastPrincipalFacade(b: BolsaBuilder, plinthBotY: number): void {
  const fx = X_EAST;
  const eastRot = Math.PI / 2;

  // 1. Central Elevated Landing & Double Lateral Staircases (x = +25.0 .. +29.2, z = -15.2 .. +15.2)
  const landingH = 2.6 - plinthBotY;
  b.addBox(b.bodyBoxes, 27.1, plinthBotY + landingH * 0.5, 0, 4.2, landingH, 12.4);
  b.addBox(b.trimBoxes, 27.1, 2.62, 0, 4.4, 0.24, 12.6);
  b.addBox(b.trimBoxes, 29.05, 3.65, 0, 0.45, 0.22, 12.2);
  for (let bz = -5.6; bz <= 5.6; bz += 0.65) {
    if (Math.abs(bz) % 3.1 < 0.35) continue;
    b.addBaluster(29.05, 2.74, bz, 0.82, 0.72);
  }

  const nSteps = 12;
  const run = 9.0 / nSteps;
  const rise = 2.6 / nSteps;
  const stairSlope = Math.atan2(2.6, 9.0);
  const railLen = Math.hypot(9.0, 2.6);

  for (const zSign of [-1, 1]) {
    for (let i = 0; i < nSteps; i++) {
      const top = 2.6 - (i + 1) * rise;
      const h = top - plinthBotY;
      const sz = zSign * (6.2 + (i + 0.5) * run);
      b.addBox(b.trimBoxes, 27.1, plinthBotY + h * 0.5, sz, 3.8, h, run + 0.05);
    }
    const wallZ = zSign * 10.7;
    const outerH = 2.6 - plinthBotY;
    b.addBox(b.darkBoxes, 29.05, plinthBotY + outerH * 0.5 - 1.1, wallZ, 0.45, outerH, 9.0);

    const railMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, railLen), b.pal.graniteTrim);
    railMesh.position.set(29.05, 1.3 + 0.92, wallZ);
    railMesh.rotation.x = zSign * stairSlope;
    railMesh.castShadow = true;
    b.root.add(railMesh);

    for (let i = 1; i < nSteps; i += 2) {
      const bz = zSign * (6.2 + i * run);
      const by = 2.6 - i * rise;
      b.addBaluster(29.05, by + 0.08, bz, 0.82, 0.72);
    }
    b.addBox(b.trimBoxes, 29.05, 0.65, zSign * 15.2, 0.65, 1.3, 0.65);
  }

  // 2. Projecting End Pavilions (Bays 1-2 & 14-15, z = ±22.8, ±27.0)
  for (const zSign of [-1, 1]) {
    const pz = zSign * 24.9;
    b.addBox(b.bodyBoxes, fx + 0.42, CORNICE_Y * 0.5, pz, 0.85, CORNICE_Y, 10.2);
    b.addBox(b.trimBoxes, fx + 0.82, 8.55, pz, 0.45, 0.68, 10.4);
    b.addBox(b.trimBoxes, fx + 0.82, 14.55, pz, 0.35, 0.42, 10.4);
    b.addBox(b.trimBoxes, fx + 0.85, 18.85, pz, 0.65, 0.85, 10.6);

    for (let ry = 0.8; ry <= 7.8; ry += 0.65) {
      b.addBox(b.darkBoxes, fx + 0.85, ry, pz - 4.4, 0.14, 0.26, 1.2);
      b.addBox(b.darkBoxes, fx + 0.85, ry, pz, 0.14, 0.26, 1.3);
      b.addBox(b.darkBoxes, fx + 0.85, ry, pz + 4.4, 0.14, 0.26, 1.2);
    }

    for (const bz of [zSign * 22.8, zSign * 27.0]) {
      const lx = -bz;
      addArchedPortalOrWindow(b, fx + 0.85, 0, 0, eastRot, lx, 2.3, 5.9, 0, 1.85);
      addNeoclassicalWindow(b, fx + 0.85, 0, 0, eastRot, lx, 11.4, 0, 1.85, 3.5, 3, 4, {
        triangularPediment: true,
        julietBalcony: true,
      });
      addNeoclassicalWindow(b, fx + 0.85, 0, 0, eastRot, lx, 16.4, 0, 1.6, 1.55, 3, 2);
    }
  }

  // 3. Left & Right 4-Bay Recessed Wings (Bays 3-6 & 10-13)
  const wingBays = [-17.95, -14.5, -11.05, -7.6, 7.6, 11.05, 14.5, 17.95];
  const wingPierZs = [-19.4, -16.22, -12.77, -9.32, -5.9, 5.9, 9.32, 12.77, 16.22, 19.4];

  for (const pz of wingPierZs) {
    for (let ry = 0.8; ry <= 7.8; ry += 0.65) {
      b.addBox(b.darkBoxes, fx + 0.04, ry, pz, 0.14, 0.26, 1.15);
    }
    b.addBox(b.trimBoxes, fx + 0.12, 19.8, pz, 0.45, 1.35, 1.1);
  }

  for (const bz of wingBays) {
    const lx = -bz;
    addNeoclassicalWindow(b, fx, 0, 0, eastRot, lx, 3.6, 0, 1.7, 2.75, 3, 3);
    addArchedPortalOrWindow(b, fx, 0, 0, eastRot, lx, 5.8, 6.6, 0, 1.65, { isSegmental: true });
    addNeoclassicalWindow(b, fx, 0, 0, eastRot, lx, 11.4, 0, 1.8, 3.5, 3, 4, {
      triangularPediment: true,
      julietBalcony: true,
    });
    addNeoclassicalWindow(b, fx, 0, 0, eastRot, lx, 16.4, 0, 1.55, 1.5, 3, 2);
  }

  for (const zRange of [[-19.0, -6.4], [6.4, 19.0]]) {
    for (let bz = zRange[0]; bz <= zRange[1]; bz += 0.65) {
      if (wingPierZs.some((pz) => Math.abs(bz - pz) < 0.58)) continue;
      b.addBaluster(fx + 0.12, 19.55, bz, 0.82, 0.72);
    }
  }

  // 4. Central 4-Column Giant Portico, 3 Arched Portals & Triangular Oculus Pediment (z = -5.7 .. +5.7)
  b.addBox(b.bodyBoxes, fx + 1.4, 4.3, 0, 2.8, 8.6, 11.4);
  for (let ry = 3.0; ry <= 7.6; ry += 0.65) {
    for (const pz of [-5.1, -1.55, 1.55, 5.1]) {
      b.addBox(b.darkBoxes, fx + 2.82, ry, pz, 0.14, 0.26, 0.9);
    }
  }
  for (const bz of [-3.1, 0.0, 3.1]) {
    addArchedPortalOrWindow(b, fx + 2.8, 0, 0, eastRot, -bz, 2.6, 5.5, 0, 2.2, { isGate: true });
    addNeoclassicalWindow(b, fx + 0.02, 0, 0, eastRot, -bz, 11.4, 0, 1.8, 3.4, 3, 4);
    addNeoclassicalWindow(b, fx + 0.02, 0, 0, eastRot, -bz, 16.1, 0, 1.5, 1.5, 3, 2);
  }
  b.addBox(b.trimBoxes, fx + 2.86, 8.05, 0, 0.22, 0.65, 8.4);

  b.addBox(b.trimBoxes, fx + 2.65, 8.65, 0, 0.9, 0.55, 11.6);
  b.addBox(b.trimBoxes, fx + 2.75, 9.75, 0, 0.35, 0.2, 10.6);
  for (let bz = -4.2; bz <= 4.2; bz += 0.6) {
    if (Math.abs(Math.abs(bz) - 1.6) < 0.45) continue;
    b.addBaluster(fx + 2.75, 8.92, bz, 0.78, 0.7);
  }
  for (const cz of [-4.7, -1.6, 1.6, 4.7]) {
    b.addBox(b.trimBoxes, fx + 2.35, 9.1, cz, 1.35, 0.55, 1.35);
    b.addColumn(fx + 2.35, 9.35, cz, 0.44, 8.2);
    b.addBox(b.trimBoxes, fx + 2.35, 17.75, cz, 1.4, 0.5, 1.4);
  }

  b.addBox(b.trimBoxes, fx + 1.55, 18.45, 0, 3.1, 1.05, 12.2);
  const pedGeom = createPedimentWithOculusGeometry(12.2, 3.6, 0.72, 3.0);
  b.addMesh(pedGeom, b.pal.graniteBody, fx + 1.5, 18.95, 0, eastRot);
  b.addMesh(new THREE.TorusGeometry(0.76, 0.16, 8, 18), b.pal.graniteTrim, fx + 3.02, 20.45, 0, eastRot);
  b.addMesh(new THREE.CircleGeometry(0.68, 16), b.pal.windowGlass, fx + 2.96, 20.45, 0, eastRot, 0, false);

  const pedSlope = Math.atan2(3.6, 6.1);
  const pedEdgeLen = Math.hypot(6.1, 3.6) + 0.35;
  for (const zSign of [-1, 1]) {
    const eaveBar = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.42, pedEdgeLen), b.pal.graniteTrim);
    eaveBar.position.set(fx + 1.6, 20.8, zSign * 3.05);
    eaveBar.rotation.x = zSign * pedSlope;
    eaveBar.castShadow = true;
    b.root.add(eaveBar);
  }
  b.addBox(b.trimBoxes, fx + 1.6, 19.05, 0, 3.3, 0.38, 12.6);
}

function buildSideAndRearFacades(b: BolsaBuilder): void {
  const flankXs = [-18.2, -14.1, -10.0, -5.9, -1.8, 2.3, 6.4, 10.5, 14.6, 18.7, 22.6];
  for (const zSign of [-1, 1]) {
    const fz = zSign * HALF_Z;
    const faceRot = zSign > 0 ? 0 : Math.PI;
    for (let i = 0; i < flankXs.length; i++) {
      const bx = flankXs[i];
      const lx = zSign > 0 ? bx : -bx;
      addNeoclassicalWindow(b, 0, 0, fz, faceRot, lx, 3.6, 0, 1.65, 2.7, 3, 3);
      addArchedPortalOrWindow(b, 0, 0, fz, faceRot, lx, 5.8, 6.6, 0, 1.6, { isSegmental: true });
      addNeoclassicalWindow(b, 0, 0, fz, faceRot, lx, 11.4, 0, 1.75, 3.4, 3, 4, {
        triangularPediment: true,
        julietBalcony: true,
      });
      addNeoclassicalWindow(b, 0, 0, fz, faceRot, lx, 16.4, 0, 1.5, 1.45, 3, 2);

      if (i < flankXs.length - 1) {
        const px = (bx + flankXs[i + 1]) * 0.5;
        for (let ry = 0.8; ry <= 7.8; ry += 0.65) {
          b.addBox(b.darkBoxes, px, ry, fz + zSign * 0.04, 1.2, 0.26, 0.14);
        }
        b.addBox(b.trimBoxes, px, 19.8, fz + zSign * 0.08, 1.1, 1.35, 0.4);
      }
    }
  }

  const wx = X_WEST;
  const westRot = -Math.PI / 2;
  const westZs = [-26.4, -22.0, -17.6, -13.2, -8.8, -4.4, 0.0, 4.4, 8.8, 13.2, 17.6, 22.0, 26.4];
  for (let i = 0; i < westZs.length; i++) {
    const bz = westZs[i];
    addNeoclassicalWindow(b, wx, 0, 0, westRot, bz, 3.6, 0, 1.65, 2.7, 3, 3);
    addArchedPortalOrWindow(b, wx, 0, 0, westRot, bz, 5.8, 6.6, 0, 1.6, { isSegmental: true });
    addNeoclassicalWindow(b, wx, 0, 0, westRot, bz, 11.4, 0, 1.75, 3.4, 3, 4, {
      triangularPediment: true,
      julietBalcony: true,
    });
    addNeoclassicalWindow(b, wx, 0, 0, westRot, bz, 16.4, 0, 1.5, 1.45, 3, 2);

    if (i < westZs.length - 1) {
      const pz = (bz + westZs[i + 1]) * 0.5;
      for (let ry = 0.8; ry <= 7.8; ry += 0.65) {
        b.addBox(b.darkBoxes, wx - 0.04, ry, pz, 0.14, 0.26, 1.2);
      }
    }
  }
}

function buildRoofsClockTowerAndDomes(b: BolsaBuilder): void {
  const outerEaves: Array<[number, number]> = [
    [-21.2, 30.2],
    [25.2, 30.2],
    [25.2, -30.2],
    [-21.2, -30.2],
  ];
  const ridgeRing: Array<[number, number]> = [
    [-13.0, 20.25],
    [18.0, 20.25],
    [18.0, -20.25],
    [-13.0, -20.25],
  ];
  const innerEaves: Array<[number, number]> = [
    [COURT_X0, COURT_HZ],
    [COURT_X1, COURT_HZ],
    [COURT_X1, -COURT_HZ],
    [COURT_X0, -COURT_HZ],
  ];
  b.addMesh(buildCourtyardTerracottaRoof(outerEaves, ridgeRing, innerEaves, 19.5, 22.8, 0.24), b.pal.roofClay);

  for (const [fx, fz] of [
    [25.4, -24.0],
    [25.4, -9.5],
    [25.4, 9.5],
    [25.4, 24.0],
  ]) {
    b.ironStruts.addCoords(fx, 19.5, fz, fx, 27.5, fz, 0.045);
  }

  // Central Clock Tower (Torre do Relógio, x = +17.5, z = 0, y = 20.5 .. 42.8)
  const tx = 17.5;
  b.addBox(b.bodyBoxes, tx, 22.5, 0, 6.8, 4.2, 6.8);
  b.addBox(b.bodyBoxes, tx, 28.0, 0, 6.2, 7.2, 6.2);
  b.addBox(b.trimBoxes, tx, 31.65, 0, 6.9, 0.72, 6.9);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.addBox(b.trimBoxes, tx + sx * 2.75, 28.0, sz * 2.75, 0.9, 7.2, 0.9);
    }
  }
  for (let side = 0; side < 4; side++) {
    const faceRot = side * (Math.PI / 2);
    addArchedPortalOrWindow(b, tx, 0, 0, faceRot, 0, 25.4, 29.1, 3.12, 1.7);
  }

  b.addBox(b.bodyBoxes, tx, 34.1, 0, 5.1, 4.2, 5.1);
  b.addBox(b.trimBoxes, tx, 36.35, 0, 5.65, 0.55, 5.65);
  for (let side = 0; side < 4; side++) {
    const faceRot = side * (Math.PI / 2);
    const c = Math.cos(faceRot);
    const s = Math.sin(faceRot);
    b.addMesh(new THREE.TorusGeometry(1.18, 0.16, 8, 22), b.pal.graniteTrim, tx + 2.58 * s, 34.2, 2.58 * c, faceRot);
    b.addMesh(new THREE.CircleGeometry(1.08, 22), b.pal.clockDial, tx + 2.6 * s, 34.2, 2.6 * c, faceRot, 0, false);
  }

  const towerDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.55, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    b.pal.domeZinc
  );
  towerDome.position.set(tx, 36.5, 0);
  towerDome.scale.set(1, 0.8, 1);
  towerDome.castShadow = true;
  const towerLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 0.9, 8), b.pal.domeZinc);
  towerLantern.position.set(tx, 38.8, 0);
  towerLantern.castShadow = true;
  b.root.add(towerDome, towerLantern);
  b.ironStruts.addCoords(tx, 39.2, 0, tx, 42.8, 0, 0.045);
  b.ironStruts.addCoords(tx, 41.6, -0.55, tx, 41.6, 0.55, 0.032);

  // Pátio das Nações Octagonal Iron-and-Glass Dome (x = +3.0, z = 0)
  const dx = 3.0;
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 10.6, 3.2, 8), b.pal.domeGlass);
  skirt.rotation.y = Math.PI / 8;
  skirt.position.set(dx, 21.1, 0);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.1, 2.8, 8), b.pal.domeGlass);
  drum.rotation.y = Math.PI / 8;
  drum.position.set(dx, 24.1, 0);
  const cupola = new THREE.Mesh(createOctagonalDomeProfile(7.0, 4.8), b.pal.domeGlass);
  cupola.rotation.y = Math.PI / 8;
  cupola.position.set(dx, 25.5, 0);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 1.6, 8), b.pal.domeZinc);
  crown.rotation.y = Math.PI / 8;
  crown.position.set(dx, 31.0, 0);
  crown.castShadow = true;
  b.root.add(skirt, drum, cupola, crown);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    b.ironStruts.addCoords(dx + ca * 7.05, 22.7, sa * 7.05, dx + ca * 7.05, 25.5, sa * 7.05, 0.08);
    b.ironStruts.addCoords(dx + ca * 7.05, 25.5, sa * 7.05, dx + ca * 1.7, 30.3, sa * 1.7, 0.075);
  }
  b.ironStruts.addCoords(dx, 31.8, 0, dx, 33.4, 0, 0.05);

  // Escadaria Nobre / Salão Árabe Clerestory Skylight Lantern (x = -11.5, z = -12.0)
  const sx = -11.5;
  const sz = -12.0;
  b.addBox(b.plasterBoxes, sx, 23.6, sz, 6.2, 3.8, 6.2);
  b.addBox(b.glassBoxes, sx, 23.8, sz, 6.32, 2.4, 4.4);
  b.addBox(b.glassBoxes, sx, 23.8, sz, 4.4, 2.4, 6.32);
  const lanRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4.6, 2.8, 8), b.pal.domeZinc);
  lanRoof.rotation.y = Math.PI / 8;
  lanRoof.position.set(sx, 26.8, sz);
  lanRoof.castShadow = true;
  b.root.add(lanRoof);
}

function buildMonumentInfanteHenrique(
  b: BolsaBuilder,
  terrain: TerrainSystem,
  g: THREE.Group
): void {
  const worldPos = lonLatToXZ(-8.61490, 41.14133);
  const dxW = worldPos.x - g.position.x;
  const dzW = worldPos.z - g.position.z;
  const cosR = Math.cos(g.rotation.y);
  const sinR = Math.sin(g.rotation.y);
  const mx = dxW * cosR - dzW * sinR;
  const mz = dxW * sinR + dzW * cosR;
  const my = terrain.sampleElevation(worldPos.x, worldPos.z) - g.position.y;

  const mon = new THREE.Group();
  mon.position.set(mx, my, mz);

  const apron = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.0, 2.2, 8), b.pal.graniteDark);
  apron.position.set(0, -1.0, 0);
  apron.receiveShadow = true;
  mon.add(apron);

  for (let st = 0; st < 3; st++) {
    const w = 7.4 - st * 0.9;
    const d = 8.4 - st * 0.9;
    const step = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, d), b.pal.graniteTrim);
    step.position.set(0, 0.18 + st * 0.36, 0);
    step.receiveShadow = true;
    mon.add(step);
  }

  const basePed = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.6, 5.4), b.pal.graniteBody);
  basePed.position.set(0, 2.3, 0);
  basePed.castShadow = true;
  const midPed = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.3, 4.6, 4), b.pal.graniteTrim);
  midPed.rotation.y = Math.PI / 4;
  midPed.position.set(0, 5.8, 0);
  midPed.castShadow = true;
  const topCornice = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 2.8), b.pal.graniteTrim);
  topCornice.position.set(0, 8.4, 0);
  topCornice.castShadow = true;
  mon.add(basePed, midPed, topCornice);

  for (const sx of [-1.45, 1.45]) {
    const relief = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 1.6), b.pal.bronze);
    relief.position.set(sx, 5.8, 0);
    mon.add(relief);
  }
  const victoryGroup = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.6, 1.8), b.pal.bronze);
  victoryGroup.position.set(0, 3.2, 2.9);
  victoryGroup.castShadow = true;
  const tritonGroup = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 2.1), b.pal.bronze);
  tritonGroup.position.set(0, 2.6, -3.1);
  tritonGroup.castShadow = true;
  mon.add(victoryGroup, tritonGroup);

  const princeLegs = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.6, 0.72), b.pal.bronze);
  princeLegs.position.set(0, 9.65, 0);
  princeLegs.castShadow = true;
  const princeTorso = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.45, 0.68), b.pal.bronze);
  princeTorso.position.set(0, 11.1, 0);
  princeTorso.castShadow = true;
  const princeHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), b.pal.bronze);
  princeHead.position.set(0, 12.1, 0);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), b.pal.bronze);
  globe.position.set(0, 9.45, 0.65);
  mon.add(princeLegs, princeTorso, princeHead, globe);

  b.root.add(mon);
}

// ---------- PUBLIC API / EXPORTS

export function buildPalacioDaBolsa(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61568, 41.14138, terrain, -0.22);
  g.name = 'palacio-da-bolsa';

  const minLocalCornerY = Math.min(
    localTerrainDeltaY(g, terrain, X_WEST, -HALF_Z),
    localTerrainDeltaY(g, terrain, X_EAST, -HALF_Z),
    localTerrainDeltaY(g, terrain, X_EAST, HALF_Z),
    localTerrainDeltaY(g, terrain, X_WEST, HALF_Z),
    localTerrainDeltaY(g, terrain, X_EAST + 4.2, 0)
  );
  const plinthBotY = Math.min(-3.2, minLocalCornerY - 1.6);

  const pal = createPalette(m);
  const b = new BolsaBuilder(g, pal);

  buildMainPalaceWings(b, plinthBotY);
  buildEastPrincipalFacade(b, plinthBotY);
  buildSideAndRearFacades(b);
  buildRoofsClockTowerAndDomes(b);
  buildMonumentInfanteHenrique(b, terrain, g);

  b.finalize();
  return g;
}
