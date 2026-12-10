/**
 * @file torreDosClerigos.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Igreja e Torre dos Clérigos Baroque architectural complex.
 *
 * @description
 * Builds the complete Nicolau Nasoni ensemble anchored to terrain: the 9-step West semicircular
 * staircase and iron-railed terrace, the 6-tiered 76.3 m granite Torre dos Clérigos with open-through
 * belfry chambers, teal-yoked bronze bells, clock dials, corbeled varanda balustrade with urns,
 * and ribbed Baroque cupola; the connecting Casa da Irmandade wing; the chamfered oval/octagonal
 * Igreja dos Clérigos nave with attic balustrade and lofted clay-tile roof; and the monumental East
 * Baroque granite facade crowned by the Archiepiscopal Cross above the double-branched escadaria.
 *
 * @since 09/12/2026
 * @updated 10/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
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

interface ClerigosPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bellBronze: THREE.Material;
  bellYoke: THREE.MeshStandardMaterial;
  clockDial: THREE.Material;
}

class ComplexBuilder {
  public readonly root: THREE.Group;
  public readonly pal: ClerigosPalette;
  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly struts = new StrutBatch();
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly urnMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: ClerigosPalette) {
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

  public addBaluster(x: number, yBottom: number, z: number, height = 1.0, radiusScale = 1.0): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.balusterMatrices.push(this.dummy.matrix.clone());
  }

  public addUrn(x: number, yBottom: number, z: number, height = 1.6, radiusScale = 0.55): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.urnMatrices.push(this.dummy.matrix.clone());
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
      [this.glassBoxes, this.pal.windowGlass, false],
      [this.recessBoxes, this.pal.recessDark, false],
    ];
    for (const [items, mat, shadows] of batches) {
      if (items.length > 0) {
        this.root.add(instancedBoxes(mat, items, shadows));
      }
    }

    if (this.balusterMatrices.length > 0) {
      const balGeom = createBalusterGeometry();
      const balInst = new THREE.InstancedMesh(balGeom, this.pal.graniteTrim, this.balusterMatrices.length);
      this.balusterMatrices.forEach((m4, idx) => balInst.setMatrixAt(idx, m4));
      balInst.instanceMatrix.needsUpdate = true;
      balInst.castShadow = true;
      balInst.receiveShadow = true;
      this.root.add(balInst);
    }

    if (this.urnMatrices.length > 0) {
      const urnGeom = createUrnFinialGeometry();
      const urnInst = new THREE.InstancedMesh(urnGeom, this.pal.graniteTrim, this.urnMatrices.length);
      this.urnMatrices.forEach((m4, idx) => urnInst.setMatrixAt(idx, m4));
      urnInst.instanceMatrix.needsUpdate = true;
      urnInst.castShadow = true;
      urnInst.receiveShadow = true;
      this.root.add(urnInst);
    }

    this.root.add(this.struts.build(this.pal.ironWork, 6));
  }
}

// ---------- HELPER FUNCTIONS

function createPalette(m: CityMaterials): ClerigosPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#cfc6b8');
  graniteBody.roughness = 0.84;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#e3dcd0');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#9b9286');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f1ece3');
  plasterWall.roughness = 0.84;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#b45439');
  roofClay.roughness = 0.8;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#26323d');
  windowGlass.roughness = 0.28;
  windowGlass.metalness = 0.35;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#211e1c',
    roughness: 0.92,
    metalness: 0.05,
  });

  const bellYoke = new THREE.MeshStandardMaterial({
    color: '#2c6b78',
    roughness: 0.55,
    metalness: 0.35,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    roofClay,
    windowGlass,
    recessDark,
    ironWork: m.wroughtIron,
    bellBronze: m.bronze,
    bellYoke,
    clockDial: m.clockDial,
  };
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

function createUrnFinialGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.48, 0.0),
    new THREE.Vector2(0.5, 0.1),
    new THREE.Vector2(0.28, 0.2),
    new THREE.Vector2(0.58, 0.42),
    new THREE.Vector2(0.52, 0.58),
    new THREE.Vector2(0.22, 0.72),
    new THREE.Vector2(0.32, 0.8),
    new THREE.Vector2(0.16, 0.92),
    new THREE.Vector2(0.02, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function createBellGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 1.0),
    new THREE.Vector2(0.34, 0.94),
    new THREE.Vector2(0.46, 0.78),
    new THREE.Vector2(0.54, 0.44),
    new THREE.Vector2(0.66, 0.18),
    new THREE.Vector2(0.84, 0.03),
    new THREE.Vector2(0.88, 0.0),
    new THREE.Vector2(0.76, 0.0),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createCupolaGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(radius, 0.0),
    new THREE.Vector2(radius * 0.97, height * 0.22),
    new THREE.Vector2(radius * 0.84, height * 0.52),
    new THREE.Vector2(radius * 0.56, height * 0.8),
    new THREE.Vector2(radius * 0.28, height * 0.94),
    new THREE.Vector2(radius * 0.14, height),
  ];
  return new THREE.LatheGeometry(pts, 16);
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

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geom.translate(0, 0, -depth * 0.5);
  rescaleUVs(geom, 0.18);
  return geom;
}

function createVoluteGeometry(w: number, h: number, depth: number, mirrorX = false): THREE.BufferGeometry {
  const s = mirrorX ? -1 : 1;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(s * w, 0);
  shape.lineTo(s * w, h * 0.22);
  shape.bezierCurveTo(s * w * 0.65, h * 0.34, s * w * 0.45, h * 0.72, s * w * 0.14, h * 0.94);
  shape.lineTo(0, h);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
  geom.translate(0, 0, -depth * 0.5);
  rescaleUVs(geom, 0.16);
  return geom;
}

function createExtrudedFootprint(
  ptsXZ: Array<[number, number]>,
  height: number,
  uvScale = 0.1
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(ptsXZ[0][0], -ptsXZ[0][1]);
  for (let i = 1; i < ptsXZ.length; i++) {
    shape.lineTo(ptsXZ[i][0], -ptsXZ[i][1]);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geom.rotateX(-Math.PI / 2);
  rescaleUVs(geom, uvScale);
  return geom;
}

function buildHippedRoofGeometry(
  eaveRing: Array<[number, number]>,
  ridgeRing: Array<[number, number]>,
  eaveY: number,
  ridgeY: number,
  tileScale = 0.22
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const n = eaveRing.length;

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number]
  ): void => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const e0 = eaveRing[i];
    const e1 = eaveRing[j];
    const r0 = ridgeRing[i];
    const r1 = ridgeRing[j];

    const edgeLen = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
    const slope0 = Math.hypot(r0[0] - e0[0], ridgeY - eaveY, r0[1] - e0[1]);
    const slope1 = Math.hypot(r1[0] - e1[0], ridgeY - eaveY, r1[1] - e1[1]);

    const A: [number, number, number] = [e0[0], eaveY, e0[1]];
    const B: [number, number, number] = [e1[0], eaveY, e1[1]];
    const C: [number, number, number] = [r1[0], ridgeY, r1[1]];
    const D: [number, number, number] = [r0[0], ridgeY, r0[1]];

    pushTri(A, B, C, [0, 0], [edgeLen * tileScale, 0], [edgeLen * tileScale * 0.8, slope1 * tileScale]);
    pushTri(A, C, D, [0, 0], [edgeLen * tileScale * 0.8, slope1 * tileScale], [edgeLen * tileScale * 0.2, slope0 * tileScale]);
  }

  for (let i = 1; i < n - 1; i++) {
    const r0 = ridgeRing[0];
    const r1 = ridgeRing[i];
    const r2 = ridgeRing[i + 1];
    pushTri(
      [r0[0], ridgeY, r0[1]],
      [r1[0], ridgeY, r1[1]],
      [r2[0], ridgeY, r2[1]],
      [r0[0] * tileScale, r0[1] * tileScale],
      [r1[0] * tileScale, r1[1] * tileScale],
      [r2[0] * tileScale, r2[1] * tileScale]
    );
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function addStatueSilhouette(
  b: ComplexBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  lz: number,
  scale = 1.0
): void {
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, 0.25 * scale, lz, 0.65 * scale, 0.5 * scale, 0.55 * scale);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, 1.05 * scale, lz, 0.55 * scale, 1.15 * scale, 0.42 * scale);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, 1.82 * scale, lz, 0.62 * scale, 0.44 * scale, 0.42 * scale);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, 2.25 * scale, lz, 0.34 * scale, 0.38 * scale, 0.34 * scale);
}

function addFramedWindow(
  b: ComplexBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  ly: number,
  lz: number,
  w: number,
  h: number,
  opts: { arched?: boolean; pediment?: boolean; balcony?: boolean } = {}
): void {
  const frameT = 0.24;
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.04, w, h, 0.18);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + frameT * 0.5), ly, lz + 0.1, frameT, h + 0.25, 0.24);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + frameT * 0.5), ly, lz + 0.1, frameT, h + 0.25, 0.24);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly - (h * 0.5 + 0.16), lz + 0.15, w + frameT * 2.4, 0.32, 0.36);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly + (h * 0.5 + 0.16), lz + 0.14, w + frameT * 2.4, 0.3, 0.32);

  // Subtle white glazing muntin crossbars
  b.addFaceBox(b.plasterBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.14, 0.08, h - 0.1, 0.06);
  b.addFaceBox(b.plasterBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.14, w - 0.1, 0.08, 0.06);

  if (opts.arched) {
    const r = w * 0.5;
    const archCenterY = oy + ly + h * 0.5;
    const c = Math.cos(faceRotY);
    const s = Math.sin(faceRotY);
    const wx = ox + lx * c + (lz + 0.12) * s;
    const wz = oz - lx * s + (lz + 0.12) * c;
    const archGeom = createArchRingGeometry(r, r + 0.28, 0.26);
    b.addMesh(archGeom, b.pal.graniteTrim, wx, archCenterY, wz, faceRotY);

    const gx = ox + lx * c + (lz + 0.03) * s;
    const gz = oz - lx * s + (lz + 0.03) * c;
    const glassArch = new THREE.CylinderGeometry(r, r, 0.16, 14, 1, false, 0, Math.PI);
    glassArch.rotateZ(Math.PI / 2);
    glassArch.rotateY(Math.PI / 2);
    b.addMesh(glassArch, b.pal.windowGlass, gx, archCenterY, gz, faceRotY, 0, false);
  }

  if (opts.pediment) {
    const pedY = ly + h * 0.5 + (opts.arched ? w * 0.5 + 0.35 : 0.45);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - w * 0.28, pedY, lz + 0.2, w * 0.48, 0.28, 0.38, 0, 0.36);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + w * 0.28, pedY, lz + 0.2, w * 0.48, 0.28, 0.38, 0, -0.36);
  }

  if (opts.balcony) {
    const sillY = oy + ly - h * 0.5 - 0.16;
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly - h * 0.5 - 0.16, lz + 0.42, w + 0.9, 0.28, 0.85);
    const c = Math.cos(faceRotY);
    const s = Math.sin(faceRotY);
    const rx0 = lx - (w * 0.5 + 0.32);
    const rx1 = lx + (w * 0.5 + 0.32);
    const rzOut = lz + 0.78;
    const pL = V(ox + rx0 * c + rzOut * s, sillY + 0.95, oz - rx0 * s + rzOut * c);
    const pR = V(ox + rx1 * c + rzOut * s, sillY + 0.95, oz - rx1 * s + rzOut * c);
    const pLb = V(pL.x, sillY + 0.1, pL.z);
    const pRb = V(pR.x, sillY + 0.1, pR.z);
    b.struts.add(pL, pR, 0.045);
    b.struts.add(pLb, pL, 0.04);
    b.struts.add(pRb, pR, 0.04);
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const bx = pLb.x + (pRb.x - pLb.x) * t;
      const bz = pLb.z + (pRb.z - pLb.z) * t;
      b.struts.addCoords(bx, sillY + 0.1, bz, bx, sillY + 0.95, bz, 0.025);
    }
  }
}

function addTowerCornice(b: ComplexBuilder, yBottom: number, size: number, height = 1.0): void {
  b.addBox(b.trimBoxes, 0, yBottom + height * 0.22, 0, size + 0.45, height * 0.44, size + 0.45);
  b.addBox(b.trimBoxes, 0, yBottom + height * 0.72, 0, size + 1.05, height * 0.56, size + 1.05);
}

function addTowerPilasters(
  b: ComplexBuilder,
  yBottom: number,
  height: number,
  shaftW: number,
  pilW = 1.05
): void {
  const cy = yBottom + height * 0.5;
  const edge = shaftW * 0.5 - pilW * 0.5 + 0.16;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.addBox(b.trimBoxes, sx * edge, cy, sz * edge, pilW, height, pilW);
      b.addBox(b.darkBoxes, sx * (edge - sx * 0.14), cy, sz * (edge - sz * 0.14), pilW * 0.55, height, pilW * 0.55);
    }
  }
}

function addBelfryChamberFace(
  b: ComplexBuilder,
  faceRotY: number,
  shaftW: number,
  yFloor: number,
  yTop: number,
  archW: number,
  impostY: number,
  sillH: number,
  balusterCount: number,
  withMedallion: boolean,
  withGable: boolean
): void {
  const halfW = shaftW * 0.5;
  const pierW = (shaftW - archW) * 0.5;
  const wallT = Math.max(0.75, pierW * 0.68);
  const faceZ = halfW - wallT * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (lx: number, ly: number, lz: number): THREE.Vector3 =>
    V(lx * c + lz * s, ly, -lx * s + lz * c);

  // Corner piers flanking the open arch
  const pierH = impostY - yFloor;
  for (const sx of [-1, 1]) {
    const px = sx * (halfW - pierW * 0.5);
    b.addFaceBox(b.bodyBoxes, 0, yFloor, 0, faceRotY, px, pierH * 0.5, faceZ, pierW, pierH, wallT);
  }

  // Sill curb + turned stone balusters
  if (sillH > 0.2) {
    b.addFaceBox(b.trimBoxes, 0, yFloor, 0, faceRotY, 0, 0.22, faceZ, archW + 0.2, 0.44, wallT * 0.82);
    const balBottom = yFloor + 0.44;
    const balH = Math.max(0.7, sillH - 0.64);
    for (let i = 0; i < balusterCount; i++) {
      const u = -archW * 0.36 + (i / Math.max(1, balusterCount - 1)) * (archW * 0.72);
      const wp = toWorld(u, balBottom, faceZ + 0.06);
      b.addBaluster(wp.x, wp.y, wp.z, balH, 0.85);
    }
    b.addFaceBox(b.trimBoxes, 0, yFloor, 0, faceRotY, 0, sillH - 0.12, faceZ + 0.06, archW + 0.16, 0.24, 0.48);
  }

  // Extruded stone arch spandrel & projecting molded archivolt
  const spandrelGeom = createArchSpandrelGeometry(shaftW, yTop - yFloor, archW, pierH, wallT);
  const spPos = toWorld(0, yFloor, faceZ);
  b.addMesh(spandrelGeom, b.pal.graniteBody, spPos.x, spPos.y, spPos.z, faceRotY);

  const ringPos = toWorld(0, impostY, halfW + 0.06);
  const ringGeom = createArchRingGeometry(archW * 0.5, archW * 0.5 + 0.36, 0.28);
  b.addMesh(ringGeom, b.pal.graniteTrim, ringPos.x, ringPos.y, ringPos.z, faceRotY);
  b.addFaceBox(b.trimBoxes, 0, impostY, 0, faceRotY, 0, archW * 0.5 + 0.22, halfW + 0.16, 0.44, 0.62, 0.32);

  if (withMedallion) {
    const medY = impostY + archW * 0.5 + 1.45;
    const medPos = toWorld(0, medY, halfW + 0.18);
    const ring = new THREE.TorusGeometry(0.75, 0.14, 8, 18);
    b.addMesh(ring, b.pal.graniteTrim, medPos.x, medPos.y, medPos.z, faceRotY);
    const shield = new THREE.CylinderGeometry(0.66, 0.66, 0.16, 16);
    shield.rotateX(Math.PI / 2);
    b.addMesh(shield, b.pal.graniteDark, medPos.x, medPos.y, medPos.z - 0.05, faceRotY);
    b.addFaceBox(b.trimBoxes, 0, medY, 0, faceRotY, -0.95, 0.85, halfW + 0.18, 1.35, 0.28, 0.34, 0, 0.42);
    b.addFaceBox(b.trimBoxes, 0, medY, 0, faceRotY, 0.95, 0.85, halfW + 0.18, 1.35, 0.28, 0.34, 0, -0.42);
  }

  if (withGable) {
    const gY = impostY + archW * 0.5 + 0.85;
    b.addFaceBox(b.trimBoxes, 0, gY, 0, faceRotY, -0.82, 0.2, halfW + 0.18, 1.85, 0.28, 0.36, 0, 0.42);
    b.addFaceBox(b.trimBoxes, 0, gY, 0, faceRotY, 0.82, 0.2, halfW + 0.18, 1.85, 0.28, 0.36, 0, -0.42);
    b.addFaceBox(b.trimBoxes, 0, gY, 0, faceRotY, 0, 0.62, halfW + 0.2, 0.38, 0.45, 0.34);
  }
}

function buildTower(b: ComplexBuilder, bellGeom: THREE.LatheGeometry): void {
  // 1. West semicircular 9-step staircase & raised terrace (facing -X)
  const terraceH = 2.2;
  b.addBox(b.darkBoxes, -5.4, -0.15, 0, 3.8, 4.7, 10.6);
  const terraceSemi = new THREE.CylinderGeometry(5.3, 5.5, 4.7, 24, 1, false, Math.PI, Math.PI);
  b.addMesh(terraceSemi, b.pal.graniteBody, -5.2, -0.15, 0);
  const terraceCap = new THREE.CylinderGeometry(5.45, 5.45, 0.26, 24, 1, false, Math.PI, Math.PI);
  b.addMesh(terraceCap, b.pal.graniteTrim, -5.2, terraceH - 0.1, 0);

  const nSteps = 9;
  const stepRise = terraceH / nSteps;
  for (let s = 0; s < nSteps; s++) {
    const r = 5.65 + (nSteps - 1 - s) * 0.44;
    const h = (s + 1) * stepRise;
    const stepGeom = new THREE.CylinderGeometry(r, r + 0.08, h, 26, 1, false, Math.PI, Math.PI);
    b.addMesh(stepGeom, b.pal.graniteTrim, -5.2, h * 0.5, 0);
  }

  // Wrought-iron railings & carved corner gateposts along West terrace flanks
  for (const sz of [-1, 1]) {
    b.addBox(b.trimBoxes, -7.2, terraceH + 0.65, sz * 5.2, 0.55, 1.3, 0.55);
    b.addUrn(-7.2, terraceH + 1.3, sz * 5.2, 0.85, 0.28);
    b.struts.addCoords(-5.1, terraceH + 1.05, sz * 5.2, -7.2, terraceH + 1.05, sz * 5.2, 0.045);
    b.struts.addCoords(-5.1, terraceH + 0.22, sz * 5.2, -7.2, terraceH + 0.22, sz * 5.2, 0.035);
    for (let x = -5.5; x >= -6.9; x -= 0.35) {
      b.struts.addCoords(x, terraceH + 0.22, sz * 5.2, x, terraceH + 1.05, sz * 5.2, 0.022);
    }
  }

  // 2. Tier 1: Heavy granite base & West portal + St. Paul niche (y = 2.2 .. 21.2)
  b.addBox(b.darkBoxes, 0, 1.9, 0, 10.8, 8.8, 10.8);
  b.addBox(b.trimBoxes, 0, 6.3, 0, 11.1, 0.55, 11.1);
  b.addBox(b.bodyBoxes, 0, 13.4, 0, 10.2, 14.4, 10.2);
  addTowerPilasters(b, 2.2, 18.6, 10.2, 1.2);
  addTowerCornice(b, 20.6, 10.4, 1.05);

  // West face portal, Baroque cartouche, and St. Paul niche (rotY = -Math.PI / 2 so +z_local -> -X)
  const westRot = -Math.PI / 2;
  b.addFaceBox(b.recessBoxes, 0, 2.2, 0, westRot, 0, 2.4, 5.12, 2.3, 4.6, 0.38);
  b.addFaceBox(b.trimBoxes, 0, 2.2, 0, westRot, -1.35, 2.4, 5.22, 0.45, 4.9, 0.42);
  b.addFaceBox(b.trimBoxes, 0, 2.2, 0, westRot, 1.35, 2.4, 5.22, 0.45, 4.9, 0.42);
  b.addFaceBox(b.trimBoxes, 0, 2.2, 0, westRot, 0, 5.0, 5.32, 3.5, 0.55, 0.52);
  b.addFaceBox(b.trimBoxes, 0, 2.2, 0, westRot, -1.05, 5.55, 5.36, 1.5, 0.3, 0.42, 0, 0.36);
  b.addFaceBox(b.trimBoxes, 0, 2.2, 0, westRot, 1.05, 5.55, 5.36, 1.5, 0.3, 0.42, 0, -0.36);

  // Oval Brotherhood cartouche medallion above portal
  const cartRing = new THREE.TorusGeometry(0.95, 0.16, 8, 18);
  cartRing.scale(0.85, 1.2, 1.0);
  b.addMesh(cartRing, b.pal.graniteTrim, -5.36, 10.1, 0, westRot);
  b.addFaceBox(b.darkBoxes, 0, 10.1, 0, westRot, 0, 0, 5.26, 1.4, 2.0, 0.22);

  // Arched niche with St. Paul statue (y = 13.0 .. 17.6)
  b.addFaceBox(b.recessBoxes, 0, 13.0, 0, westRot, 0, 2.1, 5.05, 1.85, 3.9, 0.45);
  b.addFaceBox(b.trimBoxes, 0, 13.0, 0, westRot, -1.12, 2.0, 5.22, 0.42, 4.2, 0.4);
  b.addFaceBox(b.trimBoxes, 0, 13.0, 0, westRot, 1.12, 2.0, 5.22, 0.42, 4.2, 0.4);
  const nicheArch = createArchRingGeometry(0.92, 1.28, 0.42);
  b.addMesh(nicheArch, b.pal.graniteTrim, -5.24, 16.5, 0, westRot);
  addStatueSilhouette(b, 0, 13.1, 0, westRot, 0, 5.02, 1.05);

  // North & South Tier 1 windows
  for (const sideRot of [0, Math.PI]) {
    addFramedWindow(b, 0, 0, 0, sideRot, 0, 8.2, 5.12, 1.65, 3.2);
    addFramedWindow(b, 0, 0, 0, sideRot, 0, 15.8, 5.12, 1.4, 2.2, { arched: true });
  }

  // 3. Tier 2: Mezzanine story with arched juliet-balcony windows (y = 21.6 .. 30.8)
  b.addBox(b.bodyBoxes, 0, 26.2, 0, 9.3, 9.2, 9.3);
  addTowerPilasters(b, 21.6, 9.2, 9.3, 0.95);
  addTowerCornice(b, 30.2, 9.4, 1.05);
  for (const faceRot of [0, Math.PI, -Math.PI * 0.5]) {
    addFramedWindow(b, 0, 0, 0, faceRot, 0, 25.4, 4.66, 1.7, 3.2, {
      arched: true,
      pediment: true,
      balcony: true,
    });
  }

  // 4. Tier 3: Open-through Main Lower Belfry (y = 31.2 .. 46.2)
  const t3Floor = 31.2;
  const t3Top = 45.4;
  b.addBox(b.bodyBoxes, 0, t3Floor + 0.45, 0, 8.6, 0.9, 8.6);
  b.addBox(b.bodyBoxes, 0, t3Top - 0.55, 0, 8.6, 1.1, 8.6);
  b.addBox(b.darkBoxes, 0, 38.2, 0, 2.1, 13.0, 2.1); // Inner stair core
  addTowerPilasters(b, t3Floor, t3Top - t3Floor, 8.6, 0.9);
  addTowerCornice(b, t3Top, 8.7, 1.15);

  for (let side = 0; side < 4; side++) {
    addBelfryChamberFace(
      b,
      side * (Math.PI / 2),
      8.6,
      t3Floor + 0.6,
      t3Top - 0.6,
      3.7,
      38.8,
      1.6,
      5,
      true,
      false
    );
  }

  // Hanging bronze bells inside Lower Belfry
  for (const [bx, bz] of [[-2.0, 0], [2.0, 0], [0, -2.0], [0, 2.0]]) {
    const bell = new THREE.Mesh(bellGeom, b.pal.bellBronze);
    bell.scale.set(0.82, 1.25, 0.82);
    bell.position.set(bx, 37.3, bz);
    bell.castShadow = true;
    b.root.add(bell);
    const lowerYoke = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.95), b.pal.bellYoke);
    lowerYoke.position.set(bx, 38.75, bz);
    lowerYoke.castShadow = true;
    b.root.add(lowerYoke);
  }
  b.struts.addCoords(-2.8, 39.0, 0, 2.8, 39.0, 0, 0.14);
  b.struts.addCoords(0, 39.0, -2.8, 0, 39.0, 2.8, 0.14);

  // 5. Tier 4: Clock Story (y = 46.5 .. 54.6)
  b.addBox(b.bodyBoxes, 0, 50.55, 0, 7.9, 8.1, 7.9);
  addTowerPilasters(b, 46.5, 8.1, 7.9, 0.85);
  for (let side = 0; side < 4; side++) {
    const angle = side * (Math.PI / 2);
    const rx = Math.sin(angle);
    const rz = Math.cos(angle);

    // Molded circular clock bezel + upright CircleGeometry clock dial
    const bezel = new THREE.TorusGeometry(1.68, 0.2, 10, 24);
    b.addMesh(bezel, b.pal.graniteTrim, rx * 4.02, 50.7, rz * 4.02, angle);
    const dial = new THREE.CircleGeometry(1.56, 24);
    b.addMesh(dial, b.pal.clockDial, rx * 4.05, 50.7, rz * 4.05, angle, 0, false);

    // Flanking carved granite scrolls & crown hood
    b.addFaceBox(b.trimBoxes, 0, 50.7, 0, angle, -2.0, 0, 4.04, 0.55, 2.2, 0.28);
    b.addFaceBox(b.trimBoxes, 0, 50.7, 0, angle, 2.0, 0, 4.04, 0.55, 2.2, 0.28);
    b.addFaceBox(b.trimBoxes, 0, 50.7, 0, angle, 0, 2.15, 4.08, 3.6, 0.42, 0.38);
  }

  // 6. Corbeled Observation Balcony (Varanda, y = 54.4 .. 56.3)
  b.addBox(b.trimBoxes, 0, 54.65, 0, 10.3, 0.55, 10.3);
  for (let side = 0; side < 4; side++) {
    const angle = side * (Math.PI / 2);
    const c = Math.cos(angle);
    const s = Math.sin(angle);

    for (const u of [-3.6, -1.8, 0, 1.8, 3.6]) {
      b.addFaceBox(b.trimBoxes, 0, 54.1, 0, angle, u, 0, 4.5, 0.55, 0.72, 1.15);
    }
    // Balcony pedestals + flame-urn finials at corners & flanking mid-bays
    for (const u of [-4.9, -2.55, 2.55]) {
      const px = u * c + 4.9 * s;
      const pz = -u * s + 4.9 * c;
      b.addBox(b.trimBoxes, px, 55.62, pz, 0.76, 1.45, 0.76);
      b.addUrn(px, 56.35, pz, 1.5, 0.48);
    }
    // Turned granite balusters along each side of the observation balcony
    const balSpan = 4.4;
    const nBal = 12;
    for (let i = 0; i < nBal; i++) {
      const u = -balSpan + (i / (nBal - 1)) * (balSpan * 2);
      if (Math.abs(Math.abs(u) - 2.55) < 0.45) continue;
      b.addBaluster(u * c + 4.9 * s, 54.92, -u * s + 4.9 * c, 1.05, 0.92);
    }
    b.addFaceBox(b.trimBoxes, 0, 56.08, 0, angle, 0, 0, 4.9, 9.6, 0.28, 0.52);
  }

  // 7. Tier 5: Open-through Upper Carillon Belfry (y = 54.9 .. 65.4)
  const t5Floor = 54.9;
  const t5Top = 64.9;
  b.addBox(b.bodyBoxes, 0, t5Floor + 0.35, 0, 5.7, 0.7, 5.7);
  b.addBox(b.bodyBoxes, 0, t5Top - 0.5, 0, 5.7, 1.0, 5.7);
  b.addBox(b.darkBoxes, 0, 59.8, 0, 1.45, 8.8, 1.45); // Inner core
  addTowerPilasters(b, t5Floor, t5Top - t5Floor, 5.7, 0.75);
  addTowerCornice(b, t5Top, 5.85, 0.95);

  for (let side = 0; side < 4; side++) {
    addBelfryChamberFace(
      b,
      side * (Math.PI / 2),
      5.7,
      t5Floor + 0.45,
      t5Top - 0.5,
      2.65,
      60.6,
      1.75,
      3,
      false,
      true
    );
  }

  // Carillon bell with teal-blue yoke inside Upper Belfry
  const upperBell = new THREE.Mesh(bellGeom, b.pal.bellBronze);
  upperBell.scale.set(0.68, 1.05, 0.68);
  upperBell.position.set(0, 59.35, 1.65);
  upperBell.castShadow = true;
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 0.45), b.pal.bellYoke);
  yoke.position.set(0, 60.45, 1.65);
  yoke.castShadow = true;
  b.root.add(upperBell, yoke);

  // 8. Tier 6: Baroque Scrolled Drum, 4 Corner Pinnacles, Ribbed Cupola, Orb & Iron Cross (y = 65.8 .. 76.4)
  b.addBox(b.bodyBoxes, 0, 67.2, 0, 4.1, 2.8, 4.1);
  b.addBox(b.trimBoxes, 0, 68.7, 0, 4.5, 0.45, 4.5);

  // 4 Tall Baroque corner urn/obelisk pinnacles + sweeping scroll buttresses
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.addBox(b.trimBoxes, sx * 2.55, 66.35, sz * 2.55, 0.85, 1.1, 0.85);
      b.addUrn(sx * 2.55, 66.9, sz * 2.55, 3.6, 0.75);
    }
  }
  for (let side = 0; side < 4; side++) {
    const angle = side * (Math.PI / 2);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const volL = createVoluteGeometry(1.15, 2.6, 0.55, true);
    const volR = createVoluteGeometry(1.15, 2.6, 0.55, false);
    b.addMesh(volL, b.pal.graniteTrim, -1.1 * c + 2.05 * s, 65.85, 1.1 * s + 2.05 * c, angle);
    b.addMesh(volR, b.pal.graniteTrim, 1.1 * c + 2.05 * s, 65.85, -1.1 * s + 2.05 * c, angle);
    b.addFaceBox(b.recessBoxes, 0, 67.0, 0, angle, 0, 0, 2.06, 1.35, 1.75, 0.22);
    b.addFaceBox(b.trimBoxes, 0, 68.1, 0, angle, 0, 0, 2.14, 1.95, 0.45, 0.34);
  }

  // Ribbed Ogee Cupola & Finial Orb + Wrought-Iron Cross
  const cupolaGeom = createCupolaGeometry(2.2, 3.5);
  b.addMesh(cupolaGeom, b.pal.graniteBody, 0, 68.85, 0);
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    b.addBox(b.trimBoxes, Math.cos(a) * 1.35, 70.4, Math.sin(a) * 1.35, 0.24, 2.9, 0.24, -a, 0.36);
  }
  const lanternCap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 1.45, 8), b.pal.graniteTrim);
  lanternCap.position.set(0, 72.75, 0);
  lanternCap.castShadow = true;
  b.root.add(lanternCap);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), b.pal.bellBronze);
  orb.position.set(0, 73.75, 0);
  orb.castShadow = true;
  b.root.add(orb);

  // Wrought-iron cross at summit (74.0 .. 76.4 m)
  b.struts.addCoords(0, 74.0, 0, 0, 76.4, 0, 0.085);
  b.struts.addCoords(0, 75.55, -0.78, 0, 75.55, 0.78, 0.075);
  b.struts.addCoords(0, 74.4, -0.35, 0, 75.55, -0.35, 0.035);
  b.struts.addCoords(0, 74.4, 0.35, 0, 75.55, 0.35, 0.035);
}

function buildCasaDaIrmandade(b: ComplexBuilder): void {
  // Connects Tower (x = 5.0) to Church Nave (x = 23.2), width 13.4 m
  b.addBox(b.darkBoxes, 14.1, 0.15, 0, 18.4, 5.3, 13.7);
  b.addBox(b.trimBoxes, 14.1, 2.9, 0, 18.6, 0.4, 14.0);
  b.addBox(b.plasterBoxes, 14.1, 8.95, 0, 18.2, 12.1, 13.3);
  b.addBox(b.trimBoxes, 14.1, 15.15, 0, 18.8, 0.65, 14.1);

  for (const px of [6.0, 10.2, 14.2, 18.2, 22.3]) {
    for (const sz of [-1, 1]) {
      b.addBox(b.trimBoxes, px, 9.0, sz * 6.72, 0.88, 12.2, 0.34);
    }
  }

  // Two tiers of windows on North (-Z) and South (+Z) walls + Baroque south balcony window
  const windowXs = [8.1, 12.2, 16.2, 20.2];
  for (const sz of [-1, 1]) {
    const faceRot = sz > 0 ? 0 : Math.PI;
    for (const wx of windowXs) {
      const lx = sz > 0 ? wx : -wx;
      addFramedWindow(b, 0, 0, 0, faceRot, lx, 6.2, 6.66, 1.45, 2.5);
      const isSouthBalcony = sz > 0 && Math.abs(wx - 16.2) < 0.1;
      addFramedWindow(
        b,
        0,
        0,
        0,
        faceRot,
        lx,
        11.2,
        6.66,
        isSouthBalcony ? 1.85 : 1.45,
        isSouthBalcony ? 3.1 : 2.35,
        {
          arched: isSouthBalcony,
          pediment: isSouthBalcony,
          balcony: isSouthBalcony,
        }
      );
    }
  }

  // Lower terracotta hipped roof (15.4 .. 18.9 m)
  const eaveRing: Array<[number, number]> = [
    [4.9, 7.05],
    [23.3, 7.05],
    [23.3, -7.05],
    [4.9, -7.05],
  ];
  const ridgeRing: Array<[number, number]> = [
    [9.4, 0.14],
    [19.1, 0.14],
    [19.1, -0.14],
    [9.4, -0.14],
  ];
  b.addMesh(buildHippedRoofGeometry(eaveRing, ridgeRing, 15.4, 18.9, 0.24), b.pal.roofClay);
  b.addBox(b.trimBoxes, 14.25, 19.0, 0, 9.8, 0.28, 0.36);
}

function buildChurchNave(b: ComplexBuilder): void {
  // Elongated chamfered octagonal/oval Baroque hull (x = 23.0 .. 50.3, z max = ±10.3)
  const navePts: Array<[number, number]> = [
    [23.0, -8.35],
    [27.5, -10.3],
    [45.8, -10.3],
    [50.3, -8.45],
    [50.3, 8.45],
    [45.8, 10.3],
    [27.5, 10.3],
    [23.0, 8.35],
  ];

  // Continuous granite basement plinth (y = -2.5 .. +3.4) + main plaster nave (y = 3.4 .. 21.0)
  b.addMesh(createExtrudedFootprint(navePts, 5.9, 0.12), b.pal.graniteDark, 0, -2.5, 0);
  b.addMesh(createExtrudedFootprint(navePts, 17.6, 0.1), b.pal.plasterWall, 0, 3.4, 0);

  // Molded podium cap & main nave cornice rings
  const eaveCapPts = navePts.map(([x, z]): [number, number] => [x, z * 1.03]);
  b.addMesh(createExtrudedFootprint(eaveCapPts, 0.45, 0.12), b.pal.graniteTrim, 0, 3.25, 0);
  b.addMesh(createExtrudedFootprint(eaveCapPts, 0.85, 0.12), b.pal.graniteTrim, 0, 20.8, 0);

  // Tall granite pilasters along straight flanks
  for (const px of [27.5, 33.6, 39.7, 45.8]) {
    for (const sz of [-1, 1]) {
      b.addBox(b.trimBoxes, px, 12.1, sz * 10.35, 1.05, 17.5, 0.42);
    }
  }

  // Side windows & oculi on straight North/South flanks
  for (const sz of [-1, 1]) {
    const faceRot = sz > 0 ? 0 : Math.PI;
    for (const wx of [30.55, 36.65, 42.75]) {
      const lx = sz > 0 ? wx : -wx;
      addFramedWindow(b, 0, 0, 0, faceRot, lx, 7.0, 10.3, 1.75, 3.1);
      addFramedWindow(b, 0, 0, 0, faceRot, lx, 16.4, 10.3, 2.0, 3.8, { arched: true });
      const oculus = new THREE.TorusGeometry(0.68, 0.14, 8, 16);
      b.addMesh(oculus, b.pal.graniteTrim, wx, 11.4, sz * 10.34, faceRot);
      const oGlass = new THREE.CircleGeometry(0.58, 14);
      b.addMesh(oGlass, b.pal.windowGlass, wx, 11.4, sz * 10.32, faceRot, 0, false);
    }
    // Central Baroque attic crest pediment above middle bay
    b.addBox(b.trimBoxes, 36.65, 22.3, sz * 10.38, 4.4, 1.5, 0.55);
    b.addUrn(36.65, 23.05, sz * 10.38, 1.65, 0.5);
  }

  // Chamfered East & West angled side bays with tall arched clerestory windows
  const chamfers: Array<[number, number, number, number]> = [
    [45.8, 10.3, 50.3, 8.45],
    [50.3, -8.45, 45.8, -10.3],
    [23.0, 8.35, 27.5, 10.3],
    [27.5, -10.3, 23.0, -8.35],
  ];
  for (const [x0, z0, x1, z1] of chamfers) {
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const rotY = Math.atan2(-(z1 - z0), x1 - x0);
    addFramedWindow(b, mx, 0, mz, rotY, 0, 16.5, 0.02, 2.2, 4.2, { arched: true });
    addFramedWindow(b, mx, 0, mz, rotY, 0, 7.2, 0.02, 1.5, 2.7);
  }

  // Attic perimeter balustrade & corner flame-urn finials (y = 21.65 .. 23.1)
  for (const [vx, vz] of [
    [27.5, 10.35],
    [33.6, 10.35],
    [39.7, 10.35],
    [45.8, 10.35],
    [27.5, -10.35],
    [33.6, -10.35],
    [39.7, -10.35],
    [45.8, -10.35],
  ]) {
    b.addBox(b.trimBoxes, vx, 22.15, vz, 0.8, 1.15, 0.6);
    b.addUrn(vx, 22.75, vz, 1.55, 0.46);
  }
  for (const sz of [-1, 1]) {
    b.addBox(b.trimBoxes, 36.65, 22.65, sz * 10.35, 18.2, 0.24, 0.45);
    for (let bx = 28.5; bx <= 44.8; bx += 0.95) {
      if (Math.abs(bx - 33.6) < 0.6 || Math.abs(bx - 39.7) < 0.6 || Math.abs(bx - 36.65) < 2.4) continue;
      b.addBaluster(bx, 21.65, sz * 10.35, 0.9, 0.8);
    }
  }

  // Lofted octagonal/oval terracotta nave roof (y = 21.6 .. 26.6) + central ridge lantern
  const churchEaves: Array<[number, number]> = [
    [22.8, 8.6],
    [27.4, 10.65],
    [45.9, 10.65],
    [50.4, 8.75],
    [50.4, -8.75],
    [45.9, -10.65],
    [27.4, -10.65],
    [22.8, -8.6],
  ];
  const churchRidge: Array<[number, number]> = [
    [28.5, 2.2],
    [31.0, 3.8],
    [42.5, 3.8],
    [45.0, 2.2],
    [45.0, -2.2],
    [42.5, -3.8],
    [31.0, -3.8],
    [28.5, -2.2],
  ];
  b.addMesh(buildHippedRoofGeometry(churchEaves, churchRidge, 21.6, 26.6, 0.22), b.pal.roofClay);

  // Raised central elliptical roof lantern cap
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 1.4, 12), b.pal.graniteTrim);
  lantern.scale.set(2.2, 1.0, 0.9);
  lantern.position.set(36.7, 27.1, 0);
  lantern.castShadow = true;
  b.root.add(lantern);

  const lanternRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.6, 12), b.pal.roofClay);
  lanternRoof.scale.set(2.2, 1.0, 0.9);
  lanternRoof.position.set(36.7, 28.5, 0);
  lanternRoof.castShadow = true;
  b.root.add(lanternRoof);
}

function buildEastFacadeAndStairs(b: ComplexBuilder): void {
  // East Baroque Granite Facade (facing +X at x = 50.2 .. 52.3, width 17.2 m)
  const eastRot = Math.PI / 2;
  const fx = 51.25;

  // Main facade granite wall mass (y = 3.4 .. 25.0)
  b.addBox(b.bodyBoxes, fx, 14.2, 0, 2.1, 21.6, 17.2);
  // 4 giant pilasters dividing East facade into central + two flanking bays
  for (const pz of [-8.0, -3.45, 3.45, 8.0]) {
    b.addBox(b.trimBoxes, fx + 0.95, 14.2, pz, 0.72, 21.2, 1.28);
    b.addBox(b.trimBoxes, fx + 1.15, 4.1, pz, 0.92, 1.4, 1.48);
    b.addBox(b.trimBoxes, fx + 1.15, 13.7, pz, 0.85, 0.85, 1.45);
    b.addBox(b.trimBoxes, fx + 1.15, 24.3, pz, 0.88, 0.95, 1.48);
  }

  // Horizontal mid & upper Baroque entablature cornices
  b.addBox(b.trimBoxes, fx + 0.65, 14.4, 0, 2.6, 1.05, 18.0);
  b.addBox(b.trimBoxes, fx + 0.75, 24.95, 0, 2.8, 1.2, 18.4);

  // Lower Tier: Central deep arched portal loggia + flanking doors & oval medallions
  b.addFaceBox(b.recessBoxes, fx, 3.4, 0, eastRot, 0, 3.6, 0.95, 4.1, 7.2, 0.45);
  b.addFaceBox(b.darkBoxes, fx, 3.4, 0, eastRot, 0, 1.9, 1.12, 2.45, 3.8, 0.22);
  b.addFaceBox(b.trimBoxes, fx, 3.4, 0, eastRot, 0, 4.0, 1.16, 2.9, 0.42, 0.34);
  for (let u = -1.6; u <= 1.6; u += 0.4) {
    b.struts.addCoords(fx + 1.06, 7.5, u, fx + 1.06, 10.6, u, 0.032);
  }
  const portalArch = createArchRingGeometry(2.05, 2.55, 0.48);
  b.addMesh(portalArch, b.pal.graniteTrim, fx + 1.08, 8.95, 0, eastRot);

  // Flanking side doors + sculpted oval medallions
  for (const sz of [-1, 1]) {
    const lz = sz * 5.72;
    b.addFaceBox(b.darkBoxes, fx, 3.4, 0, eastRot, -lz, 2.1, 1.05, 1.9, 4.2, 0.25);
    b.addFaceBox(b.trimBoxes, fx, 3.4, 0, eastRot, -lz, 4.35, 1.18, 2.45, 0.45, 0.38);
    const sideMed = new THREE.TorusGeometry(0.75, 0.14, 8, 16);
    sideMed.scale(0.85, 1.15, 1.0);
    b.addMesh(sideMed, b.pal.graniteTrim, fx + 1.16, 9.6, lz, eastRot);
    b.addFaceBox(b.darkBoxes, fx, 9.6, 0, eastRot, -lz, 0, 1.08, 1.0, 1.4, 0.2);
  }

  // Upper Tier: Central arched clerestory window + flanking statue niches
  addFramedWindow(b, fx, 0, 0, eastRot, 0, 18.8, 1.02, 2.9, 4.4, { arched: true, pediment: true });
  for (const sz of [-1, 1]) {
    const lz = sz * 5.72;
    b.addFaceBox(b.recessBoxes, fx, 16.4, 0, eastRot, -lz, 2.0, 0.96, 1.55, 3.6, 0.38);
    b.addFaceBox(b.trimBoxes, fx, 16.4, 0, eastRot, -lz - 0.95, 2.0, 1.12, 0.36, 3.9, 0.36);
    b.addFaceBox(b.trimBoxes, fx, 16.4, 0, eastRot, -lz + 0.95, 2.0, 1.12, 0.36, 3.9, 0.36);
    const nArch = createArchRingGeometry(0.78, 1.1, 0.38);
    b.addMesh(nArch, b.pal.graniteTrim, fx + 1.12, 19.8, lz, eastRot);
    addStatueSilhouette(b, fx, 16.5, 0, eastRot, -lz, 0.96, 0.95);
  }

  // Sculpted Baroque Gable Crown (y = 25.5 .. 33.8)
  b.addBox(b.bodyBoxes, fx + 0.15, 27.6, 0, 1.7, 4.2, 6.8);
  b.addFaceBox(b.trimBoxes, fx, 27.6, 0, eastRot, -3.55, 0, 1.0, 0.85, 4.4, 0.5);
  b.addFaceBox(b.trimBoxes, fx, 27.6, 0, eastRot, 3.55, 0, 1.0, 0.85, 4.4, 0.5);
  const gableCap = createArchRingGeometry(2.6, 3.45, 0.65);
  b.addMesh(gableCap, b.pal.graniteTrim, fx + 0.85, 29.3, 0, eastRot);
  const crestMed = new THREE.TorusGeometry(0.95, 0.18, 8, 18);
  b.addMesh(crestMed, b.pal.graniteTrim, fx + 1.05, 27.9, 0, eastRot);

  // Sweeping Baroque volutes flanking the central gable
  for (const sz of [-1, 1]) {
    const vol = createVoluteGeometry(3.2, 4.0, 0.95, sz > 0);
    b.addMesh(vol, b.pal.graniteTrim, fx + 0.45, 25.5, sz * 3.4, eastRot);
  }

  // 5 Iconic Crown Finials: Central Archiepiscopal Cross of Lorraine + 2 tall pinnacles + 2 corner urns
  const crossX = fx + 0.55;
  b.addBox(b.trimBoxes, crossX, 31.8, 0, 0.55, 4.6, 0.55);
  b.addBox(b.trimBoxes, crossX, 32.1, 0, 0.48, 0.45, 2.25);
  b.addBox(b.trimBoxes, crossX, 33.2, 0, 0.45, 0.38, 1.45);
  for (const pz of [-3.55, 3.55]) {
    b.addUrn(fx + 0.55, 29.7, pz, 3.7, 0.72);
  }
  for (const pz of [-8.0, 8.0]) {
    b.addUrn(fx + 0.55, 25.55, pz, 3.2, 0.68);
  }

  // Monumental Double-Branched East Staircase (Escadaria, x = 52.3 .. 60.2, y = 0.0 .. 3.4)
  const terraceTop = 3.4;
  b.addBox(b.darkBoxes, 54.3, 0.45, 0, 4.1, 5.9, 17.2);
  b.addBox(b.trimBoxes, 54.3, terraceTop - 0.14, 0, 4.2, 0.28, 17.4);

  // Central protruding lower retaining podium facing Rua dos Clérigos
  b.addBox(b.darkBoxes, 57.6, -0.35, 0, 2.8, 4.3, 6.8);
  b.addBox(b.trimBoxes, 57.6, 1.9, 0, 3.0, 0.32, 7.1);
  b.addBox(b.bodyBoxes, 59.05, 0.95, 0, 0.2, 1.2, 4.6);

  // Upper landing front balustrade overlooking Rua dos Clérigos
  b.addBox(b.trimBoxes, 56.1, terraceTop + 1.0, 0, 0.42, 0.24, 6.8);
  for (const bz of [-3.3, 0, 3.3]) {
    b.addBox(b.trimBoxes, 56.1, terraceTop + 0.6, bz, 0.65, 1.2, 0.65);
    b.addUrn(56.1, terraceTop + 1.2, bz, 1.35, 0.42);
  }
  for (let bz = -2.6; bz <= 2.6; bz += 0.72) {
    if (Math.abs(bz) < 0.45) continue;
    b.addBaluster(56.1, terraceTop, bz, 0.95, 0.85);
  }

  // Twin symmetrical side stair flights rising inward from x = 60.1 (y = 0) to x = 56.2 (y = 3.4)
  const stairSteps = 12;
  const sRun = 3.9 / stairSteps;
  const sRise = terraceTop / stairSteps;
  for (const sz of [-1, 1]) {
    const flightZ = sz * 5.9;
    for (let i = 0; i < stairSteps; i++) {
      const sx = 60.1 - (i + 0.5) * sRun;
      const top = (i + 1) * sRise;
      b.addBox(b.trimBoxes, sx, top * 0.5 - 0.3, flightZ, sRun + 0.08, top + 0.6, 4.8);
    }

    const railZ = sz * 8.42;
    b.addBox(b.darkBoxes, 58.15, -0.2, railZ, 4.2, 4.4, 0.55);
    b.addBox(b.trimBoxes, 60.1, 0.85, railZ, 0.76, 1.7, 0.76);
    b.addUrn(60.1, 1.7, railZ, 1.35, 0.42);
    b.addBox(b.trimBoxes, 56.1, terraceTop + 0.6, railZ, 0.76, 1.2, 0.76);
    b.addUrn(56.1, terraceTop + 1.2, railZ, 1.35, 0.42);

    const slope = Math.atan2(terraceTop, 3.9);
    const railLen = Math.hypot(3.9, terraceTop);
    b.addBox(b.trimBoxes, 58.1, terraceTop * 0.5 + 1.02, railZ, railLen, 0.24, 0.46, 0, -slope);
    for (let i = 1; i < stairSteps; i += 2) {
      const bx = 60.1 - i * sRun;
      const by = i * sRise;
      b.addBaluster(bx, by, railZ, 0.95, 0.82);
    }
  }
}

// ---------- PUBLIC API / EXPORTS

export function buildClerigos(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61460, 41.14575, terrain, 0.14);
  g.name = 'torre-dos-clerigos';

  const pal = createPalette(m);
  const b = new ComplexBuilder(g, pal);
  const bellGeom = createBellGeometry();

  buildTower(b, bellGeom);
  buildCasaDaIrmandade(b);
  buildChurchNave(b);
  buildEastFacadeAndStairs(b);

  b.finalize();
  return g;
}
