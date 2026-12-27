/**
 * @file terrain.ts
 *
 * @version 1.3.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Unified 8 m elevation system combining LiDAR/DEM terrain, water clamping, pads, and sampling.
 *
 * @description
 * Orchestrates Terrarium DEM ingestion, ground-control-point residual blending, Douro channel and
 * stitched OSM water polygon clamping, spatially indexed landmark pads, adaptive footprint
 * sampling, worker surface hydration, and live mesh geometry refresh.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { pointInPoly2D, pointInPolygonWithHoles } from '../geo/polygon2d.ts';
import { getWorldBoundsXZ, lonLatToXZ, type Point2D, type WorldBoundsXZ } from '../geo/projection.ts';
import { sampleDouroChannel } from './douroChannel.ts';
import {
  GROUND_CONTROL_POINTS,
  fetchLiveTerrariumDem,
  sampleAnalyticalDem as sampleAnalyticalDemImpl,
  sampleRawDemGrid,
  tryLoadPrebakedDem,
  type GroundControlPoint,
} from './terrain/demLoader.ts';
import {
  applyLandmarkPads,
  applyLandmarkPadsIndexed,
  buildLandmarkPads,
  createPadSpatialIndex,
  type LandmarkPad,
  type PadSpatialIndex,
} from './terrain/pads.ts';
import {
  OUTER_STEP,
  SURFACE_CELL,
  buildTerrainInnerGeometry,
  createTerrainMeshGroup,
  getOuterStripRanges,
  refreshTerrainMeshGeometry,
  type TerrainSurfaceView,
} from './terrain/terrainMesh.ts';
import type { StitchedWaterPolygon } from './osm/waterStitcher.ts';

// ---------- CONSTANTS

const WATER_CLAMP_DEPTH_M = -2.6;
const OPEN_WATER_DEPTH_M = 2.6;
const INLAND_WATER_DEPTH_M = 0.8;
const WATER_INDEX_CELL_M = 256;
const LAND_MIN_HEIGHT_M = 0.25;

// ---------- TYPES

export { GROUND_CONTROL_POINTS };
export type { GroundControlPoint };

export interface FootprintStats {
  min: number;
  max: number;
  mean: number;
  samples: number;
  waterFraction: number;
}

interface WaterEntry {
  poly: StitchedWaterPolygon;
  level: number;
  depth: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface HydrateSurfacePayload {
  gridCols: number;
  gridRows: number;
  demGrid: Float32Array | null;
  sourceLabel: string;
  surfaceCols: number;
  surfaceRows: number;
  surface: Float32Array;
}

// ---------- PUBLIC API / EXPORTS

export class TerrainSystem {
  public readonly bounds: WorldBoundsXZ;
  public gridCols = 0;
  public gridRows = 0;
  public demGrid: Float32Array | null = null;
  public sourceLabel = 'Analytical fallback DEM';

  public surfaceCols = 0;
  public surfaceRows = 0;
  public surface: Float32Array | null = null;
  private surfaceX0 = 0;
  private surfaceZ0 = 0;

  private pads: LandmarkPad[] = [];
  private padIndex: PadSpatialIndex | null = null;
  private gcpResiduals: number[] = [];
  private gcpXZ: Array<{ x: number; z: number }> = GROUND_CONTROL_POINTS.map((g) => lonLatToXZ(g.lon, g.lat));
  private waterPolygonTester: ((x: number, z: number) => boolean) | null = null;
  private waterEntries: WaterEntry[] = [];
  private waterGrid = new Map<string, WaterEntry[]>();

  constructor() {
    this.bounds = getWorldBoundsXZ();
    this.surfaceX0 = this.bounds.minX;
    this.surfaceZ0 = this.bounds.minZ;
  }

  public async init(onStatus?: (label: string) => void, baseUrl = ''): Promise<void> {
    await this.loadDem(onStatus, baseUrl);
    await this.buildSurface();
    onStatus?.(`${this.sourceLabel}, ${SURFACE_CELL} m unified surface`);
  }

  public hydrateSurface(payload: HydrateSurfacePayload): void {
    this.gridCols = payload.gridCols;
    this.gridRows = payload.gridRows;
    this.demGrid = payload.demGrid;
    this.sourceLabel = payload.sourceLabel;
    this.surfaceCols = payload.surfaceCols;
    this.surfaceRows = payload.surfaceRows;
    this.surface = payload.surface;
    this.gcpResiduals = GROUND_CONTROL_POINTS.map(
      (g, i) => g.elevation - this.sampleRawDem(this.gcpXZ[i].x, this.gcpXZ[i].z)
    );
    this.pads = buildLandmarkPads((x, z) => this.naturalHeight(x, z));
    this.padIndex = createPadSpatialIndex(this.pads);
  }

  public updateSurfaceArray(
    surface: Float32Array,
    terrainMesh: THREE.Group | null = null,
    stripHeights?: Float32Array[]
  ): void {
    this.surface = surface;
    if (terrainMesh) {
      refreshTerrainMeshGeometry(terrainMesh, this.createSurfaceView(), stripHeights);
    }
  }

  public computeOuterStripHeights(): Float32Array[] {
    const ranges = getOuterStripRanges(this.surfaceCols, this.surfaceRows);
    return ranges.map(([ixA, ixB, izA, izB]) => {
      const nx = ixB - ixA + 1;
      const nz = izB - izA + 1;
      const heights = new Float32Array(nx * nz);
      for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
          const x = this.surfaceX0 + (ixA + i) * OUTER_STEP;
          const z = this.surfaceZ0 + (izA + j) * OUTER_STEP;
          heights[j * nx + i] = this.computeHeight(x, z);
        }
      }
      return heights;
    });
  }

  private async loadDem(onStatus?: (label: string) => void, baseUrl = ''): Promise<void> {
    const lidar = await tryLoadPrebakedDem(
      `${baseUrl}/data/dem-lidar.json`,
      'DGT LiDAR MDT 10 m (CC BY 4.0)'
    );
    if (lidar) {
      this.gridCols = lidar.cols;
      this.gridRows = lidar.rows;
      this.demGrid = lidar.heights;
      this.sourceLabel = lidar.sourceLabel;
      onStatus?.(this.sourceLabel);
      return;
    }

    const z14 = await tryLoadPrebakedDem(`${baseUrl}/data/dem-z14.json`, 'Terrarium DEM (pre-baked z14)');
    if (z14) {
      this.gridCols = z14.cols;
      this.gridRows = z14.rows;
      this.demGrid = z14.heights;
      this.sourceLabel = z14.sourceLabel;
      onStatus?.(this.sourceLabel);
      return;
    }

    const z13 = await tryLoadPrebakedDem(`${baseUrl}/data/dem-z13.json`, 'Terrarium DEM (pre-baked z13)');
    if (z13) {
      this.gridCols = z13.cols;
      this.gridRows = z13.rows;
      this.demGrid = z13.heights;
      this.sourceLabel = z13.sourceLabel;
      onStatus?.(this.sourceLabel);
      return;
    }

    try {
      const live = await fetchLiveTerrariumDem();
      this.gridCols = live.cols;
      this.gridRows = live.rows;
      this.demGrid = live.heights;
      this.sourceLabel = live.sourceLabel;
      onStatus?.(this.sourceLabel);
    } catch {
      this.sourceLabel = 'Analytical fallback DEM (offline)';
      onStatus?.(this.sourceLabel);
    }
  }

  public sampleRawDem(x: number, z: number): number {
    if (!this.demGrid) return this.sampleAnalyticalDem(x, z);
    return sampleRawDemGrid(this.demGrid, this.gridCols, this.gridRows, this.bounds, x, z);
  }

  public sampleAnalyticalDem(x: number, z: number): number {
    return sampleAnalyticalDemImpl(x, z);
  }

  private correctedDem(x: number, z: number): number {
    let h = this.sampleRawDem(x, z);
    for (let i = 0; i < GROUND_CONTROL_POINTS.length; i++) {
      const g = this.gcpXZ[i];
      const d = Math.hypot(x - g.x, z - g.z);
      const R = GROUND_CONTROL_POINTS[i].radius;
      if (d >= R) continue;
      const k = 1 - d / R;
      h += this.gcpResiduals[i] * k * k * (3 - 2 * k);
    }
    return h;
  }

  /**
   * Natural ground before landmark earthworks. Land comes straight from the DEM: earlier
   * versions carved a 48 m bank ramp and synthetic hills into the city, which read as
   * craters and ridges that do not exist in Porto.
   */
  private naturalHeight(x: number, z: number): number {
    const channel = sampleDouroChannel(x, z);

    if (channel.isWater) {
      if (channel.isOcean) {
        const depth = Math.min(14, 1.5 + Math.abs(channel.signedDist) * 0.018);
        return -depth;
      }
      const t = Math.min(1, Math.abs(channel.signedDist) / 28);
      return -(1.4 + t * 5.2);
    }

    const rawH = this.correctedDem(x, z);
    return Math.max(LAND_MIN_HEIGHT_M, rawH);
  }

  public computeHeight(x: number, z: number): number {
    const waterH = this.sampleWaterAt(x, z);
    if (waterH !== null) {
      const clamped = this.padIndex
        ? applyLandmarkPadsIndexed(this.padIndex, x, z, waterH)
        : applyLandmarkPads(this.pads, x, z, waterH);
      return Math.min(waterH, clamped);
    }
    const nat = this.naturalHeight(x, z);
    return this.padIndex
      ? applyLandmarkPadsIndexed(this.padIndex, x, z, nat)
      : applyLandmarkPads(this.pads, x, z, nat);
  }

  private sampleWaterAt(x: number, z: number): number | null {
    if (this.waterEntries.length > 0) {
      const bucket = this.waterGrid.get(
        `${Math.floor(x / WATER_INDEX_CELL_M)}_${Math.floor(z / WATER_INDEX_CELL_M)}`
      );
      if (bucket) {
        const y2 = -z;
        for (let i = 0; i < bucket.length; i++) {
          const e = bucket[i];
          if (x < e.minX || x > e.maxX || y2 < e.minY || y2 > e.maxY) continue;
          if (pointInPolygonWithHoles(x, y2, e.poly.outer, e.poly.holes)) {
            return e.level - e.depth;
          }
        }
      }
      return null;
    }
    if (this.waterPolygonTester?.(x, z)) return WATER_CLAMP_DEPTH_M;
    return null;
  }

  private buildWaterGrid(entries: WaterEntry[]): void {
    this.waterEntries = entries;
    this.waterGrid = new Map();
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const cx0 = Math.floor(e.poly.bbox.minX / WATER_INDEX_CELL_M);
      const cx1 = Math.floor(e.poly.bbox.maxX / WATER_INDEX_CELL_M);
      const cy0 = Math.floor(-e.poly.bbox.maxY / WATER_INDEX_CELL_M);
      const cy1 = Math.floor(-e.poly.bbox.minY / WATER_INDEX_CELL_M);
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          const key = `${cx}_${cy}`;
          let bucket = this.waterGrid.get(key);
          if (!bucket) {
            bucket = [];
            this.waterGrid.set(key, bucket);
          }
          bucket.push(e);
        }
      }
    }
  }

  /**
   * Water surface height per stitched OSM polygon. The Douro and sea sit at 0 m. Inland
   * ponds, reservoirs and fountains take the median height of the land around them, so
   * they become local basins instead of holes cut down to sea level.
   */
  public computeWaterPolygonLevels(polygons: StitchedWaterPolygon[]): Float32Array {
    const levels = new Float32Array(polygons.length);
    for (let i = 0; i < polygons.length; i++) {
      const poly = polygons[i];
      const cx = (poly.bbox.minX + poly.bbox.maxX) * 0.5;
      const cz = -(poly.bbox.minY + poly.bbox.maxY) * 0.5;
      let open = sampleDouroChannel(cx, cz).isWater;
      if (!open) {
        for (let k = 0; k < poly.outer.length && !open; k += Math.max(1, Math.floor(poly.outer.length / 12))) {
          const p = poly.outer[k];
          if (sampleDouroChannel(p[0], -p[1]).isWater) open = true;
        }
      }
      if (open) {
        levels[i] = 0;
        continue;
      }
      const samples: number[] = [];
      const step = Math.max(1, Math.floor(poly.outer.length / 24));
      for (let k = 0; k < poly.outer.length; k += step) {
        const p = poly.outer[k];
        const h = this.naturalHeight(p[0], -p[1]);
        if (h > LAND_MIN_HEIGHT_M) samples.push(h);
      }
      if (samples.length === 0) {
        levels[i] = 0;
        continue;
      }
      samples.sort((a, b) => a - b);
      levels[i] = Math.max(LAND_MIN_HEIGHT_M + 0.25, samples[Math.floor(samples.length / 2)]);
    }
    return levels;
  }

  public async buildSurface(): Promise<void> {
    this.gcpResiduals = GROUND_CONTROL_POINTS.map(
      (g, i) => g.elevation - this.sampleRawDem(this.gcpXZ[i].x, this.gcpXZ[i].z)
    );
    this.pads = buildLandmarkPads((x, z) => this.naturalHeight(x, z));
    this.padIndex = createPadSpatialIndex(this.pads);

    const cols = Math.ceil(this.bounds.width / SURFACE_CELL / 4) * 4 + 1;
    const rows = Math.ceil(this.bounds.depth / SURFACE_CELL / 4) * 4 + 1;
    const grid = new Float32Array(cols * rows);
    const x0 = this.surfaceX0;
    const z0 = this.surfaceZ0;

    let t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    for (let r = 0; r < rows; r++) {
      const z = z0 + r * SURFACE_CELL;
      for (let c = 0; c < cols; c++) {
        grid[r * cols + c] = this.computeHeight(x0 + c * SURFACE_CELL, z);
      }
      if (typeof performance !== 'undefined' && performance.now() - t0 > 24) {
        await new Promise<void>((res) => setTimeout(res, 0));
        t0 = performance.now();
      }
    }
    this.surfaceCols = cols;
    this.surfaceRows = rows;
    this.surface = grid;
  }

  public applyWaterPolygons(
    isPointInWaterXZ: (x: number, z: number) => boolean,
    terrainMesh: THREE.Group | null = null,
    polygons?: StitchedWaterPolygon[],
    levels?: Float32Array
  ): number {
    this.waterPolygonTester = isPointInWaterXZ;
    if (!this.surface) return 0;

    const cols = this.surfaceCols;
    const rows = this.surfaceRows;
    const grid = this.surface;
    let clampedCount = 0;

    if (polygons && levels && polygons.length === levels.length) {
      const entries: WaterEntry[] = [];
      for (let i = 0; i < polygons.length; i++) {
        const poly = polygons[i];
        const level = levels[i];
        entries.push({
          poly,
          level,
          depth: level <= 0.01 ? OPEN_WATER_DEPTH_M : INLAND_WATER_DEPTH_M,
          minX: poly.bbox.minX,
          maxX: poly.bbox.maxX,
          minY: poly.bbox.minY,
          maxY: poly.bbox.maxY,
        });
      }
      this.buildWaterGrid(entries);

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const target = e.level - e.depth;
        const cMin = Math.max(0, Math.floor((e.minX - this.surfaceX0) / SURFACE_CELL));
        const cMax = Math.min(cols - 1, Math.ceil((e.maxX - this.surfaceX0) / SURFACE_CELL));
        const rMin = Math.max(0, Math.floor((-e.maxY - this.surfaceZ0) / SURFACE_CELL));
        const rMax = Math.min(rows - 1, Math.ceil((-e.minY - this.surfaceZ0) / SURFACE_CELL));
        for (let r = rMin; r <= rMax; r++) {
          const z = this.surfaceZ0 + r * SURFACE_CELL;
          const y2 = -z;
          for (let c = cMin; c <= cMax; c++) {
            const x = this.surfaceX0 + c * SURFACE_CELL;
            if (!pointInPolygonWithHoles(x, y2, e.poly.outer, e.poly.holes)) continue;
            const idx = r * cols + c;
            if (grid[idx] > target) {
              grid[idx] = target;
              clampedCount++;
            }
          }
        }
      }
    } else {
      // Legacy path without polygon metadata: clamp to the sea-level river bed.
      for (let r = 0; r < rows; r++) {
        const z = this.surfaceZ0 + r * SURFACE_CELL;
        for (let c = 0; c < cols; c++) {
          const x = this.surfaceX0 + c * SURFACE_CELL;
          if (isPointInWaterXZ(x, z)) {
            const idx = r * cols + c;
            if (grid[idx] > WATER_CLAMP_DEPTH_M) {
              grid[idx] = WATER_CLAMP_DEPTH_M;
              clampedCount++;
            }
          }
        }
      }
    }

    if (terrainMesh && clampedCount > 0) {
      refreshTerrainMeshGeometry(terrainMesh, this.createSurfaceView());
    }
    return clampedCount;
  }

  public sampleElevation(x: number, z: number): number {
    const grid = this.surface;
    if (!grid) return this.computeHeight(x, z);

    const gx = (x - this.surfaceX0) / SURFACE_CELL;
    const gz = (z - this.surfaceZ0) / SURFACE_CELL;
    if (gx < 0 || gz < 0 || gx > this.surfaceCols - 1 || gz > this.surfaceRows - 1) {
      return this.computeHeight(x, z);
    }
    const ix = Math.min(this.surfaceCols - 2, Math.floor(gx));
    const iz = Math.min(this.surfaceRows - 2, Math.floor(gz));
    const fx = gx - ix;
    const fz = gz - iz;
    const cols = this.surfaceCols;
    const a = grid[iz * cols + ix];
    const b = grid[iz * cols + ix + 1];
    const c = grid[(iz + 1) * cols + ix];
    const d = grid[(iz + 1) * cols + ix + 1];
    if (fx + fz <= 1) return a + (b - a) * fx + (c - a) * fz;
    return d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }

  public sampleNormal(x: number, z: number, step = 6): THREE.Vector3 {
    const hL = this.sampleElevation(x - step, z);
    const hR = this.sampleElevation(x + step, z);
    const hD = this.sampleElevation(x, z - step);
    const hU = this.sampleElevation(x, z + step);
    return new THREE.Vector3(hL - hR, 2 * step, hD - hU).normalize();
  }

  public sampleFootprint(
    ring: Point2D[],
    holes2D: Point2D[][] = [],
    maxSamples = 120
  ): FootprintStats {
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    let n = 0;
    let water = 0;

    const take = (x: number, z: number): void => {
      const h = this.sampleElevation(x, z);
      if (h < min) min = h;
      if (h > max) max = h;
      sum += h;
      n++;
      if (h < 0.25) water++;
    };

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    const sampleRing = (poly: Point2D[], countAsBound: boolean): void => {
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        if (countAsBound) {
          if (a[0] < minX) minX = a[0];
          if (a[0] > maxX) maxX = a[0];
          if (a[1] < minY) minY = a[1];
          if (a[1] > maxY) maxY = a[1];
        }
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const steps = Math.min(16, Math.max(1, Math.ceil(len / 3.0)));
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          take(a[0] + (b[0] - a[0]) * t, -(a[1] + (b[1] - a[1]) * t));
        }
      }
    };

    sampleRing(ring, true);
    for (let h = 0; h < holes2D.length; h++) {
      sampleRing(holes2D[h], false);
    }

    if (this.surface) {
      const cMin = Math.max(0, Math.floor((minX - this.surfaceX0) / SURFACE_CELL));
      const cMax = Math.min(this.surfaceCols - 1, Math.ceil((maxX - this.surfaceX0) / SURFACE_CELL));
      const rMin = Math.max(0, Math.floor((-maxY - this.surfaceZ0) / SURFACE_CELL));
      const rMax = Math.min(this.surfaceRows - 1, Math.ceil((-minY - this.surfaceZ0) / SURFACE_CELL));
      for (let r = rMin; r <= rMax; r++) {
        const wz = this.surfaceZ0 + r * SURFACE_CELL;
        const y2 = -wz;
        for (let c = cMin; c <= cMax; c++) {
          const wx = this.surfaceX0 + c * SURFACE_CELL;
          if (pointInPoly2D(wx, y2, ring)) {
            const h = this.surface[r * this.surfaceCols + c];
            if (h < min) min = h;
            if (h > max) max = h;
            sum += h;
            n++;
            if (h < 0.25) water++;
          }
        }
      }
    }

    const w = Math.max(1, maxX - minX);
    const d = Math.max(1, maxY - minY);
    const targetSamples = Math.min(maxSamples, Math.max(12, Math.ceil((w * d) / 20)));
    if (n < targetSamples) {
      const step = Math.max(2.5, Math.sqrt((w * d) / Math.max(1, targetSamples - n)));
      for (let y = minY + step * 0.5; y < maxY; y += step) {
        for (let x = minX + step * 0.5; x < maxX; x += step) {
          if (pointInPolygonWithHoles(x, y, ring, holes2D)) {
            take(x, -y);
          }
        }
      }
    }

    if (n === 0) return { min: 0, max: 0, mean: 0, samples: 0, waterFraction: 1 };
    return { min, max, mean: sum / n, samples: n, waterFraction: water / n };
  }

  private createSurfaceView(): TerrainSurfaceView {
    if (!this.surface) {
      throw new Error('TerrainSystem.init() must finish before building the mesh');
    }
    return {
      bounds: this.bounds,
      surfaceCols: this.surfaceCols,
      surfaceRows: this.surfaceRows,
      surface: this.surface,
      surfaceX0: this.surfaceX0,
      surfaceZ0: this.surfaceZ0,
      computeHeight: (x, z) => this.computeHeight(x, z),
    };
  }

  public buildInnerGeometry(): THREE.BufferGeometry {
    return buildTerrainInnerGeometry(this.createSurfaceView());
  }

  public createTerrainMesh(): THREE.Group {
    return createTerrainMeshGroup(this.createSurfaceView());
  }
}
