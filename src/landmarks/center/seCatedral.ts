/**
 * @file seCatedral.ts
 *
 * @version 2.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Sé Catedral do Porto, Nasoni Galilé, Cloister, Torre Medieval & Terreiro da Sé.
 *
 * @description
 * Builds the complete Romanesque-Gothic-Baroque cathedral complex anchored to terrain: Terreiro da Sé
 * balustraded granite plaza with Pelourinho spiral column, Vimara Peres equestrian monument, and
 * Torre Medieval with glazed Fernando Távora crown; twin-tower West facade with Baroque portal,
 * 12-spoke Romanesque rose window, open-through belfries, clock dial, balustrades, and ribbed
 * cupolas; basilica nave with flying buttresses and merlons; 5-bay arched Nasoni Galilé loggia;
 * white-plastered crossing lantern tower, transepts, domed apse chapel, chancel, Casa do Cabido,
 * and open-courtyard South Gothic cloister.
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

interface CathedralPalette {
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  naveRoof: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  plazaPaving: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  skyGlass: THREE.MeshPhysicalMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
  bronze: THREE.Material;
  clockDial: THREE.Material;
}

class CathedralBuilder {
  public readonly root: THREE.Group;
  public readonly pal: CathedralPalette;
  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly struts = new StrutBatch();
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly urnMatrices: THREE.Matrix4[] = [];
  public readonly merlonMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: CathedralPalette) {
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

  public addMerlon(x: number, yBottom: number, z: number, rotY = 0, scale = 1.0): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, rotY, 0);
    this.dummy.scale.set(scale, scale, scale);
    this.dummy.updateMatrix();
    this.merlonMatrices.push(this.dummy.matrix.clone());
  }

  public addSpanBeam(
    bucket: BoxItem[],
    a: THREE.Vector3,
    b: THREE.Vector3,
    thicknessW: number,
    thicknessH: number
  ): void {
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 0.05) return;
    const mid = a.clone().addScaledVector(dir, 0.5);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(thicknessW, thicknessH, len), this.pal.graniteBody);
    mesh.position.copy(mid);
    mesh.quaternion.setFromUnitVectors(V(0, 0, 1), dir.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // Keep beams batched unless angled along arbitrary pitch; flying buttress arches are few
    void bucket;
    this.root.add(mesh);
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

    if (this.merlonMatrices.length > 0) {
      const merlonInst = new THREE.InstancedMesh(
        createMerlonGeometry(),
        this.pal.graniteTrim,
        this.merlonMatrices.length
      );
      this.merlonMatrices.forEach((m4, idx) => merlonInst.setMatrixAt(idx, m4));
      merlonInst.instanceMatrix.needsUpdate = true;
      merlonInst.castShadow = true;
      merlonInst.receiveShadow = true;
      this.root.add(merlonInst);
    }

    this.root.add(this.struts.build(this.pal.ironWork, 6));
  }
}

// ---------- HELPER FUNCTIONS

function createPalette(m: CityMaterials): CathedralPalette {
  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#ccc5ba');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#e1dbd0');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#978f85');
  graniteDark.roughness = 0.88;

  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f1ece3');
  plasterWall.roughness = 0.84;

  const naveRoof = m.terracotta.clone();
  naveRoof.color.set('#967a58');
  naveRoof.roughness = 0.88;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#b4553a');
  roofClay.roughness = 0.82;

  const plazaPaving = m.terraceStoneGrid.clone();
  plazaPaving.color.set('#c7c0b4');
  plazaPaving.roughness = 0.86;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#222e39');
  windowGlass.roughness = 0.28;
  windowGlass.metalness = 0.36;

  const skyGlass = m.glass.clone();
  skyGlass.color.set('#5e8599');
  skyGlass.opacity = 0.85;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#1e1c1a',
    roughness: 0.92,
    metalness: 0.05,
  });

  return {
    graniteBody,
    graniteTrim,
    graniteDark,
    plasterWall,
    naveRoof,
    roofClay,
    plazaPaving,
    windowGlass,
    skyGlass,
    recessDark,
    ironWork: m.wroughtIron,
    bronze: m.bronze,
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

function createMerlonGeometry(): THREE.BufferGeometry {
  // Moorish-Romanesque beveled pyramid-capped granite merlon (width 0.78, height 1.25, depth 0.58)
  const shape = new THREE.Shape();
  shape.moveTo(-0.39, 0.0);
  shape.lineTo(0.39, 0.0);
  shape.lineTo(0.39, 0.78);
  shape.lineTo(0.0, 1.26);
  shape.lineTo(-0.39, 0.78);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.54, bevelEnabled: false });
  geom.translate(0, 0, -0.27);
  rescaleUVs(geom, 0.3);
  return geom;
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
    new THREE.Vector2(radius * 0.96, height * 0.26),
    new THREE.Vector2(radius * 0.8, height * 0.58),
    new THREE.Vector2(radius * 0.48, height * 0.85),
    new THREE.Vector2(radius * 0.2, height * 0.96),
    new THREE.Vector2(radius * 0.12, height),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function createSalomonicColumnGeometry(
  baseR: number,
  height: number,
  turns = 4.5,
  radialSegs = 16,
  heightSegs = 44
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const t = iy / heightSegs;
    const y = t * height;
    const taper = 1.0 - 0.18 * t;
    const amp = Math.sin(t * Math.PI) * 0.14;
    const cx = Math.cos(t * turns * Math.PI * 2) * amp;
    const cz = Math.sin(t * turns * Math.PI * 2) * amp;

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const th = u * Math.PI * 2;
      const flute = 1 + 0.12 * Math.sin(th * 2 + t * turns * Math.PI * 2);
      const r = baseR * taper * flute;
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
  tileScale = 0.22,
  includeTopCap = true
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
    pushTri(
      A,
      C,
      D,
      [0, 0],
      [edgeLen * tileScale * 0.8, slope1 * tileScale],
      [edgeLen * tileScale * 0.2, slope0 * tileScale]
    );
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

function addArchedWindow(
  b: CathedralBuilder,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  ly: number,
  lz: number,
  w: number,
  h: number
): void {
  const frameT = 0.22;
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.03, w, h, 0.18);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + frameT * 0.5), ly, lz + 0.09, frameT, h + 0.2, 0.24);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + frameT * 0.5), ly, lz + 0.09, frameT, h + 0.2, 0.24);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly - (h * 0.5 + 0.14), lz + 0.12, w + frameT * 2.2, 0.28, 0.3);

  const r = w * 0.5;
  const archCenterY = oy + ly + h * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const wx = ox + lx * c + (lz + 0.1) * s;
  const wz = oz - lx * s + (lz + 0.1) * c;
  b.addMesh(createArchRingGeometry(r, r + 0.26, 0.24), b.pal.graniteTrim, wx, archCenterY, wz, faceRotY);

  const gx = ox + lx * c + (lz + 0.03) * s;
  const gz = oz - lx * s + (lz + 0.03) * c;
  const glassArch = new THREE.CylinderGeometry(r, r, 0.16, 14, 1, false, 0, Math.PI);
  glassArch.rotateZ(Math.PI / 2);
  glassArch.rotateY(Math.PI / 2);
  b.addMesh(glassArch, b.pal.windowGlass, gx, archCenterY, gz, faceRotY, 0, false);
}

function addTowerArchOpening(
  b: CathedralBuilder,
  cx: number,
  cz: number,
  faceRotY: number,
  spanW: number,
  yFloor: number,
  yTop: number,
  archW: number,
  impostY: number,
  sillH: number,
  wallT: number,
  faceHalfW: number
): void {
  const hw = spanW * 0.5;
  const pierW = (spanW - archW) * 0.5;
  const faceZ = faceHalfW - wallT * 0.5;
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const toWorld = (lx: number, ly: number, lz: number): THREE.Vector3 =>
    V(cx + lx * c + lz * s, ly, cz - lx * s + lz * c);

  const pierH = impostY - yFloor;
  for (const sx of [-1, 1]) {
    b.addFaceBox(b.bodyBoxes, cx, yFloor, cz, faceRotY, sx * (hw - pierW * 0.5), pierH * 0.5, faceZ, pierW, pierH, wallT);
  }
  if (sillH > 0.1) {
    b.addFaceBox(b.bodyBoxes, cx, yFloor, cz, faceRotY, 0, sillH * 0.5, faceZ, archW + 0.2, sillH, wallT);
  }

  const spandrel = createArchSpandrelGeometry(spanW, yTop - yFloor, archW, pierH, wallT);
  const spPos = toWorld(0, yFloor, faceZ);
  b.addMesh(spandrel, b.pal.graniteBody, spPos.x, spPos.y, spPos.z, faceRotY);

  const ringPos = toWorld(0, impostY, faceHalfW + 0.04);
  b.addMesh(createArchRingGeometry(archW * 0.5, archW * 0.5 + 0.34, 0.24), b.pal.graniteTrim, ringPos.x, ringPos.y, ringPos.z, faceRotY);
}

function buildWestTowersAndFacade(b: CathedralBuilder, bellGeom: THREE.LatheGeometry): void {
  const towerX = -14.0;
  const towerW = 10.0;
  const halfT = towerW * 0.5;
  const towerCorniceY = 30.0;

  for (const zSide of [-1, 1]) {
    const tz = zSide * 10.0;
    const isNorth = zSide < 0;

    // Grounded solid tower shaft up to belfry sill (y = -3.0 .. 22.8)
    b.addBox(b.darkBoxes, towerX, -1.0, tz, towerW + 0.8, 4.0, towerW + 0.8);
    b.addBox(b.bodyBoxes, towerX, 11.4, tz, towerW, 22.8, towerW);

    // Corner & mid-face stepped vertical Romanesque granite buttresses
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.addBox(b.trimBoxes, towerX + sx * (halfT - 0.3), 7.5, tz + sz * (halfT - 0.3), 1.35, 15.0, 1.35);
        b.addBox(b.bodyBoxes, towerX + sx * (halfT - 0.42), 22.2, tz + sz * (halfT - 0.42), 1.05, 15.6, 1.05);
      }
    }
    // Central vertical buttress strips on West & outer faces + cruciform arrow-slit loopholes
    b.addBox(b.trimBoxes, towerX - halfT - 0.16, 7.5, tz, 0.55, 15.0, 1.25);
    b.addBox(b.trimBoxes, towerX, 7.2, tz + zSide * (halfT + 0.16), 1.35, 14.4, 0.55);
    for (const slitY of [6.8, 12.2, 17.5]) {
      b.addBox(b.recessBoxes, towerX - halfT - 0.04, slitY, tz - 1.8, 0.18, 1.15, 0.24);
      b.addBox(b.recessBoxes, towerX, slitY, tz + zSide * (halfT + 0.04), 0.24, 1.15, 0.18);
      b.addBox(b.recessBoxes, towerX, slitY + 0.15, tz + zSide * (halfT + 0.04), 0.72, 0.2, 0.18);
    }

    // Open-through Belfry Chamber (y = 22.8 .. 30.0)
    b.addBox(b.bodyBoxes, towerX, 23.1, tz, towerW, 0.7, towerW);
    b.addBox(b.bodyBoxes, towerX, 29.7, tz, towerW, 0.8, towerW);
    b.addBox(b.darkBoxes, towerX, 26.2, tz, 1.8, 6.2, 1.8); // Inner stair core

    // West Face (-X): single tall arched belfry opening
    addTowerArchOpening(b, towerX, tz, -Math.PI / 2, 10.0, 22.8, 29.6, 3.6, 26.8, 0.65, 1.2, halfT);
    // East Face (+X): single arched belfry opening
    addTowerArchOpening(b, towerX, tz, Math.PI / 2, 10.0, 22.8, 29.6, 3.4, 26.8, 0.85, 1.2, halfT);

    // Outer Flank Face (North for North Tower, South for South Tower): 2 paired arched belfry openings
    const outerRot = isNorth ? Math.PI : 0;
    addTowerArchOpening(b, towerX - 2.3, tz, outerRot, 5.2, 22.8, 29.6, 2.05, 27.0, 0.75, 1.2, halfT);
    addTowerArchOpening(b, towerX + 2.3, tz, outerRot, 5.2, 22.8, 29.6, 2.05, 27.0, 0.75, 1.2, halfT);
    // Inner Flank Face (facing central nave roof): solid masonry above 22.8 m
    b.addBox(b.bodyBoxes, towerX, 26.2, tz - zSide * (halfT - 0.55), towerW, 6.8, 1.1);

    // North Tower: circular Clock Dial below paired arches on North face (input_file_13.png)
    if (isNorth) {
      const bezel = new THREE.TorusGeometry(1.62, 0.18, 10, 24);
      b.addMesh(bezel, b.pal.graniteTrim, towerX, 19.6, tz - halfT - 0.08, outerRot);
      const dial = new THREE.CircleGeometry(1.5, 24);
      b.addMesh(dial, b.pal.clockDial, towerX, 19.6, tz - halfT - 0.11, outerRot, 0, false);
    }

    // Hanging bronze bell visible in North Tower West belfry opening (input_file_11.jpeg)
    if (isNorth) {
      const bell = new THREE.Mesh(bellGeom, b.pal.bronze);
      bell.scale.set(0.95, 1.45, 0.95);
      bell.position.set(towerX - 1.5, 26.1, tz);
      bell.castShadow = true;
      b.root.add(bell);
      b.addBox(b.darkBoxes, towerX - 1.5, 27.7, tz, 0.55, 0.45, 1.4);
    }

    // Tower Cornice, Perimeter Stone Balustrade, 4 Corner Pinnacles & Ribbed Baroque Cupola
    b.addBox(b.trimBoxes, towerX, towerCorniceY, tz, towerW + 0.9, 0.65, towerW + 0.9);
    b.addBox(b.trimBoxes, towerX, towerCorniceY + 0.5, tz, towerW + 1.35, 0.48, towerW + 1.35);

    const balY = towerCorniceY + 0.74;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = towerX + sx * (halfT + 0.15);
        const pz = tz + sz * (halfT + 0.15);
        b.addBox(b.trimBoxes, px, balY + 0.75, pz, 0.9, 1.5, 0.9);
        b.addUrn(px, balY + 1.5, pz, 2.75, 0.62);
      }
    }
    for (let side = 0; side < 4; side++) {
      const ang = side * (Math.PI / 2);
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      b.addFaceBox(b.trimBoxes, towerX, balY + 1.25, tz, ang, 0, 0, halfT + 0.15, towerW - 0.5, 0.24, 0.45);
      for (let i = 0; i < 9; i++) {
        const u = -3.8 + (i / 8) * 7.6;
        b.addBaluster(towerX + u * c + (halfT + 0.15) * s, balY, tz - u * s + (halfT + 0.15) * c, 1.15, 0.9);
      }
    }

    // Ribbed Baroque Stone Cupola + Octagonal Lantern + Iron Cross (y = 30.8 .. 38.2)
    b.addBox(b.bodyBoxes, towerX, balY + 0.55, tz, 7.6, 1.1, 7.6);
    const cupola = createCupolaGeometry(3.6, 3.6);
    b.addMesh(cupola, b.pal.graniteBody, towerX, balY + 1.05, tz);
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      b.addBox(
        b.trimBoxes,
        towerX + Math.cos(a) * 2.1,
        balY + 2.65,
        tz + Math.sin(a) * 2.1,
        0.26,
        3.2,
        0.26,
        -a,
        0.48
      );
    }
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.05, 1.4, 8), b.pal.graniteTrim);
    lantern.position.set(towerX, balY + 5.2, tz);
    lantern.castShadow = true;
    b.root.add(lantern);
    b.struts.addCoords(towerX, balY + 5.8, tz, towerX, balY + 7.6, tz, 0.065);
    b.struts.addCoords(towerX, balY + 7.0, tz - 0.55, towerX, balY + 7.0, tz + 0.55, 0.055);
  }

  // Central West Bay between the two towers (x = -14.0, z = -5.0 .. +5.0, y = 0 .. 24.8)
  b.addBox(b.darkBoxes, towerX, -1.0, 0, 9.2, 4.0, 10.2);
  b.addBox(b.bodyBoxes, towerX, 11.8, 0, 8.6, 23.6, 10.0);
  b.addBox(b.trimBoxes, towerX - 4.45, 23.4, 0, 0.9, 0.7, 10.2);

  // 9 Crenellated granite merlons crowning the central West facade parapet
  for (let i = 0; i < 9; i++) {
    const mz = -4.2 + (i / 8) * 8.4;
    b.addMerlon(towerX - 4.45, 23.75, mz, Math.PI / 2, 1.0);
  }

  // Deep Semicircular Relieving Arch & 12-Spoke Romanesque Rose Window (y = 14.0 .. 22.5)
  const westRot = -Math.PI / 2;
  const roseY = 17.8;
  b.addFaceBox(b.recessBoxes, towerX, roseY, 0, westRot, 0, -0.4, 4.3, 6.8, 7.2, 0.4);
  const relievingArch = createArchRingGeometry(3.45, 4.35, 0.72);
  b.addMesh(relievingArch, b.pal.graniteTrim, towerX - 4.42, roseY + 0.1, 0, westRot);

  const roseBack = new THREE.Mesh(new THREE.CircleGeometry(2.65, 24), b.pal.windowGlass);
  roseBack.position.set(towerX - 4.42, roseY, 0);
  roseBack.rotation.y = westRot;
  b.root.add(roseBack);

  const roseOuterRing = new THREE.TorusGeometry(2.72, 0.24, 10, 24);
  b.addMesh(roseOuterRing, b.pal.graniteTrim, towerX - 4.46, roseY, 0, westRot);
  const roseInnerRing = new THREE.TorusGeometry(0.65, 0.14, 8, 16);
  b.addMesh(roseInnerRing, b.pal.graniteTrim, towerX - 4.48, roseY, 0, westRot);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    b.struts.addCoords(
      towerX - 4.48,
      roseY + Math.sin(a) * 0.65,
      Math.cos(a) * 0.65,
      towerX - 4.48,
      roseY + Math.sin(a) * 2.65,
      Math.cos(a) * 2.65,
      0.085
    );
  }

  // Baroque West Entrance Portal, Paired Columns, Balcony & Virgin Niche (y = 0 .. 13.5)
  b.addFaceBox(b.recessBoxes, towerX, 0, 0, westRot, 0, 2.3, 4.36, 2.8, 4.6, 0.4);
  b.addFaceBox(b.trimBoxes, towerX, 0, 0, westRot, 0, 4.85, 4.55, 3.9, 0.6, 0.55);
  for (const cz of [-2.85, -2.05, 2.05, 2.85]) {
    b.addBox(b.trimBoxes, towerX - 4.82, 0.6, cz, 0.72, 1.2, 0.72);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 4.6, 10), b.pal.graniteTrim);
    col.position.set(towerX - 4.82, 3.5, cz);
    col.castShadow = true;
    b.root.add(col);
  }
  b.addBox(b.trimBoxes, towerX - 4.85, 6.25, 0, 1.25, 0.72, 6.6);
  // Projecting stone balcony balustrade + broken pediment volutes + Virgin statue niche
  b.addBox(b.trimBoxes, towerX - 5.15, 7.25, 0, 0.9, 0.26, 2.8);
  for (let i = 0; i < 4; i++) {
    b.addBaluster(towerX - 5.45, 6.6, -0.9 + i * 0.6, 0.65, 0.72);
  }
  b.addFaceBox(b.recessBoxes, towerX, 8.2, 0, westRot, 0, 1.7, 4.38, 1.45, 3.0, 0.38);
  b.addMesh(createArchRingGeometry(0.75, 1.08, 0.38), b.pal.graniteTrim, towerX - 4.52, 10.9, 0, westRot);
  b.addBox(b.trimBoxes, towerX - 4.46, 9.5, 0, 0.42, 1.75, 0.55); // Virgin statue silhouette
  for (const sz of [-1, 1]) {
    const vol = createVoluteGeometry(1.75, 2.6, 0.48, sz > 0);
    b.addMesh(vol, b.pal.graniteTrim, towerX - 4.62, 6.65, sz * 1.1, westRot);
  }
}

function buildNaveAislesAndGalile(b: CathedralBuilder): void {
  // 1. Basilica Central Nave (x = -9.0 .. +14.0, z = -5.2 .. +5.2, y = 0 .. 21.5)
  b.addBox(b.darkBoxes, 2.5, -1.0, 0, 23.5, 4.0, 22.0);
  b.addBox(b.bodyBoxes, 2.5, 10.75, 0, 23.0, 21.5, 10.4);
  b.addBox(b.trimBoxes, 2.5, 21.65, 0, 23.2, 0.55, 10.8);

  // Pitched gabled Nave Roof (y = 21.8 .. 24.8)
  const naveEaves: Array<[number, number]> = [
    [-9.2, 5.45],
    [14.2, 5.45],
    [14.2, -5.45],
    [-9.2, -5.45],
  ];
  const naveRidge: Array<[number, number]> = [
    [-9.2, 0.08],
    [14.2, 0.08],
    [14.2, -0.08],
    [-9.2, -0.08],
  ];
  b.addMesh(buildHippedRoofGeometry(naveEaves, naveRidge, 21.8, 24.8, 0.24), b.pal.naveRoof);

  // Continuous crenellated granite merlons along North & South Nave eaves (input_file_13.png)
  for (const sz of [-1, 1]) {
    for (let mx = -8.0; mx <= 13.0; mx += 1.75) {
      b.addMerlon(mx, 21.85, sz * 5.2, 0, 0.96);
    }
  }

  // 2. Lower Side Aisles (North & South, z = ±5.2 .. ±10.8, y = 0 .. 13.2) + Lean-to Roofs
  for (const sz of [-1, 1]) {
    b.addBox(b.bodyBoxes, 2.5, 6.6, sz * 8.0, 23.0, 13.2, 5.6);
    const zIn = sz > 0 ? 5.2 : -10.8;
    const zOut = sz > 0 ? 10.8 : -5.2;
    const yIn = sz > 0 ? 15.0 : 13.2;
    const yOut = sz > 0 ? 13.2 : 15.0;
    const aisleEaves: Array<[number, number]> = [
      [-9.0, zOut],
      [14.0, zOut],
      [14.0, zIn],
      [-9.0, zIn],
    ];
    const aisleRidge: Array<[number, number]> = [
      [-9.0, zOut],
      [14.0, zOut],
      [14.0, zIn],
      [-9.0, zIn],
    ];
    // Build sloped aisle lean-to quad directly for exact inward slope
    const pos = new Float32Array([
      -9.0, yIn, zIn, 14.0, yIn, zIn, 14.0, yOut, zOut,
      -9.0, yIn, zIn, 14.0, yOut, zOut, -9.0, yOut, zOut,
    ]);
    const uvs = new Float32Array([0, 0, 5, 0, 5, 1.5, 0, 0, 5, 1.5, 0, 1.5]);
    const gAisle = new THREE.BufferGeometry();
    gAisle.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    gAisle.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    gAisle.computeVertexNormals();
    b.addMesh(gAisle, b.pal.naveRoof);
    void aisleEaves;
    void aisleRidge;
  }

  // 3. Four Pairs of Stepped Buttress Piers & Angled Flying Buttresses + Clerestory Windows
  const bayXs = [-4.2, 1.4, 7.0, 12.6];
  for (const bx of bayXs) {
    for (const sz of [-1, 1]) {
      // Outer aisle pier topped with granite coping + merlon
      b.addBox(b.trimBoxes, bx, 7.4, sz * 11.15, 1.55, 14.8, 1.4);
      b.addMerlon(bx, 14.8, sz * 11.15, 0, 0.92);
      // Angled granite flying-buttress arch spanning across aisle roof to upper nave wall
      b.addSpanBeam(
        b.bodyBoxes,
        V(bx, 14.2, sz * 10.9),
        V(bx, 19.6, sz * 5.2),
        1.05,
        1.25
      );
      b.addBox(b.trimBoxes, bx, 18.2, sz * 5.3, 1.15, 6.4, 0.55);
    }
  }
  for (const wx of [-6.8, -1.4, 4.2, 9.8]) {
    for (const sz of [-1, 1]) {
      const faceRot = sz > 0 ? 0 : Math.PI;
      addArchedWindow(b, 0, 0, 0, faceRot, sz > 0 ? wx : -wx, 17.8, 5.22, 1.55, 2.5);
    }
  }

  // 4. Nicolau Nasoni's Galilé — 5-Bay North Baroque Loggia (x = -7.5 .. +12.5, z = -15.6 .. -10.8)
  const galRot = Math.PI;
  const gMinX = -7.5;
  const gMaxX = 12.5;
  const gFrontZ = -15.6;
  const gFloorY = 1.8;

  // Raised terrace podium + shadowed gallery floor & inner aisle backing
  b.addBox(b.darkBoxes, 2.5, -0.4, -13.2, 20.4, 4.4, 5.2);
  b.addBox(b.trimBoxes, 2.5, gFloorY - 0.15, -13.2, 20.6, 0.3, 5.4);
  b.addBox(b.recessBoxes, 2.5, 5.6, -10.95, 19.6, 7.4, 0.24);

  // 5 Open Semicircular Arches along z = -15.6
  const nBays = 5;
  const bayW = (gMaxX - gMinX) / nBays; // 4.0 m per bay
  for (let i = 0; i < nBays; i++) {
    const cx = gMinX + (i + 0.5) * bayW;
    addTowerArchOpening(b, cx, gFrontZ + 0.45, galRot, bayW, gFloorY, 9.6, 2.7, 7.2, 0.0, 0.9, 0.45);
    // Rusticated pilasters between bays
    b.addBox(b.trimBoxes, gMinX + i * bayW, 5.7, gFrontZ - 0.12, 0.72, 7.8, 0.42);
    // Turned balustrades across the 4 outer bays (leaving central bay i === 2 open for stair)
    if (i !== 2) {
      b.addBox(b.trimBoxes, cx, gFloorY + 0.2, gFrontZ, 2.9, 0.4, 0.48);
      b.addBox(b.trimBoxes, cx, gFloorY + 1.35, gFrontZ, 2.9, 0.22, 0.48);
      for (let k = 0; k < 4; k++) {
        b.addBaluster(cx - 1.05 + k * 0.7, gFloorY + 0.4, gFrontZ, 0.85, 0.78);
      }
    }
  }
  b.addBox(b.trimBoxes, gMaxX, 5.7, gFrontZ - 0.12, 0.72, 7.8, 0.42);

  // Galilé Baroque entablature cornice, roof balustrade, urns & scrolled central pediment gable
  b.addBox(b.trimBoxes, 2.5, 9.75, gFrontZ - 0.12, 20.8, 0.65, 1.1);
  b.addBox(b.trimBoxes, 2.5, 10.45, -13.2, 20.4, 0.8, 5.2);
  // Sloped loggia roof joining back to aisle wall
  const galRoofPos = new Float32Array([
    gMinX, 11.8, -10.8, gMaxX, 11.8, -10.8, gMaxX, 10.5, gFrontZ + 0.2,
    gMinX, 11.8, -10.8, gMaxX, 10.5, gFrontZ + 0.2, gMinX, 10.5, gFrontZ + 0.2,
  ]);
  const galRoofUv = new Float32Array([0, 0, 5, 0, 5, 1.5, 0, 0, 5, 1.5, 0, 1.5]);
  const galRoofGeom = new THREE.BufferGeometry();
  galRoofGeom.setAttribute('position', new THREE.BufferAttribute(galRoofPos, 3));
  galRoofGeom.setAttribute('uv', new THREE.BufferAttribute(galRoofUv, 2));
  galRoofGeom.computeVertexNormals();
  b.addMesh(galRoofGeom, b.pal.naveRoof);

  for (let i = 0; i <= nBays; i++) {
    const px = gMinX + i * bayW;
    b.addBox(b.trimBoxes, px, 10.65, gFrontZ - 0.12, 0.7, 1.2, 0.6);
    b.addUrn(px, 11.25, gFrontZ - 0.12, 1.55, 0.45);
  }
  // Ornate central scrolled pediment crest above middle arch
  b.addBox(b.trimBoxes, 2.5, 10.9, gFrontZ - 0.15, 3.6, 1.55, 0.55);
  b.addMesh(createArchRingGeometry(0.95, 1.45, 0.55), b.pal.graniteTrim, 2.5, 11.55, gFrontZ - 0.15, galRot);
  b.addUrn(2.5, 12.95, gFrontZ - 0.15, 1.35, 0.42);

  // Central front granite staircase descending from Galilé to Terreiro da Sé (z = -15.6 .. -19.2)
  const gSteps = 7;
  const gRun = 3.6 / gSteps;
  const gRise = gFloorY / gSteps;
  for (let s = 0; s < gSteps; s++) {
    const sz = gFrontZ - 0.2 - (s + 0.5) * gRun;
    const top = gFloorY - s * gRise;
    b.addBox(b.trimBoxes, 2.5, top * 0.5, sz, 3.4, top, gRun + 0.06);
  }
  for (const sx of [0.65, 4.35]) {
    b.addBox(b.trimBoxes, sx, gFloorY * 0.5 + 0.25, gFrontZ - 2.0, 0.48, gFloorY * 0.5 + 0.8, 3.8);
    b.addUrn(sx, 1.35, gFrontZ - 3.7, 1.2, 0.38);
  }
}

function buildCrossingTranseptsAndChancel(b: CathedralBuilder): void {
  // 1. North & South Transepts (x = 13.8 .. 22.8, z = -15.6 .. +15.6, y = 0 .. 20.6)
  b.addBox(b.darkBoxes, 18.3, -1.0, 0, 9.6, 4.0, 32.0);
  b.addBox(b.bodyBoxes, 18.3, 10.3, 0, 9.0, 20.6, 31.2);
  for (const sz of [-1, 1]) {
    // Corner stepped granite buttresses with merlons on transept gables
    for (const sx of [-1, 1]) {
      const bx = 18.3 + sx * 4.25;
      const bz = sz * 15.65;
      b.addBox(b.trimBoxes, bx, 10.8, bz, 1.45, 21.6, 1.45);
      b.addMerlon(bx, 21.6, bz, 0, 0.98);
    }
    const faceRot = sz > 0 ? 0 : Math.PI;
    addArchedWindow(b, 18.3, 0, 0, faceRot, 0, 14.5, 15.65, 2.4, 4.4);
  }

  // Transept pitched terracotta/stone roofs
  const transEaves: Array<[number, number]> = [
    [13.6, 15.8],
    [23.0, 15.8],
    [23.0, -15.8],
    [13.6, -15.8],
  ];
  const transRidge: Array<[number, number]> = [
    [18.2, 13.5],
    [18.4, 13.5],
    [18.4, -13.5],
    [18.2, -13.5],
  ];
  b.addMesh(buildHippedRoofGeometry(transEaves, transRidge, 20.6, 23.2, 0.24), b.pal.naveRoof);

  // 2. White-Plaster Square Crossing Lantern Tower (Torre-Lanterna, x = 13.8 .. 22.8, z = -4.6 .. +4.6, y = 21.5 .. 29.4)
  b.addBox(b.plasterBoxes, 18.3, 25.4, 0, 8.8, 7.8, 8.8);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.addBox(b.trimBoxes, 18.3 + sx * 4.25, 25.4, sz * 4.25, 0.85, 8.0, 0.85);
    }
  }
  b.addBox(b.trimBoxes, 18.3, 29.35, 0, 9.3, 0.65, 9.3);
  // Crenellated granite merlons ringing the crossing tower top (input_file_13.png)
  for (let i = 0; i < 6; i++) {
    const u = -3.8 + (i / 5) * 7.6;
    b.addMerlon(18.3 + u, 29.65, -4.35, 0, 0.88);
    b.addMerlon(18.3 + u, 29.65, 4.35, 0, 0.88);
    b.addMerlon(13.95, 29.65, u, Math.PI / 2, 0.88);
    b.addMerlon(22.65, 29.65, u, Math.PI / 2, 0.88);
  }
  // Semicircular Gothic Lunette Windows with vertical mullions on North & South faces
  for (const sz of [-1, 1]) {
    const faceRot = sz > 0 ? 0 : Math.PI;
    const lz = sz * 4.42;
    const lunGlass = new THREE.CylinderGeometry(2.35, 2.35, 0.18, 16, 1, false, 0, Math.PI);
    lunGlass.rotateZ(Math.PI / 2);
    lunGlass.rotateY(Math.PI / 2);
    b.addMesh(lunGlass, b.pal.windowGlass, 18.3, 24.4, lz, faceRot, 0, false);
    b.addMesh(createArchRingGeometry(2.35, 2.68, 0.28), b.pal.graniteTrim, 18.3, 24.4, lz + sz * 0.06, faceRot);
    b.addBox(b.trimBoxes, 18.3, 24.25, lz + sz * 0.08, 5.2, 0.32, 0.26);
    for (const mx of [-1.0, 0, 1.0]) {
      const mh = Math.sqrt(Math.max(0.1, 2.35 * 2.35 - mx * mx));
      b.addBox(b.trimBoxes, 18.3 + mx, 24.4 + mh * 0.5, lz + sz * 0.08, 0.16, mh, 0.22);
    }
  }

  // 3. North-East Rounded Apse Chapel (Absidíolo) with Terracotta Dome & Cupola (input_file_13.png)
  const apseX = 23.6;
  const apseZ = -9.4;
  const apseBody = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.45, 13.8, 18), b.pal.graniteBody);
  apseBody.position.set(apseX, 6.2, apseZ);
  apseBody.castShadow = true;
  apseBody.receiveShadow = true;
  b.root.add(apseBody);

  const apseDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.48, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    b.pal.roofClay
  );
  apseDome.position.set(apseX, 13.0, apseZ);
  apseDome.scale.set(1, 0.72, 1);
  apseDome.castShadow = true;
  b.root.add(apseDome);

  const apseLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.35, 8), b.pal.graniteTrim);
  apseLantern.position.set(apseX, 15.6, apseZ);
  const apseCap = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), b.pal.graniteTrim);
  apseCap.position.set(apseX, 16.25, apseZ);
  b.root.add(apseLantern, apseCap);

  // 4. East Chancel (Capela-Mor, x = 22.8 .. 33.8, z = -5.8 .. +5.8, y = 0 .. 19.6)
  b.addBox(b.darkBoxes, 28.3, -1.0, 0, 11.4, 4.0, 12.0);
  b.addBox(b.bodyBoxes, 28.3, 9.8, 0, 11.0, 19.6, 11.6);
  for (const px of [27.5, 33.4]) {
    for (const sz of [-1, 1]) {
      b.addBox(b.trimBoxes, px, 10.2, sz * 5.95, 1.25, 20.4, 0.85);
    }
  }
  const chancelEaves: Array<[number, number]> = [
    [22.6, 6.0],
    [34.0, 6.0],
    [34.0, -6.0],
    [22.6, -6.0],
  ];
  const chancelRidge: Array<[number, number]> = [
    [22.6, 0.08],
    [32.5, 0.08],
    [32.5, -0.08],
    [22.6, -0.08],
  ];
  b.addMesh(buildHippedRoofGeometry(chancelEaves, chancelRidge, 19.6, 22.4, 0.24), b.pal.roofClay);
}

function buildCloisterAndCasaDoCabido(b: CathedralBuilder): void {
  // 1. Open-Courtyard South Gothic Cloister (x = 4.0 .. 26.5, z = 11.0 .. 33.0)
  const cX0 = 4.0;
  const cX1 = 26.5;
  const cZ0 = 11.0;
  const cZ1 = 33.0;
  const gW = 4.8; // Gallery depth
  const courtX0 = cX0 + gW;
  const courtX1 = cX1 - gW;
  const courtZ0 = cZ0 + gW;
  const courtZ1 = cZ1 - gW;

  // Ground plinth + open courtyard stone paving + central granite fountain
  b.addBox(b.darkBoxes, (cX0 + cX1) * 0.5, -1.6, (cZ0 + cZ1) * 0.5, cX1 - cX0 + 0.6, 3.2, cZ1 - cZ0 + 0.6);
  b.addBox(b.trimBoxes, (courtX0 + courtX1) * 0.5, 0.12, (courtZ0 + courtZ1) * 0.5, courtX1 - courtX0 + 0.8, 0.24, courtZ1 - courtZ0 + 0.8);
  const ftnBase = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.05, 0.65, 8), b.pal.graniteTrim);
  ftnBase.position.set((courtX0 + courtX1) * 0.5, 0.55, (courtZ0 + courtZ1) * 0.5);
  const ftnShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 1.8, 10), b.pal.graniteTrim);
  ftnShaft.position.set((courtX0 + courtX1) * 0.5, 1.5, (courtZ0 + courtZ1) * 0.5);
  b.root.add(ftnBase, ftnShaft);

  // Outer Cloister Perimeter Walls (y = 0 .. 11.4)
  b.addBox(b.bodyBoxes, cX0 + 0.5, 5.7, (cZ0 + cZ1) * 0.5, 1.0, 11.4, cZ1 - cZ0);
  b.addBox(b.bodyBoxes, cX1 - 0.5, 5.7, (cZ0 + cZ1) * 0.5, 1.0, 11.4, cZ1 - cZ0);
  b.addBox(b.bodyBoxes, (cX0 + cX1) * 0.5, 5.7, cZ1 - 0.5, cX1 - cX0, 11.4, 1.0);
  b.addBox(b.bodyBoxes, (cX0 + cX1) * 0.5, 5.7, cZ0 + 0.5, cX1 - cX0, 11.4, 1.0);

  // 4 Open Arched Gothic Cloister Courtyard Galleries (facing inward toward courtyard center)
  const cxMid = (courtX0 + courtX1) * 0.5;
  const czMid = (courtZ0 + courtZ1) * 0.5;
  const bayCount = 5;
  const spanX = (courtX1 - courtX0) / bayCount;
  const spanZ = (courtZ1 - courtZ0) / bayCount;
  for (let i = 0; i < bayCount; i++) {
    const bx = courtX0 + (i + 0.5) * spanX;
    const bz = courtZ0 + (i + 0.5) * spanZ;
    // North courtyard gallery (facing +Z) & South courtyard gallery (facing -Z)
    addTowerArchOpening(b, bx, courtZ0, 0, spanX, 0.0, 8.8, spanX * 0.64, 6.2, 1.15, 0.65, 0.32);
    addTowerArchOpening(b, bx, courtZ1, Math.PI, spanX, 0.0, 8.8, spanX * 0.64, 6.2, 1.15, 0.65, 0.32);
    // West courtyard gallery (facing +X) & East courtyard gallery (facing -X)
    addTowerArchOpening(b, courtX0, bz, Math.PI / 2, spanZ, 0.0, 8.8, spanZ * 0.64, 6.2, 1.15, 0.65, 0.32);
    addTowerArchOpening(b, courtX1, bz, -Math.PI / 2, spanZ, 0.0, 8.8, spanZ * 0.64, 6.2, 1.15, 0.65, 0.32);
  }
  void cxMid;
  void czMid;

  // Inward-sloping terracotta cloister gallery roofs (outer y = 11.6 -> courtyard y = 8.9, open courtyard center!)
  const cloisterOuter: Array<[number, number]> = [
    [cX0 - 0.3, cZ1 + 0.3],
    [cX1 + 0.3, cZ1 + 0.3],
    [cX1 + 0.3, cZ0 - 0.3],
    [cX0 - 0.3, cZ0 - 0.3],
  ];
  const cloisterInner: Array<[number, number]> = [
    [courtX0 - 0.2, courtZ1 + 0.2],
    [courtX1 + 0.2, courtZ1 + 0.2],
    [courtX1 + 0.2, courtZ0 - 0.2],
    [courtX0 - 0.2, courtZ0 - 0.2],
  ];
  b.addMesh(buildHippedRoofGeometry(cloisterOuter, cloisterInner, 11.6, 8.9, 0.24, false), b.pal.roofClay);

  // 2. Casa do Cabido / Sacristy Wing (x = 22.8 .. 33.8, z = 5.8 .. 26.0, y = 0 .. 16.5)
  b.addBox(b.darkBoxes, 28.3, -1.0, 15.9, 11.4, 4.0, 20.6);
  b.addBox(b.bodyBoxes, 28.3, 6.8, 15.9, 11.0, 13.6, 20.2);
  b.addBox(b.trimBoxes, 28.3, 13.7, 15.9, 11.4, 0.55, 20.6);
  for (const wz of [10.0, 15.5, 21.0]) {
    addArchedWindow(b, 33.82, 0, wz, Math.PI / 2, 0, 9.6, 0, 1.45, 2.4);
  }
  const cabidoEaves: Array<[number, number]> = [
    [22.6, 26.2],
    [34.0, 26.2],
    [34.0, 5.6],
    [22.6, 5.6],
  ];
  const cabidoRidge: Array<[number, number]> = [
    [28.2, 21.0],
    [28.4, 21.0],
    [28.4, 10.5],
    [28.2, 10.5],
  ];
  b.addMesh(buildHippedRoofGeometry(cabidoEaves, cabidoRidge, 13.9, 16.6, 0.24), b.pal.roofClay);
}

function buildTerreiroPlazaAndMonuments(b: CathedralBuilder): void {
  // 1. Terreiro da Sé Paved Granite Plaza (x = -41.0 .. -10.0, z = -22.0 .. +15.0)
  b.addBox(b.darkBoxes, -25.5, -1.85, -3.5, 31.4, 3.7, 37.4);

  const deckGeom = new THREE.BoxGeometry(31.0, 0.35, 37.0);
  const uv = deckGeom.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 3.5, uv.getY(i) * 3.5);
  }
  uv.needsUpdate = true;
  b.addMesh(deckGeom, b.pal.plazaPaving, -25.5, 0.05, -3.5, 0, 0, false);

  // Plaza perimeter stone retaining parapet & balusters along West (-40.8) & North-West (-21.8)
  b.addBox(b.trimBoxes, -40.75, 0.65, -3.5, 0.6, 1.0, 36.6);
  b.addBox(b.trimBoxes, -34.8, 0.65, -21.75, 12.2, 1.0, 0.6);
  for (let bz = -20.5; bz <= 13.5; bz += 1.6) {
    b.addBaluster(-40.75, 1.15, bz, 0.85, 0.78);
  }
  b.addBox(b.trimBoxes, -40.75, 2.08, -3.5, 0.65, 0.22, 36.6);

  // 2. Torre Medieval (Casa da Câmara / Torre de Dom Pedro Pitões, x = -24.5, z = -18.5, y = 0 .. 21.6)
  const tmX = -24.5;
  const tmZ = -18.5;
  b.addBox(b.darkBoxes, tmX, -1.7, tmZ, 9.4, 3.6, 9.4);
  b.addBox(b.bodyBoxes, tmX, 8.0, tmZ, 9.0, 16.0, 9.0);

  // Plaza entrance doorway on +Z face
  b.addBox(b.recessBoxes, tmX, 1.65, tmZ + 4.46, 2.0, 3.3, 0.26);
  b.addBox(b.trimBoxes, tmX, 3.45, tmZ + 4.55, 2.6, 0.4, 0.35);

  // Modern Fernando Távora glazed upper gallery (y = 16.0 .. 21.0) & skylight roof
  b.addBox(b.bodyBoxes, tmX + 1.8, 18.5, tmZ + 1.8, 5.4, 5.0, 5.4);
  b.addBox(b.trimBoxes, tmX, 21.25, tmZ, 9.35, 0.6, 9.35);
  const tmGlass = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.7, 8.8), b.pal.skyGlass);
  tmGlass.position.set(tmX, 18.5, tmZ);
  b.root.add(tmGlass);
  // Steel corner & window mullions around glazed top gallery
  for (let u = -4.35; u <= 4.35; u += 1.45) {
    b.struts.addCoords(tmX + u, 16.0, tmZ - 4.44, tmX + u, 21.0, tmZ - 4.44, 0.045);
    b.struts.addCoords(tmX - 4.44, 16.0, tmZ + u, tmX - 4.44, 21.0, tmZ + u, 0.045);
  }
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.25, 5.8), b.pal.skyGlass);
  skylight.position.set(tmX, 21.58, tmZ);
  b.root.add(skylight);

  // Exterior stone staircase wrapping North-West corner of Torre Medieval (input_file_13.png)
  for (let s = 0; s < 10; s++) {
    const sy = -s * 0.28;
    b.addBox(b.trimBoxes, tmX - 5.5, sy - 0.15, tmZ - 2.0 + s * 0.55, 1.8, 0.3, 0.65);
  }

  // 3. Pelourinho do Porto (x = -29.5, z = +5.5, input_file_12.jpeg)
  const pX = -29.5;
  const pZ = 5.5;
  for (let st = 0; st < 4; st++) {
    const r = 3.7 - st * 0.45;
    const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.08, 0.34, 8), b.pal.graniteTrim);
    step.position.set(pX, 0.17 + st * 0.34, pZ);
    step.receiveShadow = true;
    b.root.add(step);
  }
  const pelBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.9, 8), b.pal.graniteBody);
  pelBase.position.set(pX, 1.8, pZ);
  pelBase.castShadow = true;
  b.root.add(pelBase);

  // 4 Corner urn pedestals around Pelourinho base
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const ux = pX + Math.cos(a) * 2.15;
    const uz = pZ + Math.sin(a) * 2.15;
    b.addBox(b.trimBoxes, ux, 1.85, uz, 0.65, 1.1, 0.65);
    b.addUrn(ux, 2.4, uz, 1.25, 0.42);
  }

  // Salomonic spiral twisted granite shaft + Baroque capital + wrought-iron crown (y = 2.2 .. 10.3)
  const salomonic = new THREE.Mesh(createSalomonicColumnGeometry(0.42, 5.8, 4.5), b.pal.graniteTrim);
  salomonic.position.set(pX, 2.25, pZ);
  salomonic.castShadow = true;
  b.root.add(salomonic);

  const pelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.44, 0.85, 8), b.pal.graniteTrim);
  pelCap.position.set(pX, 8.45, pZ);
  pelCap.castShadow = true;
  b.root.add(pelCap);

  b.addUrn(pX, 8.85, pZ, 1.1, 0.48);
  b.struts.addCoords(pX - 1.35, 8.7, pZ, pX + 1.35, 8.7, pZ, 0.045);
  b.struts.addCoords(pX, 8.7, pZ - 1.35, pX, 8.7, pZ + 1.35, 0.045);
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 12), b.pal.bronze);
  crownRing.position.set(pX, 10.15, pZ);
  b.root.add(crownRing);

  // 4. Equestrian Statue of Vimara Peres (x = -31.5, z = -11.5, input_file_13.png)
  const vX = -31.5;
  const vZ = -11.5;
  b.addBox(b.trimBoxes, vX, 1.35, vZ, 2.2, 2.7, 3.0);
  b.addBox(b.darkBoxes, vX, 0.25, vZ, 2.8, 0.5, 3.6);
  const horse = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 2.2), b.pal.bronze);
  horse.position.set(vX, 3.4, vZ);
  horse.castShadow = true;
  const rider = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.65), b.pal.bronze);
  rider.position.set(vX, 4.45, vZ + 0.1);
  rider.castShadow = true;
  b.root.add(horse, rider);
}

// ---------- PUBLIC API / EXPORTS
export function buildSeCatedral(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61110, 41.14290, terrain, 0.22);
  g.name = 'se-catedral';

  const pal = createPalette(m);
  const b = new CathedralBuilder(g, pal);
  const bellGeom = createBellGeometry();

  buildWestTowersAndFacade(b, bellGeom);
  buildNaveAislesAndGalile(b);
  buildCrossingTranseptsAndChancel(b);
  buildCloisterAndCasaDoCabido(b);
  buildTerreiroPlazaAndMonuments(b);

  b.finalize();
  return g;
}
