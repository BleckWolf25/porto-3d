/**
 * @file pacoEpiscopal.ts
 *
 * @version 2.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Paço Episcopal do Porto Baroque palace, courtyard, and cupola.
 *
 * @description
 * Builds the 18th-century Episcopal Palace anchored to terrain: stepped quadrangular palace wings
 * enclosing an open inner courtyard; monumental 13-bay Terreiro da Sé Baroque facade with central
 * portal, stone balcony, continuous wrought-iron varanda, curved window pediments, modillions,
 * and towering Episcopal coat-of-arms gable; 3-story riverfront facades with circular ground-floor
 * oculi and terrain-anchored granite cliff plinth; watertight mitering terracotta roofs; and the
 * octagonal clerestory staircase cupola (zimbório).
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

interface PalacePalette {
  plasterWall: THREE.MeshStandardMaterial;
  graniteBody: THREE.MeshStandardMaterial;
  graniteTrim: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  roofClay: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  ironWork: THREE.Material;
}

class PalaceBuilder {
  public readonly root: THREE.Group;
  public readonly pal: PalacePalette;
  public readonly plasterBoxes: BoxItem[] = [];
  public readonly bodyBoxes: BoxItem[] = [];
  public readonly trimBoxes: BoxItem[] = [];
  public readonly darkBoxes: BoxItem[] = [];
  public readonly glassBoxes: BoxItem[] = [];
  public readonly recessBoxes: BoxItem[] = [];
  public readonly roofBoxes: BoxItem[] = [];
  public readonly struts = new StrutBatch();
  public readonly balusterMatrices: THREE.Matrix4[] = [];
  public readonly urnMatrices: THREE.Matrix4[] = [];

  private readonly dummy = new THREE.Object3D();

  constructor(root: THREE.Group, pal: PalacePalette) {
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

  public addBaluster(x: number, yBottom: number, z: number, height = 1.0, radiusScale = 0.85): void {
    this.dummy.position.set(x, yBottom, z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(radiusScale, height, radiusScale);
    this.dummy.updateMatrix();
    this.balusterMatrices.push(this.dummy.matrix.clone());
  }

  public addUrn(x: number, yBottom: number, z: number, height = 1.6, radiusScale = 0.5): void {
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
      [this.plasterBoxes, this.pal.plasterWall, true],
      [this.bodyBoxes, this.pal.graniteBody, true],
      [this.trimBoxes, this.pal.graniteTrim, true],
      [this.darkBoxes, this.pal.graniteDark, true],
      [this.roofBoxes, this.pal.roofClay, true],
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

    this.root.add(this.struts.build(this.pal.ironWork, 5));
  }
}

// ---------- HELPER FUNCTIONS

function createPalette(m: CityMaterials): PalacePalette {
  const plasterWall = m.whitePlaster.clone();
  plasterWall.color.set('#f2ede4');
  plasterWall.roughness = 0.84;

  const graniteBody = m.clerigosGranite.clone();
  graniteBody.color.set('#cec6b8');
  graniteBody.roughness = 0.85;

  const graniteTrim = m.warmLimestone.clone();
  graniteTrim.color.set('#ded6c7');
  graniteTrim.roughness = 0.78;

  const graniteDark = m.darkGranite.clone();
  graniteDark.color.set('#9c9387');
  graniteDark.roughness = 0.88;

  const roofClay = m.terracotta.clone();
  roofClay.color.set('#b8583d');
  roofClay.roughness = 0.8;

  const windowGlass = m.wroughtIron.clone();
  windowGlass.color.set('#2a3e4d');
  windowGlass.roughness = 0.25;
  windowGlass.metalness = 0.32;

  const recessDark = new THREE.MeshStandardMaterial({
    color: '#1e1b18',
    roughness: 0.92,
    metalness: 0.05,
  });

  return {
    plasterWall,
    graniteBody,
    graniteTrim,
    graniteDark,
    roofClay,
    windowGlass,
    recessDark,
    ironWork: m.wroughtIron,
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

function createBaroquePedimentGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height * 0.22);
  shape.bezierCurveTo(hw * 0.65, height * 0.28, hw * 0.45, height * 0.92, 0, height);
  shape.bezierCurveTo(-hw * 0.45, height * 0.92, -hw * 0.65, height * 0.28, -hw, height * 0.22);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 });
  geom.translate(0, 0, -depth * 0.5);
  rescaleUVs(geom, 0.2);
  return geom;
}

function buildQuadRoofMesh(
  faces: Array<{ e0: [number, number]; e1: [number, number]; r1: [number, number]; r0: [number, number] }>,
  eaveY: number,
  ridgeY: number,
  tileScale = 0.22
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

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

  for (const f of faces) {
    const edgeLen = Math.hypot(f.e1[0] - f.e0[0], f.e1[1] - f.e0[1]);
    const slope0 = Math.hypot(f.r0[0] - f.e0[0], ridgeY - eaveY, f.r0[1] - f.e0[1]);
    const slope1 = Math.hypot(f.r1[0] - f.e1[0], ridgeY - eaveY, f.r1[1] - f.e1[1]);

    const A: [number, number, number] = [f.e0[0], eaveY, f.e0[1]];
    const B: [number, number, number] = [f.e1[0], eaveY, f.e1[1]];
    const C: [number, number, number] = [f.r1[0], ridgeY, f.r1[1]];
    const D: [number, number, number] = [f.r0[0], ridgeY, f.r0[1]];

    pushTri(A, B, C, [0, 0], [edgeLen * tileScale, 0], [edgeLen * tileScale * 0.8, slope1 * tileScale]);
    if (Math.hypot(f.r0[0] - f.r1[0], f.r0[1] - f.r1[1]) > 0.05) {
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

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function addPalaceWindow(
  b: PalaceBuilder,
  pedimentGeom: THREE.BufferGeometry,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  ly: number,
  lz: number,
  w: number,
  h: number,
  hasBaroquePediment: boolean
): void {
  const ft = 0.26;
  b.addFaceBox(b.glassBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.03, w, h, 0.16);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx - (w * 0.5 + ft * 0.5), ly, lz + 0.09, ft, h + 0.24, 0.22);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx + (w * 0.5 + ft * 0.5), ly, lz + 0.09, ft, h + 0.24, 0.22);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly - (h * 0.5 + 0.14), lz + 0.12, w + ft * 2.4, 0.28, 0.28);
  b.addFaceBox(b.trimBoxes, ox, oy, oz, faceRotY, lx, ly + (h * 0.5 + 0.14), lz + 0.12, w + ft * 2.4, 0.28, 0.28);

  // White multi-pane casement muntins (French window grid)
  b.addFaceBox(b.plasterBoxes, ox, oy, oz, faceRotY, lx, ly, lz + 0.11, 0.09, h - 0.1, 0.06);
  b.addFaceBox(b.plasterBoxes, ox, oy, oz, faceRotY, lx, ly - h * 0.18, lz + 0.11, w - 0.1, 0.07, 0.06);
  b.addFaceBox(b.plasterBoxes, ox, oy, oz, faceRotY, lx, ly + h * 0.18, lz + 0.11, w - 0.1, 0.07, 0.06);

  if (hasBaroquePediment) {
    const c = Math.cos(faceRotY);
    const s = Math.sin(faceRotY);
    const px = ox + lx * c + (lz + 0.14) * s;
    const pz = oz - lx * s + (lz + 0.14) * c;
    b.addMesh(pedimentGeom, b.pal.graniteTrim, px, oy + ly + h * 0.5 + 0.26, pz, faceRotY);
  }
}

function addOculusWindow(
  b: PalaceBuilder,
  ringGeom: THREE.TorusGeometry,
  glassGeom: THREE.CircleGeometry,
  ox: number,
  oy: number,
  oz: number,
  faceRotY: number,
  lx: number,
  ly: number,
  lz: number
): void {
  const c = Math.cos(faceRotY);
  const s = Math.sin(faceRotY);
  const rx = ox + lx * c + (lz + 0.04) * s;
  const rz = oz - lx * s + (lz + 0.04) * c;
  const gx = ox + lx * c + lz * s;
  const gz = oz - lx * s + lz * c;
  b.addMesh(ringGeom, b.pal.graniteTrim, rx, oy + ly, rz, faceRotY);
  b.addMesh(glassGeom, b.pal.windowGlass, gx, oy + ly, gz, faceRotY, 0, false);
}

function buildMainStructureAndRetainingBase(b: PalaceBuilder, plinthBotY: number): void {
  const plinthH = 0.35 - plinthBotY;
  const plinthMidY = plinthBotY + plinthH * 0.5;
  const wallH = 16.85;
  const wallMidY = wallH * 0.5;

  // 1. North Wing (x = -35.0 .. +35.0, z = -15.0 .. -1.0)
  b.addBox(b.darkBoxes, 0, plinthMidY, -8.0, 70.6, plinthH, 14.5);
  b.addBox(b.trimBoxes, 0, 0.35, -8.0, 70.8, 0.35, 14.6);
  b.addBox(b.plasterBoxes, 0, wallMidY, -8.0, 70.0, wallH, 14.0);

  // 2. West Wing (x = -35.0 .. -19.0, z = -1.0 .. +18.0)
  b.addBox(b.darkBoxes, -27.0, plinthMidY, 8.5, 16.5, plinthH, 19.5);
  b.addBox(b.trimBoxes, -27.0, 0.35, 8.5, 16.6, 0.35, 19.6);
  b.addBox(b.plasterBoxes, -27.0, wallMidY, 8.5, 16.0, wallH, 19.0);

  // 3. South Wing (x = -19.0 .. +19.5, z = +7.5 .. +18.0)
  b.addBox(b.darkBoxes, 0.25, plinthMidY, 12.75, 39.0, plinthH, 11.0);
  b.addBox(b.trimBoxes, 0.25, 0.35, 12.75, 39.1, 0.35, 11.1);
  b.addBox(b.plasterBoxes, 0.25, wallMidY, 12.75, 38.5, wallH, 10.5);

  // 4. East Courtyard Wing (x = +8.5 .. +19.5, z = -1.0 .. +7.5)
  b.addBox(b.darkBoxes, 14.0, plinthMidY, 3.25, 11.5, plinthH, 9.0);
  b.addBox(b.trimBoxes, 14.0, 0.35, 3.25, 11.6, 0.35, 9.1);
  b.addBox(b.plasterBoxes, 14.0, wallMidY, 3.25, 11.0, wallH, 8.5);

  // Open Courtyard Flagstone Floor (x = -19.0 .. +8.5, z = -1.0 .. +7.5)
  b.addBox(b.bodyBoxes, -5.25, 0.1, 3.25, 27.6, 0.3, 8.6);

  // Corner Granite Quoins / Pilasters & Outer Corner Urns
  const corners: Array<[number, number, boolean]> = [
    [-34.6, -14.6, true],
    [34.6, -14.6, true],
    [34.6, -1.4, true],
    [19.1, -1.4, false],
    [19.1, 17.6, true],
    [-34.6, 17.6, true],
  ];
  for (const [cx, cz, hasUrn] of corners) {
    b.addBox(b.trimBoxes, cx, 8.6, cz, 1.35, 17.2, 1.35);
    if (hasUrn) {
      b.addUrn(cx, 17.35, cz, 1.55, 0.45);
    }
  }

  // Horizontal granite belt courses (y = 4.95 & 16.90 eaves cornice)
  b.addBox(b.trimBoxes, 0, 4.95, -8.0, 70.4, 0.42, 14.4);
  b.addBox(b.trimBoxes, -27.0, 4.95, 8.5, 16.4, 0.42, 19.4);
  b.addBox(b.trimBoxes, 0.25, 4.95, 12.75, 38.9, 0.42, 10.9);
  b.addBox(b.trimBoxes, 14.0, 4.95, 3.25, 11.4, 0.42, 8.9);

  b.addBox(b.trimBoxes, 0, 16.9, -8.0, 70.9, 0.65, 14.9);
  b.addBox(b.trimBoxes, -27.0, 16.9, 8.5, 16.9, 0.65, 19.9);
  b.addBox(b.trimBoxes, 0.25, 16.9, 12.75, 39.4, 0.65, 11.4);
  b.addBox(b.trimBoxes, 14.0, 16.9, 3.25, 11.9, 0.65, 9.4);
}

function buildNorthMainFacade(
  b: PalaceBuilder,
  pedimentGeom: THREE.BufferGeometry
): void {
  // North Main Facade on Terreiro da Sé (z = -15.0, facing -Z -> faceRotY = Math.PI)
  const northRot = Math.PI;
  const nz = -15.0;
  const bayXs = [-31.0, -25.9, -20.8, -15.7, -10.6, -5.5, 5.5, 10.6, 15.7, 20.8, 25.9, 31.0];

  // Ground-floor segmental mezzanine windows & carved service doors (y = 0 .. 4.9)
  const doorXs = new Set([-10.6, 10.6, 25.9]);
  for (const bx of bayXs) {
    const lx = -bx; // With faceRotY = Math.PI, +lx points along -X
    if (doorXs.has(bx)) {
      b.addFaceBox(b.recessBoxes, 0, 0, nz, northRot, lx, 1.55, 0.04, 1.7, 3.1, 0.24);
      b.addFaceBox(b.trimBoxes, 0, 0, nz, northRot, lx - 0.98, 1.6, 0.1, 0.28, 3.2, 0.24);
      b.addFaceBox(b.trimBoxes, 0, 0, nz, northRot, lx + 0.98, 1.6, 0.1, 0.28, 3.2, 0.24);
      b.addFaceBox(b.trimBoxes, 0, 0, nz, northRot, lx, 3.25, 0.12, 2.35, 0.34, 0.3);
    } else {
      b.addFaceBox(b.glassBoxes, 0, 0, nz, northRot, lx, 1.65, 0.03, 1.65, 1.05, 0.16);
      b.addFaceBox(b.trimBoxes, 0, 0, nz, northRot, lx, 1.05, 0.1, 2.0, 0.24, 0.22);
      b.addFaceBox(b.trimBoxes, 0, 0, nz, northRot, lx - 0.94, 1.65, 0.1, 0.24, 1.2, 0.22);
      b.addFaceBox(b.trimBoxes, 0, 0, nz, northRot, lx + 0.94, 1.65, 0.1, 0.24, 1.2, 0.22);
      b.addFaceBox(b.trimBoxes, 0, 0, nz, northRot, lx, 2.28, 0.12, 2.1, 0.28, 0.26);
    }

    // 1st Upper Floor windows + balcony corbel brackets
    addPalaceWindow(b, pedimentGeom, 0, 0, nz, northRot, lx, 7.65, 0.0, 1.85, 2.95, false);
    b.addBox(b.trimBoxes, bx - 0.65, 9.75, nz - 0.45, 0.32, 0.72, 0.9);
    b.addBox(b.trimBoxes, bx + 0.65, 9.75, nz - 0.45, 0.32, 0.72, 0.9);

    // 2nd Upper Floor Baroque pedimented windows
    addPalaceWindow(b, pedimentGeom, 0, 0, nz, northRot, lx, 13.45, 0.0, 1.85, 3.25, true);
  }

  // Continuous Wrought-Iron Balcony (Varanda) along both North flanking wings (y = 10.2 .. 11.15)
  for (const [xStart, xEnd] of [[-33.4, -2.9], [2.9, 33.4]]) {
    const midX = (xStart + xEnd) * 0.5;
    const len = xEnd - xStart;
    b.addBox(b.trimBoxes, midX, 10.22, nz - 0.55, len, 0.26, 1.1);
    const railZ = nz - 1.05;
    b.struts.addCoords(xStart, 11.12, railZ, xEnd, 11.12, railZ, 0.035);
    b.struts.addCoords(xStart, 10.42, railZ, xEnd, 10.42, railZ, 0.025);
    b.struts.addCoords(xStart, 11.12, railZ, xStart, 11.12, nz, 0.03);
    b.struts.addCoords(xEnd, 11.12, railZ, xEnd, 11.12, nz, 0.03);
    for (let x = xStart; x <= xEnd; x += 0.65) {
      b.struts.addCoords(x, 10.35, railZ, x, 11.12, railZ, 0.018);
    }
  }

  // Central Monumental Baroque Portal, Stone Balustrade Balcony & Episcopal Coat-of-Arms Gable (x = 0)
  b.addFaceBox(b.recessBoxes, 0, 0, nz, northRot, 0, 2.35, 0.06, 3.4, 4.7, 0.35);
  b.addMesh(createArchRingGeometry(1.7, 2.35, 0.44), b.pal.graniteTrim, 0, 3.35, nz - 0.14, northRot);
  for (const px of [-2.45, -1.9, 1.9, 2.45]) {
    b.addBox(b.trimBoxes, px, 2.6, nz - 0.28, 0.48, 5.2, 0.55);
  }
  b.addBox(b.trimBoxes, 0, 5.45, nz - 0.42, 5.8, 0.65, 0.9);
  b.addBox(b.trimBoxes, 0, 10.22, nz - 0.68, 5.6, 0.32, 1.35);
  b.addBox(b.trimBoxes, 0, 11.25, nz - 1.25, 5.6, 0.22, 0.4);
  for (const bx of [-2.65, 2.65]) {
    b.addBox(b.trimBoxes, bx, 10.75, nz - 1.25, 0.5, 1.0, 0.45);
  }
  for (let i = 0; i < 7; i++) {
    b.addBaluster(-2.1 + i * 0.7, 10.38, nz - 1.25, 0.8, 0.78);
  }

  // Central State Room Window + Towering Baroque Coat-of-Arms Gable (y = 11.2 .. 20.2)
  addPalaceWindow(b, pedimentGeom, 0, 0, nz, northRot, 0, 13.4, 0.05, 2.15, 3.55, false);
  b.addBox(b.trimBoxes, -1.65, 13.6, nz - 0.22, 0.65, 4.6, 0.45);
  b.addBox(b.trimBoxes, 1.65, 13.6, nz - 0.22, 0.65, 4.6, 0.45);
  b.addBox(b.trimBoxes, 0, 16.95, nz - 0.25, 4.4, 2.9, 0.75);
  const crestArch = createArchRingGeometry(1.15, 1.85, 0.75);
  b.addMesh(crestArch, b.pal.graniteTrim, 0, 18.4, nz - 0.28, northRot);
  const escutcheon = new THREE.TorusGeometry(0.75, 0.16, 8, 16);
  escutcheon.scale(0.85, 1.2, 1.0);
  b.addMesh(escutcheon, b.pal.graniteTrim, 0, 17.6, nz - 0.68, northRot);
  for (const sx of [-1, 1]) {
    const vol = createVoluteGeometry(1.45, 2.8, 0.55, sx < 0);
    b.addMesh(vol, b.pal.graniteTrim, sx * 1.3, 15.8, nz - 0.24, northRot);
  }

  // Rhythmic Eaves Modillion Corbels across full 70 m North Facade
  for (let mx = -34.0; mx <= 34.0; mx += 1.45) {
    if (Math.abs(mx) < 2.6) continue;
    b.addBox(b.trimBoxes, mx, 16.45, nz - 0.28, 0.24, 0.45, 0.48);
  }
}

function buildRiverfrontAndSideFacades(
  b: PalaceBuilder,
  pedimentGeom: THREE.BufferGeometry
): void {
  const oculusRing = new THREE.TorusGeometry(0.72, 0.15, 8, 16);
  const oculusGlass = new THREE.CircleGeometry(0.62, 14);

  // 1. West Wing Facade (x = -35.0, z = -15.0 .. +18.0, facing -X -> faceRotY = -Math.PI / 2)
  // With faceRotY = -Math.PI / 2, gz = oz + lx -> pass +wz so world z = wz!
  const westRot = -Math.PI / 2;
  const westZs = [-11.5, -7.0, -2.5, 2.0, 6.5, 11.0, 15.2];
  for (const wz of westZs) {
    addOculusWindow(b, oculusRing, oculusGlass, -35.02, 0, 0, westRot, wz, 2.35, 0.04);
    addPalaceWindow(b, pedimentGeom, -35.0, 0, 0, westRot, wz, 7.65, 0.0, 1.8, 2.95, false);
    addPalaceWindow(b, pedimentGeom, -35.0, 0, 0, westRot, wz, 13.45, 0.0, 1.8, 3.25, true);
  }
  for (let mz = -14.0; mz <= 17.0; mz += 1.45) {
    b.addBox(b.trimBoxes, -35.28, 16.45, mz, 0.48, 0.45, 0.24);
  }

  // 2. South Douro Cliff Facade (z = +18.0, x = -35.0 .. +19.5, facing +Z -> faceRotY = 0)
  const southRot = 0;
  const southXs = [-30.8, -26.0, -21.2, -16.4, -11.6, -6.8, -2.0, 2.8, 7.6, 12.4, 16.8];
  for (const sx of southXs) {
    addOculusWindow(b, oculusRing, oculusGlass, 0, 0, 18.02, southRot, sx, 2.35, 0.04);
    addPalaceWindow(b, pedimentGeom, 0, 0, 18.0, southRot, sx, 7.65, 0.0, 1.8, 2.95, false);
    addPalaceWindow(b, pedimentGeom, 0, 0, 18.0, southRot, sx, 13.45, 0.0, 1.8, 3.25, true);
  }
  for (let mx = -34.0; mx <= 18.5; mx += 1.45) {
    b.addBox(b.trimBoxes, mx, 16.45, 18.28, 0.24, 0.45, 0.48);
  }

  // 3. East Wing Facades (facing +X -> faceRotY = +Math.PI / 2)
  // With faceRotY = +Math.PI / 2, gz = oz - lx -> pass -ez so world z = ez!
  const eastRot = Math.PI / 2;
  for (const ez of [-11.8, -8.0, -4.2]) {
    addOculusWindow(b, oculusRing, oculusGlass, 35.02, 0, 0, eastRot, -ez, 2.35, 0.04);
    addPalaceWindow(b, pedimentGeom, 35.0, 0, 0, eastRot, -ez, 7.65, 0.0, 1.75, 2.9, false);
    addPalaceWindow(b, pedimentGeom, 35.0, 0, 0, eastRot, -ez, 13.45, 0.0, 1.75, 3.15, true);
  }
  for (let mz = -14.0; mz <= -2.0; mz += 1.45) {
    b.addBox(b.trimBoxes, 35.28, 16.45, mz, 0.48, 0.45, 0.24);
  }

  for (const ez of [2.2, 6.8, 11.4, 15.4]) {
    addOculusWindow(b, oculusRing, oculusGlass, 19.52, 0, 0, eastRot, -ez, 2.35, 0.04);
    addPalaceWindow(b, pedimentGeom, 19.5, 0, 0, eastRot, -ez, 7.65, 0.0, 1.75, 2.9, false);
    addPalaceWindow(b, pedimentGeom, 19.5, 0, 0, eastRot, -ez, 13.45, 0.0, 1.75, 3.15, true);
  }
  for (let mz = 0.0; mz <= 17.0; mz += 1.45) {
    b.addBox(b.trimBoxes, 19.78, 16.45, mz, 0.48, 0.45, 0.24);
  }

  // 4. South-facing wall of East-North projection (z = -1.0, x = +19.5 .. +35.0, facing +Z -> faceRotY = 0)
  for (const sx of [23.4, 27.5, 31.6]) {
    addOculusWindow(b, oculusRing, oculusGlass, 0, 0, -0.98, southRot, sx, 2.35, 0.04);
    addPalaceWindow(b, pedimentGeom, 0, 0, -1.0, southRot, sx, 7.65, 0.0, 1.75, 2.9, false);
    addPalaceWindow(b, pedimentGeom, 0, 0, -1.0, southRot, sx, 13.45, 0.0, 1.75, 3.15, true);
  }
  for (let mx = 20.4; mx <= 34.0; mx += 1.45) {
    b.addBox(b.trimBoxes, mx, 16.45, -0.72, 0.24, 0.45, 0.48);
  }

  // 5. Inner Courtyard Windows (all 4 courtyard walls)
  for (const cx of [-14.0, -9.0, -4.0, 1.0, 5.5]) {
    addPalaceWindow(b, pedimentGeom, 0, 0, -1.0, 0, cx, 7.65, 0.0, 1.55, 2.6, false);
    addPalaceWindow(b, pedimentGeom, 0, 0, -1.0, 0, cx, 13.2, 0.0, 1.55, 2.75, false);
    addPalaceWindow(b, pedimentGeom, 0, 0, 7.5, Math.PI, -cx, 7.65, 0.0, 1.55, 2.6, false);
    addPalaceWindow(b, pedimentGeom, 0, 0, 7.5, Math.PI, -cx, 13.2, 0.0, 1.55, 2.75, false);
  }
  for (const cz of [1.8, 4.7]) {
    // West courtyard wall (x = -19.0, facing +X -> +Math.PI / 2, lx = -cz)
    addPalaceWindow(b, pedimentGeom, -19.0, 0, 0, Math.PI / 2, -cz, 7.65, 0.0, 1.45, 2.5, false);
    addPalaceWindow(b, pedimentGeom, -19.0, 0, 0, Math.PI / 2, -cz, 13.2, 0.0, 1.45, 2.65, false);
    // East courtyard wall (x = +8.5, facing -X -> -Math.PI / 2, lx = +cz)
    addPalaceWindow(b, pedimentGeom, 8.5, 0, 0, -Math.PI / 2, cz, 7.65, 0.0, 1.45, 2.5, false);
    addPalaceWindow(b, pedimentGeom, 8.5, 0, 0, -Math.PI / 2, cz, 13.2, 0.0, 1.45, 2.65, false);
  }
}

function buildRoofsAndCupola(b: PalaceBuilder): void {
  const eaveY = 17.2;
  const ridgeY = 21.6;

  // Watertight mitering roof faces around the courtyard + East-North projection (no overlapping triangles)
  const outerFaces = [
    { e0: [-35.4, 18.4] as [number, number], e1: [19.9, 18.4] as [number, number], r1: [14.0, 12.75] as [number, number], r0: [-27.0, 12.75] as [number, number] },
    { e0: [19.9, 18.4] as [number, number], e1: [19.9, -0.6] as [number, number], r1: [14.0, -8.0] as [number, number], r0: [14.0, 12.75] as [number, number] },
    { e0: [19.9, -0.6] as [number, number], e1: [35.4, -0.6] as [number, number], r1: [28.0, -8.0] as [number, number], r0: [14.0, -8.0] as [number, number] },
    { e0: [35.4, -0.6] as [number, number], e1: [35.4, -15.4] as [number, number], r1: [28.0, -8.0] as [number, number], r0: [28.0, -8.0] as [number, number] },
    { e0: [35.4, -15.4] as [number, number], e1: [-35.4, -15.4] as [number, number], r1: [-27.0, -8.0] as [number, number], r0: [28.0, -8.0] as [number, number] },
    { e0: [-35.4, -15.4] as [number, number], e1: [-35.4, 18.4] as [number, number], r1: [-27.0, 12.75] as [number, number], r0: [-27.0, -8.0] as [number, number] },
  ];

  // Inner courtyard roof slopes (draining into the open courtyard)
  const innerFaces = [
    { e0: [-18.6, -0.6] as [number, number], e1: [8.1, -0.6] as [number, number], r1: [14.0, -8.0] as [number, number], r0: [-27.0, -8.0] as [number, number] },
    { e0: [8.1, -0.6] as [number, number], e1: [8.1, 7.1] as [number, number], r1: [14.0, 12.75] as [number, number], r0: [14.0, -8.0] as [number, number] },
    { e0: [8.1, 7.1] as [number, number], e1: [-18.6, 7.1] as [number, number], r1: [-27.0, 12.75] as [number, number], r0: [14.0, 12.75] as [number, number] },
    { e0: [-18.6, 7.1] as [number, number], e1: [-18.6, -0.6] as [number, number], r1: [-27.0, -8.0] as [number, number], r0: [-27.0, 12.75] as [number, number] },
  ];

  b.addMesh(buildQuadRoofMesh([...outerFaces, ...innerFaces], eaveY, ridgeY, 0.24), b.pal.roofClay);

  // Crisp terracotta ridge coping caps along all 4 main ridge lines
  b.addBox(b.roofBoxes, 0.5, ridgeY + 0.12, -8.0, 55.2, 0.28, 0.45);
  b.addBox(b.roofBoxes, -6.5, ridgeY + 0.12, 12.75, 41.2, 0.28, 0.45);
  b.addBox(b.roofBoxes, -27.0, ridgeY + 0.12, 2.38, 0.45, 0.28, 20.9);
  b.addBox(b.roofBoxes, 14.0, ridgeY + 0.12, 2.38, 0.45, 0.28, 20.9);

  // Iconic Octagonal Staircase Clerestory Cupola Lantern (Zimbório)
  const cupX = -7.0;
  const cupZ = -4.2;
  b.addBox(b.plasterBoxes, cupX, 19.8, cupZ, 7.6, 3.6, 7.6);
  b.addBox(b.trimBoxes, cupX, 21.65, cupZ, 8.1, 0.45, 8.1);

  const octDrum = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.65, 3.8, 8), b.pal.plasterWall);
  octDrum.rotation.y = Math.PI / 8;
  octDrum.position.set(cupX, 23.6, cupZ);
  octDrum.castShadow = true;
  octDrum.receiveShadow = true;
  b.root.add(octDrum);

  const octCornice = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 3.75, 0.55, 8), b.pal.graniteTrim);
  octCornice.rotation.y = Math.PI / 8;
  octCornice.position.set(cupX, 25.65, cupZ);
  octCornice.castShadow = true;
  b.root.add(octCornice);

  // 8 Granite corner pilasters + 8 arched clerestory windows on the octagonal drum
  for (let i = 0; i < 8; i++) {
    const cornerAng = (i / 8) * Math.PI * 2 + Math.PI / 8;
    b.addBox(
      b.trimBoxes,
      cupX + Math.sin(cornerAng) * 3.55,
      23.6,
      cupZ + Math.cos(cornerAng) * 3.55,
      0.45,
      3.9,
      0.45,
      cornerAng
    );
    const faceAng = (i / 8) * Math.PI * 2;
    const fx = cupX + Math.sin(faceAng) * 3.38;
    const fz = cupZ + Math.cos(faceAng) * 3.38;
    b.addBox(b.glassBoxes, fx, 23.5, fz, 1.25, 2.25, 0.24, faceAng);
    b.addBox(b.trimBoxes, fx, 24.72, fz, 1.48, 0.28, 0.3, faceAng);
  }

  // Ribbed dome cupola & stone lantern finial (y = 25.8 .. 29.8)
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
    b.pal.roofClay
  );
  dome.position.set(cupX, 25.75, cupZ);
  dome.scale.set(1, 0.72, 1);
  dome.castShadow = true;
  b.root.add(dome);

  const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 1.3, 8), b.pal.graniteTrim);
  finialBase.position.set(cupX, 28.55, cupZ);
  finialBase.castShadow = true;
  const finialCap = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.1, 8), b.pal.graniteTrim);
  finialCap.position.set(cupX, 29.75, cupZ);
  finialCap.castShadow = true;
  b.root.add(finialBase, finialCap);
}

// ---------- PUBLIC API / EXPORTS

export function buildPacoEpiscopal(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.61190, 41.14215, terrain, 0.22);
  g.name = 'paco-episcopal';

  // Ensure the granite retaining cliff plinth anchors safely below the Douro slope
  const minLocalCornerY = Math.min(
    localTerrainDeltaY(g, terrain, -35, 18),
    localTerrainDeltaY(g, terrain, 19.5, 18),
    localTerrainDeltaY(g, terrain, 35, -15),
    localTerrainDeltaY(g, terrain, -35, -15)
  );
  const plinthBotY = Math.min(-5.5, minLocalCornerY - 2.5);

  const pal = createPalette(m);
  const b = new PalaceBuilder(g, pal);
  const pedimentGeom = createBaroquePedimentGeometry(2.35, 0.88, 0.34);

  buildMainStructureAndRetainingBase(b, plinthBotY);
  buildNorthMainFacade(b, pedimentGeom);
  buildRiverfrontAndSideFacades(b, pedimentGeom);
  buildRoofsAndCupola(b);

  b.finalize();
  return g;
}
