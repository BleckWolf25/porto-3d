/**
 * @file mercadoDoBolhao.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Mercado do Bolhão Beaux-Arts market hall.
 *
 * @description
 * Builds the complete 1914-1920 Correia da Silva market anchored to terrain: two-story
 * perimeter wings with ground-floor arcades and open iron-railed galleries facing the central
 * courtyard; the monumental West entrance pavilion crowned by the iconic onion dome with
 * lantern finial; four cylindrical corner rotundas with large slate domes; arched entrance
 * portals on the north and south centerlines with the arched pediment gable above the grand
 * south stair; the transverse cross gallery dividing the courtyard with an arched ground
 * passage; rows of interior market stalls running north-south with grey gabled zinc roofs,
 * continuous ridge skylights, and warm-lit counters; the fountain and kiosk pavilion on the
 * open south-east plaza; slate gabled roofs with arched dormers and wrought-iron cresting;
 * pastel gallery curtains; and warm wall lanterns along the courtyard arcades.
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

interface BolhaoPalette {
  plasterWall: THREE.MeshStandardMaterial;
  plasterCol: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteBase: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  stallZinc: THREE.MeshStandardMaterial;
  skylightGlass: THREE.MeshPhysicalMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  stallWood: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  paving: THREE.Material;
  fountainStone: THREE.MeshStandardMaterial;
  curtainGreen: THREE.MeshStandardMaterial;
  curtainBlue: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
}

class BolhaoBuilder {
  public readonly root: THREE.Group;
  public readonly pal: BolhaoPalette;
  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly baseBoxes: BoxItem[] = [];
  public readonly slateBoxes: BoxItem[] = [];
  public readonly stallZincBoxes: BoxItem[] = [];
  public readonly stallWoodBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly glowBoxes: BoxItem[] = [];
  public readonly curtainGreenBoxes: BoxItem[] = [];
  public readonly curtainBlueBoxes: BoxItem[] = [];

  public readonly ironStruts = new StrutBatch();
  public readonly mullionStruts = new StrutBatch();
  public readonly galleryColMatrices: THREE.Matrix4[] = [];
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly archMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: BolhaoPalette) {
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
    localRy = 0
  ): void {
    const c = Math.cos(faceRotY);
    const s = Math.sin(faceRotY);
    bucket.push({
      p: V(ox + lx * c + lz * s, oy + ly, oz - lx * s + lz * c),
      ry: faceRotY + localRy,
      s: [w, h, d],
    });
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

  public addGalleryColumn(x: number, yBottom: number, z: number): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    this.galleryColMatrices.push(this.dummy.matrix.clone());
  }

  public addBaluster(x: number, yBottom: number, z: number, height = 0.9, radiusScale = 0.8): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.balusterMatrices.push(this.dummy.matrix.clone());
  }

  /** Semicircular arch top (half cylinder): extrusion `depth` through the wall, radius `r`. */
  public addArch(x: number, y: number, z: number, r: number, depth: number, ry = 0): void {
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(0, ry, 0);
    this.dummy.scale.set(depth, r, r);
    this.dummy.updateMatrix();
    this.archMatrices.push(this.dummy.matrix.clone());
  }

  public addMesh(
    geom: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    ry = 0,
    castShadow = true
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(0, ry, 0);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.root.add(mesh);
    return mesh;
  }

  public finalize(): void {
    const batches: Array<[BoxItem[], THREE.Material, boolean]> = [
      [this.bodyBoxes, this.pal.plasterWall, true],
      [this.trimBoxes, this.pal.graniteTrim, true],
      [this.baseBoxes, this.pal.graniteBase, true],
      [this.slateBoxes, this.pal.slateRoof, true],
      [this.stallZincBoxes, this.pal.stallZinc, true],
      [this.stallWoodBoxes, this.pal.stallWood, true],
      [this.glassBoxes, this.pal.windowGlass, false],
      [this.recessBoxes, this.pal.recessDark, false],
      [this.glowBoxes, this.pal.lampGlow, false],
      [this.curtainGreenBoxes, this.pal.curtainGreen, true],
      [this.curtainBlueBoxes, this.pal.curtainBlue, true],
    ];
    for (const [items, mat, shadows] of batches) {
      if (items.length > 0) {
        this.root.add(instancedBoxes(mat, items, shadows));
      }
    }

    if (this.galleryColMatrices.length > 0) {
      const colInst = new THREE.InstancedMesh(
        createGalleryColumnGeometry(),
        this.pal.plasterCol,
        this.galleryColMatrices.length
      );
      this.galleryColMatrices.forEach((m4, idx) => colInst.setMatrixAt(idx, m4));
      colInst.instanceMatrix.needsUpdate = true;
      colInst.castShadow = true;
      colInst.receiveShadow = true;
      this.root.add(colInst);
    }

    if (this.balusterMatrices.length > 0) {
      const balInst = new THREE.InstancedMesh(
        createBalusterGeometry(),
        this.pal.ironWork,
        this.balusterMatrices.length
      );
      this.balusterMatrices.forEach((m4, idx) => balInst.setMatrixAt(idx, m4));
      balInst.instanceMatrix.needsUpdate = true;
      balInst.castShadow = true;
      balInst.receiveShadow = true;
      this.root.add(balInst);
    }

    if (this.archMatrices.length > 0) {
      const archInst = new THREE.InstancedMesh(
        createArchTopGeometry(),
        this.pal.recessDark,
        this.archMatrices.length
      );
      this.archMatrices.forEach((m4, idx) => archInst.setMatrixAt(idx, m4));
      archInst.instanceMatrix.needsUpdate = true;
      archInst.castShadow = false;
      archInst.receiveShadow = true;
      this.root.add(archInst);
    }

    this.root.add(this.ironStruts.build(this.pal.ironWork, 6));
    const mullions = this.mullionStruts.build(this.pal.plasterCol, 4);
    mullions.castShadow = false;
    this.root.add(mullions);
  }
}

// ---------- HELPER FUNCTIONS

function createPalette(m: CityMaterials): BolhaoPalette {
  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#efe9de');
  plasterWall.roughness = 0.86;

  const plasterCol = m.whitePlaster.clone();
  plasterCol.color.set('#f2ede4');
  plasterCol.roughness = 0.82;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#ddd5c6');
  graniteTrim.roughness = 0.8;

  const graniteBase = m.darkGranite.clone();
  graniteBase.color.set('#9b9387');
  graniteBase.roughness = 0.9;

  const slateRoof = m.saoBentoZinc.clone();
  slateRoof.color.set('#535a61');
  slateRoof.roughness = 0.62;
  slateRoof.metalness = 0.2;

  const stallZinc = m.saoBentoZinc.clone();
  stallZinc.color.set('#8a9198');
  stallZinc.roughness = 0.5;
  stallZinc.metalness = 0.32;

  const skylightGlass = m.stadiumTranslucent.clone();
  skylightGlass.color.set('#b6c4cd');
  skylightGlass.roughness = 0.24;
  skylightGlass.opacity = 0.72;
  skylightGlass.side = THREE.DoubleSide;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#22313d');
  windowGlass.roughness = 0.26;
  windowGlass.metalness = 0.36;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#17161a',
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const stallWood = m.palmTrunk.clone();
  stallWood.color.set('#6b5844');
  stallWood.roughness = 0.9;

  const fountainStone = m.clerigosGranite.clone();
  fountainStone.color.set('#b4ab9c');
  fountainStone.roughness = 0.88;

  // Smooth plain light-grey concrete courtyard floor (no calçada waves in real life)
  const paving = m.warmLimestone.clone();
  paving.color.set('#cfccc4');
  paving.roughness = 0.95;

  // Pastel gallery curtains (sage green / powder blue, as in the courtyard photos)
  const curtainGreen = m.whitePlaster.clone();
  curtainGreen.color.set('#9fc3ad');
  curtainGreen.roughness = 0.92;

  const curtainBlue = m.whitePlaster.clone();
  curtainBlue.color.set('#aecbdd');
  curtainBlue.roughness = 0.92;

  // Warm lamp / lit-stall-display glow
  const lampGlow = new THREE.MeshStandardMaterial({
    color: '#f7d9a8',
    emissive: '#ffbe6e',
    emissiveIntensity: 1.7,
    roughness: 0.6,
  });

  return {
    plasterWall,
    plasterCol,
    graniteTrim,
    graniteBase,
    slateRoof,
    stallZinc,
    skylightGlass,
    windowGlass,
    recessDark,
    stallWood,
    ironWork: m.wroughtIron,
    paving,
    fountainStone,
    curtainGreen,
    curtainBlue,
    lampGlow,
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
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.075, 0.1),
    new THREE.Vector2(0.032, 0.3),
    new THREE.Vector2(0.07, 0.55),
    new THREE.Vector2(0.04, 0.78),
    new THREE.Vector2(0.07, 0.92),
    new THREE.Vector2(0.065, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

function createGalleryColumnGeometry(): THREE.CylinderGeometry {
  // Slight entasis cast-iron style gallery column with base & capital baked in
  const g = new THREE.CylinderGeometry(0.17, 0.21, 4.9, 10, 1);
  g.translate(0, 2.45, 0);
  return g;
}

function createArchTopGeometry(): THREE.CylinderGeometry {
  // Half-cylinder arch infill, axis along local X after scale, facing +/-Z
  const g = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, 0, Math.PI);
  g.rotateZ(Math.PI / 2);
  return g;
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
    const slope1 = Math.hypot(r1[0] - e1[0], ridgeY - eaveY, r1[1] - e1[1]);
    const slope0 = Math.hypot(r0[0] - e0[0], ridgeY - eaveY, r0[1] - e0[1]);
    const A: [number, number, number] = [e0[0], eaveY, e0[1]];
    const B: [number, number, number] = [e1[0], eaveY, e1[1]];
    const C: [number, number, number] = [r1[0], ridgeY, r1[1]];
    const D: [number, number, number] = [r0[0], ridgeY, r0[1]];
    pushTri(A, B, C, [0, 0], [edgeLen * tileScale, 0], [edgeLen * tileScale * 0.8, slope1 * tileScale]);
    if (Math.hypot(r0[0] - r1[0], r0[1] - r1[1]) > 0.05) {
      pushTri(A, C, D, [0, 0], [edgeLen * tileScale * 0.8, slope1 * tileScale], [0, slope0 * tileScale]);
    }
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

function createDomeGeometry(r: number): THREE.SphereGeometry {
  // Slightly bulged slate dome cap
  const g = new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
  g.scale(1, 0.92, 1);
  return g;
}

function createOnionGeometry(r: number): THREE.LatheGeometry {
  // True bulged onion profile: wide shoulders tapering to a point, as on the
  // West entrance pavilion of the Bolhão
  const pts = [
    new THREE.Vector2(r * 0.55, 0),
    new THREE.Vector2(r * 0.98, r * 0.12),
    new THREE.Vector2(r * 1.14, r * 0.38),
    new THREE.Vector2(r * 1.08, r * 0.62),
    new THREE.Vector2(r * 0.86, r * 0.9),
    new THREE.Vector2(r * 0.55, r * 1.12),
    new THREE.Vector2(r * 0.28, r * 1.3),
    new THREE.Vector2(r * 0.1, r * 1.44),
    new THREE.Vector2(0, r * 1.52),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function addDomeWithFinial(b: BolhaoBuilder, x: number, yBase: number, z: number, r: number): void {
  // Octagonal drum rim instead of a chunky square slab
  b.addMesh(new THREE.CylinderGeometry(r * 1.06, r * 1.18, 0.55, 8), b.pal.graniteTrim, x, yBase + 0.12, z);
  b.addMesh(createDomeGeometry(r), b.pal.slateRoof, x, yBase + 0.4, z);
  // Lantern drum, cap, and spire finial
  const lanY = yBase + 0.4 + r * 0.86;
  b.addBox(b.trimBoxes, x, lanY + 0.55, z, 0.85, 1.1, 0.85);
  b.addBox(b.glassBoxes, x, lanY + 0.55, z, 0.62, 0.75, 0.62);
  b.addBox(b.slateBoxes, x, lanY + 1.3, z, 1.1, 0.28, 1.1);
  b.ironStruts.addCoords(x, lanY + 1.44, z, x, lanY + 2.5, z, 0.05);
  b.addMesh(new THREE.SphereGeometry(0.16, 10, 8), b.pal.graniteTrim, x, lanY + 2.6, z);
}

/** Ground-floor arcade bay: dark opening, semicircular arch top, and stone surround. */
function addArcadeBay(
  b: BolhaoBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  lz: number,
  openW = 2.3,
  sillY = 0.3,
  headY = 3.9
): void {
  const r = openW * 0.5;
  b.addFaceBox(b.recessBoxes, ox, oy, oz, faceRotY, lx, sillY + (headY - sillY) * 0.5, lz - 0.12, openW, headY - sillY, 0.3);
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const ax = ox + lx * c + lz * s;
  const az = oz - lx * s + lz * c;
  b.addArch(ax, oy + headY, az, r, 0.3, faceRotY + Math.PI / 2);
  // Stone surround: piers, impost band, and archivolt
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - openW * 0.5 - 0.28, (sillY + headY) * 0.5, lz + 0.06, 0.56, headY - sillY, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + openW * 0.5 + 0.28, (sillY + headY) * 0.5, lz + 0.06, 0.56, headY - sillY, 0.2);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, sillY - 0.12, lz + 0.1, openW + 1.1, 0.26, 0.26);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, headY + 0.16, lz + 0.12, openW + 1.0, 0.34, 0.28);
}

/** Upper courtyard gallery: columns, railing, glazed French windows, optional pastel curtains. */
function addGalleryBay(
  b: BolhaoBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  lz: number,
  floorY: number,
  curtain: BoxItem[] | null
): void {
  const winW = 2.1;
  const winH = 2.9;
  const winY = floorY + 1.85;
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, winY, lz + 0.04, winW, winH, 0.12);
  // Glazing muntins
  const mZ = lz + 0.08;
  for (const fx of [-0.33, 0.33]) {
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx + winW * fx, winY - winH * 0.48, mZ, lx + winW * fx, winY + winH * 0.48, mZ, 0.03);
  }
  b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - winW * 0.48, winY, mZ, lx + winW * 0.48, winY, mZ, 0.03);
  // Pastel curtains flanking the window (a signature of the Bolhão galleries)
  if (curtain) {
    for (const fx of [-1, 1]) {
      b.addFaceBox(curtain, ox, oy, oz, faceRotY, lx + fx * (winW * 0.5 + 0.34), floorY + 2.2, lz + 0.15, 0.8, 2.55, 0.1);
    }
  }
  // Railing: iron balusters + top rail between columns
  const railY = floorY + 1.05;
  const nBal = 4;
  for (let k = 0; k <= nBal; k++) {
    const bx = lx - 1.7 + 0.35 + (k / nBal) * (3.4 - 0.7);
    const c = Math.cos(faceRotY);
    const s = Math.sin(faceRotY);
    b.addBaluster(ox + bx * c + lz * s, oy + railY, oz - bx * s + lz * c, 0.85, 0.85);
  }
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, railY + 0.92, lz + 0.1, 3.4, 0.14, 0.16);
}

/** Generic rectangular multi-pane window with stone surround for outer facades. */
function addFacadeWindow(
  b: BolhaoBuilder,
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
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.03, w, h, 0.14);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + 0.16), ly, lz + 0.08, 0.32, h + 0.3, 0.22);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + 0.16), ly, lz + 0.08, 0.32, h + 0.3, 0.22);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly - (h * 0.5 + 0.14), lz + 0.12, w + 0.7, 0.28, 0.3);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly + (h * 0.5 + 0.14), lz + 0.12, w + 0.7, 0.3, 0.3);
  const mZ = lz + 0.07;
  for (let c = 1; c < cols; c++) {
    const ux = lx - w * 0.5 + (c / cols) * w;
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, ux, ly - h * 0.46, mZ, ux, ly + h * 0.46, mZ, 0.03);
  }
  for (let r = 1; r < rows; r++) {
    const uy = ly - h * 0.5 + (r / rows) * h;
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx - w * 0.46, uy, mZ, lx + w * 0.46, uy, mZ, 0.03);
  }
}

/** Arched shopfront window for street-facing ground floors. */
function addShopfront(
  b: BolhaoBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  lz: number,
  w = 2.9,
  sillY = 0.4,
  headY = 4.6
): void {
  const r = w * 0.5;
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, sillY + (headY - sillY) * 0.45, lz + 0.03, w, (headY - sillY) * 0.9, 0.12);
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const ax = ox + lx * c + lz * s;
  const az = oz - lx * s + lz * c;
  b.addMesh(
    (() => {
      const g = new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.12, 12, 1, false, 0, Math.PI);
      g.rotateZ(Math.PI / 2);
      return g;
    })(),
    b.pal.windowGlass,
    ax,
    oy + headY - 0.02,
    az,
    faceRotY + Math.PI / 2,
    false
  );
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (r + 0.2), (sillY + headY) * 0.5, lz + 0.08, 0.4, headY - sillY, 0.24);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (r + 0.2), (sillY + headY) * 0.5, lz + 0.08, 0.4, headY - sillY, 0.24);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, sillY - 0.14, lz + 0.12, w + 0.9, 0.3, 0.3);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, headY + 0.18, lz + 0.12, w + 0.8, 0.36, 0.28);
  // Vertical shopfront mullions
  const mZ = lz + 0.06;
  for (const fx of [-0.28, 0.28]) {
    b.addFaceStrut(b.mullionStruts, ox, oy, oz, faceRotY, lx + w * fx, sillY, mZ, lx + w * fx, headY - 0.3, mZ, 0.045);
  }
}

/** Gabled slate roof with ridge running along local Z, plus dormers and cresting. */
function buildWingRoof(
  b: BolhaoBuilder,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  eaveY: number,
  ridgeY: number,
  dormerSide: 'west' | 'east' | 'north' | 'south' | null,
  alongZ: boolean
): void {
  if (alongZ) {
    const eaves: Array<[number, number]> = [
      [x0, z1],
      [x1, z1],
      [x1, z0],
      [x0, z0],
    ];
    const ridge: Array<[number, number]> = [
      [(x0 + x1) * 0.5, z1],
      [(x0 + x1) * 0.5, z1],
      [(x0 + x1) * 0.5, z0],
      [(x0 + x1) * 0.5, z0],
    ];
    b.addMesh(buildHippedRoofGeometry(eaves, ridge, eaveY, ridgeY, 0.2), b.pal.slateRoof);
    b.addBox(b.slateBoxes, (x0 + x1) * 0.5, ridgeY + 0.08, (z0 + z1) * 0.5, 0.4, 0.18, z1 - z0);
    // Iron cresting along both eaves
    for (const cx of [x0 + 0.15, x1 - 0.15]) {
      b.ironStruts.addCoords(cx, eaveY + 0.12, z0 + 0.3, cx, eaveY + 0.12, z1 - 0.3, 0.028);
      b.ironStruts.addCoords(cx, eaveY + 0.7, z0 + 0.3, cx, eaveY + 0.7, z1 - 0.3, 0.032);
    }
  } else {
    const eaves: Array<[number, number]> = [
      [x0, z1],
      [x1, z1],
      [x1, z0],
      [x0, z0],
    ];
    const ridge: Array<[number, number]> = [
      [x0, (z0 + z1) * 0.5],
      [x1, (z0 + z1) * 0.5],
      [x1, (z0 + z1) * 0.5],
      [x0, (z0 + z1) * 0.5],
    ];
    b.addMesh(buildHippedRoofGeometry(eaves, ridge, eaveY, ridgeY, 0.2), b.pal.slateRoof);
    b.addBox(b.slateBoxes, (x0 + x1) * 0.5, ridgeY + 0.08, (z0 + z1) * 0.5, x1 - x0, 0.18, 0.4);
    for (const cz of [z0 + 0.15, z1 - 0.15]) {
      b.ironStruts.addCoords(x0 + 0.3, eaveY + 0.12, cz, x1 - 0.3, eaveY + 0.12, cz, 0.028);
      b.ironStruts.addCoords(x0 + 0.3, eaveY + 0.7, cz, x1 - 0.3, eaveY + 0.7, cz, 0.032);
    }
  }

  // Arched eyebrow dormers on the specified outer slope (low-profile, mostly embedded).
  // dir is the outward normal sign, so positions go INWARD from the eave line.
  if (dormerSide) {
    const step = 11.0;
    if (dormerSide === 'west' || dormerSide === 'east') {
      const dx = dormerSide === 'west' ? x0 : x1;
      const dir = dormerSide === 'west' ? -1 : 1;
      for (let dz = z0 + step * 0.6; dz <= z1 - step * 0.4; dz += step) {
        b.addBox(b.bodyBoxes, dx - dir * 1.05, eaveY + 1.3, dz, 1.4, 2.5, 1.7);
        b.addBox(b.glassBoxes, dx - dir * 1.78, eaveY + 1.3, dz, 0.1, 1.5, 1.0);
        b.addArch(dx - dir * 1.76, eaveY + 2.05, dz, 0.5, 0.12, Math.PI / 2);
        b.addBox(b.slateBoxes, dx - dir * 1.05, eaveY + 2.7, dz, 1.7, 0.14, 2.1, 0, dir * 0.3);
      }
    } else {
      const dz = dormerSide === 'north' ? z0 : z1;
      const dir = dormerSide === 'north' ? -1 : 1;
      for (let dx = x0 + step * 0.6; dx <= x1 - step * 0.4; dx += step) {
        b.addBox(b.bodyBoxes, dx, eaveY + 1.3, dz - dir * 1.05, 1.7, 2.5, 1.4);
        b.addBox(b.glassBoxes, dx, eaveY + 1.3, dz - dir * 1.78, 1.0, 1.5, 0.1);
        b.addArch(dx, eaveY + 2.05, dz - dir * 1.76, 0.5, 0.12, 0);
        b.addBox(b.slateBoxes, dx, eaveY + 2.7, dz - dir * 1.05, 2.1, 0.14, 1.7, dir * 0.3);
      }
    }
  }
}

// ---------- SECTION BUILDERS

/** Perimeter wing courtyard facade: arcade + gallery along one face. */
function buildCourtyardFacade(
  b: BolhaoBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  len: number
): void {
  // faceRotY is always chosen so local +Z points into the courtyard
  const bayW = 3.4;
  const n = Math.floor(len / bayW);
  const start = -((n - 1) * bayW) * 0.5;
  for (let i = 0; i < n; i++) {
    const lx = start + i * bayW;
    addArcadeBay(b, ox, oy, oz, faceRotY, lx, 0.1);
    addGalleryBay(
      b,
      ox,
      oy,
      oz,
      faceRotY,
      lx,
      0.1,
      5.6,
      i % 3 === 1 ? b.curtainGreenBoxes : i % 3 === 2 ? b.curtainBlueBoxes : null
    );
    // Warm wall lantern between the arcade bays (as in the courtyard photos)
    if (i < n - 1) {
      b.addFaceBox(b.glowBoxes, ox, oy, oz, faceRotY, lx + bayW * 0.5, 4.55, 0.18, 0.32, 0.5, 0.14);
    }
  }
}

function buildPerimeterWings(b: BolhaoBuilder): void {
  const xW = -32;
  const xE = 32;
  const zN = -44;
  const zS = 44;
  const wWing = 9;
  const bodyTop = 11.0;
  const eaveY = 11.6;
  const ridgeY = 15.4;

  const wings: Array<{
    x0: number;
    x1: number;
    z0: number;
    z1: number;
    alongZ: boolean;
    dormer: 'west' | 'east' | 'north' | 'south' | null;
  }> = [
    { x0: xW, x1: xW + wWing, z0: zN, z1: zS, alongZ: true, dormer: 'west' },
    { x0: xE - wWing, x1: xE, z0: zN, z1: zS, alongZ: true, dormer: 'east' },
    { x0: xW, x1: xE, z0: zN, z1: zN + wWing, alongZ: false, dormer: 'north' },
    { x0: xW, x1: xE, z0: zS - wWing, z1: zS, alongZ: false, dormer: null },
  ];

  for (const w of wings) {
    const midX = (w.x0 + w.x1) * 0.5;
    const midZ = (w.z0 + w.z1) * 0.5;
    const lenX = w.x1 - w.x0;
    const lenZ = w.z1 - w.z0;
    // Granite plinth, two-story body, stringcourse, and crowning cornice
    b.addBox(b.baseBoxes, midX, -1.15, midZ, lenX + 0.4, 2.6, lenZ + 0.4);
    b.addBox(b.bodyBoxes, midX, bodyTop * 0.5, midZ, lenX, bodyTop, lenZ);
    b.addBox(b.trimBoxes, midX, 5.45, midZ, lenX + 0.3, 0.4, lenZ + 0.3);
    b.addBox(b.trimBoxes, midX, bodyTop + 0.3, midZ, lenX + 0.55, 0.62, lenZ + 0.55);

    // Outer facade: granite base course + arched shopfronts / windows
    if (w.alongZ) {
      const outerX = w.x0 === xW ? xW : xE;
      const rot = w.x0 === xW ? -Math.PI / 2 : Math.PI / 2;
      const innerX = w.x0 === xW ? xW + wWing : xE - wWing;
      const innerRot = w.x0 === xW ? Math.PI / 2 : -Math.PI / 2;
      const halfLen = lenZ * 0.5;
      // Skip bays occupied by the corner pavilions and center pavilions
      for (let lz = -halfLen + 6.5; lz <= halfLen - 6.5; lz += 5.6) {
        if (Math.abs(lz) < 9.5) continue; // center pavilion zone
        if (Math.abs(Math.abs(lz) - (halfLen - 6.5)) < 2.0) continue;
        addShopfront(b, outerX, 0, midZ, rot, lz, 0, 3.0, 0.4, 4.8);
      }
      for (let lz = -halfLen + 6.5; lz <= halfLen - 6.5; lz += 5.6) {
        if (Math.abs(lz) < 9.5) continue;
        if (Math.abs(Math.abs(lz) - (halfLen - 6.5)) < 2.0) continue;
        addFacadeWindow(b, outerX, 0, midZ, rot, lz, 8.2, 0, 2.2, 3.0, 2, 3);
      }
      // Courtyard facades
      buildCourtyardFacade(b, innerX, 0, midZ, innerRot, lenZ - 8);
    } else {
      const outerZ = w.z0 === zN ? zN : zS;
      const rot = w.z0 === zN ? Math.PI : 0;
      const innerZ = w.z0 === zN ? zN + wWing : zS - wWing;
      const innerRot = w.z0 === zN ? 0 : Math.PI;
      const halfLen = lenX * 0.5;
      for (let lx = -halfLen + 6.5; lx <= halfLen - 6.5; lx += 5.6) {
        if (Math.abs(lx) < 9.0 && w.z0 !== zN) continue;
        if (Math.abs(lx) < 12.0 && w.z0 === zN) continue;
        addShopfront(b, 0, 0, outerZ, rot, lx, 0, 3.0, 0.4, 4.8);
        addFacadeWindow(b, 0, 0, outerZ, rot, lx, 8.2, 0, 2.2, 3.0, 2, 3);
      }
      buildCourtyardFacade(b, 0, 0, innerZ, innerRot, lenX - 8);

      // Monumental arched entrance portal on the centerline:
      // south = the grand stair entrance, north = the service gate
      const isSouth = w.z0 !== zN;
      const ozp = isSouth ? zS : zN;
      const izp = isSouth ? zS - wWing : zN + wWing;
      const outSign = isSouth ? 1 : -1;
      b.addBox(b.recessBoxes, 0, 2.4, (ozp + izp) * 0.5, 4.6, 4.8, wWing + 0.8);
      b.addBox(b.trimBoxes, 0, 0.08, (ozp + izp) * 0.5, 5.0, 0.16, wWing + 0.8);
      b.addArch(0, 4.8, ozp - outSign * 0.15, 2.3, 0.5, Math.PI / 2);
      b.addMesh(createArchRingGeometry(2.3, 2.7, 0.5), b.pal.graniteTrim, 0, 4.8, ozp, isSouth ? 0 : Math.PI);
      b.addArch(0, 4.8, izp + outSign * 0.15, 2.3, 0.5, Math.PI / 2);
      b.addMesh(createArchRingGeometry(2.3, 2.7, 0.5), b.pal.graniteTrim, 0, 4.8, izp, isSouth ? Math.PI : 0);
      if (isSouth) {
        // Arched pediment gable above the stair entrance, facing the courtyard (aerial view)
        b.addMesh(createArchSpandrelGeometry(9.0, 4.4, 6.6, 0.4, 1.0), b.pal.plasterWall, 0, 7.2, izp - 0.05, Math.PI);
        b.addMesh(createArchRingGeometry(3.0, 3.5, 0.6), b.pal.graniteTrim, 0, 7.6, izp - 0.1, Math.PI);
        b.addFaceBox(b.glassBoxes, 0, 0, izp, Math.PI, 0, 8.8, 0.56, 4.8, 3.2, 0.14);
        b.addFaceBox(b.trimBoxes, 0, 0, izp, Math.PI, 0, 7.15, 0.5, 5.6, 0.4, 0.3);
      }
    }

    buildWingRoof(b, w.x0, w.x1, w.z0, w.z1, eaveY, ridgeY, w.dormer, w.alongZ);
  }
}

function buildWestEntrancePavilion(b: BolhaoBuilder): void {
  const px = -32;
  const pTop = 13.2;
  // Body, plinth, cornice, attic parapet
  b.addBox(b.baseBoxes, -27.2, -1.15, 0, 10.8, 2.6, 16.4);
  b.addBox(b.bodyBoxes, -27.2, pTop * 0.5, 0, 10.4, pTop, 16.0);
  b.addBox(b.trimBoxes, -27.2, pTop + 0.32, 0, 11.0, 0.66, 16.6);
  b.addBox(b.bodyBoxes, -27.2, pTop + 1.5, 0, 10.0, 1.7, 15.6);
  b.addBox(b.trimBoxes, -27.2, pTop + 2.45, 0, 10.5, 0.4, 16.1);

  // West monumental facade: 3 grand arched portals + sculptural pediment frame
  const westRot = -Math.PI / 2;
  const wx = px;
  for (const lz of [-4.6, 0, 4.6]) {
    b.addFaceBox(b.recessBoxes, wx, 0, 0, westRot, lz, 3.1, -0.14, 3.4, 5.6, 0.34);
    const r = 1.7;
    const c = Math.cos(westRot);
    const s = Math.sin(westRot);
    b.addArch(wx + -0.1 * c + lz * s, 5.9, -(-0.1) * s + lz * c, r, 0.34, westRot + Math.PI / 2);
    b.addMesh(
      createArchRingGeometry(r, r + 0.38, 0.5),
      b.pal.graniteTrim,
      wx - 0.16,
      5.9,
      lz,
      westRot
    );
    b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, lz - (r + 0.42), 3.1, 0.05, 0.62, 5.6, 0.3);
    b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, lz + (r + 0.42), 3.1, 0.05, 0.62, 5.6, 0.3);
    b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, lz, 0.24, 0.12, 4.4, 0.5, 0.34);
  }
  // Full-width entablature above portals
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, 0, 6.75, 0.2, 15.4, 0.9, 0.34);
  // Central keystone sculptural group block
  b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, 0, 8.4, 0.26, 3.2, 2.0, 0.42);
  b.addFaceBox(b.glassBoxes, wx, 0, 0, westRot, 0, 8.3, 0.16, 1.9, 1.6, 0.14);

  // Upper arched windows on the west face, flanking the central panel
  for (const lz of [-4.6, 4.6]) {
    const c = Math.cos(westRot);
    const s = Math.sin(westRot);
    b.addFaceBox(b.glassBoxes, wx, 0, 0, westRot, lz, 9.4, 0.05, 2.4, 3.4, 0.14);
    b.addArch(wx + -0.05 * c + lz * s, 11.5, -(-0.05) * s + lz * c, 1.2, 0.16, westRot + Math.PI / 2);
    b.addFaceBox(b.trimBoxes, wx, 0, 0, westRot, lz, 9.3, 0.14, 3.0, 4.6, 0.24);
  }

  // The iconic onion dome over the entrance: octagonal drum with glazed lucarnes,
  // moulded ring course, true bulged onion profile, lantern and spire
  const drumY = pTop + 2.7;
  b.addMesh(new THREE.CylinderGeometry(4.1, 4.45, 2.4, 8), b.pal.graniteTrim, -27.2, drumY + 1.2, 0);
  for (const [ddx, ddz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as Array<[number, number]>) {
    b.addBox(b.glassBoxes, -27.2 + ddx * 4.05, drumY + 1.25, ddz * 4.05, ddx !== 0 ? 0.14 : 1.3, 1.5, ddx !== 0 ? 1.3 : 0.14);
  }
  b.addMesh(new THREE.CylinderGeometry(4.45, 4.6, 0.5, 8), b.pal.graniteTrim, -27.2, drumY + 2.6, 0);
  b.addMesh(createOnionGeometry(4.1), b.pal.slateRoof, -27.2, drumY + 2.85, 0);
  const lanY = drumY + 2.85 + 4.1 * 1.52;
  b.addBox(b.trimBoxes, -27.2, lanY + 0.5, 0, 1.05, 1.0, 1.05);
  b.addBox(b.glassBoxes, -27.2, lanY + 0.5, 0, 0.72, 0.72, 0.72);
  b.addBox(b.slateBoxes, -27.2, lanY + 1.18, 0, 1.35, 0.28, 1.35);
  b.ironStruts.addCoords(-27.2, lanY + 1.32, 0, -27.2, lanY + 2.7, 0, 0.06);
  b.addMesh(new THREE.SphereGeometry(0.2, 10, 8), b.pal.graniteTrim, -27.2, lanY + 2.8, 0);

  // East rear face of pavilion: gallery-level arcades into the courtyard
  const eastRot = Math.PI / 2;
  const ex = -22.0;
  for (const lz of [-5.0, -1.7, 1.7, 5.0]) {
    addArcadeBay(b, ex, 0, 0, eastRot, lz, 0, 2.3, 0.3, 3.9);
  }
}

function buildEastPavilion(b: BolhaoBuilder): void {
  const pTop = 12.4;
  b.addBox(b.baseBoxes, 26.8, -1.15, 0, 10.8, 2.6, 15.4);
  b.addBox(b.bodyBoxes, 26.8, pTop * 0.5, 0, 10.4, pTop, 15.0);
  b.addBox(b.trimBoxes, 26.8, pTop + 0.3, 0, 10.9, 0.62, 15.5);

  // East street face: large arched vehicular gateway + flanking arches
  const eastRot = Math.PI / 2;
  const ex = 32;
  b.addFaceBox(b.recessBoxes, ex, 0, 0, eastRot, 0, 2.9, -0.16, 4.6, 5.4, 0.38);
  const r = 2.3;
  b.addMesh(createArchRingGeometry(r, r + 0.42, 0.56), b.pal.graniteTrim, ex + 0.1, 5.6, 0, eastRot);
  b.addFaceBox(b.trimBoxes, ex, 0, 0, eastRot, 0, 6.5, 0.2, 14.6, 0.85, 0.34);
  for (const lz of [-5.2, 5.2]) {
    addShopfront(b, ex, 0, 0, eastRot, lz, 0, 3.2, 0.4, 4.8);
    addFacadeWindow(b, ex, 0, 0, eastRot, lz, 8.6, 0, 2.3, 3.2, 2, 3);
  }

  // Attic parapet above the cornice — the pavilion reads as a raised gatehouse
  // without a separate roof slab colliding with the east wing roof
  b.addBox(b.bodyBoxes, 26.8, pTop + 1.5, 0, 10.0, 1.7, 14.6);
  b.addBox(b.trimBoxes, 26.8, pTop + 2.45, 0, 10.5, 0.4, 15.1);

  // Tall arched pediment gable on the courtyard (west) face, under the roof eave
  const ped = createArchSpandrelGeometry(9.0, 4.4, 6.6, 0.4, 1.0);
  b.addMesh(ped, b.pal.plasterWall, 21.55, 6.4, 0, -Math.PI / 2);
  b.addMesh(createArchRingGeometry(3.0, 3.5, 0.6), b.pal.graniteTrim, 21.5, 6.8, 0, -Math.PI / 2);
  b.addFaceBox(b.glassBoxes, 21.6, 0, 0, -Math.PI / 2, 0, 8.0, 0.56, 4.8, 3.2, 0.14);
  b.addFaceBox(b.trimBoxes, 21.6, 0, 0, -Math.PI / 2, 0, 6.35, 0.5, 5.6, 0.4, 0.3);

  // West face arcade into courtyard
  const westRot = -Math.PI / 2;
  const wx = 21.6;
  for (const lz of [-4.5, -1.5, 1.5, 4.5]) {
    addArcadeBay(b, wx, 0, 0, westRot, lz, 0, 2.3, 0.3, 3.9);
  }
}

function buildCornerRotundas(b: BolhaoBuilder): void {
  // Cylindrical Beaux-Arts rotundas at the four corners (as in the street photos):
  // two storeys of tall arched windows, ring cornice, attic, octagonal drum, big dome
  const specs: Array<[number, number]> = [
    [-26.5, -38.5],
    [26.5, -38.5],
    [-26.5, 38.5],
    [26.5, 38.5],
  ];
  const pTop = 13.0;
  for (const [cx, cz] of specs) {
    b.addMesh(new THREE.CylinderGeometry(5.9, 6.1, 2.6, 20), b.pal.graniteBase, cx, -1.15, cz);
    b.addMesh(new THREE.CylinderGeometry(5.4, 5.5, pTop, 20), b.pal.plasterWall, cx, pTop * 0.5, cz);

    // Tall arched windows + upper windows on four sides
    for (const [dx, dz, rot] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]] as Array<[number, number, number]>) {
      addFacadeWindow(b, cx + dx * 5.5, 0, cz + dz * 5.5, rot, 0, 4.2, 0, 2.6, 4.6, 3, 4);
      addFacadeWindow(b, cx + dx * 5.5, 0, cz + dz * 5.5, rot, 0, 9.6, 0, 2.4, 3.0, 2, 3);
    }

    // Ring cornice, attic, octagonal drum and large slate dome with finial
    b.addMesh(new THREE.CylinderGeometry(5.9, 5.9, 0.55, 20), b.pal.graniteTrim, cx, pTop + 0.28, cz);
    b.addMesh(new THREE.CylinderGeometry(5.1, 5.3, 1.5, 20), b.pal.plasterWall, cx, pTop + 1.3, cz);
    b.addMesh(new THREE.CylinderGeometry(5.5, 5.5, 0.4, 20), b.pal.graniteTrim, cx, pTop + 2.2, cz);
    b.addMesh(new THREE.CylinderGeometry(4.3, 4.6, 1.7, 16), b.pal.graniteTrim, cx, pTop + 3.2, cz);
    addDomeWithFinial(b, cx, pTop + 4.05, cz, 4.2);
  }
}

function buildCrossGallery(b: BolhaoBuilder): void {
  // Transverse wing dividing the courtyard, with arched central passage
  const x0 = -23;
  const x1 = 23;
  const z0 = -4.5;
  const z1 = 1.5;
  const midX = (x0 + x1) * 0.5;
  const midZ = (z0 + z1) * 0.5;
  const bodyTop = 11.0;

  b.addBox(b.bodyBoxes, midX, bodyTop * 0.5, midZ, x1 - x0, bodyTop, z1 - z0);
  b.addBox(b.trimBoxes, midX, bodyTop + 0.3, midZ, x1 - x0 + 0.5, 0.62, z1 - z0 + 0.5);

  // Upper-level walkway bridge facades (matching the photo of the connecting gallery)
  for (const s of [-1, 1]) {
    const fz = s > 0 ? z1 : z0;
    const rot = s > 0 ? 0 : Math.PI;
    for (let lx = -18; lx <= 18; lx += 4.5) {
      addFacadeWindow(b, 0, 0, fz, rot, lx, 8.0, 0, 2.2, 2.8, 2, 3);
    }
    // Iron railing walkway at gallery level
    b.addBox(b.trimBoxes, 0, 6.55, fz + s * 0.25, x1 - x0 - 1, 0.14, 0.18);
    for (let lx = -20; lx <= 20; lx += 1.6) {
      b.addBaluster(lx, 5.75, fz + s * 0.25, 0.85, 0.85);
    }
  }

  // Central arched passage at ground level
  const southRot = 0;
  b.addFaceBox(b.recessBoxes, 0, 0, z1, southRot, 0, 2.4, 0, 4.6, 4.8, 0.4);
  const r = 2.3;
  b.addArch(0, 4.8, z1 + 0.02, r, 0.4, Math.PI / 2);
  b.addMesh(createArchRingGeometry(r, r + 0.4, 0.5), b.pal.graniteTrim, 0, 4.8, z1 + 0.05);
  b.addBox(b.recessBoxes, 0, 2.4, z0, 4.6, 4.8, 0.4);
  b.addArch(0, 4.8, z0 - 0.02, r, 0.4, -Math.PI / 2);
  b.addMesh(createArchRingGeometry(r, r + 0.4, 0.5), b.pal.graniteTrim, 0, 4.8, z0 - 0.05);

  // Gabled slate roof with ridge along X + iron cresting
  const eaveY = 11.6;
  const ridgeY = 14.8;
  const eaves: Array<[number, number]> = [
    [x0 - 0.4, z1 + 0.4],
    [x1 + 0.4, z1 + 0.4],
    [x1 + 0.4, z0 - 0.4],
    [x0 - 0.4, z0 - 0.4],
  ];
  const ridge: Array<[number, number]> = [
    [x0 - 0.4, midZ],
    [x1 + 0.4, midZ],
    [x1 + 0.4, midZ],
    [x0 - 0.4, midZ],
  ];
  b.addMesh(buildHippedRoofGeometry(eaves, ridge, eaveY, ridgeY, 0.2), b.pal.slateRoof);
  b.addBox(b.slateBoxes, midX, ridgeY + 0.08, midZ, x1 - x0 + 0.8, 0.18, 0.4);
  for (const cz of [z0 - 0.3, z1 + 0.3]) {
    b.ironStruts.addCoords(x0 + 0.2, eaveY + 0.12, cz, x1 - 0.2, eaveY + 0.12, cz, 0.028);
    b.ironStruts.addCoords(x0 + 0.2, eaveY + 0.7, cz, x1 - 0.2, eaveY + 0.7, cz, 0.032);
  }
}

function buildMarketStalls(b: BolhaoBuilder): void {
  /**
   * Rows of market stalls with grey gabled zinc roofs, ridge skylights, and warm-lit counters.
   * Exactly like the aerial and interior photos, each row runs NORTH-SOUTH along the courtyard
   * with continuous glazed ridge strips: four rows in the north court, three in the south court,
   * leaving the fountain plaza open to the east.
   */
  const rows: Array<{ xc: number; z0: number; z1: number; tall: boolean }> = [
    { xc: -15.75, z0: -36.5, z1: -8, tall: false },
    { xc: -5.25, z0: -36.5, z1: -8, tall: true },
    { xc: 5.25, z0: -36.5, z1: -8, tall: true },
    { xc: 15.75, z0: -36.5, z1: -8, tall: false },
    { xc: -15.75, z0: 8, z1: 28, tall: false },
    { xc: -5.25, z0: 8, z1: 28, tall: false },
    { xc: 5.25, z0: 8, z1: 28, tall: false },
  ];
  const halfW = 3.5;
  const eaveY = 2.9;

  for (const row of rows) {
    const midZ = (row.z0 + row.z1) * 0.5;
    const len = row.z1 - row.z0;
    const ridgeY = row.tall ? 5.6 : 4.9;
    // Pavement slab under the stall row
    b.addBox(b.trimBoxes, row.xc, 0.12, midZ, halfW * 2 + 0.6, 0.24, len + 0.6);
    // Wooden stall counters along both long (east/west) sides
    b.addBox(b.stallWoodBoxes, row.xc - halfW + 0.55, 0.75, midZ, 1.0, 1.1, len - 0.6);
    b.addBox(b.stallWoodBoxes, row.xc + halfW - 0.55, 0.75, midZ, 1.0, 1.1, len - 0.6);
    // Rear closed stall cabinets with warm-lit displays
    for (let sz = row.z0 + 2.2; sz <= row.z1 - 2.2; sz += 4.4) {
      b.addBox(b.stallWoodBoxes, row.xc, 1.5, sz, halfW * 2 - 1.4, 1.6, 2.4);
      b.addBox(b.recessBoxes, row.xc - halfW + 1.1, 1.55, sz, 0.1, 1.2, 2.0);
      b.addBox(b.recessBoxes, row.xc + halfW - 1.1, 1.55, sz, 0.1, 1.2, 2.0);
      b.addBox(b.glowBoxes, row.xc - halfW + 1.0, 1.5, sz, 0.05, 0.95, 1.9);
      b.addBox(b.glowBoxes, row.xc + halfW - 1.0, 1.5, sz, 0.05, 0.95, 1.9);
    }
    // Warm under-eave strip lighting along both open sides
    b.addBox(b.glowBoxes, row.xc - halfW + 0.2, eaveY - 0.25, midZ, 0.12, 0.1, len - 1.2);
    b.addBox(b.glowBoxes, row.xc + halfW - 0.2, eaveY - 0.25, midZ, 0.12, 0.1, len - 1.2);
    // Iron posts along both long sides
    for (let sz = row.z0 + 0.4; sz <= row.z1 - 0.2; sz += 4.4) {
      b.ironStruts.addCoords(row.xc - halfW + 0.15, 0.24, sz, row.xc - halfW + 0.15, eaveY, sz, 0.07);
      b.ironStruts.addCoords(row.xc + halfW - 0.15, 0.24, sz, row.xc + halfW - 0.15, eaveY, sz, 0.07);
    }
    // Longitudinal eave beams
    b.ironStruts.addCoords(row.xc - halfW + 0.15, eaveY - 0.05, row.z0, row.xc - halfW + 0.15, eaveY - 0.05, row.z1, 0.06);
    b.ironStruts.addCoords(row.xc + halfW - 0.15, eaveY - 0.05, row.z0, row.xc + halfW - 0.15, eaveY - 0.05, row.z1, 0.06);

    // Gabled zinc roof with ridge running along Z (gable ends at the cross aisle)
    const eaves: Array<[number, number]> = [
      [row.xc - halfW - 0.5, row.z1 + 0.5],
      [row.xc + halfW + 0.5, row.z1 + 0.5],
      [row.xc + halfW + 0.5, row.z0 - 0.5],
      [row.xc - halfW - 0.5, row.z0 - 0.5],
    ];
    const ridge: Array<[number, number]> = [
      [row.xc, row.z1 + 0.5],
      [row.xc, row.z1 + 0.5],
      [row.xc, row.z0 - 0.5],
      [row.xc, row.z0 - 0.5],
    ];
    b.addMesh(buildHippedRoofGeometry(eaves, ridge, eaveY, ridgeY, 0.16), b.pal.stallZinc);
    // Translucent ridge skylight strip running the length of the row
    b.addBox(b.stallZincBoxes, row.xc - 0.62, ridgeY + 0.06, midZ, 0.35, 0.1, len + 1.0);
    b.addBox(b.stallZincBoxes, row.xc + 0.62, ridgeY + 0.06, midZ, 0.35, 0.1, len + 1.0);
    b.addBox(b.glassBoxes, row.xc, ridgeY + 0.1, midZ, 0.9, 0.1, len + 1.0);
  }
}

function buildFountainAndKiosk(b: BolhaoBuilder): void {
  // Baroque stone fountain on the open plaza east of the south stall rows
  const fx = 14;
  const fz = 18;
  const basin = new THREE.CylinderGeometry(3.4, 3.6, 0.6, 20);
  b.addMesh(basin, b.pal.fountainStone, fx, 0.3, fz);
  const rim = new THREE.TorusGeometry(3.4, 0.22, 8, 24);
  rim.rotateX(Math.PI / 2);
  b.addMesh(rim, b.pal.fountainStone, fx, 0.62, fz);
  b.addBox(b.recessBoxes, fx, 0.42, fz, 6.2, 0.1, 6.2);
  // Octagonal pedestal with sculptural pinecone finial
  b.addMesh(new THREE.CylinderGeometry(0.55, 0.8, 2.4, 8), b.pal.fountainStone, fx, 1.8, fz);
  b.addMesh(new THREE.CylinderGeometry(0.95, 0.6, 0.5, 8), b.pal.fountainStone, fx, 3.2, fz);
  b.addMesh(new THREE.SphereGeometry(0.55, 12, 10), b.pal.fountainStone, fx, 3.9, fz);
  b.addMesh(new THREE.ConeGeometry(0.35, 1.0, 10), b.pal.fountainStone, fx, 4.65, fz);

  // Small kiosk pavilion with dark hipped roof at the south end of the plaza
  const kx = 14;
  const kz = 32;
  b.addBox(b.trimBoxes, kx, 0.2, kz, 7.6, 0.4, 5.6);
  b.addBox(b.bodyBoxes, kx, 1.7, kz, 6.6, 2.6, 4.6);
  b.addBox(b.glassBoxes, kx, 1.7, kz, 6.7, 1.8, 4.7);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as Array<[number, number]>) {
    b.ironStruts.addCoords(kx + sx * 3.2, 0.4, kz + sz * 2.2, kx + sx * 3.2, 3.1, kz + sz * 2.2, 0.08);
  }
  b.addBox(b.trimBoxes, kx, 3.2, kz, 7.4, 0.3, 5.4);
  const kEaves: Array<[number, number]> = [
    [kx - 3.7, kz + 2.7],
    [kx + 3.7, kz + 2.7],
    [kx + 3.7, kz - 2.7],
    [kx - 3.7, kz - 2.7],
  ];
  const kRidge: Array<[number, number]> = [
    [kx - 1.4, kz + 1.0],
    [kx + 1.4, kz + 1.0],
    [kx + 1.4, kz - 1.0],
    [kx - 1.4, kz - 1.0],
  ];
  b.addMesh(buildHippedRoofGeometry(kEaves, kRidge, 3.35, 5.0, 0.2), b.pal.slateRoof);
}

function buildCourtyardPavingAndStairs(b: BolhaoBuilder, plinthBotY: number): void {
  // Light Portuguese limestone courtyard paving
  const pavingGeom = new THREE.BoxGeometry(46.4, 0.2, 88.4);
  rescaleUVs(pavingGeom, 0.22);
  const paving = b.addMesh(pavingGeom, b.pal.paving, 0, 0.05, 0, 0, false);
  paving.receiveShadow = true;

  // Monumental South entrance staircase descending to the street (as in the front photo)
  const steps = 10;
  const run = 5.4 / steps;
  const rise = 2.2 / steps;
  for (let i = 0; i < steps; i++) {
    const top = 0.24 - (i + 1) * rise;
    const h = top - plinthBotY;
    b.addBox(b.trimBoxes, 0, plinthBotY + h * 0.5, 44.4 + (i + 0.5) * run, 12.0, h, run + 0.05);
  }
  // Flanking stepped cheek walls with ball finials and wrought-iron handrails
  for (const sx of [-6.6, 6.6]) {
    b.addBox(b.trimBoxes, sx, plinthBotY + 0.9, 47.1, 0.7, 2.4, 5.6);
    // Ball finial sits on the cheek wall at the top of the stairs
    b.addMesh(new THREE.SphereGeometry(0.42, 10, 8), b.pal.graniteTrim, sx, plinthBotY + 2.45, 44.7);
    // Handrail slopes down alongside the cheek wall
    b.ironStruts.addCoords(sx - 0.2, plinthBotY + 3.4, 44.4, sx - 0.2, plinthBotY + 1.0, 49.8, 0.05);
  }
}

// ---------- PUBLIC API / EXPORTS

export function buildMercadoDoBolhao(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.60685, 41.14925, terrain, 0.12);
  g.name = 'mercado-do-bolhao';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, -32, -44),
    localTerrainDeltaY(g, terrain, 32, -44),
    localTerrainDeltaY(g, terrain, -32, 44),
    localTerrainDeltaY(g, terrain, 32, 44),
    localTerrainDeltaY(g, terrain, 0, 50)
  );
  const plinthBotY = Math.min(-2.2, minLocalDeltaY - 1.2);

  const pal = createPalette(m);
  const b = new BolhaoBuilder(g, pal);

  buildCourtyardPavingAndStairs(b, plinthBotY);
  buildPerimeterWings(b);
  buildWestEntrancePavilion(b);
  buildEastPavilion(b);
  buildCornerRotundas(b);
  buildCrossGallery(b);
  buildMarketStalls(b);
  buildFountainAndKiosk(b);

  b.finalize();
  return g;
}
