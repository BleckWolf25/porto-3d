/**
 * @file waterStitcher.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Global cross-chunk OSM water multipolygon stitcher, validator, and containment grid.
 *
 * @description
 * Merges member ways across all 24 spatial tiles by canonical OSM relation/way ID, closes
 * open riverbank/multipolygon segments across chunk edges with consistent winding order (CCW
 * outer rings, CW inner island holes), filters degenerate or self-crossing holes prior to
 * Three.js earcut triangulation to eliminate river spikes, and exposes a spatial-grid point-in-
 * water tester for terrain vertex clamping.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import {
  computeBBox2D,
  dedupeAdjacentVertices2D,
  pointInPoly2D,
  pointInPolygonWithHoles,
  sanitizePolygonRingForEarcut,
  segmentsIntersect2D,
  type BBox2D,
} from '../../geo/polygon2d.ts';
import {
  METERS_PER_DEG_LAT,
  METERS_PER_DEG_LON,
  PORTO_BOUNDS,
  ensureCCW2D,
  ensureCW2D,
  polygonCentroid2D,
  polygonSignedArea2D,
  lonLatToXZ,
  type Point2D,
} from '../../geo/projection.ts';
import { WATER_UV_METERS } from '../douroChannel.ts';
import { stitchCoordSegments } from './normalize.ts';
import type { NormalizedOsmChunk, OsmWater } from './types.ts';

// ---------- CONSTANTS

const WATER_GRID_CELL_M = 48;
const MIN_WATER_AREA_M2 = 10;

// ---------- TYPES

export interface StitchedWaterPolygon {
  id: string;
  outer: Point2D[];
  holes: Point2D[][];
  bbox: BBox2D;
}

export interface StitchedWaterResult {
  polygons: StitchedWaterPolygon[];
  polygonCount: number;
  trianglesCount: number;
  skippedDegenerate: number;
  geometry: THREE.BufferGeometry | null;
  isPointInWaterXZ: (x: number, z: number) => boolean;
}

interface RelationAccumulator {
  id: string;
  outerWays: Map<number, Array<[number, number]>>;
  innerWays: Map<number, Array<[number, number]>>;
  fallbackOuters: Array<Array<[number, number]>>;
  fallbackHoles: Array<Array<[number, number]>>;
}

// ---------- HELPER FUNCTIONS

function ringLonLatToXZ2D(ring: Array<[number, number]>): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i < ring.length; i++) {
    const [lon, lat] = ring[i];
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    const xz = lonLatToXZ(lon, lat);
    pts.push([xz.x, -xz.z]);
  }
  return sanitizePolygonRingForEarcut(dedupeAdjacentVertices2D(pts, 0.08), 0.12);
}

function ringsCrossOrOverlap(hole: Point2D[], outer: Point2D[]): boolean {
  for (let i = 0; i < hole.length; i++) {
    const a = hole[i];
    const b = hole[(i + 1) % hole.length];
    if (!pointInPoly2D(a[0], a[1], outer)) return true;
    for (let j = 0; j < outer.length; j++) {
      const c = outer[j];
      const d = outer[(j + 1) % outer.length];
      if (segmentsIntersect2D(a, b, c, d)) return true;
    }
  }
  return false;
}

const BOUNDARY_MARGIN_DEG = 0.008;
const MAX_WATER_BRIDGE_M = 3000;

function isBoundaryOrMouthPoint(lon: number, lat: number): boolean {
  const nearPortoEdge =
    lon <= PORTO_BOUNDS.minLon + BOUNDARY_MARGIN_DEG ||
    lon >= PORTO_BOUNDS.maxLon - BOUNDARY_MARGIN_DEG ||
    lat <= PORTO_BOUNDS.minLat + BOUNDARY_MARGIN_DEG ||
    lat >= PORTO_BOUNDS.maxLat - BOUNDARY_MARGIN_DEG;
  const nearFozMouth = lon <= -8.665 && lat >= 41.138 && lat <= 41.152;
  return nearPortoEdge || nearFozMouth;
}

function approxLonLatDistM(a: [number, number], b: [number, number]): number {
  return Math.hypot((a[0] - b[0]) * METERS_PER_DEG_LON, (a[1] - b[1]) * METERS_PER_DEG_LAT);
}

function closeBoundaryOpenSegments(
  openSegments: Array<Array<[number, number]>>
): Array<Array<[number, number]>> {
  const eligible = openSegments
    .filter(
      (s) =>
        s.length >= 2 &&
        isBoundaryOrMouthPoint(s[0][0], s[0][1]) &&
        isBoundaryOrMouthPoint(s[s.length - 1][0], s[s.length - 1][1])
    )
    .map((s) => s.slice());

  const closed: Array<Array<[number, number]>> = [];
  while (eligible.length > 0) {
    const cur = eligible.shift()!;
    while (true) {
      const endPt = cur[cur.length - 1];
      const selfCloseDist = approxLonLatDistM(endPt, cur[0]);
      let bestIdx = -1;
      let bestRev = false;
      let bestDist = Infinity;

      for (let i = 0; i < eligible.length; i++) {
        const other = eligible[i];
        const d0 = approxLonLatDistM(endPt, other[0]);
        if (d0 < bestDist) {
          bestDist = d0;
          bestIdx = i;
          bestRev = false;
        }
        const d1 = approxLonLatDistM(endPt, other[other.length - 1]);
        if (d1 < bestDist) {
          bestDist = d1;
          bestIdx = i;
          bestRev = true;
        }
      }

      if (bestIdx >= 0 && bestDist < selfCloseDist && bestDist < MAX_WATER_BRIDGE_M) {
        const nextSeg = eligible.splice(bestIdx, 1)[0];
        if (bestRev) nextSeg.reverse();
        cur.push(...nextSeg);
      } else {
        if (cur.length >= 3 && selfCloseDist < MAX_WATER_BRIDGE_M) {
          closed.push(cur);
        }
        break;
      }
    }
  }
  return closed;
}

// ---------- PUBLIC API / EXPORTS

export interface StitchedWaterGeometryResult {
  geometry: THREE.BufferGeometry | null;
  trianglesCount: number;
  skippedDegenerate: number;
}

/**
 * Triangulates stitched water polygons into one mesh. Each polygon gets its own water level,
 * so inland ponds stay on their hillside instead of being flattened to sea level.
 */
export function buildStitchedWaterGeometry(
  polygons: StitchedWaterPolygon[],
  levelFor: (poly: StitchedWaterPolygon, index: number) => number
): StitchedWaterGeometryResult {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const uvScale = 1 / WATER_UV_METERS;
  let trianglesCount = 0;
  let skippedDegenerate = 0;

  for (let p = 0; p < polygons.length; p++) {
    const poly = polygons[p];
    const level = levelFor(poly, p);
    const contour = poly.outer.map(([x, y]) => new THREE.Vector2(x, y));
    const holeVecs = poly.holes.map((h) => h.map(([x, y]) => new THREE.Vector2(x, y)));
    const flatVerts = [poly.outer, ...poly.holes].flat();

    let tris: number[][];
    try {
      tris = THREE.ShapeUtils.triangulateShape(contour, holeVecs);
    } catch {
      skippedDegenerate++;
      continue;
    }

    for (let t = 0; t < tris.length; t++) {
      const [i0, i1, i2] = tris[t];
      const v0 = flatVerts[i0];
      const v1 = flatVerts[i1];
      const v2 = flatVerts[i2];
      if (!v0 || !v1 || !v2) {
        skippedDegenerate++;
        continue;
      }
      const cross2d = (v1[0] - v0[0]) * (v2[1] - v0[1]) - (v1[1] - v0[1]) * (v2[0] - v0[0]);
      if (Math.abs(cross2d) < 1e-4) {
        skippedDegenerate++;
        continue;
      }

      // Convert 2D CCW (x, y = -z) into 3D counter-clockwise upward-facing (x, level, -y)
      const a = v0;
      const b = cross2d > 0 ? v1 : v2;
      const c = cross2d > 0 ? v2 : v1;

      positions.push(a[0], level, -a[1], b[0], level, -b[1], c[0], level, -c[1]);
      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      uvs.push(a[0] * uvScale, -a[1] * uvScale, b[0] * uvScale, -b[1] * uvScale, c[0] * uvScale, -c[1] * uvScale);
      trianglesCount++;
    }
  }

  let geometry: THREE.BufferGeometry | null = null;
  if (positions.length > 0) {
    geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.computeBoundingSphere();
  }

  return { geometry, trianglesCount, skippedDegenerate };
}

export class WaterStitcher {
  private relations = new Map<string, RelationAccumulator>();
  private standaloneWays = new Map<number, OsmWater>();

  public ingestChunk(chunk: NormalizedOsmChunk): void {
    const waters = chunk.waters ?? [];
    for (let i = 0; i < waters.length; i++) {
      const w = waters[i];
      if (w.osmType === 'relation' || (w.segments && w.segments.length > 0)) {
        const key = `${w.osmType}_${w.osmId}`;
        let acc = this.relations.get(key);
        if (!acc) {
          acc = {
            id: w.id,
            outerWays: new Map(),
            innerWays: new Map(),
            fallbackOuters: [],
            fallbackHoles: [],
          };
          this.relations.set(key, acc);
        }
        if (w.segments && w.segments.length > 0) {
          for (const seg of w.segments) {
            if (seg.role === 'inner') {
              if (!acc.innerWays.has(seg.wayId)) {
                acc.innerWays.set(seg.wayId, seg.coords);
              }
            } else if (!acc.outerWays.has(seg.wayId)) {
              acc.outerWays.set(seg.wayId, seg.coords);
            }
          }
        } else {
          if (w.outer.length >= 3) acc.fallbackOuters.push(w.outer);
          for (const h of w.holes) {
            if (h.length >= 3) acc.fallbackHoles.push(h);
          }
        }
      } else if (w.outer.length >= 3) {
        if (!this.standaloneWays.has(w.osmId)) {
          this.standaloneWays.set(w.osmId, w);
        }
      }
    }
  }

  public finalize(): StitchedWaterResult {
    const polygons: StitchedWaterPolygon[] = [];

    for (const rel of this.relations.values()) {
      const outerSegs = Array.from(rel.outerWays.values());
      const innerSegs = Array.from(rel.innerWays.values());

      const outerStitched = outerSegs.length > 0 ? stitchCoordSegments(outerSegs) : null;
      const stitchedOuters = outerStitched
        ? [...outerStitched.closedRings, ...closeBoundaryOpenSegments(outerStitched.openSegments)]
        : rel.fallbackOuters;
      const stitchedInners = innerSegs.length > 0
        ? stitchCoordSegments(innerSegs).closedRings
        : rel.fallbackHoles;

      const outers2D: Array<{ ring: Point2D[]; area: number; bbox: BBox2D }> = [];
      for (const rawOuter of stitchedOuters) {
        const cleaned = ringLonLatToXZ2D(rawOuter);
        if (cleaned.length < 3) continue;
        const ccw = ensureCCW2D(cleaned);
        const area = Math.abs(polygonSignedArea2D(ccw));
        if (area < MIN_WATER_AREA_M2) continue;
        outers2D.push({ ring: ccw, area, bbox: computeBBox2D(ccw) });
      }

      const holesByOuter: Point2D[][][] = outers2D.map(() => []);
      for (const rawInner of stitchedInners) {
        const cleaned = ringLonLatToXZ2D(rawInner);
        if (cleaned.length < 3) continue;
        const cw = ensureCW2D(cleaned);
        const holeArea = Math.abs(polygonSignedArea2D(cw));
        if (holeArea < 4) continue;
        const cen = polygonCentroid2D(cw);

        let bestIdx = -1;
        let bestArea = Infinity;
        for (let oi = 0; oi < outers2D.length; oi++) {
          const ob = outers2D[oi];
          if (cen[0] < ob.bbox.minX || cen[0] > ob.bbox.maxX || cen[1] < ob.bbox.minY || cen[1] > ob.bbox.maxY) {
            continue;
          }
          if (
            ob.area > holeArea &&
            ob.area < bestArea &&
            pointInPoly2D(cen[0], cen[1], ob.ring) &&
            !ringsCrossOrOverlap(cw, ob.ring)
          ) {
            bestArea = ob.area;
            bestIdx = oi;
          }
        }
        if (bestIdx >= 0) {
          holesByOuter[bestIdx].push(cw);
        }
      }

      for (let i = 0; i < outers2D.length; i++) {
        polygons.push({
          id: `${rel.id}_${i}`,
          outer: outers2D[i].ring,
          holes: holesByOuter[i],
          bbox: outers2D[i].bbox,
        });
      }
    }

    for (const way of this.standaloneWays.values()) {
      const cleaned = ringLonLatToXZ2D(way.outer);
      if (cleaned.length < 3) continue;
      const ccw = ensureCCW2D(cleaned);
      if (Math.abs(polygonSignedArea2D(ccw)) < MIN_WATER_AREA_M2) continue;
      polygons.push({
        id: way.id,
        outer: ccw,
        holes: [],
        bbox: computeBBox2D(ccw),
      });
    }

    const geo = buildStitchedWaterGeometry(polygons, () => 0);
    const geometry = geo.geometry;
    const trianglesCount = geo.trianglesCount;
    const skippedDegenerate = geo.skippedDegenerate;

    const grid = new Map<string, StitchedWaterPolygon[]>();
    for (let i = 0; i < polygons.length; i++) {
      const poly = polygons[i];
      const cx0 = Math.floor(poly.bbox.minX / WATER_GRID_CELL_M);
      const cx1 = Math.floor(poly.bbox.maxX / WATER_GRID_CELL_M);
      const cy0 = Math.floor(poly.bbox.minY / WATER_GRID_CELL_M);
      const cy1 = Math.floor(poly.bbox.maxY / WATER_GRID_CELL_M);
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          const key = `${cx}_${cy}`;
          let bucket = grid.get(key);
          if (!bucket) {
            bucket = [];
            grid.set(key, bucket);
          }
          bucket.push(poly);
        }
      }
    }

    const isPointInWaterXZ = (x: number, z: number): boolean => {
      const y2 = -z;
      const kx = Math.floor(x / WATER_GRID_CELL_M);
      const ky = Math.floor(y2 / WATER_GRID_CELL_M);
      const bucket = grid.get(`${kx}_${ky}`);
      if (!bucket) return false;
      for (let i = 0; i < bucket.length; i++) {
        const p = bucket[i];
        if (x < p.bbox.minX || x > p.bbox.maxX || y2 < p.bbox.minY || y2 > p.bbox.maxY) continue;
        if (pointInPolygonWithHoles(x, y2, p.outer, p.holes)) return true;
      }
      return false;
    };

    return {
      polygons,
      polygonCount: polygons.length,
      trianglesCount,
      skippedDegenerate,
      geometry,
      isPointInWaterXZ,
    };
  }
}
