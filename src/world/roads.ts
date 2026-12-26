/**
 * @file roads.ts
 *
 * @version 2.3.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Terrain-conformed road/rail ribbons and road-subtracted park/beach/plaza generation.
 *
 * @description
 * Generates 6 m terrain-conformed road ribbons, builds a spatial road corridor index across all
 * tiles, bisects park polygons into terrain-conforming triangles, routes road/park meshes and
 * instanced trees into a 4x3 spatial sector grid for Three.js frustum culling, and exports pure
 * transferable buffer builders for Web Worker offloading.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import {
  dedupeAdjacentVertices2D,
  pointToSegmentDistSq2D,
} from '../geo/polygon2d.ts';
import {
  ensureCCW2D,
  getWorldBoundsXZ,
  lonLatToXZ,
  polygonSignedArea2D,
  type Point2D,
} from '../geo/projection.ts';
import {
  RibbonArrays,
  buildGeometryFromRawBuffers,
  type Point3D,
  type RawGeometryBuffers,
} from './geometry/meshBatch.ts';
import type { CityMaterials } from './materials.ts';
import type {
  NormalizedOsmChunk,
  OsmBeach,
  OsmPark,
  OsmPlaza,
  OsmRailway,
  OsmRoad,
  OsmWall,
} from './osmFetcher.ts';
import type { TerrainSystem } from './terrain.ts';

// ---------- CONSTANTS

const SECTOR_COLS = 4;
const SECTOR_ROWS = 3;
const ROAD_GRID_CELL_M = 40;
const PARK_MAX_EDGE_M = 8.5;
const PARK_NEAR_ROAD_MAX_EDGE_M = 4.4;
const PARK_SURFACE_LIFT_M = 0.06;
const PLAZA_SURFACE_LIFT_M = 0.20;
const MAX_GLOBAL_TREES = 6500;
const ROAD_SUBDIVIDE_M = 6.0;
const ROAD_CLEARANCE_M = 0.12;

interface RoadSpec {
  width: number;
  color: string;
  lift: number;
  isCalcada?: boolean;
}

const ROAD_MAX_GRADE: Record<string, number> = {
  motorway: 0.08,
  motorway_link: 0.1,
  trunk: 0.09,
  trunk_link: 0.1,
  primary: 0.1,
  primary_link: 0.12,
  secondary: 0.12,
  secondary_link: 0.14,
  tertiary: 0.14,
  tertiary_link: 0.15,
  residential: 0.16,
  unclassified: 0.16,
  living_street: 0.18,
  pedestrian: 0.18,
  service: 0.2,
};

const ROAD_SPECS: Record<string, RoadSpec> = {
  motorway: { width: 14, color: '#272b30', lift: 0.50 },
  motorway_link: { width: 8.5, color: '#2b2f35', lift: 0.46 },
  trunk: { width: 12, color: '#2b2f35', lift: 0.48 },
  trunk_link: { width: 8.0, color: '#30343b', lift: 0.44 },
  primary: { width: 10.5, color: '#30343b', lift: 0.44 },
  primary_link: { width: 7.4, color: '#343940', lift: 0.40 },
  secondary: { width: 8.5, color: '#353a42', lift: 0.40 },
  secondary_link: { width: 6.5, color: '#3a3f47', lift: 0.38 },
  tertiary: { width: 7.2, color: '#3c4149', lift: 0.36 },
  tertiary_link: { width: 6.0, color: '#40454d', lift: 0.34 },
  residential: { width: 5.8, color: '#464b52', lift: 0.32 },
  unclassified: { width: 5.5, color: '#494e56', lift: 0.30 },
  living_street: { width: 5.2, color: '#8f8779', lift: 0.30, isCalcada: true },
  pedestrian: { width: 6.4, color: '#9c9486', lift: 0.32, isCalcada: true },
  service: { width: 3.8, color: '#4f545b', lift: 0.26 },
};

// ---------- TYPES

export interface RoadsAndParksResult {
  roadsGroup: THREE.Group;
  parksGroup: THREE.Group;
  roadsCount?: number;
  parksCount?: number;
}

export interface RoadsAndParksSectorBuffers {
  sectorKey: string;
  asphalt: RawGeometryBuffers | null;
  calcada: RawGeometryBuffers | null;
  walls: RawGeometryBuffers | null;
  parks: RawGeometryBuffers | null;
}

export interface RoadsAndParksBufferResult {
  sectors: RoadsAndParksSectorBuffers[];
  treeData: Float32Array;
  roadsCount: number;
  parksCount: number;
}

interface SectorRibbonBatches {
  asphalt: RibbonArrays;
  calcada: RibbonArrays;
  walls: RibbonArrays;
  parks: RibbonArrays;
}

interface IndexedRoadSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  halfW: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

class RoadCorridorIndex {
  private grid = new Map<string, IndexedRoadSegment[]>();

  public addSegment(ax: number, az: number, bx: number, bz: number, halfW: number): void {
    const pad = halfW + 1.5;
    const minX = Math.min(ax, bx) - pad;
    const maxX = Math.max(ax, bx) + pad;
    const minZ = Math.min(az, bz) - pad;
    const maxZ = Math.max(az, bz) + pad;

    const seg: IndexedRoadSegment = { ax, az, bx, bz, halfW, minX, maxX, minZ, maxZ };
    const cx0 = Math.floor(minX / ROAD_GRID_CELL_M);
    const cx1 = Math.floor(maxX / ROAD_GRID_CELL_M);
    const cz0 = Math.floor(minZ / ROAD_GRID_CELL_M);
    const cz1 = Math.floor(maxZ / ROAD_GRID_CELL_M);

    for (let cz = cz0; cz <= cz1; cz++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = `${cx}_${cz}`;
        let bucket = this.grid.get(key);
        if (!bucket) {
          bucket = [];
          this.grid.set(key, bucket);
        }
        bucket.push(seg);
      }
    }
  }

  public queryBBox(minX: number, maxX: number, minZ: number, maxZ: number): IndexedRoadSegment[] {
    const cx0 = Math.floor(minX / ROAD_GRID_CELL_M);
    const cx1 = Math.floor(maxX / ROAD_GRID_CELL_M);
    const cz0 = Math.floor(minZ / ROAD_GRID_CELL_M);
    const cz1 = Math.floor(maxZ / ROAD_GRID_CELL_M);
    const out: IndexedRoadSegment[] = [];
    const seen = new Set<IndexedRoadSegment>();

    for (let cz = cz0; cz <= cz1; cz++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const bucket = this.grid.get(`${cx}_${cz}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const s = bucket[i];
          if (seen.has(s)) continue;
          if (s.maxX < minX || s.minX > maxX || s.maxZ < minZ || s.minZ > maxZ) continue;
          seen.add(s);
          out.push(s);
        }
      }
    }
    return out;
  }

  public isPointInRoad(x: number, z: number, margin = 0.25, candidates?: IndexedRoadSegment[]): boolean {
    const list = candidates ?? this.queryBBox(x - 1, x + 1, z - 1, z + 1);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const limit = s.halfW + margin;
      if (pointToSegmentDistSq2D(x, z, s.ax, s.az, s.bx, s.bz) <= limit * limit) {
        return true;
      }
    }
    return false;
  }
}

// ---------- HELPER FUNCTIONS

function getSectorKey(x: number, z: number): string {
  const b = getWorldBoundsXZ();
  const c = Math.max(0, Math.min(SECTOR_COLS - 1, Math.floor(((x - b.minX) / b.width) * SECTOR_COLS)));
  const r = Math.max(0, Math.min(SECTOR_ROWS - 1, Math.floor(((z - b.minZ) / b.depth) * SECTOR_ROWS)));
  return `${c}_${r}`;
}

function subdividePolylineXZ(
  coordsLonLat: Array<[number, number]>,
  terrain: TerrainSystem,
  maxSegLen = ROAD_SUBDIVIDE_M
): Point3D[] {
  const out: Point3D[] = [];
  for (let i = 0; i < coordsLonLat.length; i++) {
    const p = lonLatToXZ(coordsLonLat[i][0], coordsLonLat[i][1]);
    if (i > 0) {
      const prev = out[out.length - 1];
      const dist = Math.hypot(p.x - prev.x, p.z - prev.z);
      const steps = Math.min(512, Math.max(0, Math.ceil(dist / maxSegLen) - 1));
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        const sx = prev.x + (p.x - prev.x) * t;
        const sz = prev.z + (p.z - prev.z) * t;
        out.push({ x: sx, y: terrain.sampleElevation(sx, sz), z: sz });
      }
    }
    out.push({ x: p.x, y: terrain.sampleElevation(p.x, p.z), z: p.z });
  }
  return out;
}

function prepareRoadProfile(
  coordsLonLat: Array<[number, number]>,
  terrain: TerrainSystem,
  halfW: number,
  maxGrade: number,
  maxSegLen = ROAD_SUBDIVIDE_M
): Point3D[] {
  const pts = subdividePolylineXZ(coordsLonLat, terrain, maxSegLen);
  const n = pts.length;
  if (n < 3) return pts;

  const sample = (x: number, z: number): number => terrain.sampleElevation(x, z);
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    raw[i] = Math.max(
      sample(p.x, p.z),
      sample(p.x + halfW, p.z),
      sample(p.x - halfW, p.z),
      sample(p.x, p.z + halfW),
      sample(p.x, p.z - halfW)
    );
  }

  // Moving average over about +-12 m to absorb the 8 m terrain grid steps.
  const smooth = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    let wSum = 0;
    for (let k = -2; k <= 2; k++) {
      const j = Math.max(0, Math.min(n - 1, i + k));
      const w = 1 - Math.abs(k) / 3;
      sum += raw[j] * w;
      wSum += w;
    }
    smooth[i] = sum / wSum;
  }
  smooth[0] = raw[0];
  smooth[n - 1] = raw[n - 1];

  // Grade limiter: clamp the height change between neighbours, keeping both ends fixed so
  // ways that meet at a node still share the same height.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < n - 1; i++) {
      const ds = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      const lim = maxGrade * ds;
      smooth[i] = Math.max(smooth[i - 1] - lim, Math.min(smooth[i - 1] + lim, smooth[i]));
    }
    for (let i = n - 2; i >= 1; i--) {
      const ds = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
      const lim = maxGrade * ds;
      smooth[i] = Math.max(smooth[i + 1] - lim, Math.min(smooth[i + 1] + lim, smooth[i]));
    }
  }

  for (let i = 0; i < n; i++) {
    // Never place the deck below the local terrain, plus a small clearance so terrain between
    // two profile points cannot poke through the road.
    pts[i].y = Math.max(smooth[i], raw[i]) + ROAD_CLEARANCE_M;
  }
  return pts;
}

function longestEdgeLength2D(a: Point2D, b: Point2D, c: Point2D): { maxLen: number; edge: 0 | 1 | 2 } {
  const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const l1 = Math.hypot(c[0] - b[0], c[1] - b[1]);
  const l2 = Math.hypot(a[0] - c[0], a[1] - c[1]);
  if (l0 >= l1 && l0 >= l2) return { maxLen: l0, edge: 0 };
  if (l1 >= l2) return { maxLen: l1, edge: 1 };
  return { maxLen: l2, edge: 2 };
}

function bisectTriangleLongestEdge(
  a: Point2D,
  b: Point2D,
  c: Point2D,
  maxEdge: number,
  out: Array<[Point2D, Point2D, Point2D]>,
  depth = 0
): void {
  const { maxLen, edge } = longestEdgeLength2D(a, b, c);
  if (maxLen <= maxEdge || depth >= 7) {
    out.push([a, b, c]);
    return;
  }
  if (edge === 0) {
    const m: Point2D = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
    bisectTriangleLongestEdge(a, m, c, maxEdge, out, depth + 1);
    bisectTriangleLongestEdge(m, b, c, maxEdge, out, depth + 1);
  } else if (edge === 1) {
    const m: Point2D = [(b[0] + c[0]) * 0.5, (b[1] + c[1]) * 0.5];
    bisectTriangleLongestEdge(a, b, m, maxEdge, out, depth + 1);
    bisectTriangleLongestEdge(a, m, c, maxEdge, out, depth + 1);
  } else {
    const m: Point2D = [(c[0] + a[0]) * 0.5, (c[1] + a[1]) * 0.5];
    bisectTriangleLongestEdge(a, b, m, maxEdge, out, depth + 1);
    bisectTriangleLongestEdge(m, b, c, maxEdge, out, depth + 1);
  }
}

function emitSurfacePolygon(
  outerLonLat: Array<[number, number]>,
  color: THREE.Color,
  lift: number,
  pickTarget: (x: number, z: number) => RibbonArrays,
  terrain: TerrainSystem,
  roadIndex: RoadCorridorIndex | null,
  collectTrees: boolean,
  isForest: boolean,
  treeCoords: Array<{ x: number; y: number; z: number; scale: number; tint: number }>,
  includeUv = false,
  lite = false
): boolean {
  const maxEdge = lite ? 24 : PARK_MAX_EDGE_M;
  const nearRoadMaxEdge = lite ? 12 : PARK_NEAR_ROAD_MAX_EDGE_M;
  const treeLimit = lite ? 1600 : MAX_GLOBAL_TREES;
  const rawPts: Point2D[] = [];
  for (const [lon, lat] of outerLonLat) {
    const xz = lonLatToXZ(lon, lat);
    rawPts.push([xz.x, -xz.z]);
  }
  const pts2D = dedupeAdjacentVertices2D(rawPts, 0.15);
  if (pts2D.length < 3) return false;
  const area = Math.abs(polygonSignedArea2D(pts2D));
  if (area < 36) return false;

  const ccw = ensureCCW2D(pts2D);
  const contour = ccw.map(([x, y]) => new THREE.Vector2(x, y));
  let tris: number[][];
  try {
    tris = THREE.ShapeUtils.triangulateShape(contour, []);
  } catch {
    return false;
  }

  const baseTris: Array<[Point2D, Point2D, Point2D]> = [];
  for (let t = 0; t < tris.length; t++) {
    const [i0, i1, i2] = tris[t];
    const a = ccw[i0];
    const b = ccw[i1];
    const c = ccw[i2];
    if (!a || !b || !c) continue;
    bisectTriangleLongestEdge(a, b, c, maxEdge, baseTris, 0);
  }

  const finalTris: Array<[Point2D, Point2D, Point2D]> = [];
  for (let i = 0; i < baseTris.length; i++) {
    const [a, b, c] = baseTris[i];
    if (!roadIndex) {
      finalTris.push([a, b, c]);
      continue;
    }

    const triMinX = Math.min(a[0], b[0], c[0]);
    const triMaxX = Math.max(a[0], b[0], c[0]);
    const triMinZ = Math.min(-a[1], -b[1], -c[1]);
    const triMaxZ = Math.max(-a[1], -b[1], -c[1]);
    const nearbyRoads = roadIndex.queryBBox(triMinX, triMaxX, triMinZ, triMaxZ);

    if (nearbyRoads.length === 0) {
      finalTris.push([a, b, c]);
      continue;
    }

    const fineTris: Array<[Point2D, Point2D, Point2D]> = [];
    bisectTriangleLongestEdge(a, b, c, nearRoadMaxEdge, fineTris, 0);
    for (let f = 0; f < fineTris.length; f++) {
      const [fa, fb, fc] = fineTris[f];
      const cx = (fa[0] + fb[0] + fc[0]) / 3;
      const cz = (-fa[1] - fb[1] - fc[1]) / 3;
      if (roadIndex.isPointInRoad(cx, cz, 0.25, nearbyRoads)) continue;
      if (
        roadIndex.isPointInRoad(fa[0], -fa[1], 0.1, nearbyRoads) &&
        roadIndex.isPointInRoad(fb[0], -fb[1], 0.1, nearbyRoads) &&
        roadIndex.isPointInRoad(fc[0], -fc[1], 0.1, nearbyRoads)
      ) {
        continue;
      }
      finalTris.push([fa, fb, fc]);
    }
  }

  for (let t = 0; t < finalTris.length; t++) {
    const [a, b, c] = finalTris[t];
    const ha = terrain.sampleElevation(a[0], -a[1]);
    const hb = terrain.sampleElevation(b[0], -b[1]);
    const hc = terrain.sampleElevation(c[0], -c[1]);
    if (ha < 0.25 || hb < 0.25 || hc < 0.25) continue;

    const ya = ha + lift;
    const yb = hb + lift;
    const yc = hc + lift;

    const ux = b[0] - a[0];
    const uy = yb - ya;
    const uz = -b[1] - -a[1];
    const vx = c[0] - a[0];
    const vy = yc - ya;
    const vz = -c[1] - -a[1];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen < 1e-6) continue;
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;

    const tx = (a[0] + b[0] + c[0]) / 3;
    const tz = (-a[1] - b[1] - c[1]) / 3;
    const targetArrays = pickTarget(tx, tz);

    if (ny < 0) {
      targetArrays.pushRawTri(
        a[0], ya, -a[1],
        c[0], yc, -c[1],
        b[0], yb, -b[1],
        -nx, -ny, -nz,
        color,
        a[0] * 0.08, a[1] * 0.08,
        c[0] * 0.08, c[1] * 0.08,
        b[0] * 0.08, b[1] * 0.08,
        includeUv
      );
    } else {
      targetArrays.pushRawTri(
        a[0], ya, -a[1],
        b[0], yb, -b[1],
        c[0], yc, -c[1],
        nx, ny, nz,
        color,
        a[0] * 0.08, a[1] * 0.08,
        b[0] * 0.08, b[1] * 0.08,
        c[0] * 0.08, c[1] * 0.08,
        includeUv
      );
    }

    if (
      collectTrees &&
      treeCoords.length < treeLimit &&
      (t * 31 + Math.round(a[0])) % (isForest ? 3 : 7) === 0
    ) {
      const ty = terrain.sampleElevation(tx, tz);
      if (ty > 1.2 && (!roadIndex || !roadIndex.isPointInRoad(tx, tz, 1.8))) {
        treeCoords.push({
          x: tx,
          y: ty,
          z: tz,
          scale: (isForest ? 1.18 : 0.92) + (t % 5) * 0.08,
          tint: t % 3,
        });
      }
    }
  }

  return true;
}

function buildRoadsAndParksBufferData(
  roads: OsmRoad[],
  railways: OsmRailway[],
  parks: OsmPark[],
  beaches: OsmBeach[],
  walls: OsmWall[],
  terrain: TerrainSystem,
  seenIds: Set<string>,
  plazas: OsmPlaza[],
  sectorized: boolean,
  lite = false
): RoadsAndParksBufferResult {
  const roadStep = lite ? 12 : ROAD_SUBDIVIDE_M;
  const sectorMap = new Map<string, SectorRibbonBatches>();
  const getSector = (x: number, z: number): SectorRibbonBatches => {
    const k = sectorized ? getSectorKey(x, z) : 'all';
    let s = sectorMap.get(k);
    if (!s) {
      s = {
        asphalt: new RibbonArrays(),
        calcada: new RibbonArrays(),
        walls: new RibbonArrays(),
        parks: new RibbonArrays(),
      };
      sectorMap.set(k, s);
    }
    return s;
  };

  const roadIndex = new RoadCorridorIndex();
  const treeCoords: Array<{ x: number; y: number; z: number; scale: number; tint: number }> = [];
  const tmpColor = new THREE.Color();
  const sampleElev = (x: number, z: number): number => terrain.sampleElevation(x, z);
  let roadsCount = 0;
  let parksCount = 0;

  for (const r of roads) {
    if (seenIds.has(r.id)) continue;
    seenIds.add(r.id);
    if (r.tunnel || r.bridge) continue;

    const spec = ROAD_SPECS[r.highway] ?? ROAD_SPECS.residential;
    const halfW = spec.width * 0.5;
    const maxGrade = ROAD_MAX_GRADE[r.highway] ?? 0.16;
    const pts = prepareRoadProfile(r.coords, terrain, halfW, maxGrade, roadStep);
    tmpColor.set(spec.color);
    for (let i = 0; i < pts.length - 1; i++) {
      roadIndex.addSegment(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, halfW);
      const sec = getSector((pts[i].x + pts[i + 1].x) * 0.5, (pts[i].z + pts[i + 1].z) * 0.5);
      const target = spec.isCalcada ? sec.calcada : sec.asphalt;
      target.addConformedRoadSegment(pts[i], pts[i + 1], halfW, spec.lift, tmpColor, sampleElev, !lite);
    }
    roadsCount++;
  }

  for (const rail of railways) {
    if (seenIds.has(rail.id)) continue;
    seenIds.add(rail.id);
    if (rail.tunnel) continue;

    const isMetro = rail.railway === 'light_rail' || rail.railway === 'subway' || rail.railway === 'tram';
    tmpColor.set(isMetro ? '#5c554c' : '#4a433d');
    const halfW = isMetro ? 2.2 : 2.9;
    const pts = prepareRoadProfile(rail.coords, terrain, halfW, 0.1, roadStep);
    for (let i = 0; i < pts.length - 1; i++) {
      roadIndex.addSegment(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, halfW);
      const sec = getSector((pts[i].x + pts[i + 1].x) * 0.5, (pts[i].z + pts[i + 1].z) * 0.5);
      sec.asphalt.addConformedRoadSegment(pts[i], pts[i + 1], halfW, 0.52, tmpColor, sampleElev, false);
    }
  }

  for (const w of walls) {
    if (seenIds.has(w.id)) continue;
    seenIds.add(w.id);
    const pts = subdividePolylineXZ(w.coords, terrain);
    tmpColor.set('#8f887d');
    for (let i = 0; i < pts.length - 1; i++) {
      const sec = getSector((pts[i].x + pts[i + 1].x) * 0.5, (pts[i].z + pts[i + 1].z) * 0.5);
      sec.walls.addWallSegment(pts[i], pts[i + 1], 3.2, tmpColor);
    }
  }

  const cPlaza = new THREE.Color('#c9c0b2');
  for (const pz of plazas) {
    if (seenIds.has(pz.id)) continue;
    seenIds.add(pz.id);
    emitSurfacePolygon(
      pz.outer,
      cPlaza,
      PLAZA_SURFACE_LIFT_M,
      (x, z) => getSector(x, z).calcada,
      terrain,
      null,
      false,
      false,
      treeCoords,
      true,
      lite
    );
  }

  const cPark = new THREE.Color('#4d6d3b');
  const cForest = new THREE.Color('#39562b');
  const cBeach = new THREE.Color('#d4c196');

  for (const p of parks) {
    if (seenIds.has(p.id)) continue;
    seenIds.add(p.id);
    if (
      emitSurfacePolygon(
        p.outer,
        p.isForest ? cForest : cPark,
        PARK_SURFACE_LIFT_M,
        (x, z) => getSector(x, z).parks,
        terrain,
        roadIndex,
        true,
        p.isForest,
        treeCoords,
        false,
        lite
      )
    ) {
      parksCount++;
    }
  }

  for (const b of beaches) {
    if (seenIds.has(b.id)) continue;
    seenIds.add(b.id);
    emitSurfacePolygon(
      b.outer,
      cBeach,
      0.12,
      (x, z) => getSector(x, z).parks,
      terrain,
      null,
      false,
      false,
      treeCoords,
      false,
      lite
    );
  }

  const sectors: RoadsAndParksSectorBuffers[] = [];
  for (const [sectorKey, s] of sectorMap.entries()) {
    const trimmed = {
      sectorKey,
      asphalt: s.asphalt.toBufferData(false),
      calcada: s.calcada.toBufferData(true),
      walls: s.walls.toBufferData(false),
      parks: s.parks.toBufferData(false),
    };
    // Free the oversized source buffers as each sector is trimmed.
    s.asphalt.release();
    s.calcada.release();
    s.walls.release();
    s.parks.release();
    sectors.push(trimmed);
  }

  const treeData = new Float32Array(treeCoords.length * 5);
  for (let i = 0; i < treeCoords.length; i++) {
    const t = treeCoords[i];
    const base = i * 5;
    treeData[base] = t.x;
    treeData[base + 1] = t.y;
    treeData[base + 2] = t.z;
    treeData[base + 3] = t.scale;
    treeData[base + 4] = t.tint;
  }

  return { sectors, treeData, roadsCount, parksCount };
}

// ---------- PUBLIC API / EXPORTS

export function assembleRoadsAndParksFromBuffers(
  result: RoadsAndParksBufferResult,
  materials: CityMaterials
): RoadsAndParksResult {
  const roadsGroup = new THREE.Group();
  const parksGroup = new THREE.Group();

  for (const sec of result.sectors) {
    if (sec.asphalt) {
      const m = new THREE.Mesh(buildGeometryFromRawBuffers(sec.asphalt), materials.roadVertex);
      m.name = `osm-roads-asphalt-${sec.sectorKey}`;
      m.receiveShadow = true;
      roadsGroup.add(m);
    }
    if (sec.calcada) {
      const m = new THREE.Mesh(buildGeometryFromRawBuffers(sec.calcada), materials.calcada);
      m.name = `osm-roads-calcada-${sec.sectorKey}`;
      m.receiveShadow = true;
      roadsGroup.add(m);
    }
    if (sec.walls) {
      const m = new THREE.Mesh(buildGeometryFromRawBuffers(sec.walls), materials.granite);
      m.name = `osm-retaining-walls-${sec.sectorKey}`;
      m.castShadow = true;
      m.receiveShadow = true;
      roadsGroup.add(m);
    }
    if (sec.parks) {
      const m = new THREE.Mesh(buildGeometryFromRawBuffers(sec.parks), materials.parkTurf);
      m.name = `osm-parks-turf-${sec.sectorKey}`;
      m.receiveShadow = true;
      parksGroup.add(m);
    }
  }

  const treeCount = Math.floor(result.treeData.length / 5);
  if (treeCount > 0) {
    const trunkGeom = new THREE.CylinderGeometry(0.16, 0.26, 2.8, 5, 1, true);
    trunkGeom.translate(0, 1.4, 0);
    const crownGeom = new THREE.IcosahedronGeometry(2.3, 0);
    crownGeom.translate(0, 4.1, 0);

    const palette = [new THREE.Color('#3b5f2e'), new THREE.Color('#476e36'), new THREE.Color('#2f4f27')];
    const dummy = new THREE.Object3D();
    const sectorTrees = new Map<string, number[]>();
    for (let i = 0; i < treeCount; i++) {
      const base = i * 5;
      const key = getSectorKey(result.treeData[base], result.treeData[base + 2]);
      let list = sectorTrees.get(key);
      if (!list) {
        list = [];
        sectorTrees.set(key, list);
      }
      list.push(i);
    }

    for (const [key, indices] of sectorTrees) {
      const count = indices.length;
      const trunks = new THREE.InstancedMesh(trunkGeom, materials.treeTrunk, count);
      const crowns = new THREE.InstancedMesh(crownGeom, materials.treeCrown, count);
      trunks.name = `osm-tree-trunks-${key}`;
      crowns.name = `osm-tree-crowns-${key}`;
      trunks.castShadow = false;
      crowns.castShadow = true;
      crowns.receiveShadow = true;
      for (let j = 0; j < count; j++) {
        const i = indices[j];
        const base = i * 5;
        const tx = result.treeData[base];
        const ty = result.treeData[base + 1];
        const tz = result.treeData[base + 2];
        const scale = result.treeData[base + 3];
        const tint = Math.round(result.treeData[base + 4]) % palette.length;
        dummy.position.set(tx, ty, tz);
        dummy.scale.set(scale, scale * 1.15, scale);
        dummy.rotation.y = (i * 1.73) % (Math.PI * 2);
        dummy.updateMatrix();
        trunks.setMatrixAt(j, dummy.matrix);
        crowns.setMatrixAt(j, dummy.matrix);
        crowns.setColorAt(j, palette[tint]);
      }
      trunks.instanceMatrix.needsUpdate = true;
      crowns.instanceMatrix.needsUpdate = true;
      if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
      parksGroup.add(trunks, crowns);
    }
  }

  return {
    roadsGroup,
    parksGroup,
    roadsCount: result.roadsCount,
    parksCount: result.parksCount,
  };
}

export function buildRoadsAndParksChunk(
  roads: OsmRoad[],
  railways: OsmRailway[],
  parks: OsmPark[],
  beaches: OsmBeach[],
  walls: OsmWall[],
  terrain: TerrainSystem,
  materials: CityMaterials,
  seenIds: Set<string>,
  plazas: OsmPlaza[] = [],
  lite = false
): RoadsAndParksResult {
  const bufRes = buildRoadsAndParksBufferData(
    roads,
    railways,
    parks,
    beaches,
    walls,
    terrain,
    seenIds,
    plazas,
    false,
    lite
  );
  return assembleRoadsAndParksFromBuffers(bufRes, materials);
}

export async function buildRoadsAndParksBuffers(
  chunks: NormalizedOsmChunk[],
  terrain: TerrainSystem,
  onYield?: () => Promise<void>,
  lite = false
): Promise<RoadsAndParksBufferResult> {
  const seenIds = new Set<string>();
  const allRoads: OsmRoad[] = [];
  const allRailways: OsmRailway[] = [];
  const allParks: OsmPark[] = [];
  const allPlazas: OsmPlaza[] = [];
  const allBeaches: OsmBeach[] = [];
  const allWalls: OsmWall[] = [];

  for (let c = 0; c < chunks.length; c++) {
    const ch = chunks[c];
    allRoads.push(...ch.roads);
    allRailways.push(...ch.railways);
    allParks.push(...ch.parks);
    if (ch.plazas) allPlazas.push(...ch.plazas);
    if (ch.beaches) allBeaches.push(...ch.beaches);
    if (ch.walls) allWalls.push(...ch.walls);
  }

  if (onYield) await onYield();
  return buildRoadsAndParksBufferData(
    allRoads,
    allRailways,
    allParks,
    allBeaches,
    allWalls,
    terrain,
    seenIds,
    allPlazas,
    true,
    lite
  );
}

export async function buildMergedRoadsAndParks(
  chunks: NormalizedOsmChunk[],
  terrain: TerrainSystem,
  materials: CityMaterials,
  onYield?: () => Promise<void>,
  lite = false
): Promise<RoadsAndParksResult> {
  const bufRes = await buildRoadsAndParksBuffers(chunks, terrain, onYield, lite);
  return assembleRoadsAndParksFromBuffers(bufRes, materials);
}
