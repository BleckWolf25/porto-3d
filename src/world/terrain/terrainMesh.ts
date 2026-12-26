/**
 * @file terrainMesh.ts
 *
 * @version 1.3.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary High-density 8 m terrain surface mesh, horizon skirt strips, and live water refresh.
 *
 * @description
 * Constructs a 4x3 grid of 8-meter terrain tiles with shared-vertex 16-meter distance LOD, peripheral
 * lower-resolution lattice strips, edge drop skirt, procedural granite/soil micro-detail maps,
 * elevation/slope vertex colors, and in-place geometry refresh after OSM water polygon terrain
 * clamping.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { WorldBoundsXZ } from '../../geo/projection.ts';
import { getPreferredAnisotropy } from '../materials/canvasUtils.ts';
import { createBudgetedCanvasTexture } from '../materials/canvasUtils.ts';

// ---------- CONSTANTS

export const SURFACE_CELL = 8;
export const OUTER_STEP = SURFACE_CELL * 4;
const OUTER_PAD_LAND = 2200;
const OUTER_PAD_WEST = 200;
const SKIRT_DEPTH = 30;
const TERRAIN_TILE_COLS = 4;
const TERRAIN_TILE_ROWS = 3;
const TERRAIN_LOD_DISTANCE = 700;
const TERRAIN_LOD_HYSTERESIS = 0.12;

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

interface TerrainTileData {
  c0: number;
  r0: number;
  nx: number;
  nz: number;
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

  const map = createBudgetedCanvasTexture(cCol);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(220, 150);
  map.anisotropy = getPreferredAnisotropy();

  const bumpMap = createBudgetedCanvasTexture(cBump);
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

function paintVertexColors(
  geom: THREE.BufferGeometry,
  bounds: WorldBoundsXZ,
  offsetX = 0,
  offsetZ = 0
): void {
  const pos = geom.attributes.position;
  const normals = geom.attributes.normal;
  const existingColor = geom.getAttribute('color') as THREE.BufferAttribute | undefined;
  const colors = existingColor ? (existingColor.array as Float32Array) : new Float32Array(pos.count * 3);

  const cGranite = new THREE.Color('#6f685d');
  const cMossCliff = new THREE.Color('#5a6a4c');
  const cUrban = new THREE.Color('#6a645c');
  const cPark = new THREE.Color('#3f5a31');
  const cHorizon = new THREE.Color('#6a7563');
  const cSand = new THREE.Color('#d2bc8e');
  const cRiverbed = new THREE.Color('#16262d');
  const tmp = new THREE.Color();
  const tmpRock = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i) + offsetX;
    const vy = pos.getY(i);
    const vz = pos.getZ(i) + offsetZ;
    const ny = normals.getY(i);

    const outsideDist = Math.max(0, vx - bounds.maxX, bounds.minZ - vz, vz - bounds.maxZ);

    if (vy < 0.05) {
      tmp.copy(cRiverbed);
    } else if (vx < -4300 && vy < 4.8) {
      tmp.copy(cSand);
    } else {
      const greenBias = Math.max(0, Math.min(1, (vy - 30) / 90)) * 0.34;
      tmp.copy(cUrban).lerp(cPark, greenBias);
      const steep = Math.max(0, Math.min(1, (0.9 - ny) / 0.3));
      if (steep > 0) {
        const mossBlend = vz > 100 && ny > 0.6 ? 0.4 : 0.16;
        tmpRock.copy(cGranite).lerp(cMossCliff, mossBlend);
        tmp.lerp(tmpRock, steep * 0.8);
      }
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

function tileBoundaries(count: number, parts: number): number[] {
  const last = count - 1;
  const out = [0];
  for (let i = 1; i < parts; i++) {
    let b = Math.floor(Math.round((i / parts) * last) / 2) * 2;
    if (b <= out[out.length - 1]) b = out[out.length - 1] + 2;
    if (b >= last - 1) b = Math.max(0, last - 2);
    out.push(b);
  }
  out.push(last);
  return out;
}

function buildTileIndices(nx: number, nz: number, stride: number): THREE.BufferAttribute {
  const cols: number[] = [];
  const rows: number[] = [];
  for (let i = 0; i < nx; i += stride) cols.push(i);
  if (cols[cols.length - 1] !== nx - 1) cols.push(nx - 1);
  for (let j = 0; j < nz; j += stride) rows.push(j);
  if (rows[rows.length - 1] !== nz - 1) rows.push(nz - 1);

  const indices = new Uint32Array((cols.length - 1) * (rows.length - 1) * 6);
  let k = 0;
  for (let r = 0; r < rows.length - 1; r++) {
    const row0 = rows[r];
    const row1 = rows[r + 1];
    for (let c = 0; c < cols.length - 1; c++) {
      const a = row0 * nx + cols[c];
      const b = row0 * nx + cols[c + 1];
      const cc = row1 * nx + cols[c];
      const d = row1 * nx + cols[c + 1];
      indices[k++] = a;
      indices[k++] = cc;
      indices[k++] = b;
      indices[k++] = b;
      indices[k++] = cc;
      indices[k++] = d;
    }
  }
  return new THREE.BufferAttribute(indices, 1);
}

function createTerrainTileLod(
  view: TerrainSurfaceView,
  material: THREE.Material,
  c0: number,
  r0: number,
  c1: number,
  r1: number,
  tileIndex: number
): THREE.LOD {
  const { surfaceCols: cols, surfaceRows: rows, surface, surfaceX0, surfaceZ0 } = view;
  const nx = c1 - c0 + 1;
  const nz = r1 - r0 + 1;
  const centerX = surfaceX0 + ((c0 + c1) * 0.5) * SURFACE_CELL;
  const centerZ = surfaceZ0 + ((r0 + r1) * 0.5) * SURFACE_CELL;
  const { uMinX, uMinZ, uW, uD } = uvFrame(view.bounds);
  const count = nx * nz;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);

  let k = 0;
  for (let j = 0; j < nz; j++) {
    const gr = r0 + j;
    const wz = surfaceZ0 + gr * SURFACE_CELL;
    for (let i = 0; i < nx; i++, k++) {
      const gc = c0 + i;
      const wx = surfaceX0 + gc * SURFACE_CELL;
      positions[k * 3] = wx - centerX;
      positions[k * 3 + 1] = surface[gr * cols + gc];
      positions[k * 3 + 2] = wz - centerZ;
      uvs[k * 2] = (wx - uMinX) / uW;
      uvs[k * 2 + 1] = (wz - uMinZ) / uD;

      const hL = surface[gr * cols + Math.max(0, gc - 1)];
      const hR = surface[gr * cols + Math.min(cols - 1, gc + 1)];
      const hD = surface[Math.max(0, gr - 1) * cols + gc];
      const hU = surface[Math.min(rows - 1, gr + 1) * cols + gc];
      let nxv = hL - hR;
      const nyv = 2 * SURFACE_CELL;
      let nzv = hD - hU;
      const len = Math.hypot(nxv, nyv, nzv) || 1;
      nxv /= len;
      nzv /= len;
      normals[k * 3] = nxv;
      normals[k * 3 + 1] = nyv / len;
      normals[k * 3 + 2] = nzv;
    }
  }

  const hi = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const normAttr = new THREE.BufferAttribute(normals, 3);
  const uvAttr = new THREE.BufferAttribute(uvs, 2);
  hi.setAttribute('position', posAttr);
  hi.setAttribute('normal', normAttr);
  hi.setAttribute('uv', uvAttr);
  hi.setIndex(buildTileIndices(nx, nz, 1));
  hi.computeBoundingSphere();
  paintVertexColors(hi, view.bounds, centerX, centerZ);
  const colorAttr = hi.getAttribute('color') as THREE.BufferAttribute;
  const colorShared = new THREE.BufferAttribute(colorAttr.array as Float32Array, 3);
  hi.setAttribute('color', colorShared);

  const lo = new THREE.BufferGeometry();
  lo.setAttribute('position', posAttr);
  lo.setAttribute('normal', normAttr);
  lo.setAttribute('uv', uvAttr);
  lo.setAttribute('color', colorShared);
  lo.setIndex(buildTileIndices(nx, nz, 2));
  if (hi.boundingSphere) lo.boundingSphere = hi.boundingSphere.clone();

  const hiMesh = new THREE.Mesh(hi, material);
  hiMesh.name = `porto-terrain-tile-${tileIndex}`;
  hiMesh.receiveShadow = true;
  const loMesh = new THREE.Mesh(lo, material);
  loMesh.name = `porto-terrain-tile-${tileIndex}-far`;
  loMesh.receiveShadow = true;

  const lod = new THREE.LOD();
  lod.name = `porto-terrain-lod-${tileIndex}`;
  lod.position.set(centerX, 0, centerZ);
  lod.autoUpdate = true;
  lod.addLevel(hiMesh, 0);
  lod.addLevel(loMesh, TERRAIN_LOD_DISTANCE, TERRAIN_LOD_HYSTERESIS);
  lod.userData.terrainTile = { c0, r0, nx, nz } satisfies TerrainTileData;
  return lod;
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

  const colBounds = tileBoundaries(view.surfaceCols, TERRAIN_TILE_COLS);
  const rowBounds = tileBoundaries(view.surfaceRows, TERRAIN_TILE_ROWS);
  let tileIndex = 0;
  for (let r = 0; r < TERRAIN_TILE_ROWS; r++) {
    for (let c = 0; c < TERRAIN_TILE_COLS; c++) {
      const lod = createTerrainTileLod(
        view,
        mat,
        colBounds[c],
        rowBounds[r],
        colBounds[c + 1],
        rowBounds[r + 1],
        tileIndex++
      );
      group.add(lod);
    }
  }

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

  const lods: THREE.LOD[] = [];
  group.traverse((obj) => {
    if (obj.userData.terrainTile) lods.push(obj as THREE.LOD);
  });
  if (lods.length > 0) {
    const { surface, surfaceCols: cols, surfaceRows: rows } = view;
    for (const lod of lods) {
      const tile = lod.userData.terrainTile as TerrainTileData;
      const hiMesh = lod.levels[0]?.object as THREE.Mesh | undefined;
      const geom = hiMesh?.geometry;
      if (!geom) continue;
      const pos = geom.getAttribute('position') as THREE.BufferAttribute;
      const norm = geom.getAttribute('normal') as THREE.BufferAttribute;
      let k = 0;
      for (let j = 0; j < tile.nz; j++) {
        const gr = tile.r0 + j;
        for (let i = 0; i < tile.nx; i++, k++) {
          const gc = tile.c0 + i;
          pos.setY(k, surface[gr * cols + gc]);
          const hL = surface[gr * cols + Math.max(0, gc - 1)];
          const hR = surface[gr * cols + Math.min(cols - 1, gc + 1)];
          const hD = surface[Math.max(0, gr - 1) * cols + gc];
          const hU = surface[Math.min(rows - 1, gr + 1) * cols + gc];
          const nxv = hL - hR;
          const nyv = 2 * SURFACE_CELL;
          const nzv = hD - hU;
          const len = Math.hypot(nxv, nyv, nzv) || 1;
          norm.setXYZ(k, nxv / len, nyv / len, nzv / len);
        }
      }
      pos.needsUpdate = true;
      norm.needsUpdate = true;
      paintVertexColors(geom, view.bounds, lod.position.x, lod.position.z);
    }
  }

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
