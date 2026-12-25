/**
 * @file helpers.ts
 *
 * @version 1.3.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Shared procedural geometry builders for hand-modeled Porto landmarks.
 *
 * @description
 * Provides terrain-anchored group placement, shadow-enabled box helpers, instanced cylinder
 * strut and box batchers, convex hull solid UV projection, architectural quad inset panels,
 * mullion grids, super-elliptical lofted stadium ring geometries, and per-material static
 * mesh and instanced-mesh merging.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { lonLatToXZ } from '../geo/projection.ts';
import type { TerrainSystem } from '../world/terrain.ts';

// ---------- CONSTANTS

const UNIT_BOX_GEOMETRY = new THREE.BoxGeometry(1, 1, 1);
UNIT_BOX_GEOMETRY.userData.shared = true;

const STRUT_GEOMETRIES = new Map<number, THREE.CylinderGeometry>();

// ---------- TYPES

export type Quad = [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];

export interface RingSection {
  a: number;
  b: number;
  y: number;
  raked?: boolean;
}

// ---------- HELPER FUNCTIONS

function getStrutGeometry(sides: number): THREE.CylinderGeometry {
  let geom = STRUT_GEOMETRIES.get(sides);
  if (!geom) {
    geom = new THREE.CylinderGeometry(1, 1, 1, sides, 1, true);
    geom.userData.shared = true;
    STRUT_GEOMETRIES.set(sides, geom);
  }
  return geom;
}

function quadPoint(q: Quad, u: number, v: number): THREE.Vector3 {
  const bottom = q[0].clone().lerp(q[1], u);
  const top = q[3].clone().lerp(q[2], u);
  return bottom.lerp(top, v);
}

function quadNormal(q: Quad): THREE.Vector3 {
  const e1 = q[1].clone().sub(q[0]);
  const e2 = q[3].clone().sub(q[0]);
  return e1.cross(e2).normalize();
}

// ---------- PUBLIC API / EXPORTS

export const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

export function placeAtTerrain(
  lon: number,
  lat: number,
  terrain: TerrainSystem,
  rotationY = 0
): THREE.Group {
  const { x, z } = lonLatToXZ(lon, lat);
  const y = terrain.sampleElevation(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotationY;
  return g;
}

export function addShadowBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const mesh = new THREE.Mesh(UNIT_BOX_GEOMETRY, mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function mergeStaticMeshes(root: THREE.Group): void {
  root.updateMatrixWorld(true);
  const rootInverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const relative = new THREE.Matrix4();
  const instanceMatrix = new THREE.Matrix4();
  const worldInstance = new THREE.Matrix4();
  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    geoms: THREE.BufferGeometry[];
    meshes: THREE.Mesh[];
  }
  interface InstancedBucket {
    material: THREE.Material;
    geometry: THREE.BufferGeometry;
    castShadow: boolean;
    receiveShadow: boolean;
    meshes: THREE.InstancedMesh[];
  }
  const buckets = new Map<string, Bucket>();
  const instancedBuckets = new Map<string, InstancedBucket>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (Array.isArray(mesh.material)) return;
    const material = mesh.material as THREE.Material;
    if (material.transparent) return;
    if ((mesh as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) {
      const inst = mesh as unknown as THREE.InstancedMesh;
      if (inst.instanceColor) return;
      const key = `i|${material.uuid}|${inst.geometry.uuid}|${inst.castShadow ? 1 : 0}|${inst.receiveShadow ? 1 : 0}`;
      let bucket = instancedBuckets.get(key);
      if (!bucket) {
        bucket = {
          material,
          geometry: inst.geometry,
          castShadow: inst.castShadow,
          receiveShadow: inst.receiveShadow,
          meshes: []
        };
        instancedBuckets.set(key, bucket);
      }
      bucket.meshes.push(inst);
      return;
    }
    const attrs = Object.keys(mesh.geometry.attributes).sort().join(',');
    const indexed = mesh.geometry.index ? 'i' : 'n';
    const key = `${material.uuid}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${indexed}|${attrs}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        geoms: [],
        meshes: []
      };
      buckets.set(key, bucket);
    }
    relative.multiplyMatrices(rootInverse, mesh.matrixWorld);
    const geom = mesh.geometry.clone();
    geom.applyMatrix4(relative);
    bucket.geoms.push(geom);
    bucket.meshes.push(mesh);
  });

  let mergedIndex = 0;
  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) {
      bucket.geoms[0].dispose();
      continue;
    }
    const merged = BufferGeometryUtils.mergeGeometries(bucket.geoms, false);
    for (const geom of bucket.geoms) geom.dispose();
    if (!merged) continue;
    const mergedMesh = new THREE.Mesh(merged, bucket.material);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.name = `${root.name}-merged-${mergedIndex++}`;
    for (const mesh of bucket.meshes) {
      mesh.removeFromParent();
    }
    root.add(mergedMesh);
  }

  for (const bucket of instancedBuckets.values()) {
    if (bucket.meshes.length < 2) continue;
    let total = 0;
    for (const mesh of bucket.meshes) total += mesh.count;
    if (total === 0) continue;
    const mergedMesh = new THREE.InstancedMesh(bucket.geometry, bucket.material, total);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.name = `${root.name}-instanced-${mergedIndex++}`;
    let offset = 0;
    for (const mesh of bucket.meshes) {
      relative.multiplyMatrices(rootInverse, mesh.matrixWorld);
      for (let i = 0; i < mesh.count; i++) {
        instanceMatrix.fromArray(mesh.instanceMatrix.array as Float32Array, i * 16);
        worldInstance.multiplyMatrices(relative, instanceMatrix);
        mergedMesh.setMatrixAt(offset++, worldInstance);
      }
      mesh.removeFromParent();
    }
    mergedMesh.instanceMatrix.needsUpdate = true;
    mergedMesh.computeBoundingSphere();
    root.add(mergedMesh);
  }
}

export function doubleSided<T extends THREE.Material>(mat: T): T {
  const c = mat.clone() as T;
  c.side = THREE.DoubleSide;
  return c;
}

export class StrutBatch {
  private items: { a: THREE.Vector3; b: THREE.Vector3; r: number }[] = [];

  public add(a: THREE.Vector3, b: THREE.Vector3, r: number): void {
    this.items.push({ a: a.clone(), b: b.clone(), r });
  }

  public addCoords(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    r: number
  ): void {
    if (Math.hypot(x1 - x0, y1 - y0, z1 - z0) < 0.05) return;
    this.items.push({ a: V(x0, y0, z0), b: V(x1, y1, z1), r });
  }

  public build(mat: THREE.Material, sides = 6): THREE.InstancedMesh {
    const geom = getStrutGeometry(sides);
    const mesh = new THREE.InstancedMesh(geom, mat, Math.max(1, this.items.length));
    mesh.count = this.items.length;
    const dummy = new THREE.Object3D();
    const up = V(0, 1, 0);
    const dir = new THREE.Vector3();
    this.items.forEach((it, i) => {
      dir.subVectors(it.b, it.a);
      const len = dir.length();
      dummy.position.copy(it.a).addScaledVector(dir, 0.5);
      if (len > 1e-4) {
        dir.normalize();
        if (dir.y < -0.9999) {
          dummy.quaternion.set(1, 0, 0, 0);
        } else {
          dummy.quaternion.setFromUnitVectors(up, dir);
        }
      }
      dummy.scale.set(it.r, Math.max(len, 1e-3), it.r);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export function instancedBoxes(
  mat: THREE.Material,
  items: { p: THREE.Vector3; ry?: number; rz?: number; s?: [number, number, number] }[],
  castShadow = true
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(UNIT_BOX_GEOMETRY, mat, Math.max(1, items.length));
  mesh.count = items.length;
  const d = new THREE.Object3D();
  items.forEach((it, i) => {
    d.position.copy(it.p);
    d.rotation.set(0, it.ry ?? 0, it.rz ?? 0);
    d.scale.set(...(it.s ?? [1, 1, 1]));
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

export function convexSolid(points: THREE.Vector3[], mat: THREE.Material, uvScale = 0.04): THREE.Mesh {
  const geom = new ConvexGeometry(points);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  const n = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    n.subVectors(c, b).cross(a.clone().sub(b)).normalize();
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const p = k === 0 ? a : k === 1 ? b : c;
      const u =
        ay >= ax && ay >= az
          ? (p.x + p.z * 0.5) * uvScale
          : ax >= az
            ? (p.z + p.y * 0.8) * uvScale
            : (p.x + p.y * 0.8) * uvScale;
      const v =
        ay >= ax && ay >= az
          ? (p.z - p.x * 0.3) * uvScale
          : p.y * uvScale * 1.15;
      uv[(i + k) * 2] = u;
      uv[(i + k) * 2 + 1] = v;
    }
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function insetPanel(
  q: Quad,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  offset: number,
  uTile: number,
  vTile: number,
  mat: THREE.Material
): THREE.Mesh {
  const nrm = quadNormal(q).multiplyScalar(offset);
  const p = [
    quadPoint(q, u0, v0),
    quadPoint(q, u1, v0),
    quadPoint(q, u1, v1),
    quadPoint(q, u0, v1),
  ].map((v) => v.add(nrm));
  const positions = new Float32Array(p.flatMap((v) => [v.x, v.y, v.z]));
  const uvs = new Float32Array([0, 0, uTile, 0, uTile, vTile, 0, vTile]);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex([0, 1, 2, 0, 2, 3]);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function mullionGrid(
  q: Quad,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  offset: number,
  uCount: number,
  vCount: number,
  radius: number,
  mat: THREE.Material
): THREE.InstancedMesh {
  const nrm = quadNormal(q).multiplyScalar(offset);
  const batch = new StrutBatch();
  for (let i = 0; i <= uCount; i++) {
    const u = u0 + ((u1 - u0) * i) / uCount;
    batch.add(quadPoint(q, u, v0).add(nrm), quadPoint(q, u, v1).add(nrm), radius);
  }
  for (let j = 0; j <= vCount; j++) {
    const v = v0 + ((v1 - v0) * j) / vCount;
    batch.add(quadPoint(q, u0, v).add(nrm), quadPoint(q, u1, v).add(nrm), radius * 1.3);
  }
  return batch.build(mat, 4);
}

export function ringXZ(a: number, b: number, theta: number, n = 3.4): [number, number] {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e = 2 / n;
  return [a * Math.sign(c) * Math.pow(Math.abs(c), e), b * Math.sign(s) * Math.pow(Math.abs(s), e)];
}

export function loftRing(
  sections: RingSection[],
  segs: number,
  heightFactor: (theta: number) => number,
  mat: THREE.Material,
  uRepeat = 1,
  vRepeat = 1
): THREE.Mesh {
  const rows = sections.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  for (let r = 0; r < rows; r++) {
    const s = sections[r];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const [x, z] = ringXZ(s.a, s.b, th);
      const y = s.raked ? s.y * heightFactor(th) : s.y;
      positions.push(x, y, z);
      uvs.push((i / segs) * uRepeat, (r / (rows - 1)) * vRepeat);
    }
  }
  const stride = segs + 1;
  for (let r = 0; r < rows - 1; r++) {
    for (let i = 0; i < segs; i++) {
      const a0 = r * stride + i;
      const a1 = a0 + 1;
      const b0 = a0 + stride;
      const b1 = b0 + 1;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(idx);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
