/**
 * @file dedupe.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Spatial hash deduplication and building:part outline suppression across city chunks.
 *
 * @description
 * Prevents duplicate and overlapping building geometries across chunk edges, ways, relations,
 * and building:part footprints. Registers part footprints globally before evaluating building
 * outlines, tests multi-point overlap across all bounding cells, and resolves parent shell roofs
 * only when elevated parts specify positive min_height offsets.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import { pointInPolygonWithHoles } from '../../geo/polygon2d.ts';
import type { Point2D } from '../../geo/projection.ts';
import type { OsmBuilding } from '../osmFetcher.ts';

// ---------- TYPES

export interface PreparedPoly {
  raw: OsmBuilding;
  outer: Point2D[];
  holes2D: Point2D[][];
  area: number;
  centroid: Point2D;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface IndexedBuiltShell {
  outer: Point2D[];
  holes2D: Point2D[][];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  eaveY: number;
  area: number;
}

interface IndexedPartStub {
  centroid: Point2D;
  outer: Point2D[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

// ---------- HELPER FUNCTIONS

function getSamplePoints(poly: PreparedPoly): Point2D[] {
  const pts: Point2D[] = [poly.centroid];
  const step = Math.max(1, Math.floor(poly.outer.length / 4));
  for (let i = 0; i < poly.outer.length; i += step) {
    const vx = (poly.centroid[0] + poly.outer[i][0]) * 0.5;
    const vy = (poly.centroid[1] + poly.outer[i][1]) * 0.5;
    pts.push([vx, vy]);
  }
  return pts;
}

// ---------- PUBLIC API / EXPORTS

export class BuildingSpatialDedupe {
  private readonly cellSize = 60;
  private partGrid = new Map<string, IndexedPartStub[]>();
  private shellGrid = new Map<string, IndexedBuiltShell[]>();

  private key(cx: number, cy: number): string {
    return `${cx}_${cy}`;
  }

  public registerPart(part: PreparedPoly): void {
    const stub: IndexedPartStub = {
      centroid: part.centroid,
      outer: part.outer,
      minX: part.minX,
      maxX: part.maxX,
      minY: part.minY,
      maxY: part.maxY,
    };
    const x0 = Math.floor(part.minX / this.cellSize);
    const x1 = Math.floor(part.maxX / this.cellSize);
    const y0 = Math.floor(part.minY / this.cellSize);
    const y1 = Math.floor(part.maxY / this.cellSize);

    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const k = this.key(cx, cy);
        let bucket = this.partGrid.get(k);
        if (!bucket) {
          bucket = [];
          this.partGrid.set(k, bucket);
        }
        bucket.push(stub);
      }
    }
  }

  public registerBuiltShell(shell: PreparedPoly, eaveY: number): void {
    const entry: IndexedBuiltShell = {
      outer: shell.outer,
      holes2D: shell.holes2D,
      minX: shell.minX,
      maxX: shell.maxX,
      minY: shell.minY,
      maxY: shell.maxY,
      eaveY,
      area: shell.area,
    };
    const x0 = Math.floor(shell.minX / this.cellSize);
    const x1 = Math.floor(shell.maxX / this.cellSize);
    const y0 = Math.floor(shell.minY / this.cellSize);
    const y1 = Math.floor(shell.maxY / this.cellSize);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const k = this.key(cx, cy);
        let bucket = this.shellGrid.get(k);
        if (!bucket) {
          bucket = [];
          this.shellGrid.set(k, bucket);
        }
        bucket.push(entry);
      }
    }
  }

  public isBlockedByParts(b: PreparedPoly): boolean {
    const x0 = Math.floor(b.minX / this.cellSize);
    const x1 = Math.floor(b.maxX / this.cellSize);
    const y0 = Math.floor(b.minY / this.cellSize);
    const y1 = Math.floor(b.maxY / this.cellSize);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const bucket = this.partGrid.get(this.key(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const part = bucket[i];
          if (
            b.maxX < part.minX ||
            b.minX > part.maxX ||
            b.maxY < part.minY ||
            b.minY > part.maxY
          ) {
            continue;
          }
          if (pointInPolygonWithHoles(part.centroid[0], part.centroid[1], b.outer, b.holes2D)) {
            return true;
          }
          for (let k = 0; k < part.outer.length; k++) {
            const mx = (part.centroid[0] + part.outer[k][0]) * 0.5;
            const my = (part.centroid[1] + part.outer[k][1]) * 0.5;
            if (pointInPolygonWithHoles(mx, my, b.outer, b.holes2D)) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  public findEnclosingBuiltShell(part: PreparedPoly): IndexedBuiltShell | null {
    const kx = Math.floor(part.centroid[0] / this.cellSize);
    const ky = Math.floor(part.centroid[1] / this.cellSize);
    const bucket = this.shellGrid.get(this.key(kx, ky));
    if (!bucket) return null;
    for (let i = 0; i < bucket.length; i++) {
      const s = bucket[i];
      if (
        part.centroid[0] >= s.minX &&
        part.centroid[0] <= s.maxX &&
        part.centroid[1] >= s.minY &&
        part.centroid[1] <= s.maxY &&
        pointInPolygonWithHoles(part.centroid[0], part.centroid[1], s.outer, s.holes2D)
      ) {
        return s;
      }
    }
    return null;
  }

  public hasSubstantialOverlap(b: PreparedPoly): boolean {
    const x0 = Math.floor(b.minX / this.cellSize);
    const x1 = Math.floor(b.maxX / this.cellSize);
    const y0 = Math.floor(b.minY / this.cellSize);
    const y1 = Math.floor(b.maxY / this.cellSize);
    const samplePts = getSamplePoints(b);
    const checked = new Set<IndexedBuiltShell>();

    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const bucket = this.shellGrid.get(this.key(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const s = bucket[i];
          if (checked.has(s)) continue;
          checked.add(s);

          if (b.maxX < s.minX || b.minX > s.maxX || b.maxY < s.minY || b.minY > s.maxY) continue;
          const ratio = Math.min(b.area, s.area) / Math.max(b.area, s.area);
          if (ratio < 0.45) continue;

          let hits = 0;
          for (let p = 0; p < samplePts.length; p++) {
            if (pointInPolygonWithHoles(samplePts[p][0], samplePts[p][1], s.outer, s.holes2D)) {
              hits++;
            }
          }
          if (hits >= Math.ceil(samplePts.length * 0.5)) {
            return true;
          }
        }
      }
    }
    return false;
  }
}
