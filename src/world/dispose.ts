/**
 * @file dispose.ts
 *
 * @version 1.1.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Recursive Three.js GPU buffer, material, and texture disposal utility.
 *
 * @description
 * Traverses Three.js Object3D hierarchies and safely disposes deduplicated BufferGeometry,
 * Material, and non-shared Texture resources upon unmount or HMR district replacement.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';

// ---------- HELPER FUNCTIONS
function disposeMaterial(
  mat: THREE.Material,
  disposedTextures: Set<THREE.Texture>,
  disposeSharedResources: boolean
): void {
  const std = mat as unknown as Record<string, unknown>;
  for (const key of ['map', 'bumpMap', 'roughnessMap', 'normalMap', 'emissiveMap', 'aoMap']) {
    const val = std[key];
    if (val instanceof THREE.Texture && !disposedTextures.has(val)) {
      if (!disposeSharedResources && val.userData?.shared === true) {
        continue;
      }
      disposedTextures.add(val);
      val.dispose();
    }
  }
  if (!disposeSharedResources && mat.userData?.shared === true) {
    return;
  }
  mat.dispose();
}

// ---------- PUBLIC API / EXPORTS
export function disposeObject3D(
  root: THREE.Object3D | null | undefined,
  disposeSharedResources = false
): void {
  if (!root) return;
  const disposedGeoms = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !disposedGeoms.has(mesh.geometry)) {
      disposedGeoms.add(mesh.geometry);
      if (disposeSharedResources || mesh.geometry.userData?.shared !== true) {
        mesh.geometry.dispose();
      }
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) {
        if (m && !disposedMats.has(m)) {
          disposedMats.add(m);
          disposeMaterial(m, disposedTextures, disposeSharedResources);
        }
      }
    } else if (mat && !disposedMats.has(mat)) {
      disposedMats.add(mat);
              disposeMaterial(mat, disposedTextures, disposeSharedResources);
    }
  });
}
