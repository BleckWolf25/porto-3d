/**
 * @file camaraAliados.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Câmara Municipal do Porto (Paços do Concelho) and Avenida dos Aliados.
 *
 * @description
 * Builds the 1920–1957 Beaux-Arts granite palace anchored to terrain: isosceles-trapezoid plan
 * enclosing two hollow interior courtyards; 5-tier South main facade with rusticated arches,
 * Atlantes-supported Balcony of Honor, paired-column loggia, Baroque oval oculi, 22-arch
 * Caryatid attic gallery, urn-crowned balustrade, and French slate mansards; detailed 7-bay
 * diagonal side walls and North Trindade rear facade; 70 m Carillon Bell Tower with triple-lancet
 * shaft, clock story, open corner-columned belfry, and verdigris-green copper cupola; plus
 * Monument to Almeida Garrett, continuous terrain-conforming tapered Aliados esplanade with Siza
 * Vieira's stepped reflecting pool and cascade, and D. Pedro IV equestrian monument in Praça da
 * Liberdade.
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

interface AliadosPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  slateMansard: THREE.MeshStandardMaterial;
  copperDome: THREE.MeshStandardMaterial;
  copperRib: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  bronze: THREE.Material;
  ironWork: THREE.Material;
  clockDial: THREE.Material;
  paving: THREE.Material;
  poolWater: THREE.MeshStandardMaterial;
  weirStone: THREE.MeshStandardMaterial;
  trunk: THREE.Material;
  leaf: THREE.Material;
}

class PalaceBuilder {
  public readonly root: THREE.Group;
  public readonly pal: AliadosPalette;
  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly bronzeBoxes: BoxItem[] = [];
  public readonly weirBoxes: BoxItem[] = [];

  public readonly ironStruts = new StrutBatch();
  public readonly mullionStruts = new StrutBatch();
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly urnMatrices: THREE.Matrix4[] = [];
  public readonly columnMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: AliadosPalette) {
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

  public addUrn(x: number, yBottom: number, z: number, height = 1.6, radiusScale = 0.52): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.urnMatrices.push(this.dummy.matrix.clone());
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
      [this.weirBoxes, this.pal.weirStone, true],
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

    if (this.columnMatrices.length > 0) {
      const colInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.88, 1.04, 1, 12),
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
    const mullions = this.mullionStruts.build(this.pal.ironWork, 4);
    mullions.castShadow = false;
    this.root.add(mullions);
  }
}

// ---------- CONSTANTS

const Z_SOUTH = 12.5;
const Z_NORTH = -18.5;
const HALF_W_SOUTH = 34.0;
const HALF_W_NORTH = 29.0;
const SIDE_DX = HALF_W_SOUTH - HALF_W_NORTH;
const SIDE_DZ = Z_SOUTH - Z_NORTH;
const SIDE_ANGLE = Math.atan2(SIDE_DX, SIDE_DZ);

const COURT_X0 = 8.5;
const COURT_X1 = 21.5;
const COURT_Z_NORTH = -10.0;
const COURT_Z_SOUTH = 4.0;

// ---------- HELPER FUNCTIONS

function createPalette(m: CityMaterials): AliadosPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#ccc4b6');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#dfd8ca');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#968e82');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#eae4d9');
  plasterWall.roughness = 0.84;

  const slateMansard = m.slateRoof.clone();
  slateMansard.color.set('#55606b');
  slateMansard.roughness = 0.64;
  slateMansard.side = THREE.DoubleSide;

  const copperDome = new THREE.MeshStandardMaterial({
    color: '#73ab9a',
    roughness: 0.44,
    metalness: 0.28,
  });

  const copperRib = new THREE.MeshStandardMaterial({
    color: '#5a8c7d',
    roughness: 0.48,
    metalness: 0.34,
  });

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#1f2c37');
  windowGlass.roughness = 0.24;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#171615',
    roughness: 0.94,
    metalness: 0.04,
  });

  const poolWater = m.riverWater.clone();
  poolWater.color.set('#265e68');
  poolWater.roughness = 0.26;
  poolWater.metalness = 0.08;
  poolWater.envMapIntensity = 0.38;

  const weirStone = m.darkGranite.clone();
  weirStone.color.set('#4c4a46');
  weirStone.roughness = 0.62;
  weirStone.metalness = 0.12;

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    slateMansard,
    copperDome,
    copperRib,
    windowGlass,
    recessDark,
    bronze: m.bronze,
    ironWork: m.wroughtIron,
    clockDial: m.clockDial,
    paving: m.calcada,
    poolWater,
    weirStone,
    trunk: m.palmTrunk,
    leaf: m.palmLeaf,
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

function createCopperCupolaGeometry(baseR: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(baseR, 0.0),
    new THREE.Vector2(baseR * 0.96, height * 0.24),
    new THREE.Vector2(baseR * 0.82, height * 0.55),
    new THREE.Vector2(baseR * 0.54, height * 0.82),
    new THREE.Vector2(baseR * 0.24, height * 0.95),
    new THREE.Vector2(baseR * 0.12, height),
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

function createMultiArchArcadeGeometry(
  totalW: number,
  totalH: number,
  archCount: number,
  archW: number,
  impostY: number,
  depth: number
): THREE.BufferGeometry {
  const hw = totalW * 0.5;
  const span = totalW / archCount;
  const r = archW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  for (let i = 0; i < archCount; i++) {
    const cx = -hw + (i + 0.5) * span;
    shape.lineTo(cx - r, 0);
    shape.lineTo(cx - r, impostY);
    shape.absarc(cx, impostY, r, Math.PI, 0, true);
    shape.lineTo(cx + r, 0);
  }
  shape.lineTo(hw, 0);
  shape.lineTo(hw, totalH);
  shape.lineTo(-hw, totalH);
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

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geom.translate(0, 0, -depth * 0.5);
  rescaleUVs(geom, 0.18);
  return geom;
}

function createTrapezoidFloorExtrusion(
  outerXZ: Array<[number, number]>,
  holesXZ: Array<Array<[number, number]>>,
  height: number,
  uvScale = 0.08
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(outerXZ[0][0], -outerXZ[0][1]);
  for (let i = 1; i < outerXZ.length; i++) {
    shape.lineTo(outerXZ[i][0], -outerXZ[i][1]);
  }
  shape.closePath();

  for (const hPts of holesXZ) {
    const hole = new THREE.Path();
    hole.moveTo(hPts[0][0], -hPts[0][1]);
    for (let i = 1; i < hPts.length; i++) {
      hole.lineTo(hPts[i][0], -hPts[i][1]);
    }
    hole.closePath();
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geom.rotateX(-Math.PI / 2);
  rescaleUVs(geom, uvScale);
  return geom;
}

function buildMansardSlopesGeometry(
  slopes: Array<{
    a: [number, number, number];
    b: [number, number, number];
    c: [number, number, number];
    d: [number, number, number];
  }>,
  uvScale = 0.18
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  for (const q of slopes) {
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
    uvs.push(0, 0, uLen, 0, uLen * 0.85, vLen, 0, 0, uLen * 0.85, vLen, uLen * 0.15, vLen);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function addSculptedFigure(
  b: PalaceBuilder,
  ox: number,
  oyBottom: number,
  oz: number,
  faceRotY: number,
  lx: number,
  lz: number,
  heightScale = 1.0,
  withRaisedArms = true
): void {
  const s = heightScale;
  b.addFaceBox(b.trimBoxes, ox, oyBottom, oz, faceRotY, lx, 0.2 * s, lz, 0.86 * s, 0.4 * s, 0.65 * s);
  b.addFaceBox(b.trimBoxes, ox, oyBottom, oz, faceRotY, lx, 1.3 * s, lz, 0.62 * s, 1.8 * s, 0.48 * s);
  b.addFaceBox(b.trimBoxes, ox, oyBottom, oz, faceRotY, lx, 2.55 * s, lz, 0.72 * s, 0.85 * s, 0.46 * s);
  b.addFaceBox(b.trimBoxes, ox, oyBottom, oz, faceRotY, lx, 3.22 * s, lz, 0.36 * s, 0.42 * s, 0.36 * s);
  if (withRaisedArms) {
    b.addFaceBox(b.trimBoxes, ox, oyBottom, oz, faceRotY, lx - 0.38 * s, 3.05 * s, lz + 0.06, 0.18 * s, 0.8 * s, 0.24 * s);
    b.addFaceBox(b.trimBoxes, ox, oyBottom, oz, faceRotY, lx + 0.38 * s, 3.05 * s, lz + 0.06, 0.18 * s, 0.8 * s, 0.24 * s);
    b.addFaceBox(b.trimBoxes, ox, oyBottom, oz, faceRotY, lx, 3.55 * s, lz + 0.04, 0.92 * s, 0.32 * s, 0.64 * s);
  }
}

function addFramedRectWindow(
  b: PalaceBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  ly: number,
  lz: number,
  w: number,
  h: number,
  cols = 2,
  rows = 3
): void {
  const ft = 0.22;
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.03, w, h, 0.14);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + ft * 0.5), ly, lz + 0.08, ft, h + 0.22, 0.22);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + ft * 0.5), ly, lz + 0.08, ft, h + 0.22, 0.22);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly - (h * 0.5 + 0.13), lz + 0.12, w + ft * 2.4, 0.26, 0.3);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly + (h * 0.5 + 0.14), lz + 0.14, w + ft * 2.5, 0.3, 0.34);

  const mZ = lz + 0.1;
  for (let c = 1; c < cols; c++) {
    const ux = lx - w * 0.5 + (c / cols) * w;
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, ux, ly - h * 0.48, mZ, ux, ly + h * 0.48, mZ, 0.03);
  }
  for (let r = 1; r < rows; r++) {
    const uy = ly - h * 0.5 + (r / rows) * h;
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - w * 0.48, uy, mZ, lx + w * 0.48, uy, mZ, 0.03);
  }
}

function addArchedWallOpening(
  b: PalaceBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  sillY: number,
  impostY: number,
  lz: number,
  w: number,
  isDarkRecess = false
): void {
  const r = w * 0.5;
  const rectH = impostY - sillY;
  const rectMidY = sillY + rectH * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (px: number, py: number, pz: number): THREE.Vector3 =>
    V(ox + px * c + pz * s, oy + py, oz - px * s + pz * c);

  const backing = isDarkRecess ? b.recessBoxes : b.glassBoxes;
  b.addFaceBox(backing, ox, oy, oz, faceRotY, lx, rectMidY, lz + 0.03, w, rectH, 0.16);

  const archFill = new THREE.CylinderGeometry(r, r, 0.14, 14, 1, false, 0, Math.PI);
  archFill.rotateZ(Math.PI / 2);
  archFill.rotateY(Math.PI / 2);
  const afPos = toWorld(lx, impostY, lz + 0.03);
  b.addMesh(
    archFill,
    isDarkRecess ? b.pal.recessDark : b.pal.windowGlass,
    afPos.x,
    afPos.y,
    afPos.z,
    faceRotY,
    0,
    false
  );

  const spPos = toWorld(lx, sillY, lz + 0.12);
  b.addMesh(
    createArchSpandrelGeometry(w + 0.65, rectH + r + 0.5, w, rectH, 0.24),
    b.pal.graniteBody,
    spPos.x,
    spPos.y,
    spPos.z,
    faceRotY
  );

  const ringPos = toWorld(lx, impostY, lz + 0.19);
  b.addMesh(createArchRingGeometry(r, r + 0.36, 0.28), b.pal.graniteTrim, ringPos.x, ringPos.y, ringPos.z, faceRotY);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, impostY + r + 0.22, lz + 0.24, 0.44, 0.58, 0.3);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (r + 0.15), rectMidY, lz + 0.14, 0.3, rectH, 0.24);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (r + 0.15), rectMidY, lz + 0.14, 0.3, rectH, 0.24);

  const mZ = lz + 0.1;
  for (const frac of [-0.26, 0, 0.26]) {
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx + w * frac, sillY + 0.08, mZ, lx + w * frac, impostY, mZ, 0.032);
  }
  b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - r + 0.05, impostY, mZ, lx + r - 0.05, impostY, mZ, 0.036);
}

function buildMainTrapezoidStructure(b: PalaceBuilder, plinthBotY: number): void {
  const outerXZ: Array<[number, number]> = [
    [-HALF_W_SOUTH, Z_SOUTH],
    [HALF_W_SOUTH, Z_SOUTH],
    [HALF_W_NORTH, Z_NORTH],
    [-HALF_W_NORTH, Z_NORTH],
  ];
  const courtHoles: Array<Array<[number, number]>> = [
    [
      [-COURT_X1, COURT_Z_SOUTH],
      [-COURT_X1, COURT_Z_NORTH],
      [-COURT_X0, COURT_Z_NORTH],
      [-COURT_X0, COURT_Z_SOUTH],
    ],
    [
      [COURT_X0, COURT_Z_SOUTH],
      [COURT_X0, COURT_Z_NORTH],
      [COURT_X1, COURT_Z_NORTH],
      [COURT_X1, COURT_Z_SOUTH],
    ],
  ];

  const plinthH = 0.4 - plinthBotY;
  b.addMesh(
    createTrapezoidFloorExtrusion(
      outerXZ.map(([x, z]): [number, number] => [x * 1.01, z + (z > 0 ? 0.35 : -0.35)]),
      courtHoles,
      plinthH,
      0.08
    ),
    b.pal.graniteDark,
    0,
    plinthBotY,
    0
  );
  b.addMesh(createTrapezoidFloorExtrusion(outerXZ, courtHoles, 20.8, 0.07), b.pal.graniteBody, 0, 0, 0);

  for (const xSign of [-1, 1]) {
    b.addBox(b.darkBoxes, xSign * 15.0, 1.8, -3.0, 13.4, 0.4, 14.4);
  }
  const roofDeckXZ: Array<[number, number]> = [
    [-30.6, 10.2],
    [30.6, 10.2],
    [25.8, -15.3],
    [-25.8, -15.3],
  ];
  b.addMesh(createTrapezoidFloorExtrusion(roofDeckXZ, courtHoles, 0.45, 0.1), b.pal.graniteDark, 0, 25.85, 0);

  for (const xSign of [-1, 1]) {
    const cxMid = xSign * 15.0;
    b.addBox(b.bodyBoxes, xSign * (COURT_X0 - 0.5), 23.5, -3.0, 1.0, 5.4, 14.8);
    b.addBox(b.bodyBoxes, xSign * (COURT_X1 + 0.5), 23.5, -3.0, 1.0, 5.4, 14.8);
    b.addBox(b.bodyBoxes, cxMid, 23.5, COURT_Z_NORTH - 0.5, 14.0, 5.4, 1.0);
    b.addBox(b.bodyBoxes, cxMid, 23.5, COURT_Z_SOUTH + 0.5, 14.0, 5.4, 1.0);

    for (const wz of [-6.8, -3.0, 0.8]) {
      b.addBox(b.glassBoxes, xSign * COURT_X0, 12.0, wz, 0.18, 3.6, 1.8);
      b.addBox(b.glassBoxes, xSign * COURT_X1, 12.0, wz, 0.18, 3.6, 1.8);
      b.addBox(b.glassBoxes, xSign * COURT_X0, 17.6, wz, 0.18, 2.2, 1.6);
      b.addBox(b.glassBoxes, xSign * COURT_X1, 17.6, wz, 0.18, 2.2, 1.6);
    }
  }

  for (const [yBand, hBand, outPad] of [
    [8.45, 0.62, 0.55],
    [16.3, 0.52, 0.45],
    [20.45, 0.72, 0.75],
  ] as Array<[number, number, number]>) {
    const bandXZ: Array<[number, number]> = [
      [-HALF_W_SOUTH - outPad, Z_SOUTH + outPad],
      [HALF_W_SOUTH + outPad, Z_SOUTH + outPad],
      [HALF_W_NORTH + outPad, Z_NORTH - outPad],
      [-HALF_W_NORTH - outPad, Z_NORTH - outPad],
    ];
    b.addMesh(
      createTrapezoidFloorExtrusion(bandXZ, courtHoles, hBand, 0.1),
      b.pal.graniteTrim,
      0,
      yBand - hBand * 0.5,
      0
    );
  }

  const mansardSlopes = [
    {
      a: [-34.0, 20.8, 12.5] as [number, number, number],
      b: [-27.5, 20.8, 12.5] as [number, number, number],
      c: [-27.5, 26.2, 10.2] as [number, number, number],
      d: [-30.6, 26.2, 10.2] as [number, number, number],
    },
    {
      a: [27.5, 20.8, 12.5] as [number, number, number],
      b: [34.0, 20.8, 12.5] as [number, number, number],
      c: [30.6, 26.2, 10.2] as [number, number, number],
      d: [27.5, 26.2, 10.2] as [number, number, number],
    },
    {
      a: [34.0, 20.8, 12.5] as [number, number, number],
      b: [29.0, 20.8, -18.5] as [number, number, number],
      c: [25.8, 26.2, -15.3] as [number, number, number],
      d: [30.6, 26.2, 10.2] as [number, number, number],
    },
    {
      a: [29.0, 20.8, -18.5] as [number, number, number],
      b: [-29.0, 20.8, -18.5] as [number, number, number],
      c: [-25.8, 26.2, -15.3] as [number, number, number],
      d: [25.8, 26.2, -15.3] as [number, number, number],
    },
    {
      a: [-29.0, 20.8, -18.5] as [number, number, number],
      b: [-34.0, 20.8, 12.5] as [number, number, number],
      c: [-30.6, 26.2, 10.2] as [number, number, number],
      d: [-25.8, 26.2, -15.3] as [number, number, number],
    },
  ];
  b.addMesh(buildMansardSlopesGeometry(mansardSlopes, 0.2), b.pal.slateMansard);
}

function buildSouthPrincipalFacade(b: PalaceBuilder, plinthBotY: number): void {
  const fz = Z_SOUTH;
  const frontRot = 0;

  // 1. Ceremonial Granite Terrace Apron & Entrance Steps (z = +12.5 .. +17.2)
  const terraceH = 0.4 - plinthBotY;
  b.addBox(b.darkBoxes, 0, plinthBotY + terraceH * 0.5, fz + 1.4, 68.8, terraceH, 2.8);
  b.addBox(b.trimBoxes, 0, 0.42, fz + 1.4, 69.2, 0.24, 3.0);

  for (let s = 0; s < 5; s++) {
    const top = 0.4 - (s + 1) * 0.14;
    const h = top - plinthBotY;
    b.addBox(b.trimBoxes, 0, plinthBotY + h * 0.5, fz + 2.9 + s * 0.48, 11.5 + s * 0.6, h, 0.52);
  }

  // 2. Ground Floor Rusticated Piers, End Risalits, 6 Arches & Atlantes-Supported Portal
  const colClusterXs = [-26.2, -20.75, -15.25, -9.8, 9.8, 15.25, 20.75, 26.2];
  for (let ry = 0.9; ry <= 7.8; ry += 0.66) {
    for (const cx of colClusterXs) {
      b.addBox(b.darkBoxes, cx, ry, fz + 0.06, 1.9, 0.28, 0.16);
    }
    for (const xSign of [-1, 1]) {
      b.addBox(b.darkBoxes, xSign * 30.8, ry, fz + 0.72, 6.2, 0.28, 0.14);
      b.addBox(b.darkBoxes, xSign * 2.9, ry, fz + 0.72, 2.1, 0.28, 0.14);
    }
  }

  for (const xSign of [-1, 1]) {
    const rx = xSign * 30.8;
    b.addBox(b.bodyBoxes, rx, 10.4, fz + 0.35, 6.4, 20.8, 0.72);
    b.addBox(b.trimBoxes, rx - 2.6, 10.4, fz + 0.68, 0.9, 20.8, 0.28);
    b.addBox(b.trimBoxes, rx + 2.6, 10.4, fz + 0.68, 0.9, 20.8, 0.28);
    addFramedRectWindow(b, 0, 0, fz + 0.7, frontRot, rx, 4.4, 0, 2.3, 4.4, 2, 3);
    addFramedRectWindow(b, 0, 0, fz + 0.7, frontRot, rx, 12.4, 0, 2.5, 5.1, 3, 4);
    addFramedRectWindow(b, 0, 0, fz + 0.7, frontRot, rx, 18.2, 0, 2.2, 2.2, 2, 2);
  }

  const wingBays = [-23.5, -18.0, -12.5, 12.5, 18.0, 23.5];
  for (const bx of wingBays) {
    addArchedWallOpening(b, 0, 0, fz, frontRot, bx, 0.9, 5.4, 0.0, 3.0, false);
    b.addBox(b.trimBoxes, bx, 0.65, fz + 0.16, 3.4, 0.45, 0.36);
  }

  b.addBox(b.bodyBoxes, 0, 10.4, fz + 0.35, 8.6, 20.8, 0.72);
  addArchedWallOpening(b, 0, 0, fz + 0.68, frontRot, 0, 0.4, 5.1, 0.0, 3.4, true);
  b.addBox(b.bronzeBoxes, 0, 2.6, fz + 0.62, 2.4, 4.2, 0.25);

  for (const ax of [-2.85, 2.85]) {
    b.addBox(b.trimBoxes, ax, 2.4, fz + 1.05, 1.15, 4.0, 0.95);
    addSculptedFigure(b, 0, 4.4, fz + 1.05, frontRot, ax, 0, 1.08, true);
  }
  b.addBox(b.trimBoxes, 0, 8.55, fz + 1.25, 7.6, 0.48, 1.65);
  b.addBox(b.trimBoxes, 0, 9.75, fz + 1.95, 7.6, 0.24, 0.42);
  for (let bx = -3.3; bx <= 3.3; bx += 0.66) {
    b.addBaluster(bx, 8.8, fz + 1.95, 0.85, 0.76);
  }

  // 3. 2nd & 3rd Floor Noble Loggia Colonnade & Paired Columns (y = 8.8 .. 16.1)
  for (const xSign of [-1, 1]) {
    b.addBox(b.darkBoxes, xSign * 18.0, 12.4, fz - 0.35, 18.0, 6.8, 0.9);
  }
  for (const bx of wingBays) {
    addFramedRectWindow(b, 0, 0, fz - 0.1, frontRot, bx, 12.6, 0, 2.8, 5.0, 3, 4);
    b.addBox(b.trimBoxes, bx, 9.25, fz + 0.25, 3.8, 0.9, 0.42);
  }
  for (const cx of colClusterXs) {
    b.addBox(b.trimBoxes, cx, 9.05, fz + 0.48, 1.85, 0.62, 0.9);
    b.addColumn(cx - 0.45, 9.35, fz + 0.55, 0.34, 6.2);
    b.addColumn(cx + 0.45, 9.35, fz + 0.55, 0.34, 6.2);
    b.addBox(b.trimBoxes, cx, 15.75, fz + 0.48, 1.95, 0.52, 0.9);
  }

  addFramedRectWindow(b, 0, 0, fz + 0.68, frontRot, 0, 12.0, 0, 2.4, 4.4, 2, 4);
  b.addMesh(createArchRingGeometry(1.45, 1.95, 0.35), b.pal.graniteTrim, 0, 14.55, fz + 0.85, frontRot);
  b.addBox(b.trimBoxes, -1.9, 12.5, fz + 0.78, 0.65, 6.4, 0.38);
  b.addBox(b.trimBoxes, 1.9, 12.5, fz + 0.78, 0.65, 6.4, 0.38);
  const crestShield = new THREE.CylinderGeometry(0.68, 0.68, 0.25, 16);
  crestShield.rotateX(Math.PI / 2);
  b.addMesh(crestShield, b.pal.graniteTrim, 0, 14.8, fz + 0.85, frontRot);

  // 4. 4th Floor Baroque Oval Oculi Mezzanine (y = 16.5 .. 20.4)
  for (const bx of wingBays) {
    const bezel = new THREE.TorusGeometry(0.95, 0.2, 10, 20);
    bezel.scale(1.4, 0.94, 1.0);
    b.addMesh(bezel, b.pal.graniteTrim, bx, 18.35, fz + 0.22, frontRot);

    const oGlass = new THREE.CircleGeometry(0.84, 18);
    oGlass.scale(1.38, 0.92, 1.0);
    b.addMesh(oGlass, b.pal.windowGlass, bx, 18.35, fz + 0.12, frontRot, 0, false);

    b.addBox(b.trimBoxes, bx, 19.32, fz + 0.26, 0.45, 0.45, 0.28);
    b.addBox(b.trimBoxes, bx - 1.55, 18.2, fz + 0.2, 0.42, 1.2, 0.24);
    b.addBox(b.trimBoxes, bx + 1.55, 18.2, fz + 0.2, 0.42, 1.2, 0.24);
  }
  b.addBox(b.trimBoxes, 0, 18.3, fz + 0.75, 4.6, 2.2, 0.35);

  for (let mx = -33.5; mx <= 33.5; mx += 1.35) {
    b.addBox(b.trimBoxes, mx, 19.95, fz + 0.45, 0.26, 0.55, 0.55);
  }

  // 5. 5th Floor Beaux-Arts Attic Arcade, 12 Caryatids & Urn-Crowned Balustrade (y = 20.8 .. 29.4)
  b.addBox(b.bodyBoxes, 0, 23.4, fz - 2.2, 55.2, 5.2, 4.8);
  b.addBox(b.recessBoxes, 0, 23.1, fz - 0.55, 54.0, 4.0, 0.25);

  for (const bx of wingBays) {
    b.addMesh(
      createMultiArchArcadeGeometry(5.1, 4.8, 3, 1.02, 3.25, 0.48),
      b.pal.graniteBody,
      bx,
      20.8,
      fz - 0.15,
      frontRot
    );
  }
  b.addMesh(
    createMultiArchArcadeGeometry(7.2, 4.8, 4, 1.08, 3.25, 0.48),
    b.pal.graniteBody,
    0,
    20.8,
    fz - 0.15,
    frontRot
  );

  const caryatidXs = [-27.2, -26.3, -20.75, -15.25, -9.75, -4.5, 4.5, 9.75, 15.25, 20.75, 26.3, 27.2];
  for (let i = 0; i < caryatidXs.length; i++) {
    const cx = caryatidXs[i];
    const isOuterDouble = Math.abs(Math.abs(cx) - 27.2) < 0.1;
    b.addBox(b.trimBoxes, cx, 21.4, fz + 0.18, 0.92, 1.2, 0.72);
    addSculptedFigure(b, 0, 22.0, fz + 0.22, frontRot, cx, 0, 1.05, true);
    if (!isOuterDouble) {
      b.addBox(b.trimBoxes, cx, 27.15, fz - 0.05, 0.92, 1.45, 0.72);
      b.addUrn(cx, 27.88, fz - 0.05, 1.55, 0.5);
    }
  }

  b.addBox(b.trimBoxes, 0, 26.05, fz - 0.05, 56.2, 0.85, 1.25);
  b.addBox(b.trimBoxes, 0, 27.65, fz - 0.05, 55.4, 0.24, 0.5);
  for (let bz = -26.0; bz <= 26.0; bz += 0.72) {
    if (caryatidXs.some((cx) => Math.abs(bz - cx) < 0.58)) continue;
    b.addBaluster(bz, 26.48, fz - 0.05, 1.08, 0.84);
  }
}

function buildSideAndRearFacades(b: PalaceBuilder): void {
  // 1. West & East Diagonal Trapezoid Sides (7 rhythmic bays across 4 stories)
  const bayTs = [-11.8, -7.9, -4.0, 0.0, 4.0, 7.9, 11.8];
  const sideWalls: Array<{ midX: number; midZ: number; rotY: number }> = [
    {
      midX: -(HALF_W_SOUTH + HALF_W_NORTH) * 0.5,
      midZ: (Z_SOUTH + Z_NORTH) * 0.5,
      rotY: -Math.PI / 2 - SIDE_ANGLE,
    },
    {
      midX: (HALF_W_SOUTH + HALF_W_NORTH) * 0.5,
      midZ: (Z_SOUTH + Z_NORTH) * 0.5,
      rotY: Math.PI / 2 + SIDE_ANGLE,
    },
  ];

  for (const sw of sideWalls) {
    for (let i = 0; i < bayTs.length; i++) {
      const lx = bayTs[i];
      if (i === 3) {
        b.addFaceBox(b.recessBoxes, sw.midX, 0, sw.midZ, sw.rotY, lx, 2.2, 0.04, 2.4, 4.4, 0.22);
        b.addFaceBox(b.trimBoxes, sw.midX, 0, sw.midZ, sw.rotY, lx, 4.65, 0.16, 3.1, 0.52, 0.35);
      } else {
        addFramedRectWindow(b, sw.midX, 0, sw.midZ, sw.rotY, lx, 4.4, 0, 1.9, 3.8, 2, 3);
      }
      addFramedRectWindow(b, sw.midX, 0, sw.midZ, sw.rotY, lx, 12.4, 0, 2.0, 4.6, 2, 4);
      addFramedRectWindow(b, sw.midX, 0, sw.midZ, sw.rotY, lx, 18.2, 0, 1.9, 2.1, 2, 2);
      if (i < bayTs.length - 1) {
        const px = (lx + bayTs[i + 1]) * 0.5;
        b.addFaceBox(b.trimBoxes, sw.midX, 0, sw.midZ, sw.rotY, px, 14.2, 0.12, 0.55, 11.4, 0.26);
        for (let ry = 0.9; ry <= 7.8; ry += 0.66) {
          b.addFaceBox(b.darkBoxes, sw.midX, 0, sw.midZ, sw.rotY, px, ry, 0.04, 1.4, 0.28, 0.14);
        }
      }
    }
    for (const dx of [-8.0, 0.0, 8.0]) {
      b.addFaceBox(b.bodyBoxes, sw.midX, 20.8, sw.midZ, sw.rotY, dx, 2.0, -1.2, 2.6, 3.4, 2.4);
      b.addFaceBox(b.glassBoxes, sw.midX, 20.8, sw.midZ, sw.rotY, dx, 2.0, -0.02, 1.6, 2.2, 0.16);
    }
  }

  // 2. North Rear Facade facing Praça da Trindade (z = -18.5, width = 58.0 m)
  const nz = Z_NORTH;
  const northRot = Math.PI;
  const rearPortalXs = [-4.2, 0.0, 4.2];
  for (const bx of rearPortalXs) {
    addArchedWallOpening(b, 0, 0, nz, northRot, -bx, 0.6, 4.8, 0.0, 2.7, true);
    addFramedRectWindow(b, 0, 0, nz, northRot, -bx, 12.4, 0, 2.1, 4.6, 2, 4);
    addFramedRectWindow(b, 0, 0, nz, northRot, -bx, 18.2, 0, 1.9, 2.1, 2, 2);
  }
  const rearFlankXs = [-24.0, -19.0, -14.0, -9.2, 9.2, 14.0, 19.0, 24.0];
  for (const bx of rearFlankXs) {
    addFramedRectWindow(b, 0, 0, nz, northRot, -bx, 4.4, 0, 1.9, 3.8, 2, 3);
    addFramedRectWindow(b, 0, 0, nz, northRot, -bx, 12.4, 0, 2.0, 4.6, 2, 4);
    addFramedRectWindow(b, 0, 0, nz, northRot, -bx, 18.2, 0, 1.9, 2.1, 2, 2);
  }
  const rearPierXs = [-26.8, -21.5, -16.5, -11.6, -6.7, 6.7, 11.6, 16.5, 21.5, 26.8];
  for (const px of rearPierXs) {
    for (let ry = 0.9; ry <= 7.8; ry += 0.66) {
      b.addBox(b.darkBoxes, px, ry, nz - 0.04, 1.5, 0.28, 0.14);
    }
    b.addBox(b.trimBoxes, px, 14.2, nz - 0.08, 0.55, 11.4, 0.22);
  }

  const rearPedXs = [-28.4, -19.0, -9.5, 0, 9.5, 19.0, 28.4];
  b.addBox(b.trimBoxes, 0, 21.65, nz + 0.15, 57.6, 0.24, 0.45);
  for (let bx = -27.5; bx <= 27.5; bx += 0.85) {
    if (rearPedXs.some((px) => Math.abs(bx - px) < 0.6)) continue;
    b.addBaluster(bx, 20.8, nz + 0.15, 0.85, 0.78);
  }
  for (const px of rearPedXs) {
    b.addBox(b.trimBoxes, px, 21.45, nz + 0.15, 0.85, 1.3, 0.65);
    b.addUrn(px, 22.1, nz + 0.15, 1.2, 0.42);
  }
}

function buildCarillonBellTower(b: PalaceBuilder): void {
  const tz = 5.8;
  const shaftW = 11.4;
  const halfS = shaftW * 0.5;

  // 1. Lower Vertical Triple-Lancet Tower Shaft (y = 26.2 .. 43.6)
  b.addBox(b.bodyBoxes, 0, 34.9, tz, shaftW, 17.4, shaftW);
  b.addBox(b.trimBoxes, 0, 26.9, tz, shaftW + 0.65, 1.2, shaftW + 0.65);
  b.addBox(b.trimBoxes, 0, 43.35, tz, shaftW + 0.9, 0.75, shaftW + 0.9);

  b.addBox(b.trimBoxes, -1.65, 27.55, tz + halfS + 0.18, 3.6, 0.28, 0.36, 0, 0.38);
  b.addBox(b.trimBoxes, 1.65, 27.55, tz + halfS + 0.18, 3.6, 0.28, 0.36, 0, -0.38);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.addBox(b.trimBoxes, sx * (halfS - 0.45), 35.1, tz + sz * (halfS - 0.45), 1.45, 16.4, 1.45);
    }
  }
  for (let side = 0; side < 4; side++) {
    const faceRot = side * (Math.PI / 2);
    for (const lx of [-1.85, 0.0, 1.85]) {
      addArchedWallOpening(b, 0, 0, tz, faceRot, lx, 29.5, 40.6, halfS, 1.15, false);
    }
  }

  // 2. Clock Story & Corbeled Observation Balcony (y = 43.6 .. 52.0)
  const clockW = 11.8;
  const halfC = clockW * 0.5;
  b.addBox(b.bodyBoxes, 0, 47.6, tz, clockW, 8.0, clockW);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.addBox(b.trimBoxes, sx * (halfC - 0.45), 47.6, tz + sz * (halfC - 0.45), 1.55, 8.0, 1.55);
    }
  }

  for (let side = 0; side < 4; side++) {
    const faceRot = side * (Math.PI / 2);
    const c = Math.cos(faceRot);
    const s = Math.sin(faceRot);
    b.addMesh(
      createArchRingGeometry(2.35, 3.1, 0.55),
      b.pal.graniteTrim,
      halfC * s + 0.22 * s,
      47.9,
      tz + halfC * c + 0.22 * c,
      faceRot
    );
    b.addMesh(
      new THREE.TorusGeometry(2.05, 0.22, 10, 24),
      b.pal.graniteTrim,
      (halfC + 0.24) * s,
      47.9,
      tz + (halfC + 0.24) * c,
      faceRot
    );
    b.addMesh(
      new THREE.CircleGeometry(1.92, 24),
      b.pal.clockDial,
      (halfC + 0.26) * s,
      47.9,
      tz + (halfC + 0.26) * c,
      faceRot,
      0,
      false
    );
  }

  b.addBox(b.trimBoxes, 0, 51.65, tz, 13.0, 0.65, 13.0);
  for (let side = 0; side < 4; side++) {
    const ang = side * (Math.PI / 2);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    for (const u of [-4.5, -2.25, 0, 2.25, 4.5]) {
      b.addFaceBox(b.trimBoxes, 0, 51.1, tz, ang, u, 0, 5.8, 0.48, 0.65, 0.95);
    }
    b.addFaceBox(b.trimBoxes, 0, 52.82, tz, ang, 0, 0, 6.22, 12.2, 0.24, 0.45);
    for (let i = -5; i <= 5; i++) {
      const u = i * 1.05;
      b.addBaluster(u * c + 6.22 * s, 51.96, tz - u * s + 6.22 * c, 0.86, 0.78);
    }
  }

  // 3. Upper Open Carillon Belfry & 4 Projecting Corner Columned Pavilions (y = 51.9 .. 61.8)
  const belfryW = 8.4;
  const halfB = belfryW * 0.5;
  b.addBox(b.bodyBoxes, 0, 56.8, tz, belfryW, 9.8, belfryW);
  b.addBox(b.trimBoxes, 0, 61.55, tz, 9.4, 0.65, 9.4);

  for (let side = 0; side < 4; side++) {
    const faceRot = side * (Math.PI / 2);
    addArchedWallOpening(b, 0, 0, tz, faceRot, 0, 54.6, 59.1, halfB, 2.7, false);
    addFramedRectWindow(b, 0, 0, tz, faceRot, 0, 53.0, halfB, 1.35, 1.65, 2, 2);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * 4.85;
      const pz = tz + sz * 4.85;
      b.addBox(b.trimBoxes, px, 52.25, pz, 2.1, 0.65, 2.1);
      for (const cxOff of [-0.65, 0.65]) {
        for (const czOff of [-0.65, 0.65]) {
          b.addColumn(px + cxOff, 52.55, pz + czOff, 0.22, 5.5);
        }
      }
      b.addBox(b.trimBoxes, px, 58.35, pz, 2.3, 0.72, 2.3);
      b.addBox(b.trimBoxes, px, 59.15, pz, 1.4, 0.9, 1.4);
      b.addUrn(px, 59.6, pz, 1.85, 0.55);
    }
  }

  // 4. Baroque Drum, Dormers, Porto Coat-of-Arms & Patinated Verdigris-Green Copper Cupola (y = 61.8 .. 70.2)
  b.addBox(b.bodyBoxes, 0, 62.9, tz, 7.6, 2.4, 7.6);
  for (let side = 0; side < 4; side++) {
    const faceRot = side * (Math.PI / 2);
    b.addFaceBox(b.trimBoxes, 0, 62.8, tz, faceRot, 0, 0, 3.92, 2.6, 2.1, 0.45);
    b.addFaceBox(b.trimBoxes, 0, 64.05, tz, faceRot, -0.78, 0, 3.98, 1.6, 0.28, 0.45, 0, 0.42);
    b.addFaceBox(b.trimBoxes, 0, 64.05, tz, faceRot, 0.78, 0, 3.98, 1.6, 0.28, 0.45, 0, -0.42);
    b.addFaceBox(b.recessBoxes, 0, 62.6, tz, faceRot, 0, 0, 4.1, 1.1, 1.35, 0.16);
    if (side === 0) {
      b.addFaceBox(b.trimBoxes, 0, 62.0, tz, faceRot, 0, 0, 4.2, 2.2, 1.6, 0.32);
    }
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.addUrn(sx * 3.75, 61.9, tz + sz * 3.75, 1.4, 0.42);
    }
  }

  b.addMesh(createCopperCupolaGeometry(3.45, 3.9), b.pal.copperDome, 0, 63.9, tz);
  for (let r = 0; r < 8; r++) {
    const ang = (r / 8) * Math.PI * 2;
    b.addBox(
      b.bronzeBoxes,
      Math.cos(ang) * 2.1,
      65.7,
      tz + Math.sin(ang) * 2.1,
      0.2,
      3.5,
      0.2,
      -ang,
      0.48
    );
  }
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 1.25, 8), b.pal.copperRib);
  lantern.position.set(0, 68.25, tz);
  lantern.castShadow = true;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.65, 8), b.pal.copperDome);
  spire.position.set(0, 69.65, tz);
  spire.castShadow = true;
  b.root.add(lantern, spire);
}

function buildAliadosEsplanadeAndMonuments(
  b: PalaceBuilder,
  terrain: TerrainSystem,
  g: THREE.Group
): void {
  // 1. Monument to Almeida Garrett (1954) at top of Praça Humberto Delgado (z = +30.5)
  const garrettZ = 30.5;
  const garrettY = localTerrainDeltaY(g, terrain, 0, garrettZ);
  b.addBox(b.trimBoxes, 0, garrettY + 0.22, garrettZ, 4.2, 0.55, 4.2);
  b.addBox(b.trimBoxes, 0, garrettY + 1.55, garrettZ, 2.2, 2.3, 2.2);
  b.addBox(b.bronzeBoxes, 0, garrettY + 3.45, garrettZ, 0.85, 1.75, 0.85);
  b.addBox(b.bronzeBoxes, 0, garrettY + 4.48, garrettZ, 0.42, 0.42, 0.42);

  // 2. Terrain-Conforming Continuous Granite Esplanade Segments (skips z = 86..106 cross-road cleanly)
  const addConformedDeck = (
    zStart: number,
    zEnd: number,
    hwStart: number,
    hwEnd: number,
    lift: number,
    poolCutout?: { z0: number; z1: number; poolHalfW: number }
  ): void => {
    const step = 3.2;
    const nSteps = Math.max(1, Math.round((zEnd - zStart) / step));
    const positions: number[] = [];
    const uvs: number[] = [];

    const pushQuad = (
      ax: number, ay: number, az: number,
      bx: number, by: number, bz: number,
      cx: number, cy: number, cz: number,
      dx: number, dy: number, dz: number
    ): void => {
      positions.push(
        ax, ay, az, bx, by, bz, cx, cy, cz,
        ax, ay, az, cx, cy, cz, dx, dy, dz
      );
      uvs.push(
        ax * 0.14, az * 0.14, bx * 0.14, bz * 0.14, cx * 0.14, cz * 0.14,
        ax * 0.14, az * 0.14, cx * 0.14, cz * 0.14, dx * 0.14, dz * 0.14
      );
    };

    for (let i = 0; i < nSteps; i++) {
      const t0 = i / nSteps;
      const t1 = (i + 1) / nSteps;
      const z0 = zStart + (zEnd - zStart) * t0;
      const z1 = zStart + (zEnd - zStart) * t1;
      const hw0 = hwStart + (hwEnd - hwStart) * t0;
      const hw1 = hwStart + (hwEnd - hwStart) * t1;
      const y0 = localTerrainDeltaY(g, terrain, 0, z0) + lift;
      const y1 = localTerrainDeltaY(g, terrain, 0, z1) + lift;

      const zMid = (z0 + z1) * 0.5;
      const inPool = poolCutout && zMid >= poolCutout.z0 && zMid <= poolCutout.z1;

      if (inPool && poolCutout) {
        const pw = poolCutout.poolHalfW;
        pushQuad(-hw0, y0, z0, -hw1, y1, z1, -pw, y1, z1, -pw, y0, z0);
        pushQuad(pw, y0, z0, pw, y1, z1, hw1, y1, z1, hw0, y0, z0);
      } else {
        pushQuad(-hw0, y0, z0, -hw1, y1, z1, hw1, y1, z1, hw0, y0, z0);
      }

      pushQuad(-hw0, y0 - 0.55, z0, -hw1, y1 - 0.55, z1, -hw1, y1, z1, -hw0, y0, z0);
      pushQuad(hw1, y1 - 0.55, z1, hw0, y0 - 0.55, z0, hw0, y0, z0, hw1, y1, z1);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.computeVertexNormals();
    b.addMesh(geom, b.pal.paving, 0, 0, 0, 0, 0, false);
  };

  addConformedDeck(36.0, 86.0, 14.0, 13.0, 0.08);
  addConformedDeck(106.0, 234.0, 12.25, 8.75, 0.12, { z0: 113.5, z1: 176.5, poolHalfW: 4.8 });

  // 3. Siza Vieira & Souto Moura Stepped Reflecting Pool (Espelho de Água, z = +114 .. +176)
  const poolHW = 4.8;
  const zPool0 = 114.0;
  const zPool1 = 176.0;
  const zCascadeEnd = 122.0;
  const zMidWeir = 149.0;

  const nWeirSteps = 6;
  const wRun = (zCascadeEnd - zPool0) / nWeirSteps;
  const yCascadeTop = localTerrainDeltaY(g, terrain, 0, zPool0) + 0.18;
  const yCascadeBot = localTerrainDeltaY(g, terrain, 0, zCascadeEnd) - 0.08;
  for (let i = 0; i < nWeirSteps; i++) {
    const yStep = yCascadeTop + ((i + 0.5) / nWeirSteps) * (yCascadeBot - yCascadeTop);
    const zs = zPool0 + (i + 0.5) * wRun;
    b.addBox(b.weirBoxes, 0, yStep - 0.25, zs, poolHW * 2 - 0.6, 0.65, wRun + 0.04);
  }

  for (const [zA, zB] of [
    [zCascadeEnd, zMidWeir],
    [zMidWeir, zPool1],
  ]) {
    const zMid = (zA + zB) * 0.5;
    const len = zB - zA;
    const yWater = localTerrainDeltaY(g, terrain, 0, zMid) - 0.05;
    b.addBox(b.weirBoxes, 0, yWater - 0.28, zMid, poolHW * 2, 0.45, len + 0.1);
    const water = new THREE.Mesh(new THREE.BoxGeometry(poolHW * 2 - 0.6, 0.08, len), b.pal.poolWater);
    water.position.set(0, yWater, zMid);
    water.receiveShadow = true;
    b.root.add(water);
  }

  const nWallSegs = 12;
  for (let i = 0; i < nWallSegs; i++) {
    const zA = zPool0 + ((zPool1 - zPool0) * i) / nWallSegs;
    const zB = zPool0 + ((zPool1 - zPool0) * (i + 1)) / nWallSegs;
    const yA = localTerrainDeltaY(g, terrain, 0, zA) + 0.12;
    const yB = localTerrainDeltaY(g, terrain, 0, zB) + 0.12;
    const zMid = (zA + zB) * 0.5;
    const yMid = (yA + yB) * 0.5;
    const segLen = zB - zA;

    for (const xSide of [-1, 1]) {
      const px = xSide * (poolHW - 0.22);
      b.addBox(b.trimBoxes, px, yMid + 0.22, zMid, 0.48, 0.65, segLen + 0.06);
      b.ironStruts.addCoords(px, yA + 0.72, zA, px, yB + 0.72, zB, 0.032);
      b.ironStruts.addCoords(px, yA + 0.45, zA, px, yA + 0.72, zA, 0.025);
    }
  }
  b.addBox(b.trimBoxes, 0, localTerrainDeltaY(g, terrain, 0, zPool1) + 0.28, zPool1, poolHW * 2 + 0.2, 0.62, 0.55);

  // 4. Double Avenue Tree Rows Grounded to Terrain
  const trunkGeom = new THREE.CylinderGeometry(0.18, 0.26, 2.9, 6);
  trunkGeom.translate(0, 1.45, 0);
  const crownGeom = new THREE.IcosahedronGeometry(2.35, 1);
  crownGeom.translate(0, 4.2, 0);

  const treeCoords: Array<[number, number, number]> = [];
  for (let z = 44; z <= 82; z += 12.5) {
    for (const sx of [-11.5, 11.5]) {
      treeCoords.push([sx, localTerrainDeltaY(g, terrain, sx, z), z]);
    }
  }
  for (let z = 114; z <= 220; z += 13.0) {
    const hw = 12.25 - 3.5 * ((z - 106.0) / (234.0 - 106.0));
    for (const sx of [-(hw - 2.0), hw - 2.0]) {
      treeCoords.push([sx, localTerrainDeltaY(g, terrain, sx, z), z]);
    }
  }

  const trunks = new THREE.InstancedMesh(trunkGeom, b.pal.trunk, treeCoords.length);
  const crowns = new THREE.InstancedMesh(crownGeom, b.pal.leaf, treeCoords.length);
  trunks.castShadow = true;
  crowns.castShadow = true;
  crowns.receiveShadow = true;
  const dummy = new THREE.Object3D();
  treeCoords.forEach(([tx, ty, tz], idx) => {
    dummy.position.set(tx, ty, tz);
    dummy.rotation.y = (idx * 1.4) % (Math.PI * 2);
    dummy.scale.set(1, 1.05 + (idx % 3) * 0.08, 1);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    crowns.setMatrixAt(idx, dummy.matrix);
  });
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  b.root.add(trunks, crowns);

  // 5. Monumental Equestrian Statue of D. Pedro IV (1866) at Praça da Liberdade (-8.61140, 41.14646)
  const pedroWorld = lonLatToXZ(-8.61140, 41.14646);
  const dxW = pedroWorld.x - g.position.x;
  const dzW = pedroWorld.z - g.position.z;
  const cosR = Math.cos(g.rotation.y);
  const sinR = Math.sin(g.rotation.y);
  const px = dxW * cosR - dzW * sinR;
  const pz = dxW * sinR + dzW * cosR;
  const py = terrain.sampleElevation(pedroWorld.x, pedroWorld.z) - g.position.y;

  const pedroGroup = new THREE.Group();
  pedroGroup.position.set(px, py, pz);

  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 2.2, 8), b.pal.graniteDark);
  plazaBase.position.set(0, -1.0, 0);
  plazaBase.receiveShadow = true;
  pedroGroup.add(plazaBase);

  for (let st = 0; st < 3; st++) {
    const r = 5.4 - st * 0.75;
    const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.1, 0.36, 8), b.pal.graniteTrim);
    step.position.set(0, 0.18 + st * 0.36, 0);
    step.receiveShadow = true;
    pedroGroup.add(step);
  }

  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.3, 5.4), b.pal.graniteBody);
  pedBase.position.set(0, 1.75, 0);
  pedBase.castShadow = true;
  const pedShaft = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.4, 4.2), b.pal.graniteTrim);
  pedShaft.position.set(0, 4.5, 0);
  pedShaft.castShadow = true;
  const pedCap = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.85, 4.9), b.pal.graniteTrim);
  pedCap.position.set(0, 7.0, 0);
  pedCap.castShadow = true;
  pedroGroup.add(pedBase, pedShaft, pedCap);

  for (const sx of [-1.64, 1.64]) {
    const relief = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 2.6), b.pal.bronze);
    relief.position.set(sx, 4.5, 0);
    pedroGroup.add(relief);
  }

  const horseBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 3.0), b.pal.bronze);
  horseBody.position.set(0, 9.0, 0);
  horseBody.castShadow = true;
  const horseNeck = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, 0.85), b.pal.bronze);
  horseNeck.position.set(0, 10.05, 1.15);
  horseNeck.rotation.x = -0.35;
  horseNeck.castShadow = true;
  const horseHead = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 1.05), b.pal.bronze);
  horseHead.position.set(0, 10.55, 1.65);
  horseHead.rotation.x = 0.28;
  horseHead.castShadow = true;
  pedroGroup.add(horseBody, horseNeck, horseHead);

  for (const [lx, lz, rx] of [
    [-0.38, 1.05, -0.2],
    [0.38, 1.05, 0.35],
    [-0.38, -1.05, 0.08],
    [0.38, -1.05, -0.1],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.45, 0.28), b.pal.bronze);
    leg.position.set(lx, 8.05, lz);
    leg.rotation.x = rx;
    leg.castShadow = true;
    pedroGroup.add(leg);
  }

  const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.45, 0.72), b.pal.bronze);
  riderTorso.position.set(0, 10.25, -0.05);
  riderTorso.castShadow = true;
  const riderHead = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.38), b.pal.bronze);
  riderHead.position.set(0, 11.2, 0.02);
  riderHead.castShadow = true;
  const charterArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.24), b.pal.bronze);
  charterArm.position.set(0.55, 10.95, 0.35);
  charterArm.rotation.z = -0.45;
  charterArm.rotation.x = -0.35;
  charterArm.castShadow = true;
  pedroGroup.add(riderTorso, riderHead, charterArm);

  b.root.add(pedroGroup);
}

// ---------- PUBLIC API / EXPORTS

export function buildCamaraAliados(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61086, 41.15000, terrain, -0.05);
  g.name = 'camara-municipal-aliados';

  const minLocalCornerY = Math.min(
    localTerrainDeltaY(g, terrain, -HALF_W_SOUTH, Z_SOUTH),
    localTerrainDeltaY(g, terrain, HALF_W_SOUTH, Z_SOUTH),
    localTerrainDeltaY(g, terrain, -HALF_W_NORTH, Z_NORTH),
    localTerrainDeltaY(g, terrain, HALF_W_NORTH, Z_NORTH)
  );
  const plinthBotY = Math.min(-2.8, minLocalCornerY - 1.4);

  const pal = createPalette(m);
  const b = new PalaceBuilder(g, pal);

  buildMainTrapezoidStructure(b, plinthBotY);
  buildSouthPrincipalFacade(b, plinthBotY);
  buildSideAndRearFacades(b);
  buildCarillonBellTower(b);
  buildAliadosEsplanadeAndMonuments(b, terrain, g);

  b.finalize();
  return g;
}
