/**
 * @file roads.ts
 *
 * @version 3.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Connected road/rail/track network, bridge decks, junctions, and park/plaza generation.
 *
 * @description
 * Builds one connected road, track, stair, tram and metro network with shared node heights,
 * grade-limited profiles, sidewalks, dashed markings, intersection patches, bridge decks with
 * piers, and hand-modeled Douro bridge clipping. Also subtracts road corridors from park and
 * plaza polygons, emits terrain-conforming lawns and trees, and exports pure transferable
 * buffer builders plus a compact traffic network for future vehicles and trains.
 *
 * @since 09/12/2026
 * @updated 27/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import {
  dedupeAdjacentVertices2D,
  pointToSegmentDistSq2D,
} from '../geo/polygon2d.ts';
import {
  ensureCCW2D,
  ensureCW2D,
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
import { isInsideBridgeDeckEnvelope } from '../landmarks/landmarkRegistry.ts';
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
import { buildRoadNetwork, type NetworkEdge, type TrafficNetworkBuffer } from './roads/network.ts';

// ---------- CONSTANTS

const SECTOR_COLS = 4;
const SECTOR_ROWS = 3;
const ROAD_GRID_CELL_M = 40;
const PARK_MAX_EDGE_M = 20;
const PARK_NEAR_ROAD_MAX_EDGE_M = 10;
const PARK_SURFACE_LIFT_M = 0.06;
const PLAZA_SURFACE_LIFT_M = 0.20;
const MAX_GLOBAL_TREES = 6500;
const SIDEWALK_CURB_H_M = 0.14;
const MARKING_COLOR = '#d8d4c8';
const PIER_SPACING_M = 28;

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
  traffic: TrafficNetworkBuffer;
  roadsCount: number;
  parksCount: number;
  networkStats: {
    edges: number;
    nodes: number;
    bridges: number;
    tunnels: number;
    junctions: number;
  };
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

interface NodePatchCandidate {
  halfW: number;
  lift: number;
  color: string;
  kind: 'road' | 'rail';
  material: string;
  bridge: boolean;
  nodeId: number;
  y: number;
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
  lite = false,
  holesLonLat: Array<Array<[number, number]>> = []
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
  const holeRings: Point2D[][] = [];
  for (let h = 0; h < holesLonLat.length; h++) {
    const holePts: Point2D[] = [];
    for (const [lon, lat] of holesLonLat[h]) {
      const xz = lonLatToXZ(lon, lat);
      holePts.push([xz.x, -xz.z]);
    }
    const cleanHole = dedupeAdjacentVertices2D(holePts, 0.15);
    if (cleanHole.length >= 3) holeRings.push(ensureCW2D(cleanHole));
  }
  const contour = ccw.map(([x, y]) => new THREE.Vector2(x, y));
  const holeContours = holeRings.map((ring) => ring.map(([x, y]) => new THREE.Vector2(x, y)));
  let tris: number[][];
  try {
    tris = THREE.ShapeUtils.triangulateShape(contour, holeContours);
  } catch {
    return false;
  }
  const flatVerts: Point2D[] = (holeRings.length > 0 ? [ccw, ...holeRings] : [ccw]).flat();

  const baseTris: Array<[Point2D, Point2D, Point2D]> = [];
  for (let t = 0; t < tris.length; t++) {
    const [i0, i1, i2] = tris[t];
    const a = flatVerts[i0];
    const b = flatVerts[i1];
    const c = flatVerts[i2];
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

function emitNetwork(
  edges: NetworkEdge[],
  nodes: Array<{ id: number; x: number; z: number; y: number; degree: number }>,
  terrain: TerrainSystem,
  roadIndex: RoadCorridorIndex,
  getSector: (x: number, z: number) => SectorRibbonBatches,
  lite: boolean,
  tmpColor: THREE.Color
): number {
  const sampleElev = (x: number, z: number): number => terrain.sampleElevation(x, z);
  const markingColor = new THREE.Color(MARKING_COLOR);
  const patchCandidates: NodePatchCandidate[] = [];
  let emitted = 0;

  for (let e = 0; e < edges.length; e++) {
    const edge = edges[e];
    if (edge.tunnel) continue;
    const count = edge.y.length;
    if (count < 2) continue;

    // Collect the points once per edge as Point3D-like objects.
    const pts: Point3D[] = new Array(count);
    for (let i = 0; i < count; i++) {
      pts[i] = { x: edge.xz[i * 2], y: edge.y[i], z: edge.xz[i * 2 + 1] };
    }

    tmpColor.set(edge.color);
    const isSteps = edge.kind === 'road' && edge.cls === 'steps';
    const useCalcadaBatch = edge.material === 'calcada';
    let dashPhase = 0;

    for (let i = 0; i < count - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const mx = (p0.x + p1.x) * 0.5;
      const mz = (p0.z + p1.z) * 0.5;
      const clipepdBridge =
        edge.bridge &&
        (isInsideBridgeDeckEnvelope(p0.x, p0.z) ||
          isInsideBridgeDeckEnvelope(p1.x, p1.z) ||
          isInsideBridgeDeckEnvelope(mx, mz));
      if (clipepdBridge) continue;

      const sec = getSector(mx, mz);
      const target = useCalcadaBatch ? sec.calcada : sec.asphalt;

      if (!edge.bridge) {
        roadIndex.addSegment(p0.x, p0.z, p1.x, p1.z, edge.halfW + edge.sidewalk * 0.5);
      } else {
        roadIndex.addSegment(p0.x, p0.z, p1.x, p1.z, edge.halfW);
      }

      if (edge.bridge) {
        target.addBridgeDeckSegment(p0, p1, edge.halfW, edge.lift, edge.bridgeThickness, tmpColor, edge.sidewalk);
      } else if (isSteps) {
        const s0 = { x: p0.x, y: p0.y + edge.lift, z: p0.z };
        const s1 = { x: p1.x, y: p1.y + edge.lift, z: p1.z };
        sec.calcada.addStepSegment(s0, s1, edge.halfW, tmpColor);
      } else {
        target.addConformedRoadSegment(p0, p1, edge.halfW, edge.lift, tmpColor, sampleElev, !lite);
      }

      // Sidewalks on surface streets (bridges carry their own deck sidewalks).
      if (!edge.bridge && !lite && !useCalcadaBatch && edge.sidewalk > 0.2 && !isSteps) {
        const sidewalkColor = new THREE.Color('#b7b0a4');
        sec.calcada.addSidewalkSegment(
          p0,
          p1,
          edge.halfW,
          edge.halfW + edge.sidewalk,
          edge.lift,
          SIDEWALK_CURB_H_M,
          sidewalkColor,
          1
        );
        sec.calcada.addSidewalkSegment(
          p0,
          p1,
          edge.halfW,
          edge.halfW + edge.sidewalk,
          edge.lift,
          SIDEWALK_CURB_H_M,
          sidewalkColor,
          -1
        );
      }

      // Lane markings (dashed centre line) on major surface roads.
      if (!lite && !edge.bridge && edge.markings === 'dashed' && edge.kind === 'road') {
        dashPhase = sec.asphalt.addDashSegment(
          p0,
          p1,
          p0.y + edge.lift,
          p1.y + edge.lift,
          0.09,
          markingColor,
          2.6,
          4.4,
          dashPhase
        );
      }

      // Bridge piers wherever the deck clears the terrain by more than 3 m.
      if (edge.bridge) {
        const deckY = p0.y + edge.lift - edge.bridgeThickness;
        const groundY = sampleElev(mx, mz);
        if (deckY - groundY > 3) {
          const stepLen = Math.hypot(p1.x - p0.x, p1.z - p0.z);
          if (Math.floor((i * 4 + e) / 3) % Math.max(1, Math.round(PIER_SPACING_M / Math.max(stepLen, 1))) === 0) {
            const pierColor = new THREE.Color('#8f887d');
            sec.walls.addPier(
              mx,
              mz,
              groundY - 1.5,
              deckY,
              Math.max(0.7, edge.halfW * 0.32),
              pierColor
            );
          }
        }
      }
    }

    // Junction patch candidates for rendered edges.
    const registerNode = (nodeId: number): void => {
      const node = nodes[nodeId];
      if (!node) return;
      patchCandidates.push({
        halfW: edge.halfW,
        lift: edge.lift,
        color: edge.color,
        kind: edge.kind,
        material: edge.material,
        bridge: edge.bridge,
        nodeId,
        y: node.y,
      });
    };
    registerNode(edge.fromNode);
    registerNode(edge.toNode);
    emitted++;
  }

  // Intersection patches at nodes of degree >= 3 that have at least two rendered road edges.
  const patchByNode = new Map<number, NodePatchCandidate[]>();
  for (let i = 0; i < patchCandidates.length; i++) {
    const c = patchCandidates[i];
    if (c.bridge) continue;
    const list = patchByNode.get(c.nodeId);
    if (list) list.push(c);
    else patchByNode.set(c.nodeId, [c]);
  }
  for (const [nodeId, list] of patchByNode) {
    const node = nodes[nodeId];
    if (!node || node.degree < 3 || list.length < 2) continue;
    let widest = list[0];
    for (let i = 1; i < list.length; i++) {
      if (list[i].kind === 'road' && widest.kind !== 'road') widest = list[i];
      else if (list[i].kind === widest.kind && list[i].halfW > widest.halfW) widest = list[i];
    }
    const sec = getSector(node.x, node.z);
    const target = widest.material === 'calcada' ? sec.calcada : sec.asphalt;
    tmpColor.set(widest.color);
    target.addFlatDisc(
      node.x,
      node.z,
      widest.y + widest.lift + 0.02,
      widest.halfW + 0.35,
      tmpColor,
      10
    );
  }

  return emitted;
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
  let parksCount = 0;

  // Build the connected graph before any rendering so node heights are shared and
  // bridges, footways, stairs, tracks and rails all use the same profile pipeline.
  const network = buildRoadNetwork(roads, railways, terrain, seenIds, { lite });
  const roadsCount = emitNetwork(
    network.edges,
    network.nodes,
    terrain,
    roadIndex,
    getSector,
    lite,
    tmpColor
  );

  // Retaining walls
  const chainPts: Point3D[] = [];
  for (const w of walls) {
    if (seenIds.has(w.id)) continue;
    seenIds.add(w.id);
    chainPts.length = 0;
    for (let i = 0; i < w.coords.length; i++) {
      const xz = lonLatToXZ(w.coords[i][0], w.coords[i][1]);
      chainPts.push({ x: xz.x, y: terrain.sampleElevation(xz.x, xz.z), z: xz.z });
    }
    tmpColor.set('#8f887d');
    const step = lite ? 12 : 6;
    for (let i = 0; i < chainPts.length - 1; i++) {
      const a = chainPts[i];
      const b = chainPts[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const parts = Math.max(1, Math.ceil(len / step));
      for (let k = 0; k < parts; k++) {
        const t0 = k / parts;
        const t1 = (k + 1) / parts;
        const p0 = { x: a.x + (b.x - a.x) * t0, y: a.y + (b.y - a.y) * t0, z: a.z + (b.z - a.z) * t0 };
        const p1 = { x: a.x + (b.x - a.x) * t1, y: a.y + (b.y - a.y) * t1, z: a.z + (b.z - a.z) * t1 };
        const sec = getSector((p0.x + p1.x) * 0.5, (p0.z + p1.z) * 0.5);
        sec.walls.addWallSegment(p0, p1, 3.2, tmpColor);
      }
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
        lite,
        p.holes ?? []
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

  return {
    sectors,
    treeData,
    traffic: network.traffic,
    roadsCount,
    parksCount,
    networkStats: {
      edges: network.stats.edges,
      nodes: network.stats.nodes,
      bridges: network.stats.bridges,
      tunnels: network.stats.tunnels,
      junctions: network.stats.junctions,
    },
  };
}

// ---------- PUBLIC API / EXPORTS

export function assembleRoadsAndParksFromBuffers(
  result: RoadsAndParksBufferResult,
  materials: CityMaterials
): RoadsAndParksResult {
  const roadsGroup = new THREE.Group();
  const parksGroup = new THREE.Group();

  for (const sec of result.sectors) {
    const suffix = sec.sectorKey === 'all' ? '' : `-${sec.sectorKey}`;
    if (sec.asphalt) {
      const m = new THREE.Mesh(buildGeometryFromRawBuffers(sec.asphalt), materials.roadVertex);
      m.name = `osm-roads-asphalt${suffix}`;
      m.receiveShadow = true;
      roadsGroup.add(m);
    }
    if (sec.calcada) {
      const m = new THREE.Mesh(buildGeometryFromRawBuffers(sec.calcada), materials.calcada);
      m.name = `osm-roads-calcada${suffix}`;
      m.receiveShadow = true;
      roadsGroup.add(m);
    }
    if (sec.walls) {
      const m = new THREE.Mesh(buildGeometryFromRawBuffers(sec.walls), materials.granite);
      m.name = `osm-retaining-walls${suffix}`;
      m.castShadow = true;
      m.receiveShadow = true;
      roadsGroup.add(m);
    }
    if (sec.parks) {
      const m = new THREE.Mesh(buildGeometryFromRawBuffers(sec.parks), materials.parkTurf);
      m.name = `osm-parks-turf${suffix}`;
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
      const suffix = key === 'all' ? '' : `-${key}`;
      trunks.name = `osm-tree-trunks${suffix}`;
      crowns.name = `osm-tree-crowns${suffix}`;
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
  lite = false,
  sectorized = true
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
    sectorized,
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
  const bufRes = await buildRoadsAndParksBuffers(chunks, terrain, onYield, lite, false);
  return assembleRoadsAndParksFromBuffers(bufRes, materials);
}
