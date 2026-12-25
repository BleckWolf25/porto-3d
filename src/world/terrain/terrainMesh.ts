/**
 * @file terrainMesh.ts
 *
 * @version 1.1.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary High-density 8 m terrain surface mesh, horizon skirt strips, and live water refresh.
 *
 * @description
 * Constructs the core 8-meter Porto terrain BufferGeometry, peripheral lower-resolution lattice
 * strips, edge drop skirt, procedural granite/soil micro-detail maps, elevation/slope vertex
 * colors, and in-place geometry refresh after OSM water polygon terrain clamping.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { WorldBoundsXZ } from '../../geo/projection.ts';
import { getPreferredAnisotropy } from '../materials/canvasUtils.ts';

// ---------- CONSTANTS

export const SURFACE_CELL = 8;
export const OUTER_STEP = SURFACE_CELL * 4;
const OUTER_PAD_LAND = 2200;
const OUTER_PAD_WEST = 200;
const SKIRT_DEPTH = 30;

// ---------- TYPES

export interface TerrainSurfaceView {
  bounds: WorldBoundsXZ;
  surfaceCols: number;
  surfaceRows: number;
  surface: Float32Array;
  surfaceX0: number;
  surfaceZ0: number;
  computeHeight: (x: number, z: number) => number;
}

// ---------- HELPER FUNCTIONS

function createTerrainDetailMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const cCol = document.createElement('canvas');
  cCol.width = size;
  cCol.height = size;
  const ctx = cCol.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#ebe8e2';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2600; i++) {
    const x = (i * 73) % size;
    const y = (i * 139) % size;
    const w = 2 + (i % 5);
    const h = 2 + ((i * 3) % 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(40, 36, 30, 0.08)' : 'rgba(255, 252, 246, 0.09)';
    ctx.fillRect(x, y, w, h);

    const bShade = i % 2 === 0 ? 105 : 158;
    bCtx.fillStyle = `rgb(${bShade}, ${bShade}, ${bShade})`;
    bCtx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(220, 150);
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(220, 150);
  bumpMap.anisotropy = getPreferredAnisotropy();

  return { map, bumpMap };
}

function uvFrame(bounds: WorldBoundsXZ): { uMinX: number; uMinZ: number; uW: number; uD: number } {
  const uMinX = bounds.minX - OUTER_PAD_WEST;
  const uMinZ = bounds.minZ - OUTER_PAD_LAND;
  return {
    uMinX,
    uMinZ,
    uW: bounds.maxX + OUTER_PAD_LAND - uMinX,
    uD: bounds.maxZ + OUTER_PAD_LAND - uMinZ,
  };
}

function buildLatticeStrip(
  view: TerrainSurfaceView,
  ixA: number,
  ixB: number,
  izA: number,
  izB: number
): THREE.BufferGeometry {
  const nx = ixB - ixA + 1;
  const nz = izB - izA + 1;
  const positions = new Float32Array(nx * nz * 3);
  const uvs = new Float32Array(nx * nz * 2);
  const { uMinX, uMinZ, uW, uD } = uvFrame(view.bounds);

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = view.surfaceX0 + (ixA + i) * OUTER_STEP;
      const z = view.surfaceZ0 + (izA + j) * OUTER_STEP;
      const o = j * nx + i;
      positions[o * 3] = x;
      positions[o * 3 + 1] = view.computeHeight(x, z);
      positions[o * 3 + 2] = z;
      uvs[o * 2] = (x - uMinX) / uW;
      uvs[o * 2 + 1] = (z - uMinZ) / uD;
    }
  }

  const indices: number[] = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function paintVertexColors(geom: THREE.BufferGeometry, bounds: WorldBoundsXZ): void {
  const pos = geom.attributes.position;
  const normals = geom.attributes.normal;
  const existingColor = geom.getAttribute('color') as THREE.BufferAttribute | undefined;
  const colors = existingColor ? (existingColor.array as Float32Array) : new Float32Array(pos.count * 3);

  const cGranite = new THREE.Color('#4c473f');
  const cMossCliff = new THREE.Color('#405234');
  const cUrban = new THREE.Color('#6a645c');
  const cPark = new THREE.Color('#3f5a31');
  const cHorizon = new THREE.Color('#6a7563');
  const cSand = new THREE.Color('#d2bc8e');
  const cRiverbed = new THREE.Color('#16262d');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ny = normals.getY(i);

    const outsideDist = Math.max(0, vx - bounds.maxX, bounds.minZ - vz, vz - bounds.maxZ);

    if (vy < 0.05) {
      tmp.copy(cRiverbed);
    } else if (vx < -4300 && vy < 4.8) {
      tmp.copy(cSand);
    } else if (ny < 0.85) {
      const mossBlend = vz > 100 && ny > 0.65 ? 0.42 : 0.15;
      tmp.copy(cGranite).lerp(cMossCliff, mossBlend);
    } else {
      const greenBias = Math.max(0, Math.min(1, (vy - 30) / 90)) * 0.34;
      tmp.copy(cUrban).lerp(cPark, greenBias);
    }

    if (outsideDist > 0 && vy > 0.1) {
      const fade = Math.min(1, outsideDist / 1100);
      tmp.lerp(cHorizon, fade * 0.72);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  if (existingColor) {
    existingColor.needsUpdate = true;
  } else {
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
}

function buildSkirt(view: TerrainSurfaceView): THREE.BufferGeometry {
  const { surfaceCols: cols, surfaceRows: rows, surface: grid, surfaceX0, surfaceZ0 } = view;
  const pos: number[] = [];
  const idx: number[] = [];
  const ring: Array<[number, number, number]> = [];
  const at = (c: number, r: number): [number, number, number] => [
    surfaceX0 + c * SURFACE_CELL,
    grid[r * cols + c],
    surfaceZ0 + r * SURFACE_CELL,
  ];
  for (let c = 0; c < cols - 1; c++) ring.push(at(c, 0));
  for (let r = 0; r < rows - 1; r++) ring.push(at(cols - 1, r));
  for (let c = cols - 1; c > 0; c--) ring.push(at(c, rows - 1));
  for (let r = rows - 1; r > 0; r--) ring.push(at(0, r));
  for (let i = 0; i < ring.length; i++) {
    const [x, y, z] = ring[i];
    pos.push(x, y, z, x, y - SKIRT_DEPTH, z);
  }
  for (let i = 0; i < ring.length; i++) {
    const a = i * 2;
    const b = ((i + 1) % ring.length) * 2;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.setIndex(idx);
  const col = new Float32Array((pos.length / 3) * 3);
  const c = new THREE.Color('#4c473f');
  for (let i = 0; i < col.length; i += 3) {
    col[i] = c.r;
    col[i + 1] = c.g;
    col[i + 2] = c.b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geom.computeVertexNormals();
  return geom;
}

// ---------- PUBLIC API / EXPORTS

export function getOuterStripRanges(
  surfaceCols: number,
  surfaceRows: number
): Array<[number, number, number, number]> {
  const innerIx = (surfaceCols - 1) / 4;
  const innerIz = (surfaceRows - 1) / 4;
  const ixMin = -Math.round(OUTER_PAD_WEST / OUTER_STEP);
  const ixMax = innerIx + Math.round(OUTER_PAD_LAND / OUTER_STEP);
  const izMin = -Math.round(OUTER_PAD_LAND / OUTER_STEP);
  const izMax = innerIz + Math.round(OUTER_PAD_LAND / OUTER_STEP);
  return [
    [ixMin, ixMax, izMin, 0],
    [ixMin, ixMax, innerIz, izMax],
    [innerIx, ixMax, 0, innerIz],
    [ixMin, 0, 0, innerIz],
  ];
}

export function buildTerrainInnerGeometry(view: TerrainSurfaceView): THREE.BufferGeometry {
  const { surfaceCols: cols, surfaceRows: rows, surface, surfaceX0, surfaceZ0, bounds } = view;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const { uMinX, uMinZ, uW, uD } = uvFrame(bounds);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const x = surfaceX0 + c * SURFACE_CELL;
      const z = surfaceZ0 + r * SURFACE_CELL;
      positions[i * 3] = x;
      positions[i * 3 + 1] = surface[i];
      positions[i * 3 + 2] = z;
      uvs[i * 2] = (x - uMinX) / uW;
      uvs[i * 2 + 1] = (z - uMinZ) / uD;
    }
  }

  const indices = new Uint32Array((cols - 1) * (rows - 1) * 6);
  let k = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const cc = a + cols;
      const d = cc + 1;
      indices[k++] = a;
      indices[k++] = cc;
      indices[k++] = b;
      indices[k++] = b;
      indices[k++] = cc;
      indices[k++] = d;
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(new THREE.BufferAttribute(indices, 1));
  geom.computeVertexNormals();
  return geom;
}

export function createTerrainMeshGroup(view: TerrainSurfaceView): THREE.Group {
  const { map, bumpMap } = createTerrainDetailMaps();
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.65,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
  });

  const group = new THREE.Group();
  group.name = 'porto-terrain';

  const inner = buildTerrainInnerGeometry(view);
  paintVertexColors(inner, view.bounds);
  const innerMesh = new THREE.Mesh(inner, mat);
  innerMesh.name = 'porto-terrain-core';
  innerMesh.receiveShadow = true;
  group.add(innerMesh);

  const skirtMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(buildSkirt(view), skirtMat));

  const strips = getOuterStripRanges(view.surfaceCols, view.surfaceRows);
  for (let sIdx = 0; sIdx < strips.length; sIdx++) {
    const [a, b, c, d] = strips[sIdx];
    const g = buildLatticeStrip(view, a, b, c, d);
    paintVertexColors(g, view.bounds);
    const m = new THREE.Mesh(g, mat);
    m.name = `porto-terrain-strip-${sIdx}`;
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

export function refreshTerrainMeshGeometry(
  group: THREE.Group | null,
  view: TerrainSurfaceView,
  stripHeights?: Float32Array[]
): void {
  if (!group) return;
  const core = group.getObjectByName('porto-terrain-core') as THREE.Mesh | undefined;
  if (core?.geometry) {
    const pos = core.geometry.getAttribute('position') as THREE.BufferAttribute;
    const count = Math.min(pos.count, view.surface.length);
    for (let i = 0; i < count; i++) {
      pos.setY(i, view.surface[i]);
    }
    pos.needsUpdate = true;
    core.geometry.computeVertexNormals();
    paintVertexColors(core.geometry, view.bounds);
  }

  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const strip = group.getObjectByName(`porto-terrain-strip-${sIdx}`) as THREE.Mesh | undefined;
    if (!strip?.geometry) continue;
    const pos = strip.geometry.getAttribute('position') as THREE.BufferAttribute;
    const precomputed = stripHeights?.[sIdx];
    if (precomputed && precomputed.length === pos.count) {
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, precomputed[i]);
      }
    } else {
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        pos.setY(i, view.computeHeight(vx, vz));
      }
    }
    pos.needsUpdate = true;
    strip.geometry.computeVertexNormals();
    paintVertexColors(strip.geometry, view.bounds);
  }
}
