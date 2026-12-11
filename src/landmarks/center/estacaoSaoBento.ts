/**
 * @file estacaoSaoBento.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Estação de São Bento Beaux-Arts terminal, Gare Metálica, and tunnel portal.
 *
 * @description
 * Builds the complete José Marques da Silva railway terminal anchored to terrain: raised West
 * granite forecourt terrace, balustrade, and South staircases; 7-bay arched central concourse
 * hall with terracotta hipped roof and balustraded attic; twin Beaux-Arts corner pavilions with
 * standing-seam zinc mansards, wrought-iron cresting, West clock dormers, and North/South oculus
 * dormers; 3-story flanking wings and 1-story terracotta lateral galleries; asymmetric Polonceau
 * iron-and-glass train shed with clerestory monitor, exposed trusses, and extending island
 * platform canopies; 6 Iberian-gauge tracks, platforms, buffer stops, catenary portals, and the
 * twin-arched granite São Bento tunnel portal.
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

interface StationPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  mansardZinc: THREE.MeshStandardMaterial;
  shedZinc: THREE.MeshStandardMaterial;
  shedGlass: THREE.MeshPhysicalMaterial;
  greenDoor: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ballast: THREE.MeshStandardMaterial;
  sleeperWood: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  bufferRed: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  clockDial: THREE.Material;
  paving: THREE.Material;
}

class StationBuilder {
  public readonly root: THREE.Group;
  public readonly pal: StationPalette;
  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly greenDoorBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly roofTileBoxes: BoxItem[] = [];
  public readonly shedZincBoxes: BoxItem[] = [];
  public readonly ballastBoxes: BoxItem[] = [];
  public readonly bufferBoxes: BoxItem[] = [];
  public readonly railBoxes: BoxItem[] = [];

  public readonly ironStruts = new StrutBatch();
  public readonly mullionStruts = new StrutBatch();
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly urnMatrices: THREE.Matrix4[] = [];
  public readonly sleeperMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: StationPalette) {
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

  public addBaluster(x: number, yBottom: number, z: number, height = 1.0, radiusScale = 0.85): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.balusterMatrices.push(this.dummy.matrix.clone());
  }

  public addUrn(x: number, yBottom: number, z: number, height = 1.4, radiusScale = 0.5): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.urnMatrices.push(this.dummy.matrix.clone());
  }

  public addSleeper(x: number, y: number, z: number): void {
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(0.26, 0.14, 2.55);
    this.dummy.updateMatrix();
    this.sleeperMatrices.push(this.dummy.matrix.clone());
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
      [this.greenDoorBoxes, this.pal.greenDoor, true],
      [this.roofTileBoxes, this.pal.roofClay, true],
      [this.shedZincBoxes, this.pal.shedZinc, true],
      [this.ballastBoxes, this.pal.ballast, false],
      [this.bufferBoxes, this.pal.bufferRed, true],
      [this.railBoxes, this.pal.railSteel, false],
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

    if (this.sleeperMatrices.length > 0) {
      const sleeperInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        this.pal.sleeperWood,
        this.sleeperMatrices.length
      );
      this.sleeperMatrices.forEach((m4, idx) => sleeperInst.setMatrixAt(idx, m4));
      sleeperInst.instanceMatrix.needsUpdate = true;
      sleeperInst.receiveShadow = true;
      this.root.add(sleeperInst);
    }

    this.root.add(this.ironStruts.build(this.pal.ironWork, 6));
    const mullions = this.mullionStruts.build(this.pal.plasterWall, 4);
    mullions.castShadow = false;
    this.root.add(mullions);
  }
}

// ---------- HELPER FUNCTIONS

function createPalette(m: CityMaterials): StationPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#c7beb0');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#dcd4c6');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#968e82');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f1ece3');
  plasterWall.roughness = 0.84;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#bf5636');
  roofClay.roughness = 0.78;

  const mansardZinc = m.saoBentoZinc.clone();
  mansardZinc.color.set('#acb5ba');
  mansardZinc.roughness = 0.48;
  mansardZinc.metalness = 0.28;

  const shedZinc = m.saoBentoZinc.clone();
  shedZinc.color.set('#646b70');
  shedZinc.roughness = 0.56;
  shedZinc.metalness = 0.34;
  shedZinc.side = THREE.DoubleSide;

  const shedGlass = m.stadiumTranslucent.clone();
  shedGlass.color.set('#a8bac6');
  shedGlass.roughness = 0.24;
  shedGlass.metalness = 0.14;
  shedGlass.opacity = 0.66;
  shedGlass.side = THREE.DoubleSide;

  const greenDoor = new THREE.MeshStandardMaterial({
    color: '#1d3a2d',
    roughness: 0.52,
    metalness: 0.15,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2f3b');
  windowGlass.roughness = 0.24;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#151414',
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const ballast = m.asphalt.clone();
  ballast.color.set('#55575b');
  ballast.roughness = 0.96;

  const sleeperWood = m.palmTrunk.clone();
  sleeperWood.color.set('#5e4d3f');
  sleeperWood.roughness = 0.92;

  const railSteel = m.bridgeSteelBlue.clone();
  railSteel.color.set('#b4bec8');
  railSteel.metalness = 0.86;
  railSteel.roughness = 0.28;

  const bufferRed = new THREE.MeshStandardMaterial({
    color: '#9c2f24',
    roughness: 0.58,
    metalness: 0.28,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    roofClay,
    mansardZinc,
    shedZinc,
    shedGlass,
    greenDoor,
    windowGlass,
    recessDark,
    ballast,
    sleeperWood,
    railSteel,
    bufferRed,
    ironWork: m.wroughtIron,
    clockDial: m.clockDial,
    paving: m.calcada,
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

function rescaleUVs(geom: THREE.BufferGeometry, scale = 0.16): void {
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

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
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
  shape.lineTo(s * w, h * 0.24);
  shape.bezierCurveTo(s * w * 0.65, h * 0.36, s * w * 0.42, h * 0.72, s * w * 0.14, h * 0.94);
  shape.lineTo(0, h);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
  geom.translate(0, 0, -depth * 0.5);
  rescaleUVs(geom, 0.16);
  return geom;
}

function buildHippedRoofGeometry(
  eaveRing: Array<[number, number]>,
  ridgeRing: Array<[number, number]>,
  eaveY: number,
  ridgeY: number,
  tileScale = 0.24,
  includeTopCap = true,
  convergingU = false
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

    if (convergingU) {
      const uMax = edgeLen * tileScale;
      pushTri(A, B, C, [0, 0], [uMax, 0], [uMax, slope1 * tileScale]);
      if (Math.hypot(r0[0] - r1[0], r0[1] - r1[1]) > 0.05) {
        pushTri(A, C, D, [0, 0], [uMax, slope1 * tileScale], [0, slope0 * tileScale]);
      }
    } else {
      pushTri(A, B, C, [0, 0], [edgeLen * tileScale, 0], [edgeLen * tileScale * 0.8, slope1 * tileScale]);
      if (Math.hypot(r0[0] - r1[0], r0[1] - r1[1]) > 0.05) {
        pushTri(
          A,
          C,
          D,
          [0, 0],
          [edgeLen * tileScale * 0.8, slope1 * tileScale],
          [edgeLen * tileScale * 0.2, slope0 * tileScale]
        );
      }
    }
  }

  if (includeTopCap) {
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
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function buildSlopedQuadStrip(
  quads: Array<{
    a: [number, number, number];
    b: [number, number, number];
    c: [number, number, number];
    d: [number, number, number];
  }>,
  uvScale = 0.18
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  for (const q of quads) {
    const uLen = Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]) * uvScale;
    const vLen = Math.hypot(q.d[0] - q.a[0], q.d[1] - q.a[1], q.d[2] - q.a[2]) * uvScale;
    positions.push(
      q.a[0], q.a[1], q.a[2],
      q.b[0], q.b[1], q.b[2],
      q.c[0], q.c[1], q.c[2],
      q.a[0], q.a[1], q.a[2],
      q.c[0], q.c[1], q.c[2],
      q.d[0], q.d[1], q.d[2]
    );
    uvs.push(0, 0, uLen, 0, uLen, vLen, 0, 0, uLen, vLen, 0, vLen);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function addMultiPaneWindow(
  b: StationBuilder,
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
  opts: { withBrackets?: boolean; withRosetteApron?: boolean } = {}
): void {
  const ft = 0.24;
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.03, w, h, 0.16);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + ft * 0.5), ly, lz + 0.09, ft, h + 0.26, 0.24);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + ft * 0.5), ly, lz + 0.09, ft, h + 0.26, 0.24);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly - (h * 0.5 + 0.15), lz + 0.15, w + ft * 2.5, 0.3, 0.34);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly + (h * 0.5 + 0.16), lz + 0.16, w + ft * 2.6, 0.34, 0.36);

  // Outer perimeter & internal crisp white French casement muntin bars
  const mZ = lz + 0.11;
  b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - w * 0.48, ly - h * 0.48, mZ, lx + w * 0.48, ly - h * 0.48, mZ, 0.04);
  b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - w * 0.48, ly + h * 0.48, mZ, lx + w * 0.48, ly + h * 0.48, mZ, 0.04);
  b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - w * 0.48, ly - h * 0.48, mZ, lx - w * 0.48, ly + h * 0.48, mZ, 0.04);
  b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx + w * 0.48, ly - h * 0.48, mZ, lx + w * 0.48, ly + h * 0.48, mZ, 0.04);

  for (let c = 1; c < cols; c++) {
    const ux = lx - w * 0.5 + (c / cols) * w;
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, ux, ly - h * 0.48, mZ, ux, ly + h * 0.48, mZ, 0.032);
  }
  for (let r = 1; r < rows; r++) {
    const uy = ly - h * 0.5 + (r / rows) * h;
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - w * 0.48, uy, mZ, lx + w * 0.48, uy, mZ, 0.032);
  }

  if (opts.withBrackets) {
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - w * 0.36, ly - h * 0.5 - 0.42, lz + 0.14, 0.28, 0.44, 0.3);
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + w * 0.36, ly - h * 0.5 - 0.42, lz + 0.14, 0.28, 0.44, 0.3);
  }

  if (opts.withRosetteApron) {
    b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly - h * 0.5 - 0.44, lz + 0.09, w + 0.2, 0.42, 0.18);
  }
}

function addGreenStationPortal(
  b: StationBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  lyBottom: number,
  lz: number,
  w: number,
  h: number
): void {
  const cy = lyBottom + h * 0.5;
  const transomY = lyBottom + h * 0.72;
  b.addFaceBox(b.recessBoxes, ox, oy, oz, faceRotY, lx, cy, lz - 0.06, w, h, 0.2);
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, cy, lz + 0.02, w - 0.24, h - 0.2, 0.12);

  // Heritage dark-green door perimeter, central double-leaf stile, and transom rail
  b.addFaceBox(b.greenDoorBoxes, ox, oy, oz, faceRotY, lx - w * 0.44, cy, lz + 0.08, 0.24, h - 0.1, 0.14);
  b.addFaceBox(b.greenDoorBoxes, ox, oy, oz, faceRotY, lx + w * 0.44, cy, lz + 0.08, 0.24, h - 0.1, 0.14);
  b.addFaceBox(b.greenDoorBoxes, ox, oy, oz, faceRotY, lx, cy - h * 0.14, lz + 0.08, 0.18, h * 0.72, 0.14);
  b.addFaceBox(b.greenDoorBoxes, ox, oy, oz, faceRotY, lx, lyBottom + 0.55, lz + 0.08, w - 0.2, 1.1, 0.14);
  b.addFaceBox(b.greenDoorBoxes, ox, oy, oz, faceRotY, lx, transomY, lz + 0.1, w - 0.1, 0.26, 0.18);

  // Stone portal frame & lintel
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + 0.18), cy, lz + 0.11, 0.36, h + 0.2, 0.28);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + 0.18), cy, lz + 0.11, 0.36, h + 0.2, 0.28);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, lyBottom + h + 0.26, lz + 0.16, w + 0.9, 0.52, 0.38);

  // Transom mullions
  for (const dx of [-w * 0.24, w * 0.24]) {
    b.addFaceStrut(
      b.mullionStruts,
      ox,
      oy,
      oz,
      faceRotY,
      lx + dx,
      transomY + 0.1,
      lz + 0.1,
      lx + dx,
      lyBottom + h - 0.1,
      lz + 0.1,
      0.032
    );
  }
}

function addArchedConcourseWindow(
  b: StationBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  sillY: number,
  impostY: number,
  lz: number,
  w: number,
  withRadialFanlight = true
): void {
  const r = w * 0.5;
  const rectH = impostY - sillY;
  const rectMidY = sillY + rectH * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (px: number, py: number, pz: number): THREE.Vector3 =>
    V(ox + px * c + pz * s, oy + py, oz - px * s + pz * c);

  // Dark backing + glass rectangle + semicircular glass arch
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, rectMidY, lz + 0.03, w, rectH, 0.16);
  const archGlass = new THREE.CylinderGeometry(r, r, 0.14, 14, 1, false, 0, Math.PI);
  archGlass.rotateZ(Math.PI / 2);
  archGlass.rotateY(Math.PI / 2);
  const agPos = toWorld(lx, impostY, lz + 0.03);
  b.addMesh(archGlass, b.pal.windowGlass, agPos.x, agPos.y, agPos.z, faceRotY, 0, false);

  // Stone spandrel corners framing the top arch cleanly
  const spandrelPos = toWorld(lx, sillY, lz + 0.12);
  b.addMesh(
    createArchSpandrelGeometry(w + 0.72, rectH + r + 0.55, w, rectH, 0.24),
    b.pal.graniteBody,
    spandrelPos.x,
    spandrelPos.y,
    spandrelPos.z,
    faceRotY
  );

  // Molded projecting granite archivolt ring + carved keystone + impost caps + sill
  const ringPos = toWorld(lx, impostY, lz + 0.2);
  b.addMesh(createArchRingGeometry(r, r + 0.4, 0.3), b.pal.graniteTrim, ringPos.x, ringPos.y, ringPos.z, faceRotY);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, impostY + r + 0.24, lz + 0.26, 0.46, 0.64, 0.34);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (r + 0.22), impostY, lz + 0.2, 0.55, 0.3, 0.34);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (r + 0.22), impostY, lz + 0.2, 0.55, 0.3, 0.34);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (r + 0.16), rectMidY, lz + 0.14, 0.32, rectH, 0.26);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (r + 0.16), rectMidY, lz + 0.14, 0.32, rectH, 0.26);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, sillY - 0.14, lz + 0.2, w + 0.85, 0.28, 0.36);

  // White multi-pane lower mullions
  const mZ = lz + 0.1;
  for (const frac of [-0.26, 0, 0.26]) {
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx + w * frac, sillY + 0.08, mZ, lx + w * frac, impostY, mZ, 0.032);
  }
  for (const fy of [0.33, 0.67, 1.0]) {
    const yy = sillY + rectH * fy;
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - r + 0.05, yy, mZ, lx + r - 0.05, yy, mZ, 0.034);
  }

  // Semicircular radial fanlight glazing bars
  if (withRadialFanlight) {
    const innerRing = new THREE.TorusGeometry(r * 0.48, 0.034, 6, 14, Math.PI);
    const irPos = toWorld(lx, impostY, mZ);
    b.addMesh(innerRing, b.pal.plasterWall, irPos.x, irPos.y, irPos.z, faceRotY, 0, false);

    for (const deg of [30, 60, 90, 120, 150]) {
      const ang = (deg * Math.PI) / 180;
      b.addFaceStrut(
        b.mullionStruts,
        ox,
        oy,
        oz,
        faceRotY,
        lx + Math.cos(ang) * (r * 0.48),
        impostY + Math.sin(ang) * (r * 0.48),
        mZ,
        lx + Math.cos(ang) * (r - 0.04),
        impostY + Math.sin(ang) * (r - 0.04),
        mZ,
        0.028
      );
    }
  }
}

function buildTerraceAndStaircases(b: StationBuilder, plinthBotY: number): void {
  const plinthH = 0.24 - plinthBotY;
  const plinthMidY = plinthBotY + plinthH * 0.5;

  // Raised West forecourt granite terrace apron (x = -41.4 .. -35.8, z = -34.2 .. +34.2)
  b.addBox(b.darkBoxes, -38.6, plinthMidY, 0, 5.6, plinthH, 68.4);
  const deckGeom = new THREE.BoxGeometry(5.5, 0.26, 68.2);
  rescaleUVs(deckGeom, 0.22);
  b.addMesh(deckGeom, b.pal.paving, -38.6, 0.14, 0, 0, 0, false);

  // Turned stone balustrade along the elevated South half of the West terrace (x = -41.15, z = +4.0 .. +30.8)
  b.addBox(b.trimBoxes, -41.15, 0.4, 17.4, 0.52, 0.32, 26.8);
  b.addBox(b.trimBoxes, -41.15, 1.44, 17.4, 0.56, 0.24, 26.8);
  for (const pz of [4.0, 13.0, 22.0, 30.8]) {
    b.addBox(b.trimBoxes, -41.15, 0.92, pz, 0.68, 1.36, 0.68);
  }
  for (let bz = 4.65; bz <= 30.2; bz += 0.68) {
    if (Math.abs(bz - 13.0) < 0.48 || Math.abs(bz - 22.0) < 0.48) continue;
    b.addBaluster(-41.15, 0.56, bz, 0.78, 0.76);
  }

  // South-West corner granite staircase descending southward (x = -41.15 .. -38.35, z = +30.8 .. +38.6)
  const swSteps = 12;
  const swRun = 7.8 / swSteps;
  const swRise = 2.4 / swSteps;
  for (let i = 0; i < swSteps; i++) {
    const stepTop = 0.24 - (i + 1) * swRise;
    const stepH = stepTop - plinthBotY;
    const sz = 30.8 + (i + 0.5) * swRun;
    b.addBox(b.trimBoxes, -39.75, plinthBotY + stepH * 0.5, sz, 2.8, stepH, swRun + 0.05);
  }
  // Sloped outer stone stringer wall & balustrade along x = -41.15
  const slopeAngle = Math.atan2(2.4, 7.8);
  const slopeLen = Math.hypot(7.8, 2.4);
  b.addBox(b.darkBoxes, -41.15, plinthBotY + (0.24 - plinthBotY) * 0.5 - 0.6, 34.7, 0.55, 0.24 - plinthBotY, 7.8);
  b.addBox(b.trimBoxes, -41.15, 0.24 - 1.2 + 1.15, 34.7, 0.52, 0.24, slopeLen, 0, 0);
  // Rotate sloped rail properly around X via explicit Mesh
  const slopedRail = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, slopeLen), b.pal.graniteTrim);
  slopedRail.position.set(-41.15, 0.24 - 1.2 + 1.1, 34.7);
  slopedRail.rotation.x = slopeAngle;
  slopedRail.castShadow = true;
  b.root.add(slopedRail);
  for (let i = 1; i < swSteps; i += 2) {
    const bz = 30.8 + i * swRun;
    const by = 0.24 - i * swRise;
    b.addBaluster(-41.15, by + 0.1, bz, 0.85, 0.74);
  }
  b.addBox(b.trimBoxes, -41.15, -1.6, 38.6, 0.72, 1.8, 0.72);

  // South flank wide side entrance staircase (z = +33.6 .. +36.4, x = -20.5 .. -9.5)
  const sSteps = 7;
  const sRun = 2.8 / sSteps;
  const sRise = 1.75 / sSteps;
  for (let i = 0; i < sSteps; i++) {
    const top = 0.2 - (i + 1) * sRise;
    const h = top - plinthBotY;
    b.addBox(b.trimBoxes, -15.0, plinthBotY + h * 0.5, 33.6 + (i + 0.5) * sRun, 11.0, h, sRun + 0.04);
  }
}

function buildCentralConcourse(b: StationBuilder, plinthBotY: number): void {
  const plinthH = 0.24 - plinthBotY;
  const wallBotY = plinthBotY;
  const wallTopY = 19.25;
  const wallH = wallTopY - wallBotY;
  const wallMidY = wallBotY + wallH * 0.5;

  // Main Central Concourse Block (x = -36.2 .. -21.2, z = -19.8 .. +19.8)
  b.addBox(b.darkBoxes, -28.7, plinthBotY + plinthH * 0.5, 0, 15.2, plinthH, 39.8);
  b.addBox(b.bodyBoxes, -28.7, wallMidY, 0, 15.0, wallH, 39.6);

  // West Monumental 7-Bay Facade (x = -36.2, facing -X -> faceRotY = -Math.PI / 2)
  const westRot = -Math.PI / 2;
  const wx = -36.2;

  // Horizontal stringcourses & main entablature
  b.addBox(b.trimBoxes, wx - 0.28, 8.55, 0, 0.65, 0.75, 40.0);
  b.addBox(b.trimBoxes, wx - 0.22, 17.45, 0, 0.52, 0.48, 40.0);
  b.addBox(b.trimBoxes, wx - 0.44, 18.9, 0, 0.96, 0.72, 40.4);

  // Rhythmic modillion brackets under main cornice
  for (let mz = -19.2; mz <= 19.2; mz += 0.96) {
    b.addBox(b.trimBoxes, wx - 0.28, 18.22, mz, 0.45, 0.55, 0.22);
  }

  // Rusticated ground-floor horizontal ashlar bands on West piers
  const pierZs = [-19.35, -13.65, -8.1, -2.7, 2.7, 8.1, 13.65, 19.35];
  for (const pz of pierZs) {
    const isRisalit = Math.abs(Math.abs(pz) - 13.65) < 0.1 || Math.abs(Math.abs(pz) - 19.35) < 0.1;
    const pw = isRisalit ? 1.15 : 0.92;
    const pProj = isRisalit ? 0.32 : 0.22;
    // Full-height engaged pilaster & plinth
    b.addBox(b.trimBoxes, wx - pProj * 0.5, 9.6, pz, pProj + 0.15, 18.8, pw);
    b.addBox(b.trimBoxes, wx - pProj - 0.04, 16.8, pz, 0.22, 0.52, pw + 0.24);
    b.addBox(b.trimBoxes, wx - pProj - 0.04, 8.55, pz, 0.24, 0.8, pw + 0.26);
    for (let ry = 0.7; ry <= 7.8; ry += 0.66) {
      b.addBox(b.darkBoxes, wx - pProj - 0.04, ry, pz, 0.16, 0.34, pw + 0.08);
    }

    // Attic parapet pier pedestal above every pilaster
    const pedH = Math.abs(pz) < 3.0 ? 2.15 : 1.75;
    b.addBox(b.trimBoxes, wx - 0.22, 19.25 + pedH * 0.5, pz, 0.64, pedH, pw + 0.14);
  }

  // Continuous turned stone balustrade across West roof parapet (y = 19.25 .. 20.85)
  b.addBox(b.trimBoxes, wx - 0.22, 19.4, 0, 0.5, 0.3, 39.6);
  b.addBox(b.trimBoxes, wx - 0.22, 20.82, 0, 0.56, 0.24, 39.6);
  for (let i = 0; i < pierZs.length - 1; i++) {
    const z0 = pierZs[i] + 0.7;
    const z1 = pierZs[i + 1] - 0.7;
    const nBal = Math.max(2, Math.floor((z1 - z0) / 0.65));
    for (let k = 0; k <= nBal; k++) {
      b.addBaluster(wx - 0.22, 19.55, z0 + (k / nBal) * (z1 - z0), 1.15, 0.82);
    }
  }
  // Sculpted central crest parapet panel over middle bay (Bay 4, z = 0) & end bays
  b.addBox(b.trimBoxes, wx - 0.26, 20.45, 0, 0.68, 2.35, 3.4);
  for (const ez of [-16.65, 16.65]) {
    b.addBox(b.trimBoxes, wx - 0.24, 20.25, ez, 0.62, 1.95, 2.6);
  }

  // 7 Monumental Concourse Bays (1 + 5 + 1)
  const bayCenters = [-16.5, -10.8, -5.4, 0.0, 5.4, 10.8, 16.5];
  for (const bz of bayCenters) {
    // Ground-floor heritage green entrance portal
    addGreenStationPortal(b, wx, 0, 0, westRot, bz, 0.24, 0.0, 2.85, 6.0);
    // Upper-floor semicircular arched window with radial fanlight
    addArchedConcourseWindow(b, wx, 0, 0, westRot, bz, 9.95, 14.3, 0.0, 2.85, true);
    // Molded stone apron panel below each arched window
    b.addBox(b.trimBoxes, wx - 0.14, 9.35, bz, 0.28, 0.7, 2.95);
  }

  // East Concourse Wall facing the Cross-Platform & Train Shed (x = -21.2, facing +X -> +Math.PI / 2)
  const eastRot = Math.PI / 2;
  const ex = -21.2;
  b.addBox(b.trimBoxes, ex + 0.2, 8.55, 0, 0.45, 0.7, 39.6);
  for (const bz of bayCenters) {
    addGreenStationPortal(b, ex, 0, 0, eastRot, -bz, 0.95, 0.0, 2.75, 5.6);
    addArchedConcourseWindow(b, ex, 0, 0, eastRot, -bz, 9.5, 11.4, 0.0, 2.55, false);
  }

  // Bright Terracotta Clay-Tile Hipped Roof over Central Concourse (y = 19.25 .. 23.6)
  const eaves: Array<[number, number]> = [
    [-36.5, 19.8],
    [-21.0, 19.8],
    [-21.0, -19.8],
    [-36.5, -19.8],
  ];
  const ridge: Array<[number, number]> = [
    [-28.75, 14.6],
    [-28.75, 14.6],
    [-28.75, -14.6],
    [-28.75, -14.6],
  ];
  b.addMesh(buildHippedRoofGeometry(eaves, ridge, 19.25, 23.6, 0.24), b.pal.roofClay);
  b.addBox(b.roofTileBoxes, -28.75, 23.72, 0, 0.44, 0.28, 29.4);
}

function buildCornerPavilion(
  b: StationBuilder,
  zSign: -1 | 1,
  plinthBotY: number
): void {
  const cz = zSign * 26.9;
  const cx = -30.9;
  const pW = 14.6; // X depth: -38.2 .. -23.6
  const pD = 14.2; // Z width: ±19.8 .. ±34.0
  const hw = pW * 0.5;
  const hd = pD * 0.5;
  const corniceY = 21.8;
  const plinthH = 0.24 - plinthBotY;

  // Grounded granite plinth & main 3-story Beaux-Arts pavilion body
  b.addBox(b.darkBoxes, cx, plinthBotY + plinthH * 0.5, cz, pW + 0.35, plinthH, pD + 0.35);
  b.addBox(b.bodyBoxes, cx, corniceY * 0.5, cz, pW, corniceY, pD);

  // Horizontal rustication bands on ground floor (West & outer flank)
  for (let ry = 0.65; ry <= 7.8; ry += 0.64) {
    b.addBox(b.darkBoxes, cx - 0.14, ry, cz + zSign * 0.14, pW + 0.28, 0.32, pD + 0.28);
  }

  // Molded horizontal belt course (y = 8.2..8.9) & crowning modillion cornice (y = 20.0..21.8)
  b.addBox(b.trimBoxes, cx, 8.55, cz, pW + 0.72, 0.74, pD + 0.72);
  b.addBox(b.trimBoxes, cx, 19.75, cz, pW + 0.45, 0.44, pD + 0.45);
  b.addBox(b.trimBoxes, cx, 21.45, cz, pW + 1.25, 0.75, pD + 1.25);

  // Paired monumental corner pilasters (West corners & rear flank corner)
  const cornerCoords: Array<[number, number]> = [
    [cx - hw + 0.55, cz - hd + 0.55],
    [cx - hw + 0.55, cz + hd - 0.55],
    [cx + hw - 0.55, cz + zSign * (hd - 0.55)],
  ];
  for (const [px, pz] of cornerCoords) {
    b.addBox(b.trimBoxes, px, 10.7, pz, 1.5, 21.4, 1.5);
    b.addBox(b.trimBoxes, px, 19.35, pz, 1.75, 0.65, 1.75);
    b.addBox(b.trimBoxes, px, 8.55, pz, 1.75, 0.85, 1.75);
  }

  // Modillion corbels & frieze medallions around West & outer flank
  const modXs = [-37.6, -35.6, -33.2, -30.9, -28.6, -26.2, -24.2];
  for (const mx of modXs) {
    b.addBox(b.trimBoxes, mx, 20.65, cz + zSign * (hd + 0.25), 0.28, 0.68, 0.48);
  }
  const modZs = [-5.8, -3.9, -2.0, 0, 2.0, 3.9, 5.8];
  for (const dz of modZs) {
    b.addBox(b.trimBoxes, cx - hw - 0.25, 20.65, cz + dz, 0.48, 0.68, 0.28);
  }

  // West Face (x = -38.2, faceRotY = -Math.PI / 2): 3 bays (window, portal, window)
  const westRot = -Math.PI / 2;
  const wx = cx - hw;
  for (const dz of [-4.1, 0.0, 4.1]) {
    if (dz === 0.0) {
      addGreenStationPortal(b, wx, 0, cz, westRot, 0, 0.24, 0, 2.25, 5.4);
    } else {
      addMultiPaneWindow(b, wx, 0, cz, westRot, dz, 4.2, 0, 1.85, 4.1, 3, 4);
    }
    addMultiPaneWindow(b, wx, 0, cz, westRot, dz, 11.4, 0, 1.95, 3.6, 3, 4, { withBrackets: true });
    addMultiPaneWindow(b, wx, 0, cz, westRot, dz, 16.8, 0, 1.95, 3.5, 3, 4, { withRosetteApron: true });
  }

  // Outer Flank Face (z = ±34.0): 1 monumental wide bay framed by corner piers + basement vents
  const flankRot = zSign > 0 ? 0 : Math.PI;
  const fz = cz + zSign * hd;
  // lx along outer face: for South (flankRot=0), lx = cx = -30.9; for North (flankRot=PI), lx = -cx = +30.9
  const fLx = zSign > 0 ? cx : -cx;
  addMultiPaneWindow(b, 0, 0, fz, flankRot, fLx, 4.2, 0, 3.1, 4.2, 4, 4);
  addMultiPaneWindow(b, 0, 0, fz, flankRot, fLx, 11.4, 0, 2.9, 3.7, 3, 4, {
    withBrackets: true,
    withRosetteApron: true,
  });
  addMultiPaneWindow(b, 0, 0, fz, flankRot, fLx, 16.8, 0, 2.9, 3.6, 3, 4, { withRosetteApron: true });

  // Basement ventilation grilles on South slope
  if (zSign > 0) {
    b.addFaceBox(b.recessBoxes, 0, 0, fz, flankRot, cx - 0.7, -1.25, 0.04, 0.85, 1.15, 0.22);
    b.addFaceBox(b.recessBoxes, 0, 0, fz, flankRot, cx + 0.7, -1.25, 0.04, 0.85, 1.15, 0.22);
  }

  // Attic stone parapet ring above cornice (y = 21.8 .. 22.9)
  b.addBox(b.trimBoxes, cx, 22.35, cz, pW + 0.25, 1.1, pD + 0.25);

  // Standing-Seam Zinc French Mansard Pavilion Roof (y = 22.8 .. 30.8)
  const baseEaves: Array<[number, number]> = [
    [cx - hw + 0.1, cz + hd - 0.1],
    [cx + hw - 0.1, cz + hd - 0.1],
    [cx + hw - 0.1, cz - hd + 0.1],
    [cx - hw + 0.1, cz - hd + 0.1],
  ];
  const topDeck: Array<[number, number]> = [
    [cx - 3.5, cz + 3.3],
    [cx + 3.5, cz + 3.3],
    [cx + 3.5, cz - 3.3],
    [cx - 3.5, cz - 3.3],
  ];
  b.addMesh(buildHippedRoofGeometry(baseEaves, topDeck, 22.8, 30.8, 0.11, true, true), b.pal.mansardZinc);

  // Raised corner hip ribs along mansard edges
  for (let i = 0; i < 4; i++) {
    b.ironStruts.addCoords(
      baseEaves[i][0], 22.85, baseEaves[i][1],
      topDeck[i][0], 30.85, topDeck[i][1],
      0.16
    );
  }

  // Upper zinc/stone deck cornice & ornate wrought-iron roof cresting + 4 spire finials (y = 30.8 .. 34.4)
  b.addBox(b.trimBoxes, cx, 31.05, cz, 7.45, 0.55, 7.05);
  const deckY = 31.32;
  const crestTopY = 32.85;
  const dX = 3.42;
  const dZ = 3.22;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fx = cx + sx * dX;
      const fzCorner = cz + sz * dZ;
      const finialH = sx < 0 ? 3.1 : 2.3;
      b.addBox(b.trimBoxes, fx, deckY + 0.35, fzCorner, 0.42, 0.7, 0.42);
      b.ironStruts.addCoords(fx, deckY + 0.7, fzCorner, fx, deckY + finialH, fzCorner, 0.065);
    }
  }

  // Iron cresting perimeter rails & vertical pickets
  const perimeterPts: Array<[number, number]> = [
    [cx - dX, cz - dZ],
    [cx + dX, cz - dZ],
    [cx + dX, cz + dZ],
    [cx - dX, cz + dZ],
  ];
  for (let i = 0; i < 4; i++) {
    const p0 = perimeterPts[i];
    const p1 = perimeterPts[(i + 1) % 4];
    b.ironStruts.addCoords(p0[0], deckY + 0.1, p0[1], p1[0], deckY + 0.1, p1[1], 0.04);
    b.ironStruts.addCoords(p0[0], crestTopY, p0[1], p1[0], crestTopY, p1[1], 0.045);
    b.ironStruts.addCoords(p0[0], (deckY + crestTopY) * 0.5, p0[1], p1[0], (deckY + crestTopY) * 0.5, p1[1], 0.028);
    const nBars = 12;
    for (let k = 1; k < nBars; k++) {
      const t = k / nBars;
      const bx = p0[0] + (p1[0] - p0[0]) * t;
      const bz = p0[1] + (p1[1] - p0[1]) * t;
      b.ironStruts.addCoords(bx, deckY + 0.1, bz, bx, crestTopY + 0.25, bz, 0.022);
    }
  }

  // West Monumental Clock Dormer Pediment (x = -38.1, cz, y = 21.8 .. 29.6)
  const cdY = 25.3;
  b.addBox(b.bodyBoxes, cx - hw + 1.75, 24.4, cz, 3.7, 4.9, 5.1);
  b.addMesh(createArchSpandrelGeometry(5.3, 4.1, 3.8, 2.2, 0.55), b.pal.graniteBody, wx - 0.15, 22.8, cz, westRot);
  b.addMesh(createArchRingGeometry(2.1, 2.85, 0.72), b.pal.graniteTrim, wx - 0.28, cdY, cz, westRot);
  b.addBox(b.trimBoxes, wx - 0.26, 28.45, cz, 0.75, 1.35, 1.45);
  b.addUrn(wx - 0.26, 29.1, cz, 1.15, 0.36);

  for (const sz of [-1, 1]) {
    b.addBox(b.trimBoxes, wx - 0.24, 23.9, cz + sz * 2.25, 0.62, 3.8, 0.72);
    b.addMesh(createVoluteGeometry(1.45, 2.85, 0.58, sz > 0), b.pal.graniteTrim, wx - 0.22, 22.8, cz + sz * 2.45, westRot);
  }
  b.addMesh(new THREE.TorusGeometry(1.66, 0.2, 10, 24), b.pal.graniteTrim, wx - 0.44, cdY, cz, westRot);
  b.addMesh(new THREE.CircleGeometry(1.54, 24), b.pal.clockDial, wx - 0.46, cdY, cz, westRot, 0, false);

  // Outer Flank Monumental Circular Oculus Dormer Pediment (z = ±33.9, x = -30.9)
  const oculusCenterZ = cz + zSign * hd;
  const oculusInwardZ = oculusCenterZ - zSign * 1.75;
  b.addBox(b.bodyBoxes, cx, 24.4, oculusInwardZ, 4.9, 4.8, 3.7);
  b.addMesh(
    createArchSpandrelGeometry(5.1, 4.0, 3.6, 2.1, 0.55),
    b.pal.graniteBody,
    cx,
    22.8,
    oculusCenterZ + zSign * 0.12,
    flankRot
  );
  b.addMesh(
    createArchRingGeometry(1.95, 2.68, 0.7),
    b.pal.graniteTrim,
    cx,
    cdY,
    oculusCenterZ + zSign * 0.24,
    flankRot
  );
  for (const sx of [-1, 1]) {
    b.addBox(b.trimBoxes, cx + sx * 2.1, 23.9, oculusCenterZ + zSign * 0.22, 0.7, 3.7, 0.6);
    const mirrorVol = zSign > 0 ? sx < 0 : sx > 0;
    b.addMesh(
      createVoluteGeometry(1.35, 2.65, 0.55, mirrorVol),
      b.pal.graniteTrim,
      cx + sx * 2.3,
      22.8,
      oculusCenterZ + zSign * 0.2,
      flankRot
    );
  }
  const ocZ = oculusCenterZ + zSign * 0.4;
  b.addMesh(new THREE.TorusGeometry(1.26, 0.18, 10, 24), b.pal.graniteTrim, cx, cdY, ocZ, flankRot);
  b.addMesh(new THREE.CircleGeometry(1.16, 20), b.pal.windowGlass, cx, cdY, ocZ - zSign * 0.02, flankRot, 0, false);
  // Crisp white cross mullions inside circular oculus window
  for (const off of [-0.38, 0, 0.38]) {
    const span = Math.sqrt(Math.max(0.1, 1.14 * 1.14 - off * off));
    b.mullionStruts.addCoords(cx + off, cdY - span, ocZ + zSign * 0.02, cx + off, cdY + span, ocZ + zSign * 0.02, 0.032);
    b.mullionStruts.addCoords(cx - span, cdY + off, ocZ + zSign * 0.02, cx + span, cdY + off, ocZ + zSign * 0.02, 0.032);
  }

  // East Rear Mansard Lucarne Dormer facing the Train Shed
  b.addBox(b.bodyBoxes, cx + hw - 0.65, 24.8, cz, 2.2, 3.0, 2.4);
  b.addBox(b.glassBoxes, cx + hw + 0.45, 24.7, cz, 0.16, 1.8, 1.35);
}

function buildLateralWingsAndGalleries(b: StationBuilder, plinthBotY: number): void {
  const plinthH = 0.24 - plinthBotY;

  // 1. 3-Story Flanking Wings behind both Corner Pavilions
  // North wing: x = -23.6 .. +8.0 (5 bays); South wing: x = -23.6 .. +14.0 (7 bays)
  const wingSpecs: Array<{ zSign: -1 | 1; xEnd: number; baysX: number[] }> = [
    { zSign: -1, xEnd: 8.0, baysX: [-20.0, -13.8, -7.6, -1.4, 4.4] },
    { zSign: 1, xEnd: 14.0, baysX: [-20.2, -15.0, -9.8, -4.6, 0.6, 5.8, 11.0] },
  ];

  for (const w of wingSpecs) {
    const x0 = -23.6;
    const x1 = w.xEnd;
    const len = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    const zIn = w.zSign * 23.8;
    const zOut = w.zSign * 33.6;
    const midZ = (zIn + zOut) * 0.5;
    const wingW = Math.abs(zOut - zIn);
    const corniceY = 20.8;

    b.addBox(b.darkBoxes, midX, plinthBotY + plinthH * 0.5, midZ, len + 0.3, plinthH, wingW + 0.3);
    b.addBox(b.bodyBoxes, midX, corniceY * 0.5, midZ, len, corniceY, wingW);
    b.addBox(b.trimBoxes, midX, 8.55, midZ, len + 0.45, 0.72, wingW + 0.45);
    b.addBox(b.trimBoxes, midX, 19.65, midZ, len + 0.35, 0.42, wingW + 0.35);
    b.addBox(b.trimBoxes, midX, 20.55, midZ, len + 0.95, 0.65, wingW + 0.95);

    for (let ry = 0.65; ry <= 7.8; ry += 0.64) {
      b.addBox(b.darkBoxes, midX, ry, zOut + w.zSign * 0.08, len, 0.32, 0.16);
    }

    const outerRot = w.zSign > 0 ? 0 : Math.PI;
    const innerRot = w.zSign > 0 ? Math.PI : 0;

    for (let i = 0; i < w.baysX.length; i++) {
      const bx = w.baysX[i];
      const lxOut = w.zSign > 0 ? bx : -bx;
      const lxIn = w.zSign > 0 ? -bx : bx;

      // Ground floor outer bay (door at bay 2 on South wing, windows elsewhere)
      if (w.zSign > 0 && i === 1) {
        addGreenStationPortal(b, 0, 0, zOut, outerRot, lxOut, 0.24, 0, 2.2, 5.1);
      } else {
        addMultiPaneWindow(b, 0, 0, zOut, outerRot, lxOut, 4.2, 0, 2.2, 4.0, 3, 4);
      }

      // Upper 1st & 2nd floors on outer flank
      addMultiPaneWindow(b, 0, 0, zOut, outerRot, lxOut, 11.4, 0, 1.95, 3.5, 2, 4, { withBrackets: true });
      addMultiPaneWindow(b, 0, 0, zOut, outerRot, lxOut, 16.6, 0, 1.95, 3.4, 2, 4);

      // Vertical pale white-plaster facade panels between South/North upper bays (authentic South wing rhythm)
      if (i < w.baysX.length - 1) {
        const midPanelX = (bx + w.baysX[i + 1]) * 0.5;
        b.addBox(b.plasterBoxes, midPanelX, 14.0, zOut + w.zSign * 0.06, 1.85, 10.1, 0.16);
        b.addBox(b.trimBoxes, midPanelX, 14.0, zOut + w.zSign * 0.1, 0.45, 10.6, 0.24);
      }

      // Modillion brackets above each bay
      b.addBox(b.trimBoxes, bx - 0.8, 19.95, zOut + w.zSign * 0.2, 0.24, 0.52, 0.42);
      b.addBox(b.trimBoxes, bx + 0.8, 19.95, zOut + w.zSign * 0.2, 0.24, 0.52, 0.42);

      // Inner courtyard facade windows looking onto the train shed
      addMultiPaneWindow(b, 0, 0, zIn, innerRot, lxIn, 14.8, 0, 1.85, 3.1, 2, 3);
      addMultiPaneWindow(b, 0, 0, zIn, innerRot, lxIn, 4.6, 0, 2.1, 3.4, 3, 3);
    }

    // Bright Terracotta Hipped Roof over 3-story wing (y = 20.8 .. 24.4)
    const eaves: Array<[number, number]> =
      w.zSign > 0
        ? [
            [x0 - 0.2, zOut + 0.45],
            [x1 + 0.35, zOut + 0.45],
            [x1 + 0.35, zIn - 0.35],
            [x0 - 0.2, zIn - 0.35],
          ]
        : [
            [x0 - 0.2, zIn + 0.35],
            [x1 + 0.35, zIn + 0.35],
            [x1 + 0.35, zOut - 0.45],
            [x0 - 0.2, zOut - 0.45],
          ];
    const ridge: Array<[number, number]> = [
      [x0 + 2.4, midZ],
      [x1 - 3.6, midZ],
      [x1 - 3.6, midZ],
      [x0 + 2.4, midZ],
    ];
    b.addMesh(buildHippedRoofGeometry(eaves, ridge, 20.8, 24.4, 0.24), b.pal.roofClay);
    b.addBox(b.roofTileBoxes, (x0 + 2.4 + x1 - 3.6) * 0.5, 24.5, midZ, len - 6.0, 0.26, 0.42);
  }

  // 2. Long 1-Story Lateral Terracotta Galleries (North Gallery & South Time Out Market Hall)
  const galleries: Array<{
    zSign: -1 | 1;
    x0: number;
    x1: number;
    zIn: number;
    zOut: number;
    wallH: number;
    ridgeH: number;
  }> = [
    { zSign: -1, x0: 8.0, x1: 84.0, zIn: -21.8, zOut: -33.6, wallH: 6.2, ridgeH: 9.6 },
    { zSign: 1, x0: 14.0, x1: 85.5, zIn: 20.2, zOut: 33.6, wallH: 6.4, ridgeH: 10.4 },
  ];

  for (const gal of galleries) {
    const len = gal.x1 - gal.x0;
    const midX = (gal.x0 + gal.x1) * 0.5;
    const midZ = (gal.zIn + gal.zOut) * 0.5;
    const wZ = Math.abs(gal.zOut - gal.zIn);
    const outerRot = gal.zSign > 0 ? 0 : Math.PI;

    b.addBox(b.darkBoxes, midX, plinthBotY + plinthH * 0.5, midZ, len + 0.3, plinthH, wZ + 0.3);
    b.addBox(b.bodyBoxes, midX, gal.wallH * 0.5, midZ, len, gal.wallH, wZ);
    b.addBox(b.trimBoxes, midX, gal.wallH - 0.15, midZ, len + 0.7, 0.48, wZ + 0.7);

    // Rhythmic arched/glazed bays facing the South terrace & North gallery
    for (let bx = gal.x0 + 3.8; bx <= gal.x1 - 3.5; bx += 5.8) {
      const lx = gal.zSign > 0 ? bx : -bx;
      addMultiPaneWindow(b, 0, 0, gal.zOut, outerRot, lx, 3.2, 0, 2.7, 3.6, 3, 3);
      b.addBox(b.trimBoxes, bx + 2.9, gal.wallH * 0.5, gal.zOut + gal.zSign * 0.1, 0.55, gal.wallH - 0.3, 0.24);
    }

    const eaves: Array<[number, number]> =
      gal.zSign > 0
        ? [
            [gal.x0, gal.zOut + 0.5],
            [gal.x1 + 0.35, gal.zOut + 0.5],
            [gal.x1 + 0.35, gal.zIn - 0.4],
            [gal.x0, gal.zIn - 0.4],
          ]
        : [
            [gal.x0, gal.zIn + 0.4],
            [gal.x1 + 0.35, gal.zIn + 0.4],
            [gal.x1 + 0.35, gal.zOut - 0.5],
            [gal.x0, gal.zOut - 0.5],
          ];
    const ridge: Array<[number, number]> = [
      [gal.x0 + 2.2, midZ],
      [gal.x1 - 3.5, midZ],
      [gal.x1 - 3.5, midZ],
      [gal.x0 + 2.2, midZ],
    ];
    b.addMesh(buildHippedRoofGeometry(eaves, ridge, gal.wallH, gal.ridgeH, 0.24), b.pal.roofClay);
    b.addBox(b.roofTileBoxes, (gal.x0 + 2.2 + gal.x1 - 3.5) * 0.5, gal.ridgeH + 0.1, midZ, len - 5.7, 0.24, 0.4);
  }
}

function buildTrainShedAndCanopies(b: StationBuilder): void {
  // Main Polonceau Iron-and-Glass Train Shed (x = -21.2 .. +58.0, z = -20.5 .. +3.5, ridge at z = -8.5)
  const x0 = -21.2;
  const x1 = 58.0;
  const zNorthEave = -20.5;
  const zSouthEave = 3.5;
  const zRidge = -8.5;
  const yEave = 11.4;
  const yRidge = 17.5;
  const roofY = (z: number): number => yRidge - Math.abs(z - zRidge) * ((yRidge - yEave) / 12.0);

  // Outer zinc aprons (|z - zRidge| = 8.0 .. 12.0)
  const zincQuads = [
    {
      a: [x1, yEave, zNorthEave] as [number, number, number],
      b: [x0, yEave, zNorthEave] as [number, number, number],
      c: [x0, roofY(-16.5), -16.5] as [number, number, number],
      d: [x1, roofY(-16.5), -16.5] as [number, number, number],
    },
    {
      a: [x0, yEave, zSouthEave] as [number, number, number],
      b: [x1, yEave, zSouthEave] as [number, number, number],
      c: [x1, roofY(-0.5), -0.5] as [number, number, number],
      d: [x0, roofY(-0.5), -0.5] as [number, number, number],
    },
  ];
  b.addMesh(buildSlopedQuadStrip(zincQuads, 0.14), b.pal.shedZinc);

  // Middle translucent frosted glass skylights (|z - zRidge| = 2.0 .. 8.0) - castShadow = false so truss shadows land below
  const glassQuads = [
    {
      a: [x1, roofY(-16.5), -16.5] as [number, number, number],
      b: [x0, roofY(-16.5), -16.5] as [number, number, number],
      c: [x0, roofY(-10.5), -10.5] as [number, number, number],
      d: [x1, roofY(-10.5), -10.5] as [number, number, number],
    },
    {
      a: [x0, roofY(-0.5), -0.5] as [number, number, number],
      b: [x1, roofY(-0.5), -0.5] as [number, number, number],
      c: [x1, roofY(-6.5), -6.5] as [number, number, number],
      d: [x0, roofY(-6.5), -6.5] as [number, number, number],
    },
  ];
  b.addMesh(buildSlopedQuadStrip(glassQuads, 0.2), b.pal.shedGlass, 0, 0, 0, 0, 0, false);

  // Raised central longitudinal clerestory ventilation monitor (z = -10.5 .. -6.5)
  const monBaseY = roofY(-10.5); // 16.483
  const monEaveY = 17.85;
  const monPeakY = 18.85;
  const monCaps = [
    {
      a: [x1, monEaveY, -10.5] as [number, number, number],
      b: [x0, monEaveY, -10.5] as [number, number, number],
      c: [x0, monPeakY, zRidge] as [number, number, number],
      d: [x1, monPeakY, zRidge] as [number, number, number],
    },
    {
      a: [x0, monEaveY, -6.5] as [number, number, number],
      b: [x1, monEaveY, -6.5] as [number, number, number],
      c: [x1, monPeakY, zRidge] as [number, number, number],
      d: [x0, monPeakY, zRidge] as [number, number, number],
    },
  ];
  b.addMesh(buildSlopedQuadStrip(monCaps, 0.22), b.pal.shedZinc);
  b.addBox(b.trimBoxes, (x0 + x1) * 0.5, monPeakY + 0.08, zRidge, x1 - x0, 0.16, 0.26);

  // Monitor clerestory side louvers & vertical iron mullions
  for (const mz of [-10.45, -6.55]) {
    b.addBox(b.glassBoxes, (x0 + x1) * 0.5, (monBaseY + monEaveY) * 0.5, mz, x1 - x0, monEaveY - monBaseY, 0.1);
  }

  // Longitudinal eave girders, purlins & cast-iron platform colonnades (zCol = -20.2 on North platform, +3.0 on Central platform)
  const zColN = -20.2;
  const zColS = 3.0;
  for (const zc of [zColN, zColS]) {
    b.ironStruts.addCoords(x0, yEave - 0.15, zc, x1, yEave - 0.15, zc, 0.16);
    b.ironStruts.addCoords(x0, yEave - 1.05, zc, x1, yEave - 1.05, zc, 0.12);
  }
  for (const pz of [-16.5, -10.5, zRidge, -6.5, -0.5]) {
    b.ironStruts.addCoords(x0, roofY(pz) - 0.12, pz, x1, roofY(pz) - 0.12, pz, 0.1);
  }

  // 9 Exposed Polonceau Roof Trusses + Eave Cast-Iron Columns
  const nBays = 8;
  for (let i = 0; i <= nBays; i++) {
    const tx = x0 + (i / nBays) * (x1 - x0);
    // Cast-iron columns grounded to platforms (y = 0.95)
    for (const zc of [zColN, zColS]) {
      b.ironStruts.addCoords(tx, 0.95, zc, tx, yEave, zc, 0.19);
      b.ironStruts.addCoords(tx, 8.6, zc, tx, yEave - 0.2, zc + (zc < zRidge ? 2.4 : -2.4), 0.1);
      if (i < nBays) {
        const nextTx = x0 + ((i + 1) / nBays) * (x1 - x0);
        b.ironStruts.addCoords(tx, yEave - 1.05, zc, nextTx, yEave - 0.15, zc, 0.08);
        b.ironStruts.addCoords(tx, yEave - 0.15, zc, nextTx, yEave - 1.05, zc, 0.08);
      }
    }

    // Polonceau truss geometry
    const topL = V(tx, yEave, zNorthEave);
    const topR = V(tx, yEave, zSouthEave);
    const topMid = V(tx, yRidge, zRidge);
    const tieMid = V(tx, 14.3, zRidge);
    const qL = V(tx, 12.85, (zColN + zRidge) * 0.5);
    const qR = V(tx, 12.85, (zColS + zRidge) * 0.5);
    const topQuarterL = V(tx, roofY((zColN + zRidge) * 0.5), (zColN + zRidge) * 0.5);
    const topQuarterR = V(tx, roofY((zColS + zRidge) * 0.5), (zColS + zRidge) * 0.5);

    b.ironStruts.add(topL, topMid, 0.14);
    b.ironStruts.add(topR, topMid, 0.14);
    b.ironStruts.addCoords(tx, yEave, zColN, qL.x, qL.y, qL.z, 0.1);
    b.ironStruts.add(qL, tieMid, 0.1);
    b.ironStruts.addCoords(tx, yEave, zColS, qR.x, qR.y, qR.z, 0.1);
    b.ironStruts.add(qR, tieMid, 0.1);
    b.ironStruts.add(qL, topQuarterL, 0.09);
    b.ironStruts.add(qR, topQuarterR, 0.09);
    b.ironStruts.add(qL, topMid, 0.075);
    b.ironStruts.add(qR, topMid, 0.075);
    b.ironStruts.add(tieMid, topMid, 0.11);
  }

  // 2 Extending Cantilevered Platform Umbrella Canopies (x = +58.0 .. +85.5)
  const cX0 = 58.0;
  const cX1 = 85.5;
  const canopies: Array<{ zCenter: number; halfW: number }> = [
    { zCenter: -17.25, halfW: 3.25 },
    { zCenter: -0.5, halfW: 4.0 },
  ];

  for (const can of canopies) {
    const zL = can.zCenter - can.halfW;
    const zR = can.zCenter + can.halfW;
    const canQuads = [
      {
        a: [cX1, 10.75, zL] as [number, number, number],
        b: [cX0, 10.75, zL] as [number, number, number],
        c: [cX0, 11.4, can.zCenter] as [number, number, number],
        d: [cX1, 11.4, can.zCenter] as [number, number, number],
      },
      {
        a: [cX0, 10.75, zR] as [number, number, number],
        b: [cX1, 10.75, zR] as [number, number, number],
        c: [cX1, 11.4, can.zCenter] as [number, number, number],
        d: [cX0, 11.4, can.zCenter] as [number, number, number],
      },
    ];
    b.addMesh(buildSlopedQuadStrip(canQuads, 0.18), b.pal.shedZinc);
    b.ironStruts.addCoords(cX0, 11.3, can.zCenter, cX1, 11.3, can.zCenter, 0.12);

    for (const cxCol of [62.5, 69.5, 76.5, 83.2]) {
      b.ironStruts.addCoords(cxCol, 0.95, can.zCenter, cxCol, 11.2, can.zCenter, 0.16);
      b.ironStruts.addCoords(cxCol, 9.2, can.zCenter, cxCol, 10.75, zL + 0.2, 0.08);
      b.ironStruts.addCoords(cxCol, 9.2, can.zCenter, cxCol, 10.75, zR - 0.2, 0.08);
    }
  }
}

function buildPlatformsTracksAndTunnelPortal(b: StationBuilder, plinthBotY: number): void {
  // 1. Yard Trackbed & Ballast Slab (x = -21.5 .. +89.0, z = -23.6 .. +23.6)
  const yardPlinthH = 0.08 - plinthBotY;
  b.addBox(b.darkBoxes, 33.75, plinthBotY + yardPlinthH * 0.5, 0, 110.5, yardPlinthH, 47.2);
  b.addBox(b.ballastBoxes, 33.75, 0.1, 0, 110.0, 0.12, 45.0);

  // 2. Passenger Platforms (y = 0.08 .. 0.95)
  const addPlatform = (x0: number, x1: number, zCenter: number, width: number): void => {
    const len = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    b.addBox(b.trimBoxes, midX, 0.52, zCenter, len, 0.88, width);
    const topGeom = new THREE.BoxGeometry(len - 0.2, 0.08, width - 0.35);
    rescaleUVs(topGeom, 0.25);
    b.addMesh(topGeom, b.pal.paving, midX, 0.96, zCenter, 0, 0, false);
  };

  // Cross Concourse Platform (cais transversal)
  addPlatform(-21.2, -14.0, -0.8, 42.0);
  // North Side Platform, Central Island Platform, South Side Platform
  addPlatform(-14.0, 85.8, -18.3, 6.8);
  addPlatform(-14.0, 85.8, -0.4, 8.0);
  addPlatform(-14.0, 85.8, 17.2, 5.8);

  // 3. Four Main Railway Tracks (2 into North Tunnel Bore, 2 into South Tunnel Bore)
  const trackZs = [-11.9, -7.3, 6.6, 11.2];
  const tx0 = -13.2;
  const tx1 = 91.5;
  const tLen = tx1 - tx0;
  const tMid = (tx0 + tx1) * 0.5;

  for (const tz of trackZs) {
    // Twin Iberian-gauge steel rails (±0.834 m)
    for (const rOff of [-0.834, 0.834]) {
      b.addBox(b.railBoxes, tMid, 0.3, tz + rOff, tLen, 0.16, 0.11);
    }
    // Instanced sleepers
    for (let sx = tx0 + 0.5; sx <= tx1 - 0.5; sx += 1.2) {
      b.addSleeper(sx, 0.2, tz);
    }
    // Buffer stop (para-choques) at platform head
    b.addBox(b.bufferBoxes, -13.5, 0.85, tz, 0.9, 1.0, 2.2);
    b.addBox(b.trimBoxes, -13.85, 0.55, tz, 0.4, 0.6, 2.4);
    // Overhead catenary contact wire
    b.ironStruts.addCoords(tx0, 6.1, tz, tx1, 6.1, tz, 0.032);
  }

  // Overhead catenary portal cross-wires at open East track yard
  for (const cx of [62.5, 73.5, 83.2]) {
    b.ironStruts.addCoords(cx, 6.4, -14.8, cx, 6.4, 14.5, 0.05);
  }

  // 4. Monumental Twin-Arched Granite Tunnel Portal (Boca do Túnel de São Bento, x = +86.0 .. +92.0)
  const pX0 = 86.0;
  const pX1 = 92.0;
  const pMidX = (pX0 + pX1) * 0.5;
  const portalW = 6.0;
  const wallH = 14.4 - plinthBotY;
  const wallMidY = plinthBotY + wallH * 0.5;

  // Flanking & central granite piers below impost level (y = plinthBotY .. 4.2) and solid outer walls
  const northWallZ = -19.35; // -24.5 .. -14.2
  const centerPierZ = -0.35; // -5.0 .. +4.3
  const southWallZ = 19.0; // +13.5 .. +24.5

  b.addBox(b.bodyBoxes, pMidX, wallMidY, -19.85, portalW, wallH, 9.3); // -24.5 .. -15.2
  b.addBox(b.bodyBoxes, pMidX, wallMidY, -0.35, portalW, wallH, 7.3); // -4.0 .. +3.3
  b.addBox(b.bodyBoxes, pMidX, wallMidY, 19.5, portalW, wallH, 10.0); // +14.5 .. +24.5

  // Lower pier aprons between the solid walls and the tunnel arches (y = plinthBotY .. 4.2)
  const lowH = 4.2 - plinthBotY;
  const lowMidY = plinthBotY + lowH * 0.5;
  b.addBox(b.bodyBoxes, pMidX, lowMidY, -14.7, portalW, lowH, 1.0);
  b.addBox(b.bodyBoxes, pMidX, lowMidY, -4.5, portalW, lowH, 1.0);
  b.addBox(b.bodyBoxes, pMidX, lowMidY, 3.8, portalW, lowH, 1.0);
  b.addBox(b.bodyBoxes, pMidX, lowMidY, 14.0, portalW, lowH, 1.0);

  // Two Semicircular Arched Tunnel Bores (z = -9.6 and z = +8.9, archW = 9.2, impostY = 4.2, crownY = 8.8)
  const westRot = -Math.PI / 2;
  for (const tz of [-9.6, 8.9]) {
    // Arch spandrel wall spanning 11.2 m (y = 4.2 .. 13.4, depth = 6.0 m along X)
    b.addMesh(
      createArchSpandrelGeometry(11.2, 13.4, 9.2, 4.2, portalW),
      b.pal.graniteBody,
      pMidX,
      0,
      tz,
      westRot
    );
    // Projecting molded stone archivolt & keystone on West portal face
    b.addMesh(createArchRingGeometry(4.6, 5.4, 0.65), b.pal.graniteTrim, pX0 - 0.14, 4.2, tz, westRot);
    b.addBox(b.trimBoxes, pX0 - 0.25, 9.2, tz, 0.72, 1.15, 0.85);

    // Deep pitch-dark tunnel vault & rear seal
    const vault = new THREE.CylinderGeometry(4.56, 4.56, portalW - 0.1, 18, 1, false, 0, Math.PI);
    vault.rotateZ(Math.PI / 2);
    vault.rotateY(Math.PI / 2);
    b.addMesh(vault, b.pal.recessDark, pMidX, 4.2, tz, westRot, 0, false);
    b.addBox(b.recessBoxes, pX1 - 0.25, 4.5, tz, 0.4, 8.8, 9.2);
  }

  // Granite portal pilasters, crowning entablature, balustrade & commemorative plaque
  for (const pz of [-23.8, -15.0, -4.2, 3.5, 14.2, 23.8]) {
    b.addBox(b.trimBoxes, pX0 - 0.18, 6.8, pz, 0.55, 13.6, 1.15);
  }
  b.addBox(b.trimBoxes, pMidX - 0.15, 13.65, 0, portalW + 0.9, 0.85, 49.6);
  b.addBox(b.trimBoxes, pX0 - 0.25, 14.85, 0, 0.65, 0.26, 49.0);
  for (let bz = -23.5; bz <= 23.5; bz += 0.85) {
    if (
      Math.abs(bz - northWallZ) < 0.1 ||
      Math.abs(bz - centerPierZ) < 0.1 ||
      Math.abs(bz - southWallZ) < 0.1
    ) {
      continue;
    }
    b.addBaluster(pX0 - 0.25, 14.08, bz, 0.72, 0.74);
  }
  b.addBox(b.trimBoxes, pX0 - 0.25, 11.1, -0.35, 0.45, 2.2, 3.2);
}

// ---------- PUBLIC API / EXPORTS

export function buildSaoBento(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61015, 41.14560, terrain, 0.16);
  g.name = 'estacao-sao-bento';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, -41.4, -34.0),
    localTerrainDeltaY(g, terrain, -41.4, 34.0),
    localTerrainDeltaY(g, terrain, -30.0, 34.0),
    localTerrainDeltaY(g, terrain, 0.0, 34.0),
    localTerrainDeltaY(g, terrain, 45.0, 34.0),
    localTerrainDeltaY(g, terrain, 88.0, 34.0),
    localTerrainDeltaY(g, terrain, 88.0, -34.0)
  );
  const plinthBotY = Math.min(-2.6, minLocalDeltaY - 1.4);

  const pal = createPalette(m);
  const b = new StationBuilder(g, pal);

  buildTerraceAndStaircases(b, plinthBotY);
  buildCentralConcourse(b, plinthBotY);
  buildCornerPavilion(b, -1, plinthBotY);
  buildCornerPavilion(b, 1, plinthBotY);
  buildLateralWingsAndGalleries(b, plinthBotY);
  buildTrainShedAndCanopies(b);
  buildPlatformsTracksAndTunnelPortal(b, plinthBotY);

  b.finalize();
  return g;
}
