/**
 * @file network.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Shared road/rail graph builder: way splitting, plan resampling, height profiles, and traffic export.
 *
 * @description
 * Turns OSM roads, tracks, footways, stairs and railways into one connected graph. Ways are
 * split where another way ends on their interior, endpoints are clustered into shared nodes,
 * heights are smoothed per way with a shared node elevation and a per-class grade limiter,
 * bridges get a span profile between their approach anchors, and the same graph exports a
 * compact traffic network buffer for future vehicles, trams and metro trains.
 *
 * @since 27/12/2026
 * @updated 27/12/2026
 */

// ---------- IMPORTS
import { lonLatToXZ } from '../../geo/projection.ts';
import type { OsmRailway, OsmRoad } from '../osm/types.ts';
import type { TerrainSystem } from '../terrain.ts';
import {
  DEFAULT_RAIL_SPEC,
  DEFAULT_ROAD_SPEC,
  RAIL_CLASS_IDS,
  ROAD_CLASS_IDS,
  getRailSpec,
  getRoadSpec,
  type RoadMaterial,
  type RoadSpec,
} from './specs.ts';

// ---------- TYPES

export type EdgeKind = 'road' | 'rail';

export interface NetworkEdge {
  id: string;
  kind: EdgeKind;
  cls: string;
  classId: number;
  material: RoadMaterial;
  color: string;
  oneway: boolean;
  onewayReverse: boolean;
  layer: number;
  bridge: boolean;
  tunnel: boolean;
  pedestrianOnly: boolean;
  name?: string;
  maxspeed: number;
  lanes: number;
  laneWidth: number;
  width: number;
  halfW: number;
  sidewalk: number;
  median: number;
  lift: number;
  markings: 'dashed' | 'none';
  bridgeThickness: number;
  fromNode: number;
  toNode: number;
  /** Flat [x0, z0, x1, z1, ...] resampled centerline. */
  xz: Float32Array;
  /** Deck elevation per point, before the class lift. */
  y: Float32Array;
  fromRoad: boolean;
  toRoad: boolean;
}

export interface NetworkNode {
  id: number;
  x: number;
  z: number;
  y: number;
  degree: number;
}

export interface TrafficNetworkBuffer {
  edgePaths: Float32Array;
  edgeOffsets: Uint32Array;
  /** [classId, speedKmh, lanes, laneWidth, onewayFlags, fromNode, toNode] per edge */
  edgeMeta: Float32Array;
  nodes: Float32Array;
  nodeOutgoingOffsets: Uint32Array;
  nodeOutgoingEdges: Uint32Array;
  edgeCount: number;
}

export interface RoadNetwork {
  edges: NetworkEdge[];
  nodes: NetworkNode[];
  traffic: TrafficNetworkBuffer;
  stats: {
    ways: number;
    edges: number;
    nodes: number;
    bridges: number;
    tunnels: number;
    junctions: number;
    skippedWays: number;
  };
}

interface WayInput {
  id: string;
  kind: EdgeKind;
  cls: string;
  rawXZ: number[];
  bridge: boolean;
  tunnel: boolean;
  layer: number;
  oneway: boolean;
  onewayReverse: boolean;
  maxspeed: number | null;
  lanes: number | null;
  widthM: number | null;
  sidewalkTag?: string;
  name?: string;
}

interface SegmentRef {
  wayIdx: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface SplitPoint {
  segIdx: number;
  t: number;
  x: number;
  z: number;
}

// ---------- CONSTANTS

const SPLIT_TOL_M = 1.1;
const NODE_TOL_M = 1.4;
const SEG_INDEX_CELL_M = 24;
const LAND_CLEARANCE_M = 0.04;
const MIN_EDGE_LEN_M = 0.6;

// ---------- HELPER FUNCTIONS

function parseLaneCount(raw: string | undefined, specLanes: number, width: number): number {
  if (!raw) return specLanes;
  const first = raw.split(';')[0];
  const n = Number.parseInt(first, 10);
  if (!Number.isFinite(n) || n < 1 || n > 8) return specLanes;
  return n;
}

/** Parses an OSM width tag ("7", "7.5 m", "24 ft") into meters, or null when absent/odd. */
function parseWidthMeters(raw: string | undefined): number | null {
  if (!raw) return null;
  const m = raw
    .split(';')[0]
    .trim()
    .toLowerCase()
    .match(/^(\d+(?:[.,]\d+)?)\s*(m|metres?|meters?|ft|feet)?$/);
  if (!m) return null;
  let val = Number.parseFloat(m[1].replace(',', '.'));
  if (!Number.isFinite(val) || val <= 0) return null;
  if (m[2] === 'ft' || m[2] === 'feet') val *= 0.3048;
  if (val < 0.8 || val > 40) return null;
  return val;
}

function cellKey(cx: number, cz: number): string {
  return `${cx}_${cz}`;
}

function addSegmentToIndex(
  index: Map<string, SegmentRef[]>,
  ref: SegmentRef
): void {
  const cx0 = Math.floor(ref.minX / SEG_INDEX_CELL_M);
  const cx1 = Math.floor(ref.maxX / SEG_INDEX_CELL_M);
  const cz0 = Math.floor(ref.minZ / SEG_INDEX_CELL_M);
  const cz1 = Math.floor(ref.maxZ / SEG_INDEX_CELL_M);
  for (let cz = cz0; cz <= cz1; cz++) {
    for (let cx = cx0; cx <= cx1; cx++) {
      const key = cellKey(cx, cz);
      let bucket = index.get(key);
      if (!bucket) {
        bucket = [];
        index.set(key, bucket);
      }
      bucket.push(ref);
    }
  }
}

function pointToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { distSq: number; t: number; x: number; z: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-8) {
    return { distSq: (px - ax) * (px - ax) + (pz - az) * (pz - az), t: 0, x: ax, z: az };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const x = ax + dx * t;
  const z = az + dz * t;
  return { distSq: (px - x) * (px - x) + (pz - z) * (pz - z), t, x, z };
}

function resamplePolyline(
  xz: number[],
  step: number,
  smoothCorners: boolean
): { xz: Float32Array; count: number } | null {
  const n = xz.length / 2;
  if (n < 2) return null;
  const cum = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    cum[i] = cum[i - 1] + Math.hypot(xz[i * 2] - xz[(i - 1) * 2], xz[i * 2 + 1] - xz[(i - 1) * 2 + 1]);
  }
  const total = cum[n - 1];
  if (total < MIN_EDGE_LEN_M) return null;
  const intervals = Math.max(1, Math.round(total / step));
  const dx = total / intervals;
  const out = new Float32Array((intervals + 1) * 2);

  let seg = 0;
  for (let i = 0; i <= intervals; i++) {
    const target = i === intervals ? total : i * dx;
    while (seg < n - 2 && cum[seg + 1] < target) seg++;
    const segLen = cum[seg + 1] - cum[seg];
    const t = segLen > 1e-6 ? Math.max(0, Math.min(1, (target - cum[seg]) / segLen)) : 0;
    out[i * 2] = xz[seg * 2] + (xz[(seg + 1) * 2] - xz[seg * 2]) * t;
    out[i * 2 + 1] = xz[seg * 2 + 1] + (xz[(seg + 1) * 2 + 1] - xz[seg * 2 + 1]) * t;
  }

  if (smoothCorners && intervals > 2) {
    const tmp = out.slice();
    for (let i = 1; i < intervals; i++) {
      out[i * 2] = tmp[(i - 1) * 2] * 0.22 + tmp[i * 2] * 0.56 + tmp[(i + 1) * 2] * 0.22;
      out[i * 2 + 1] = tmp[(i - 1) * 2 + 1] * 0.22 + tmp[i * 2 + 1] * 0.56 + tmp[(i + 1) * 2 + 1] * 0.22;
    }
  }
  return { xz: out, count: intervals + 1 };
}

function buildWayInputs(
  roads: OsmRoad[],
  railways: OsmRailway[],
  seenIds: Set<string>
): { ways: WayInput[]; skipped: number } {
  const ways: WayInput[] = [];
  let skipped = 0;

  const addWay = (
    id: string,
    kind: EdgeKind,
    cls: string,
    coords: Array<[number, number]>,
    props: Partial<WayInput>
  ): void => {
    const rawXZ: number[] = [];
    for (let i = 0; i < coords.length; i++) {
      const xz = lonLatToXZ(coords[i][0], coords[i][1]);
      if (rawXZ.length >= 2) {
        const px = rawXZ[rawXZ.length - 2];
        const pz = rawXZ[rawXZ.length - 1];
        if (Math.hypot(xz.x - px, xz.z - pz) < 0.25) continue;
      }
      rawXZ.push(xz.x, xz.z);
    }
    if (rawXZ.length < 4) {
      skipped++;
      return;
    }
    ways.push({
      id,
      kind,
      cls,
      rawXZ,
      bridge: props.bridge === true,
      tunnel: props.tunnel === true,
      layer: props.layer ?? 0,
      oneway: props.oneway === true,
      onewayReverse: props.onewayReverse === true,
      maxspeed: props.maxspeed ?? null,
      lanes: props.lanes ?? null,
      widthM: props.widthM ?? null,
      sidewalkTag: props.sidewalkTag,
      name: props.name,
    });
  };

  for (let i = 0; i < roads.length; i++) {
    const r = roads[i];
    if (seenIds.has(r.id)) continue;
    seenIds.add(r.id);
    if (r.highway === 'motorway_junction') continue;
    let lanes: number | null = null;
    if (r.lanes) {
      const parsed = Number.parseInt(r.lanes.split(';')[0], 10);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 8) lanes = parsed;
    }
    addWay(r.id, 'road', r.highway, r.coords, {
      bridge: r.bridge,
      tunnel: r.tunnel,
      layer: r.layer ?? 0,
      oneway: r.oneway === true,
      onewayReverse: r.onewayReverse === true,
      maxspeed: r.maxspeed ?? null,
      lanes,
      widthM: parseWidthMeters(r.width),
      sidewalkTag: r.sidewalk,
      name: r.name,
    });
  }

  for (let i = 0; i < railways.length; i++) {
    const r = railways[i];
    if (seenIds.has(r.id)) continue;
    seenIds.add(r.id);
    if (r.railway === 'wash' || r.railway === 'station' || r.railway === 'platform') continue;
    if (!(r.railway in RAIL_CLASS_IDS)) continue;
    addWay(r.id, 'rail', r.railway, r.coords, {
      bridge: r.bridge === true,
      tunnel: r.tunnel,
      layer: r.layer ?? 0,
      name: r.name,
    });
  }

  return { ways, skipped };
}

function splitAtJunctions(ways: WayInput[]): { xz: number[]; splits: number } {
  const index = new Map<string, SegmentRef[]>();
  for (let w = 0; w < ways.length; w++) {
    const xz = ways[w].rawXZ;
    const n = xz.length / 2;
    for (let s = 0; s < n - 1; s++) {
      const ax = xz[s * 2];
      const az = xz[s * 2 + 1];
      const bx = xz[(s + 1) * 2];
      const bz = xz[(s + 1) * 2 + 1];
      addSegmentToIndex(index, {
        wayIdx: w,
        ax,
        az,
        bx,
        bz,
        minX: Math.min(ax, bx) - SPLIT_TOL_M,
        maxX: Math.max(ax, bx) + SPLIT_TOL_M,
        minZ: Math.min(az, bz) - SPLIT_TOL_M,
        maxZ: Math.max(az, bz) + SPLIT_TOL_M,
      });
    }
  }

  const splitsPerWay: SplitPoint[][] = ways.map(() => []);
  const tolSq = SPLIT_TOL_M * SPLIT_TOL_M;
  let splitCount = 0;

  for (let w = 0; w < ways.length; w++) {
    const xz = ways[w].rawXZ;
    const n = xz.length / 2;
    const endpoints = [
      [xz[0], xz[1]],
      [xz[(n - 1) * 2], xz[(n - 1) * 2 + 1]],
    ];
    for (const [px, pz] of endpoints) {
      const cx = Math.floor(px / SEG_INDEX_CELL_M);
      const cz = Math.floor(pz / SEG_INDEX_CELL_M);
      let found = false;
      for (let dz = -1; dz <= 1 && !found; dz++) {
        for (let dx = -1; dx <= 1 && !found; dx++) {
          const bucket = index.get(cellKey(cx + dx, cz + dz));
          if (!bucket) continue;
          for (let k = 0; k < bucket.length; k++) {
            const ref = bucket[k];
            if (ref.wayIdx === w) continue;
            const res = pointToSegment(px, pz, ref.ax, ref.az, ref.bx, ref.bz);
            if (res.distSq > tolSq) continue;
            // Skip near-tip projections: the endpoint already belongs to that segment's tip.
            if (res.t < 0.04 || res.t > 0.96) continue;
            // Locate the original segment index on the target way.
            const targetXZ = ways[ref.wayIdx].rawXZ;
            let segIdx = 0;
            for (let s = 0; s < targetXZ.length / 2 - 1; s++) {
              if (
                targetXZ[s * 2] === ref.ax &&
                targetXZ[s * 2 + 1] === ref.az &&
                targetXZ[(s + 1) * 2] === ref.bx &&
                targetXZ[(s + 1) * 2 + 1] === ref.bz
              ) {
                segIdx = s;
                break;
              }
            }
            const list = splitsPerWay[ref.wayIdx];
            const dup = list.some(
              (sp) => sp.segIdx === segIdx && Math.abs(sp.t - res.t) * 30 < 1.0
            );
            if (!dup) {
              list.push({ segIdx, t: res.t, x: px, z: pz });
              splitCount++;
            }
            found = true;
            break;
          }
        }
      }
    }
  }

  for (let w = 0; w < ways.length; w++) {
    const list = splitsPerWay[w];
    if (list.length === 0) continue;
    list.sort((a, b) => a.segIdx - b.segIdx || a.t - b.t);
    const xz = ways[w].rawXZ;
    const n = xz.length / 2;
    const out: number[] = [xz[0], xz[1]];
    let sp = 0;
    for (let s = 0; s < n - 1; s++) {
      while (sp < list.length && list[sp].segIdx === s) {
        const point = list[sp++];
        if (Math.hypot(point.x - out[out.length - 2], point.z - out[out.length - 1]) > 0.2) {
          out.push(point.x, point.z);
        }
      }
      const bx = xz[(s + 1) * 2];
      const bz = xz[(s + 1) * 2 + 1];
      if (Math.hypot(bx - out[out.length - 2], bz - out[out.length - 1]) > 0.05) {
        out.push(bx, bz);
      }
    }
    ways[w].rawXZ = out;
  }
  return { xz: [], splits: splitCount };
}

function clusterEndpoints(
  polylines: Array<{ xz: Float32Array; count: number } | null>
): { nodes: NetworkNode[]; startNode: Int32Array; endNode: Int32Array } {
  const nodes: NetworkNode[] = [];
  const grid = new Map<string, number[]>();
  const cell = 4;
  const startNode = new Int32Array(polylines.length).fill(-1);
  const endNode = new Int32Array(polylines.length).fill(-1);
  const tolSq = NODE_TOL_M * NODE_TOL_M;

  const getNode = (x: number, z: number): number => {
    const cx = Math.floor(x / cell);
    const cz = Math.floor(z / cell);
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const bucket = grid.get(cellKey(cx + dx, cz + dz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const node = nodes[bucket[i]];
          if ((node.x - x) ** 2 + (node.z - z) ** 2 <= tolSq) return bucket[i];
        }
      }
    }
    const id = nodes.length;
    nodes.push({ id, x, z, y: 0, degree: 0 });
    const key = cellKey(cx, cz);
    let bucket = grid.get(key);
    if (!bucket) {
      bucket = [];
      grid.set(key, bucket);
    }
    bucket.push(id);
    return id;
  };

  for (let i = 0; i < polylines.length; i++) {
    const poly = polylines[i];
    if (!poly) continue;
    const n = poly.count;
    const sx = poly.xz[0];
    const sz = poly.xz[1];
    const ex = poly.xz[(n - 1) * 2];
    const ez = poly.xz[(n - 1) * 2 + 1];
    const sNode = getNode(sx, sz);
    const eNode = getNode(ex, ez);
    startNode[i] = sNode;
    endNode[i] = eNode;
    nodes[sNode].degree++;
    if (eNode !== sNode) nodes[eNode].degree++;
  }

  // Snap endpoints exactly onto their shared node so joints cannot open.
  for (let i = 0; i < polylines.length; i++) {
    const poly = polylines[i];
    if (!poly) continue;
    const n = poly.count;
    const s = nodes[startNode[i]];
    const e = nodes[endNode[i]];
    poly.xz[0] = s.x;
    poly.xz[1] = s.z;
    poly.xz[(n - 1) * 2] = e.x;
    poly.xz[(n - 1) * 2 + 1] = e.z;
  }

  return { nodes, startNode, endNode };
}

function profileHeights(
  xz: Float32Array,
  count: number,
  halfW: number,
  terrain: TerrainSystem,
  spec: { maxGrade: number; step: number; bridge: boolean; tunnel: boolean },
  fromNode: NetworkNode,
  toNode: NetworkNode
): Float32Array {
  const y = new Float32Array(count);
  const sample = (px: number, pz: number): number => Math.max(0.35, terrain.sampleElevation(px, pz));

  if (spec.bridge) {
    // Bridge decks do not follow the river bed or the ravine: span linearly between the
    // two approach anchors, with a small camber so the deck never sags below the banks.
    const span = Math.hypot(toNode.x - fromNode.x, toNode.z - fromNode.z);
    const camber = Math.min(1.4, span * 0.002);
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0;
      y[i] = fromNode.y + (toNode.y - fromNode.y) * t + Math.sin(Math.PI * t) * camber;
    }
    return y;
  }

  void halfW;
  const rawCenter = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    rawCenter[i] = sample(xz[i * 2], xz[i * 2 + 1]);
  }

  const smooth = new Float32Array(count);
  const radius = Math.max(1, Math.round(10 / Math.max(1, spec.step)));
  for (let i = 0; i < count; i++) {
    let sum = 0;
    let wSum = 0;
    for (let k = -radius; k <= radius; k++) {
      const j = Math.max(0, Math.min(count - 1, i + k));
      const w = 1 - Math.abs(k) / (radius + 1);
      sum += rawCenter[j] * w;
      wSum += w;
    }
    smooth[i] = sum / wSum;
  }
  smooth[0] = fromNode.y;
  smooth[count - 1] = toNode.y;

  const gradeLimit = (limitScale: number): void => {
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 1; i < count - 1; i++) {
        const ds = Math.hypot(
          xz[i * 2] - xz[(i - 1) * 2],
          xz[i * 2 + 1] - xz[(i - 1) * 2 + 1]
        );
        const lim = spec.maxGrade * limitScale * ds;
        smooth[i] = Math.max(smooth[i - 1] - lim, Math.min(smooth[i - 1] + lim, smooth[i]));
      }
      for (let i = count - 2; i >= 1; i--) {
        const ds = Math.hypot(
          xz[(i + 1) * 2] - xz[i * 2],
          xz[(i + 1) * 2 + 1] - xz[i * 2 + 1]
        );
        const lim = spec.maxGrade * limitScale * ds;
        smooth[i] = Math.max(smooth[i + 1] - lim, Math.min(smooth[i + 1] + lim, smooth[i]));
      }
      smooth[0] = fromNode.y;
      smooth[count - 1] = toNode.y;
    }
  };

  gradeLimit(1);
  // Keep the centerline just above the sampled terrain so the surface never dips under it.
  // Cross-slope conformance happens per ribbon corner in the mesh builder.
  for (let i = 1; i < count - 1; i++) {
    if (smooth[i] < rawCenter[i] + LAND_CLEARANCE_M) {
      smooth[i] = rawCenter[i] + LAND_CLEARANCE_M;
    }
  }
  smooth[0] = fromNode.y;
  smooth[count - 1] = toNode.y;

  for (let i = 0; i < count; i++) {
    y[i] = smooth[i];
  }
  return y;
}

function buildTrafficBuffer(edges: NetworkEdge[], nodes: NetworkNode[]): TrafficNetworkBuffer {
  const vehicleEdges: NetworkEdge[] = [];
  for (let i = 0; i < edges.length; i++) {
    if (!edges[i].pedestrianOnly) vehicleEdges.push(edges[i]);
  }

  let pathLength = 0;
  for (let i = 0; i < vehicleEdges.length; i++) pathLength += vehicleEdges[i].y.length;

  const edgePaths = new Float32Array(pathLength * 3);
  const edgeOffsets = new Uint32Array(vehicleEdges.length + 1);
  const edgeMeta = new Float32Array(vehicleEdges.length * 7);
  let vCursor = 0;
  let metaCursor = 0;

  const nodeOut: number[][] = nodes.map(() => []);
  for (let i = 0; i < vehicleEdges.length; i++) {
    const e = vehicleEdges[i];
    edgeOffsets[i] = vCursor;
    const n = e.y.length;
    for (let k = 0; k < n; k++) {
      const o = (vCursor + k) * 3;
      edgePaths[o] = e.xz[k * 2];
      edgePaths[o + 1] = e.y[k] + e.lift;
      edgePaths[o + 2] = e.xz[k * 2 + 1];
    }
    vCursor += n;
    const flags = (e.oneway || e.onewayReverse ? 1 : 0) | (e.onewayReverse ? 2 : 0) | (e.kind === 'rail' ? 4 : 0);
    edgeMeta[metaCursor++] = e.classId;
    edgeMeta[metaCursor++] = e.maxspeed;
    edgeMeta[metaCursor++] = e.lanes;
    edgeMeta[metaCursor++] = e.laneWidth;
    edgeMeta[metaCursor++] = flags;
    edgeMeta[metaCursor++] = e.fromNode;
    edgeMeta[metaCursor++] = e.toNode;
    if (!e.pedestrianOnly) {
      nodeOut[e.fromNode].push(i);
      nodeOut[e.toNode].push(i);
    }
  }
  edgeOffsets[vehicleEdges.length] = vCursor;

  const nodePositions = new Float32Array(nodes.length * 3);
  for (let i = 0; i < nodes.length; i++) {
    nodePositions[i * 3] = nodes[i].x;
    nodePositions[i * 3 + 1] = nodes[i].y;
    nodePositions[i * 3 + 2] = nodes[i].z;
  }

  const nodeOutgoingOffsets = new Uint32Array(nodes.length + 1);
  let outCount = 0;
  for (let i = 0; i < nodes.length; i++) {
    nodeOutgoingOffsets[i] = outCount;
    outCount += nodeOut[i].length;
  }
  nodeOutgoingOffsets[nodes.length] = outCount;
  const nodeOutgoingEdges = new Uint32Array(outCount);
  for (let i = 0; i < nodes.length; i++) {
    let cur = nodeOutgoingOffsets[i];
    for (let k = 0; k < nodeOut[i].length; k++) nodeOutgoingEdges[cur++] = nodeOut[i][k];
  }

  return {
    edgePaths,
    edgeOffsets,
    edgeMeta,
    nodes: nodePositions,
    nodeOutgoingOffsets,
    nodeOutgoingEdges,
    edgeCount: vehicleEdges.length,
  };
}

// ---------- PUBLIC API / EXPORTS

export function buildRoadNetwork(
  roads: OsmRoad[],
  railways: OsmRailway[],
  terrain: TerrainSystem,
  seenIds: Set<string>,
  options: { lite?: boolean } = {}
): RoadNetwork {
  const lite = options.lite === true;
  const { ways, skipped } = buildWayInputs(roads, railways, seenIds);
  splitAtJunctions(ways);

  const specs: Array<RoadSpec | null> = ways.map((w) =>
    w.kind === 'road' ? getRoadSpec(w.cls) : null
  );

  const polylines: Array<{ xz: Float32Array; count: number } | null> = ways.map((w, i) => {
    if (w.kind === 'road') {
      const spec = specs[i] as RoadSpec;
      return resamplePolyline(w.rawXZ, lite ? Math.max(spec.step, 6) : spec.step, false);
    }
    const railSpec = getRailSpec(w.cls);
    return resamplePolyline(w.rawXZ, lite ? Math.max(railSpec.step, 6) : railSpec.step, false);
  });

  const { nodes, startNode, endNode } = clusterEndpoints(polylines);

  // Shared node elevation: raw terrain at the node, unless a node only touches a bridge,
  // in which case it still uses the bank terrain (bridge approaches always touch land).
  for (let i = 0; i < nodes.length; i++) {
    nodes[i].y = Math.max(0.35, terrain.sampleElevation(nodes[i].x, nodes[i].z));
  }

  const edges: NetworkEdge[] = [];
  let bridges = 0;
  let tunnels = 0;
  let junctions = 0;

  for (let i = 0; i < ways.length; i++) {
    const poly = polylines[i];
    if (!poly) continue;
    const w = ways[i];
    const count = poly.count;
    let spec: RoadSpec;
    let classId: number;
    let maxGrade: number;
    let step: number;
    let material: RoadMaterial;
    let color: string;
    let lift: number;
    let sidewalk = 0;
    let median = 0;
    let markings: 'dashed' | 'none' = 'none';
    let bridgeThickness = 0.8;
    let pedestrianOnly = false;
    let lanes = 1;
    let laneWidth = 3;
    let width = 3;
    let speedKmh = 30;

    if (w.kind === 'road') {
      const s = specs[i] as RoadSpec;
      spec = s;
      classId = ROAD_CLASS_IDS[w.cls] ?? ROAD_CLASS_IDS.residential;
      maxGrade = s.maxGrade;
      step = s.step;
      material = s.material;
      color = s.color;
      lift = s.lift;
      sidewalk = s.sidewalk;
      median = s.median;
      markings = s.markings;
      bridgeThickness = s.bridgeThickness;
      pedestrianOnly = s.pedestrianOnly;
      lanes = parseLaneCount(w.lanes !== null ? String(w.lanes) : undefined, s.lanes, s.width);
      laneWidth = s.laneWidth;
      width = Math.max(s.width, lanes * laneWidth);
      speedKmh = w.maxspeed ?? s.speedKmh;
      // OSM width and sidewalk tags override the class guess when they exist.
      if (w.widthM !== null) {
        width = Math.max(s.pedestrianOnly ? 1.2 : 2.2, w.widthM);
        laneWidth = width / Math.max(1, lanes);
      }
      const swTag = (w.sidewalkTag ?? '').trim().toLowerCase();
      if (swTag === 'no' || swTag === 'none') {
        sidewalk = 0;
      } else if (
        (swTag === 'both' || swTag === 'left' || swTag === 'right' || swTag === 'yes') &&
        s.material === 'asphalt' &&
        !s.pedestrianOnly
      ) {
        sidewalk = Math.max(sidewalk, 1.3);
      }
    } else {
      const rs = getRailSpec(w.cls);
      classId = RAIL_CLASS_IDS[w.cls] ?? 41;
      maxGrade = rs.maxGrade;
      step = rs.step;
      material = rs.isTram ? 'asphalt' : 'asphalt';
      color = rs.color;
      lift = rs.lift;
      bridgeThickness = rs.bridgeThickness;
      speedKmh = rs.speedKmh;
      lanes = 1;
      laneWidth = rs.width;
      width = rs.width;
      spec = DEFAULT_ROAD_SPEC;
    }

    const halfW = w.kind === 'road' ? width * 0.5 : width * 0.5;
    const from = nodes[startNode[i]];
    const to = nodes[endNode[i]];
    const y = profileHeights(
      poly.xz,
      count,
      halfW,
      terrain,
      { maxGrade, step, bridge: w.bridge, tunnel: w.tunnel },
      from,
      to
    );

    // Normalize the edge XZ to a fresh Float32Array (resampling already produced one).
    const edge: NetworkEdge = {
      id: w.id,
      kind: w.kind,
      cls: w.cls,
      classId,
      material,
      color,
      oneway: w.oneway,
      onewayReverse: w.onewayReverse,
      layer: w.layer,
      bridge: w.bridge,
      tunnel: w.tunnel,
      pedestrianOnly,
      name: w.name,
      maxspeed: speedKmh,
      lanes,
      laneWidth: w.kind === 'road' ? Math.max(laneWidth, lanes > 1 ? width / lanes : width) : 1,
      width,
      halfW,
      sidewalk,
      median,
      lift,
      markings,
      bridgeThickness,
      fromNode: from.id,
      toNode: to.id,
      xz: poly.xz,
      y,
      fromRoad: nodes[startNode[i]] !== undefined,
      toRoad: nodes[endNode[i]] !== undefined,
    };
    if (w.bridge) bridges++;
    if (w.tunnel) tunnels++;
    edges.push(edge);
  }

  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].degree >= 3) junctions++;
  }

  const traffic = buildTrafficBuffer(edges, nodes);

  return {
    edges,
    nodes,
    traffic,
    stats: {
      ways: ways.length,
      edges: edges.length,
      nodes: nodes.length,
      bridges,
      tunnels,
      junctions,
      skippedWays: skipped,
    },
  };
}
