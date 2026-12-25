/**
 * @file river.ts
 *
 * @version 1.2.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Douro River water surface, Atlantic coastal sea mesh, stone quays, and OSM water layer.
 *
 * @description
 * Builds a tessellated Douro channel and Atlantic ocean surface with shared world-scale UVs that
 * match the stitched OSM water polygons, alongside granite quays (Cais da Ribeira, Cais de Gaia,
 * Molhe de Felgueiras, and Ribeira boat pontoon), and provides an attachment helper for the
 * stitched OSM water multipolygon geometry at y = 0.0.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getWorldBoundsXZ, lonLatToXZ } from '../geo/projection.ts';
import { disposeObject3D } from './dispose.ts';
import { DOURO_CHANNEL_POINTS, WATER_UV_METERS, getCoastlineXAtZ } from './douroChannel.ts';
import type { CityMaterials } from './materials.ts';

// ---------- HELPER FUNCTIONS

function createQuayWall(
  pointsWGS84: Array<[number, number]>,
  height: number,
  thickness: number,
  material: THREE.Material,
  withArches = false,
  archMaterial?: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const wallGeoms: THREE.BufferGeometry[] = [];
  const archGeoms: THREE.BufferGeometry[] = [];
  const segMatrix = new THREE.Matrix4();
  const localMatrix = new THREE.Matrix4();
  const worldMatrix = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const unitScale = new THREE.Vector3(1, 1, 1);
  const yAxis = new THREE.Vector3(0, 1, 0);
  const archGeomBase = new THREE.BoxGeometry(4.2, height * 0.52, thickness + 0.2);

  for (let i = 0; i < pointsWGS84.length - 1; i++) {
    const a = lonLatToXZ(pointsWGS84[i][1], pointsWGS84[i][0]);
    const b = lonLatToXZ(pointsWGS84[i + 1][1], pointsWGS84[i + 1][0]);
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 1) continue;

    pos.set((a.x + b.x) * 0.5, height * 0.5 - 1.5, (a.z + b.z) * 0.5);
    quat.setFromAxisAngle(yAxis, -Math.atan2(dz, dx));
    segMatrix.compose(pos, quat, unitScale);

    const wallGeom = new THREE.BoxGeometry(len + 0.5, height, thickness);
    wallGeom.applyMatrix4(segMatrix);
    wallGeoms.push(wallGeom);

    if (withArches && archMaterial && len > 18) {
      const count = Math.floor(len / 9);
      for (let k = 0; k < count; k++) {
        const xOff = -len * 0.5 + (k + 0.5) * (len / count);
        localMatrix.makeTranslation(xOff, -0.4, 0);
        worldMatrix.multiplyMatrices(segMatrix, localMatrix);
        const recess = archGeomBase.clone();
        recess.applyMatrix4(worldMatrix);
        archGeoms.push(recess);
      }
    }
  }

  const mergedWall = mergeGeometries(wallGeoms, false);
  for (const g of wallGeoms) g.dispose();
  if (mergedWall) {
    const mesh = new THREE.Mesh(mergedWall, material);
    mesh.name = 'quay-wall';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  if (archMaterial && archGeoms.length > 0) {
    const mergedArches = mergeGeometries(archGeoms, false);
    for (const g of archGeoms) g.dispose();
    if (mergedArches) {
      const mesh = new THREE.Mesh(mergedArches, archMaterial);
      mesh.name = 'quay-arches';
      group.add(mesh);
    }
  }
  archGeomBase.dispose();
  return group;
}

const RIVER_BANK_PAD_M = 45;
const RIVER_SUBDIVIDE_M = 75;
const RIVER_CROSS_COLUMNS = 4;
const OCEAN_Z_STEPS = 96;
const OCEAN_COAST_OVERLAP_M = 140;

interface RiverRow {
  x: number;
  z: number;
  nx: number;
  nz: number;
  halfWidth: number;
}

function buildChannelAndOceanGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const uvScale = 1 / WATER_UV_METERS;

  const pushVertex = (x: number, z: number): void => {
    positions.push(x, 0, z);
    normals.push(0, 1, 0);
    uvs.push(x * uvScale, z * uvScale);
  };
  const pushTri = (
    ax: number, az: number,
    bx: number, bz: number,
    cx: number, cz: number
  ): void => {
    pushVertex(ax, az);
    pushVertex(bx, bz);
    pushVertex(cx, cz);
  };

  // River rows follow the centerline with a shared perpendicular at every waypoint, so
  // adjacent segments meet without cracks and the bank outline bends smoothly.
  const pts = DOURO_CHANNEL_POINTS;
  const pointNormals: Array<[number, number]> = pts.map((p, i) => {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    return [-dz / len, dx / len];
  });

  const rows: RiverRow[] = [];
  const makeRow = (i: number, t: number): RiverRow => {
    const a = pts[i];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const nA = pointNormals[i];
    const nB = pointNormals[Math.min(pts.length - 1, i + 1)];
    const nx = nA[0] + (nB[0] - nA[0]) * t;
    const nz = nA[1] + (nB[1] - nA[1]) * t;
    const nLen = Math.hypot(nx, nz) || 1;
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      nx: nx / nLen,
      nz: nz / nLen,
      halfWidth: a.halfWidth + (b.halfWidth - a.halfWidth) * t + RIVER_BANK_PAD_M
    };
  };

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const steps = Math.max(1, Math.ceil(len / RIVER_SUBDIVIDE_M));
    for (let s = 0; s < steps; s++) {
      rows.push(makeRow(i, s / steps));
    }
  }
  rows.push(makeRow(pts.length - 1, 0));

  for (let r = 0; r < rows.length - 1; r++) {
    const a = rows[r];
    const b = rows[r + 1];
    for (let c = 0; c < RIVER_CROSS_COLUMNS; c++) {
      // Walk from the +normal (left) bank to the -normal bank so faces point up.
      const fa = 1 - (2 * c) / RIVER_CROSS_COLUMNS;
      const fb = 1 - (2 * (c + 1)) / RIVER_CROSS_COLUMNS;
      const aLx = a.x + a.nx * a.halfWidth * fa;
      const aLz = a.z + a.nz * a.halfWidth * fa;
      const aRx = a.x + a.nx * a.halfWidth * fb;
      const aRz = a.z + a.nz * a.halfWidth * fb;
      const bLx = b.x + b.nx * b.halfWidth * fa;
      const bLz = b.z + b.nz * b.halfWidth * fa;
      const bRx = b.x + b.nx * b.halfWidth * fb;
      const bRz = b.z + b.nz * b.halfWidth * fb;
      pushTri(aLx, aLz, bLx, bLz, bRx, bRz);
      pushTri(aLx, aLz, bRx, bRz, aRx, aRz);
    }
  }

  // Atlantic ocean sheet reaches under the coastline so the surf line never shows a gap.
  const bounds = getWorldBoundsXZ();
  const minX = bounds.minX - 4500;
  const minZ = bounds.minZ - 2600;
  const maxZ = bounds.maxZ + 2600;
  const dzStep = (maxZ - minZ) / OCEAN_Z_STEPS;

  for (let i = 0; i < OCEAN_Z_STEPS; i++) {
    const z0 = minZ + i * dzStep;
    const z1 = z0 + dzStep;
    const eastX0 = getCoastlineXAtZ(z0) + OCEAN_COAST_OVERLAP_M;
    const eastX1 = getCoastlineXAtZ(z1) + OCEAN_COAST_OVERLAP_M;

    pushTri(minX, z0, minX, z1, eastX1, z1);
    pushTri(minX, z0, eastX1, z1, eastX0, z0);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeBoundingSphere();
  return geom;
}

// ---------- PUBLIC API / EXPORTS

export function createDouroRiverGroup(materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'douro-river-system';

  const waterMesh = new THREE.Mesh(buildChannelAndOceanGeometry(), materials.riverWater);
  waterMesh.name = 'douro-water-surface';
  // Slight offset below stitched OSM water surface (y = 0) prevents coplanar z-fighting;
  // both surfaces share world-scale UVs, so overlap also shows the same wave pattern.
  waterMesh.position.y = -0.08;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Cais da Ribeira & Muro dos Bacalhoeiros with recessed granite arches
  const ribeiraQuayCoords: Array<[number, number]> = [
    [41.1404, -8.6095],
    [41.1404, -8.6133],
    [41.1401, -8.6162],
    [41.1411, -8.6190],
    [41.1427, -8.6222],
    [41.1446, -8.6275],
  ];
  group.add(createQuayWall(ribeiraQuayCoords, 5.2, 3.6, materials.granite, true, materials.darkGranite));

  const pontoonXZ = lonLatToXZ(-8.6122, 41.1401);
  const pontoon = new THREE.Mesh(new THREE.BoxGeometry(36, 0.8, 5.5), materials.warmLimestone);
  pontoon.position.set(pontoonXZ.x, 0.4, pontoonXZ.z);
  pontoon.castShadow = true;
  pontoon.receiveShadow = true;
  group.add(pontoon);

  const gaiaQuayCoords: Array<[number, number]> = [
    [41.1387, -8.6095],
    [41.1381, -8.6135],
    [41.1382, -8.6165],
    [41.1389, -8.6190],
    [41.1406, -8.6225],
  ];
  group.add(createQuayWall(gaiaQuayCoords, 4.7, 3.4, materials.granite));

  const molheCoords: Array<[number, number]> = [
    [41.1476, -8.6725],
    [41.1471, -8.6752],
    [41.14674, -8.67729],
  ];
  group.add(createQuayWall(molheCoords, 6.5, 11.0, materials.darkGranite));

  group.userData.channelPoints = DOURO_CHANNEL_POINTS;
  return group;
}

export function attachOsmWaterGeometry(
  riverGroup: THREE.Group,
  waterGeometry: THREE.BufferGeometry | null,
  material: THREE.Material
): void {
  const existing = riverGroup.getObjectByName('osm-water-surface');
  if (existing) {
    riverGroup.remove(existing);
    disposeObject3D(existing);
  }
  if (!waterGeometry) return;

  const osmWaterMesh = new THREE.Mesh(waterGeometry, material);
  osmWaterMesh.name = 'osm-water-surface';
  osmWaterMesh.position.y = 0.0;
  osmWaterMesh.receiveShadow = true;
  riverGroup.add(osmWaterMesh);
}
