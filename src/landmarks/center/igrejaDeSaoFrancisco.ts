/**
 * @file igrejaDeSaoFrancisco.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Igreja de São Francisco Mendicant Gothic basilica, West courtyard, & Ordem Terceira wing.
 *
 * @description
 * Builds the 1383–1425 Gothic monument anchored to terrain (rotY = -0.22 alongside Palácio da
 * Bolsa): terrain-anchored granite plinth and curved oculus-balustraded West staircase; stepped
 * 3-aisled 5-bay Gothic nave with clerestory lancets, corbel eaves, and external stepped
 * buttresses; projecting Gothic South Portal porch with concentric archivolts and pentagram
 * gable; West main granite gable housing the 12-spoke trefoil Gothic Rose Window above the
 * 2-tier Solomonic Baroque portal with statue of Saint Francis; high salient crossing transept
 * with monumental traceried gable windows and eastern pentagram rose; tripartite polygonal
 * Gothic apse (Capela-Mor + flanking chapels) braced by tall buttresses; and the adjoining
 * white-plastered 3-arch Ordem Terceira gallery with Nasoni Baroque bell tower.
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

interface ChurchPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  woodDoor: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bronze: THREE.Material;
}

class ChurchBuilder {
  public readonly root: THREE.Group;
  public readonly pal: ChurchPalette;
  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly woodBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly roofTileBoxes: BoxItem[] = [];

  public readonly ironStruts = new StrutBatch();
  public readonly stoneStruts = new StrutBatch();
  public readonly mullionStruts = new StrutBatch();
  public readonly urnMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: ChurchPalette) {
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

  public addUrn(x: number, yBottom: number, z: number, height = 1.4, radiusScale = 0.45): void {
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
      [this.woodBoxes, this.pal.woodDoor, true],
      [this.roofTileBoxes, this.pal.roofClay, true],
      [this.glassBoxes, this.pal.windowGlass, false],
      [this.recessBoxes, this.pal.recessDark, false],
    ];
    for (const [items, mat, shadows] of batches) {
      if (items.length > 0) {
        this.root.add(instancedBoxes(mat, items, shadows));
      }
    }

    if (this.urnMatrices.length > 0) {
      const urnInst = new THREE.InstancedMesh(
        createUrnFinialGeometry(),
        this.pal.graniteTrim,
        this.urnMatrices.length
      );
      this.urnMatrices.forEach((m4, idx) => urnInst.setMatrixAt(idx, m4));
      urnInst.instanceMatrix.needsUpdate = true;
      urnInst.castShadow = true;
      urnInst.receiveShadow = true;
      this.root.add(urnInst);
    }

    this.root.add(this.ironStruts.build(this.pal.ironWork, 6));
    this.root.add(this.stoneStruts.build(this.pal.graniteTrim, 6));
    const mullions = this.mullionStruts.build(this.pal.plasterWall, 4);
    mullions.castShadow = false;
    this.root.add(mullions);
  }
}

// ---------- HELPER FUNCTIONS

function createPalette(m: CityMaterials): ChurchPalette {
  const graniteBody = m.darkGranite.clone();
  graniteBody.color.set('#968f84');
  graniteBody.roughness = 0.88;

  const graniteTrim = m.clerigosGranite.clone();
  graniteTrim.color.set('#bab1a2');
  graniteTrim.roughness = 0.84;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#736c62');
  graniteDark.roughness = 0.9;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#ede8de');
  plasterWall.roughness = 0.84;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#b85538');
  roofClay.roughness = 0.82;

  const woodDoor = new THREE.MeshStandardMaterial({
    color: '#342318',
    roughness: 0.78,
    metalness: 0.08,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#222e39');
  windowGlass.roughness = 0.28;
  windowGlass.metalness = 0.34;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#191716',
    roughness: 0.94,
    metalness: 0.04,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    roofClay,
    woodDoor,
    windowGlass,
    recessDark,
    ironWork: m.wroughtIron,
    bronze: m.bronze,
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

function createUrnFinialGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.48, 0.1),
    new THREE.Vector2(0.26, 0.2),
    new THREE.Vector2(0.54, 0.4),
    new THREE.Vector2(0.48, 0.56),
    new THREE.Vector2(0.22, 0.7),
    new THREE.Vector2(0.28, 0.78),
    new THREE.Vector2(0.14, 0.91),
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

function createSalomonicColumnGeometry(
  baseR: number,
  height: number,
  turns = 4.0,
  radialSegs = 12,
  heightSegs = 28
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const t = iy / heightSegs;
    const y = t * height;
    const taper = 1.0 - 0.16 * t;
    const amp = Math.sin(t * Math.PI) * 0.09;
    const cx = Math.cos(t * turns * Math.PI * 2) * amp;
    const cz = Math.sin(t * turns * Math.PI * 2) * amp;

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const th = u * Math.PI * 2;
      const r = baseR * taper;
      positions.push(cx + Math.cos(th) * r, y, cz + Math.sin(th) * r);
      uvs.push(u * 2, t * 4);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function createVoluteGeometry(w: number, h: number, depth: number, mirrorX = false): THREE.BufferGeometry {
  const s = mirrorX ? -1 : 1;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(s * w, 0);
  shape.lineTo(s * w, h * 0.24);
  shape.bezierCurveTo(s * w * 0.65, h * 0.36, s * w * 0.42, h * 0.72, s * w * 0.14, h * 0.94);
  shape.lineTo(0, h);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
  geom.translate(0, 0, -depth * 0.5);
  rescaleUVs(geom, 0.16);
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

function createGableWallGeometry(
  width: number,
  eaveH: number,
  apexH: number,
  depth: number,
  hole?: { y: number; r: number }
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, eaveH);
  shape.lineTo(0, apexH);
  shape.lineTo(-hw, eaveH);
  shape.closePath();

  if (hole) {
    const circle = new THREE.Path();
    circle.absarc(0, hole.y, hole.r, 0, Math.PI * 2, true);
    shape.holes.push(circle);
  }

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 });
  geom.translate(0, 0, -depth * 0.5);
  rescaleUVs(geom, 0.12);
  return geom;
}

function createPolygonalFootprint(
  ptsXZ: Array<[number, number]>,
  height: number,
  uvScale = 0.12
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

function buildSlopedRoofQuads(
  quads: Array<{
    a: [number, number, number];
    b: [number, number, number];
    c: [number, number, number];
    d: [number, number, number];
  }>,
  tileScale = 0.24
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  for (const q of quads) {
    const uLen = Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]) * tileScale;
    const vLen0 = Math.hypot(q.d[0] - q.a[0], q.d[1] - q.a[1], q.d[2] - q.a[2]) * tileScale;
    const vLen1 = Math.hypot(q.c[0] - q.b[0], q.c[1] - q.b[1], q.c[2] - q.b[2]) * tileScale;

    positions.push(
      q.a[0], q.a[1], q.a[2],
      q.b[0], q.b[1], q.b[2],
      q.c[0], q.c[1], q.c[2]
    );
    uvs.push(0, 0, uLen, 0, uLen, vLen1);

    if (Math.hypot(q.c[0] - q.d[0], q.c[2] - q.d[2]) > 0.05) {
      positions.push(
        q.a[0], q.a[1], q.a[2],
        q.c[0], q.c[1], q.c[2],
        q.d[0], q.d[1], q.d[2]
      );
      uvs.push(0, 0, uLen, vLen1, 0, vLen0);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function addGothicLancetWindow(
  b: ChurchBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  sillY: number,
  impostY: number,
  lz: number,
  w: number,
  mullionCount = 0
): void {
  const r = w * 0.5;
  const rectH = impostY - sillY;
  const rectMidY = sillY + rectH * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (px: number, py: number, pz: number): THREE.Vector3 =>
    V(ox + px * c + pz * s, oy + py, oz - px * s + pz * c);

  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, rectMidY, lz + 0.02, w, rectH, 0.14);

  const archGlass = new THREE.CylinderGeometry(r, r, 0.14, 12, 1, false, 0, Math.PI);
  archGlass.rotateZ(Math.PI / 2);
  archGlass.rotateY(Math.PI / 2);
  const agPos = toWorld(lx, impostY, lz + 0.02);
  b.addMesh(archGlass, b.pal.windowGlass, agPos.x, agPos.y, agPos.z, faceRotY, 0, false);

  const ringPos = toWorld(lx, impostY, lz + 0.08);
  b.addMesh(createArchRingGeometry(r, r + 0.24, 0.2), b.pal.graniteTrim, ringPos.x, ringPos.y, ringPos.z, faceRotY);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (r + 0.12), rectMidY, lz + 0.08, 0.24, rectH, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (r + 0.12), rectMidY, lz + 0.08, 0.24, rectH, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, sillY - 0.12, lz + 0.1, w + 0.52, 0.24, 0.26);

  for (let m = 1; m <= mullionCount; m++) {
    const ux = lx - r + (m / (mullionCount + 1)) * w;
    b.addFaceStrut(b.stoneStruts, ox, oy, oz, faceRotY, ux, sillY, lz + 0.08, ux, impostY + r * 0.72, lz + 0.08, 0.045);
  }
}

function addSteppedButtress(
  b: ChurchBuilder,
  x: number,
  z: number,
  plinthBotY: number,
  topY: number,
  wX: number,
  dZ: number,
  dirX = 0,
  dirZ = 0
): void {
  const tier1H = topY * 0.52 - plinthBotY;
  b.addBox(b.trimBoxes, x + dirX * 0.25, plinthBotY + tier1H * 0.5, z + dirZ * 0.25, wX + Math.abs(dirX) * 0.45, tier1H, dZ + Math.abs(dirZ) * 0.45);
  const tier2H = topY - topY * 0.52;
  b.addBox(b.trimBoxes, x, topY * 0.52 + tier2H * 0.5, z, wX, tier2H, dZ);
  b.addBox(b.trimBoxes, x, topY + 0.2, z, wX * 0.85, 0.45, dZ * 0.85);
}

function buildNaveAndAisles(b: ChurchBuilder, plinthBotY: number): void {
  const plinthH = 0.0 - plinthBotY;
  b.addBox(b.darkBoxes, -6.5, plinthBotY + plinthH * 0.5, 0, 31.8, plinthH, 21.8);

  b.addBox(b.bodyBoxes, -6.5, 9.6, 0, 31.0, 19.2, 9.6);
  for (const zSign of [-1, 1]) {
    b.addBox(b.bodyBoxes, -6.5, 5.3, zSign * 7.65, 31.0, 10.6, 5.7);
  }

  b.addMesh(
    buildSlopedRoofQuads([
      { a: [-22.1, 19.2, 5.0], b: [9.1, 19.2, 5.0], c: [9.1, 22.8, 0.0], d: [-22.1, 22.8, 0.0] },
      { a: [9.1, 19.2, -5.0], b: [-22.1, 19.2, -5.0], c: [-22.1, 22.8, 0.0], d: [9.1, 22.8, 0.0] },
      { a: [-22.1, 10.6, 10.8], b: [9.1, 10.6, 10.8], c: [9.1, 13.0, 4.8], d: [-22.1, 13.0, 4.8] },
      { a: [9.1, 10.6, -10.8], b: [-22.1, 10.6, -10.8], c: [-22.1, 13.0, -4.8], d: [9.1, 13.0, -4.8] },
    ]),
    b.pal.roofClay
  );
  b.addBox(b.roofTileBoxes, -6.5, 22.9, 0, 31.2, 0.25, 0.42);

  for (let cx = -21.2; cx <= 8.2; cx += 0.95) {
    for (const zSign of [-1, 1]) {
      b.addBox(b.trimBoxes, cx, 18.85, zSign * 4.92, 0.24, 0.35, 0.32);
      b.addBox(b.trimBoxes, cx, 10.35, zSign * 10.62, 0.22, 0.32, 0.28);
    }
  }

  const pierXs = [-16.2, -10.2, -4.2, 1.8, 7.8];
  const bayXs = [-19.2, -13.2, -7.2, -1.2, 4.8];

  for (const px of pierXs) {
    addSteppedButtress(b, px, 10.9, plinthBotY, 10.5, 1.05, 1.15, 0, 1);
    addSteppedButtress(b, px, -10.9, plinthBotY, 10.5, 1.05, 1.15, 0, -1);
  }

  for (let i = 0; i < bayXs.length; i++) {
    const bx = bayXs[i];
    addGothicLancetWindow(b, 0, 0, 4.8, 0, bx, 14.4, 17.1, 0, 1.15);
    addGothicLancetWindow(b, 0, 0, -4.8, Math.PI, -bx, 14.4, 17.1, 0, 1.15);

    if (i === 2) {
      const pz = 11.05;
      b.addBox(b.trimBoxes, bx, 4.1, pz, 4.4, 8.2, 1.2);
      b.addMesh(createGableWallGeometry(4.4, 0.4, 2.7, 1.15), b.pal.graniteTrim, bx, 8.2, pz, 0);
      b.addBox(b.recessBoxes, bx, 2.4, pz + 0.54, 2.1, 4.8, 0.2);
      b.addBox(b.woodBoxes, bx, 2.1, pz + 0.56, 1.95, 4.2, 0.16);
      for (const rArch of [1.15, 1.48, 1.82]) {
        b.addMesh(createArchRingGeometry(rArch - 0.18, rArch, 0.3), b.pal.graniteTrim, bx, 4.6, pz + 0.6, 0);
      }
      b.addMesh(new THREE.TorusGeometry(0.55, 0.08, 6, 16), b.pal.graniteTrim, bx, 9.25, pz + 0.62, 0);
      for (let k = 0; k < 5; k++) {
        const a0 = (k / 5) * Math.PI * 2 + Math.PI / 2;
        const a1 = (((k + 2) % 5) / 5) * Math.PI * 2 + Math.PI / 2;
        b.stoneStruts.addCoords(
          bx + Math.cos(a0) * 0.48, 9.25 + Math.sin(a0) * 0.48, pz + 0.62,
          bx + Math.cos(a1) * 0.48, 9.25 + Math.sin(a1) * 0.48, pz + 0.62,
          0.025
        );
      }
    } else {
      addGothicLancetWindow(b, 0, 0, 10.5, 0, bx, 4.4, 7.8, 0, 1.25);
    }
    addGothicLancetWindow(b, 0, 0, -10.5, Math.PI, -bx, 4.6, 7.8, 0, 1.2);
  }
}

function buildWestFacadeAndRoseWindow(b: ChurchBuilder, plinthBotY: number): void {
  const wx = -22.0;
  const westRot = -Math.PI / 2;

  b.addMesh(
    createGableWallGeometry(10.2, 19.2, 23.0, 1.2, { y: 14.4, r: 2.62 }),
    b.pal.graniteBody,
    wx,
    0,
    0,
    westRot
  );

  b.addBox(b.trimBoxes, wx, 23.85, 0, 0.32, 1.6, 0.32);
  b.addBox(b.trimBoxes, wx, 24.05, 0, 0.28, 0.32, 1.05);

  for (const zSign of [-1, 1]) {
    addSteppedButtress(b, wx - 0.65, zSign * 5.05, plinthBotY, 18.8, 1.25, 1.25, -1, 0);
    addSteppedButtress(b, wx - 0.55, zSign * 10.5, plinthBotY, 10.6, 1.1, 1.1, -1, 0);
    b.addMesh(
      createGableWallGeometry(5.6, 10.6, 13.0, 0.95),
      b.pal.graniteBody,
      wx,
      0,
      zSign * 7.75,
      westRot
    );
    addGothicLancetWindow(b, wx - 0.48, 0, 0, westRot, zSign * 7.6, 4.8, 7.6, 0, 0.95);
  }

  const roseY = 14.4;
  b.addMesh(new THREE.CircleGeometry(2.65, 24), b.pal.windowGlass, wx - 0.08, roseY, 0, westRot, 0, false);
  b.addMesh(new THREE.TorusGeometry(2.66, 0.22, 10, 24), b.pal.graniteTrim, wx - 0.42, roseY, 0, westRot);
  b.addMesh(new THREE.TorusGeometry(2.24, 0.12, 8, 24), b.pal.graniteTrim, wx - 0.35, roseY, 0, westRot);
  b.addMesh(new THREE.TorusGeometry(0.68, 0.13, 8, 16), b.pal.graniteTrim, wx - 0.32, roseY, 0, westRot);

  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    b.stoneStruts.addCoords(
      wx - 0.3, roseY + Math.sin(a) * 0.68, Math.cos(a) * 0.68,
      wx - 0.3, roseY + Math.sin(a) * 2.24, Math.cos(a) * 2.24,
      0.062
    );
    const trefoilPos = V(wx - 0.3, roseY + Math.sin(a + Math.PI / 12) * 1.9, Math.cos(a + Math.PI / 12) * 1.9);
    b.addMesh(new THREE.TorusGeometry(0.28, 0.055, 6, 12), b.pal.graniteTrim, trefoilPos.x, trefoilPos.y, trefoilPos.z, westRot);
  }

  // 17th-Century Two-Tier Solomonic Baroque Portal (x = -22.2 .. -23.1, y = 0 .. 11.2, z = 0)
  b.addBox(b.trimBoxes, wx - 0.45, 2.7, 0, 0.9, 5.4, 6.2);
  b.addBox(b.recessBoxes, wx - 0.85, 2.1, 0, 0.2, 4.2, 2.3);
  b.addBox(b.woodBoxes, wx - 0.86, 2.05, 0, 0.16, 4.1, 2.2);

  const colGeomLow = createSalomonicColumnGeometry(0.21, 3.85, 4.0);
  const colGeomHigh = createSalomonicColumnGeometry(0.16, 2.95, 3.5);
  for (const cz of [-2.55, -1.75, 1.75, 2.55]) {
    b.addBox(b.trimBoxes, wx - 1.0, 0.45, cz, 0.56, 0.9, 0.56);
    b.addMesh(colGeomLow, b.pal.graniteTrim, wx - 1.0, 0.9, cz);
  }
  b.addBox(b.trimBoxes, wx - 0.95, 5.1, 0, 1.35, 0.72, 6.4);

  b.addBox(b.trimBoxes, wx - 0.5, 7.6, 0, 0.9, 4.2, 3.8);
  b.addBox(b.recessBoxes, wx - 0.85, 7.3, 0, 0.25, 2.8, 1.35);
  b.addBox(b.plasterBoxes, wx - 0.78, 7.1, 0, 0.45, 2.1, 0.65);
  b.addBox(b.plasterBoxes, wx - 0.78, 8.32, 0, 0.34, 0.38, 0.34);

  for (const sz of [-1, 1]) {
    b.addMesh(colGeomHigh, b.pal.graniteTrim, wx - 1.02, 5.75, sz * 1.3);
    b.addMesh(createVoluteGeometry(1.1, 2.4, 0.45, sz > 0), b.pal.graniteTrim, wx - 0.88, 5.45, sz * 1.75, westRot);
    b.addUrn(wx - 1.05, 5.45, sz * 2.65, 1.05, 0.34);
  }

  // Broken Baroque pediment over statue niche
  const pedLeft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 1.85), b.pal.graniteTrim);
  pedLeft.position.set(wx - 0.95, 9.75, -0.95);
  pedLeft.rotation.x = -0.38;
  pedLeft.castShadow = true;
  pedLeft.receiveShadow = true;
  const pedRight = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 1.85), b.pal.graniteTrim);
  pedRight.position.set(wx - 0.95, 9.75, 0.95);
  pedRight.rotation.x = 0.38;
  pedRight.castShadow = true;
  pedRight.receiveShadow = true;
  b.root.add(pedLeft, pedRight);
  b.addUrn(wx - 0.95, 9.95, 0, 1.15, 0.38);
}

function buildTranseptAndTripartiteApse(b: ChurchBuilder, plinthBotY: number): void {
  const plinthH = 0.0 - plinthBotY;

  b.addBox(b.darkBoxes, 13.5, plinthBotY + plinthH * 0.5, 0, 9.8, plinthH, 27.8);
  b.addBox(b.bodyBoxes, 13.5, 9.7, 0, 9.0, 19.4, 27.0);

  for (const zSign of [-1, 1]) {
    const fz = zSign * 13.5;
    const faceRot = zSign > 0 ? 0 : Math.PI;
    b.addMesh(createGableWallGeometry(9.0, 0.3, 3.6, 0.9), b.pal.graniteBody, 13.5, 19.1, fz, faceRot);
    addSteppedButtress(b, 9.3, fz + zSign * 0.55, plinthBotY, 18.8, 1.15, 1.15, 0, zSign);
    addSteppedButtress(b, 17.7, fz + zSign * 0.55, plinthBotY, 18.8, 1.15, 1.15, 0, zSign);

    addGothicLancetWindow(b, 0, 0, fz, faceRot, zSign > 0 ? 13.5 : -13.5, 8.2, 15.6, 0, 2.7, 1);
  }

  b.addMesh(
    buildSlopedRoofQuads([
      { a: [8.9, 19.4, -13.6], b: [8.9, 19.4, 13.6], c: [13.5, 23.0, 13.6], d: [13.5, 23.0, -13.6] },
      { a: [18.1, 19.4, 13.6], b: [18.1, 19.4, -13.6], c: [13.5, 23.0, -13.6], d: [13.5, 23.0, 13.6] },
    ]),
    b.pal.roofClay
  );
  b.addBox(b.roofTileBoxes, 13.5, 23.1, 0, 0.42, 0.25, 27.4);

  const eastRot = Math.PI / 2;
  b.addMesh(new THREE.CircleGeometry(1.15, 18), b.pal.windowGlass, 18.04, 17.8, 0, eastRot, 0, false);
  b.addMesh(new THREE.TorusGeometry(1.16, 0.14, 8, 18), b.pal.graniteTrim, 18.1, 17.8, 0, eastRot);
  for (let k = 0; k < 5; k++) {
    const a0 = (k / 5) * Math.PI * 2 + Math.PI / 2;
    const a1 = (((k + 2) % 5) / 5) * Math.PI * 2 + Math.PI / 2;
    b.stoneStruts.addCoords(
      18.12, 17.8 + Math.sin(a0) * 1.08, Math.cos(a0) * 1.08,
      18.12, 17.8 + Math.sin(a1) * 1.08, Math.cos(a1) * 1.08,
      0.04
    );
  }

  const chancelPts: Array<[number, number]> = [
    [18.0, -4.6],
    [24.2, -4.6],
    [27.0, -2.2],
    [27.0, 2.2],
    [24.2, 4.6],
    [18.0, 4.6],
  ];
  b.addMesh(createPolygonalFootprint(chancelPts, plinthH, 0.1), b.pal.graniteDark, 0, plinthBotY, 0);
  b.addMesh(createPolygonalFootprint(chancelPts, 14.8, 0.12), b.pal.graniteBody, 0, 0, 0);

  for (const [bx, bz, dx, dz] of [
    [24.2, 4.6, 0.35, 0.45],
    [27.0, 2.2, 0.5, 0.3],
    [27.0, -2.2, 0.5, -0.3],
    [24.2, -4.6, 0.35, -0.45],
  ]) {
    addSteppedButtress(b, bx, bz, plinthBotY, 14.2, 1.0, 1.0, dx, dz);
  }

  const diagAngleSE = Math.atan2(2.4, 2.8);
  const diagAngleNE = Math.atan2(2.4, -2.8);
  addGothicLancetWindow(b, 27.0, 0, 0, eastRot, 0, 4.2, 11.4, 0, 1.65, 1);
  addGothicLancetWindow(b, 25.6, 0, 3.4, diagAngleSE, 0, 4.6, 11.0, 0, 1.35);
  addGothicLancetWindow(b, 25.6, 0, -3.4, diagAngleNE, 0, 4.6, 11.0, 0, 1.35);

  b.addMesh(
    buildSlopedRoofQuads([
      { a: [18.0, 14.8, 4.7], b: [24.2, 14.8, 4.7], c: [23.8, 17.6, 0.0], d: [18.0, 17.6, 0.0] },
      { a: [24.2, 14.8, 4.7], b: [27.1, 14.8, 2.2], c: [23.8, 17.6, 0.0], d: [23.8, 17.6, 0.0] },
      { a: [27.1, 14.8, 2.2], b: [27.1, 14.8, -2.2], c: [23.8, 17.6, 0.0], d: [23.8, 17.6, 0.0] },
      { a: [27.1, 14.8, -2.2], b: [24.2, 14.8, -4.7], c: [23.8, 17.6, 0.0], d: [23.8, 17.6, 0.0] },
      { a: [24.2, 14.8, -4.7], b: [18.0, 14.8, -4.7], c: [18.0, 17.6, 0.0], d: [23.8, 17.6, 0.0] },
    ]),
    b.pal.roofClay
  );

  for (const zSign of [-1, 1]) {
    const chapPts: Array<[number, number]> =
      zSign > 0
        ? [
            [18.0, 4.6],
            [21.6, 4.6],
            [23.2, 6.1],
            [23.2, 8.3],
            [21.6, 9.8],
            [18.0, 9.8],
          ]
        : [
            [18.0, -9.8],
            [21.6, -9.8],
            [23.2, -8.3],
            [23.2, -6.1],
            [21.6, -4.6],
            [18.0, -4.6],
          ];
    b.addMesh(createPolygonalFootprint(chapPts, plinthH, 0.1), b.pal.graniteDark, 0, plinthBotY, 0);
    b.addMesh(createPolygonalFootprint(chapPts, 10.8, 0.12), b.pal.graniteBody, 0, 0, 0);
    addSteppedButtress(b, 23.2, zSign * 8.3, plinthBotY, 10.4, 0.9, 0.9, 0.4, zSign * 0.2);
    addGothicLancetWindow(b, 23.2, 0, zSign * 7.2, eastRot, 0, 3.8, 8.0, 0, 1.15);

    const czMid = zSign * 7.2;
    b.addMesh(
      buildSlopedRoofQuads(
        zSign > 0
          ? [
              { a: [18.0, 10.8, 9.9], b: [21.6, 10.8, 9.9], c: [21.0, 12.8, czMid], d: [18.0, 12.8, czMid] },
              { a: [21.6, 10.8, 9.9], b: [23.3, 10.8, 8.3], c: [21.0, 12.8, czMid], d: [21.0, 12.8, czMid] },
              { a: [23.3, 10.8, 8.3], b: [23.3, 10.8, 6.1], c: [21.0, 12.8, czMid], d: [21.0, 12.8, czMid] },
              { a: [23.3, 10.8, 6.1], b: [21.6, 10.8, 4.6], c: [21.0, 12.8, czMid], d: [21.0, 12.8, czMid] },
            ]
          : [
              { a: [21.6, 10.8, -9.9], b: [18.0, 10.8, -9.9], c: [18.0, 12.8, czMid], d: [21.0, 12.8, czMid] },
              { a: [23.3, 10.8, -8.3], b: [21.6, 10.8, -9.9], c: [21.0, 12.8, czMid], d: [21.0, 12.8, czMid] },
              { a: [23.3, 10.8, -6.1], b: [23.3, 10.8, -8.3], c: [21.0, 12.8, czMid], d: [21.0, 12.8, czMid] },
              { a: [21.6, 10.8, -4.6], b: [23.3, 10.8, -6.1], c: [21.0, 12.8, czMid], d: [21.0, 12.8, czMid] },
            ]
      ),
      b.pal.roofClay
    );
  }

  b.addBox(b.darkBoxes, 17.35, plinthBotY + plinthH * 0.5, 11.65, 8.0, plinthH, 4.0);
  b.addBox(b.bodyBoxes, 17.35, 4.8, 11.65, 7.7, 9.6, 3.7);
  b.addMesh(
    buildSlopedRoofQuads([
      { a: [13.5, 9.6, 13.6], b: [21.2, 9.6, 13.6], c: [21.2, 11.2, 9.8], d: [13.5, 11.2, 9.8] },
    ]),
    b.pal.roofClay
  );
}

function buildCourtyardStairsAndOrdemTerceiraWing(
  b: ChurchBuilder,
  bellGeom: THREE.LatheGeometry,
  plinthBotY: number
): void {
  const plinthH = 0.0 - plinthBotY;

  const terraceTop = 1.8;
  b.addBox(b.darkBoxes, -24.4, plinthBotY + (terraceTop - plinthBotY) * 0.5, 1.5, 4.8, terraceTop - plinthBotY, 11.8);
  b.addBox(b.trimBoxes, -24.4, terraceTop - 0.14, 1.5, 5.0, 0.28, 12.0);

  b.addBox(b.trimBoxes, -26.8, terraceTop + 0.55, -1.2, 0.55, 1.1, 6.4);
  b.addBox(b.trimBoxes, -24.4, terraceTop + 0.55, 7.3, 4.8, 1.1, 0.55);
  for (let bz = -3.8; bz <= 1.4; bz += 1.25) {
    b.addMesh(new THREE.TorusGeometry(0.32, 0.08, 6, 14), b.pal.graniteTrim, -27.08, terraceTop + 0.62, bz, -Math.PI / 2);
  }

  const nSteps = 10;
  const sRun = 5.0 / nSteps;
  const sRise = terraceTop / nSteps;
  for (let i = 0; i < nSteps; i++) {
    const top = terraceTop - (i + 1) * sRise;
    const h = top - plinthBotY;
    const sx = -26.8 - (i + 0.5) * sRun;
    b.addBox(b.trimBoxes, sx, plinthBotY + h * 0.5, 4.5, sRun + 0.05, h, 4.8);
  }
  const stairSlope = Math.atan2(terraceTop, 5.0);
  const stairRailLen = Math.hypot(5.0, terraceTop);
  b.addBox(b.darkBoxes, -29.3, plinthBotY + (0.9 - plinthBotY) * 0.5, 7.15, 5.0, 0.9 - plinthBotY, 0.5);
  const stairWall = new THREE.Mesh(new THREE.BoxGeometry(stairRailLen, 0.85, 0.52), b.pal.graniteTrim);
  stairWall.position.set(-29.3, terraceTop * 0.5 + 0.55, 7.15);
  stairWall.rotation.z = stairSlope;
  stairWall.castShadow = true;
  stairWall.receiveShadow = true;
  b.root.add(stairWall);

  const ox = -25.75;
  const oz = -8.0;
  const oW = 7.5;
  const oD = 9.0;
  const westRot = -Math.PI / 2;

  b.addBox(b.darkBoxes, ox, plinthBotY + plinthH * 0.5, oz, oW + 0.3, plinthH, oD + 0.3);
  b.addBox(b.bodyBoxes, ox, 3.0, oz, oW, 6.0, oD);
  b.addBox(b.plasterBoxes, ox, 10.6, oz, oW, 9.2, oD);
  b.addBox(b.trimBoxes, ox, 6.05, oz, oW + 0.45, 0.52, oD + 0.45);
  b.addBox(b.trimBoxes, ox, 15.25, oz, oW + 0.6, 0.62, oD + 0.6);

  for (const bz of [-10.6, -8.0, -5.4]) {
    b.addBox(b.recessBoxes, ox - oW * 0.5 - 0.02, 3.2, bz, 0.16, 3.4, 1.55);
    b.addMesh(createArchRingGeometry(0.78, 1.05, 0.25), b.pal.graniteTrim, ox - oW * 0.5 - 0.08, 4.6, bz, westRot);
    for (let u = -0.5; u <= 0.5; u += 0.25) {
      b.ironStruts.addCoords(ox - oW * 0.5 - 0.06, 1.5, bz + u, ox - oW * 0.5 - 0.06, 5.1, bz + u, 0.024);
    }

    b.addBox(b.glassBoxes, ox - oW * 0.5 - 0.03, 8.6, bz, 0.14, 2.5, 1.35);
    b.addBox(b.trimBoxes, ox - oW * 0.5 - 0.08, 10.0, bz, 0.22, 0.28, 1.75);
    b.addBox(b.glassBoxes, ox - oW * 0.5 - 0.03, 12.8, bz, 0.14, 1.55, 1.3);
    b.addBox(b.trimBoxes, ox - oW * 0.5 - 0.08, 13.7, bz, 0.22, 0.24, 1.65);
  }
  for (const pz of [-12.2, -9.3, -6.7, -3.8]) {
    b.addBox(b.trimBoxes, ox - oW * 0.5 - 0.05, 10.6, pz, 0.28, 9.2, 0.58);
  }

  const tx = ox + 0.6;
  const tz = oz;
  b.addBox(b.trimBoxes, tx, 19.6, tz, 4.4, 8.8, 4.4);
  b.addBox(b.trimBoxes, tx, 24.15, tz, 4.9, 0.65, 4.9);
  for (let side = 0; side < 4; side++) {
    const ang = side * (Math.PI / 2);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    b.addFaceBox(b.recessBoxes, tx, 0, tz, ang, 0, 20.4, 2.16, 1.6, 3.6, 0.24);
    b.addMesh(
      createArchRingGeometry(0.8, 1.1, 0.26),
      b.pal.graniteTrim,
      tx + 2.24 * s,
      21.9,
      tz + 2.24 * c,
      ang
    );
  }

  const bell = new THREE.Mesh(bellGeom, b.pal.bronze);
  bell.scale.set(0.75, 1.15, 0.75);
  bell.position.set(tx, 20.6, tz);
  b.root.add(bell);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.addUrn(tx + sx * 2.05, 24.48, tz + sz * 2.05, 1.35, 0.42);
    }
  }
  const cupola = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    b.pal.graniteTrim
  );
  cupola.position.set(tx, 24.45, tz);
  cupola.scale.set(1, 0.9, 1);
  cupola.castShadow = true;
  b.root.add(cupola);
  b.ironStruts.addCoords(tx, 25.9, tz, tx, 27.9, tz, 0.055);
  b.ironStruts.addCoords(tx, 27.15, tz - 0.55, tx, 27.15, tz + 0.55, 0.045);
}

// ---------- PUBLIC API / EXPORTS

export function buildIgrejaDeSaoFrancisco(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61574, 41.14098, terrain, -0.22);
  g.name = 'igreja-de-sao-francisco';

  const minLocalCornerY = Math.min(
    localTerrainDeltaY(g, terrain, -29.5, -12.5),
    localTerrainDeltaY(g, terrain, -29.5, 10.5),
    localTerrainDeltaY(g, terrain, 9.0, 10.5),
    localTerrainDeltaY(g, terrain, 18.0, 13.5),
    localTerrainDeltaY(g, terrain, 27.0, 4.6),
    localTerrainDeltaY(g, terrain, 27.0, -4.6),
    localTerrainDeltaY(g, terrain, 18.0, -13.5)
  );
  const plinthBotY = Math.min(-3.6, minLocalCornerY - 1.8);

  const pal = createPalette(m);
  const b = new ChurchBuilder(g, pal);
  const bellGeom = createBellGeometry();

  buildNaveAndAisles(b, plinthBotY);
  buildWestFacadeAndRoseWindow(b, plinthBotY);
  buildTranseptAndTripartiteApse(b, plinthBotY);
  buildCourtyardStairsAndOrdemTerceiraWing(b, bellGeom, plinthBotY);

  b.finalize();
  return g;
}
