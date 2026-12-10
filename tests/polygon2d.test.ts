/**
 * @file polygon2d.test.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Unit tests for 2D computational geometry, ring sanitization, OBBs, and pitched-roof rules.
 *
 * @description
 * Verifies dedupeAdjacentVertices2D, sanitizePolygonRingForEarcut spike/duplicate stripping,
 * computeOrientedBoundingBox2D rectangularity scoring, and strict isEligibleForPitchedRoof
 * enforcement (< 250 m2, no courtyards, high rectangularity).
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  cleanAndSimplifyRingXZ,
  computeOrientedBoundingBox2D,
  dedupeAdjacentVertices2D,
  isConvexCCW,
  isEligibleForPitchedRoof,
  offsetPolygon2D,
  pointInPolygonWithHoles,
  sanitizePolygonRingForEarcut,
} from '../src/geo/polygon2d.ts';
import type { Point2D } from '../src/geo/projection.ts';

// ---------- TEST SUITE

describe('polygon2d geometry and roof eligibility', () => {
  it('deduplicates adjacent and closing vertices cleanly', () => {
    const ring: Point2D[] = [
      [0, 0],
      [0.01, 0.01],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0.02],
    ];
    const clean = dedupeAdjacentVertices2D(ring, 0.05);
    assert.equal(clean.length, 4);
  });

  it('removes collinear and 180-degree spike vertices before earcut', () => {
    const ring: Point2D[] = [
      [0, 0],
      [5, 0],
      [10, 0],
      [10, 5],
      [10, 4.95],
      [10, 10],
      [0, 10],
    ];
    const sanitized = sanitizePolygonRingForEarcut(ring, 0.1);
    assert.equal(sanitized.length, 4);
    assert.equal(isConvexCCW(sanitized), true);
  });

  it('allows pitched roofs strictly on small rectangular footprints (< 250 m2)', () => {
    // 10m x 16m = 160 m2 rotated rectangle
    const angle = 0.4;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rect: Point2D[] = [
      [0, 0],
      [16, 0],
      [16, 10],
      [0, 10],
    ].map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);

    const obb = computeOrientedBoundingBox2D(rect);
    assert.ok(obb.rectangularity > 0.99);
    assert.equal(isEligibleForPitchedRoof(rect, [], 160), true);
  });

  it('rejects pitched roofs on huge (>= 250 m2), curved, or courtyard footprints', () => {
    // Huge rectangle: 20m x 20m = 400 m2
    const hugeRect: Point2D[] = [
      [0, 0],
      [20, 0],
      [20, 20],
      [0, 20],
    ];
    assert.equal(isEligibleForPitchedRoof(hugeRect, [], 400), false);

    // Small circle / curved footprint (20 vertices)
    const circle: Point2D[] = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      circle.push([Math.cos(a) * 6, Math.sin(a) * 6]);
    }
    assert.equal(isEligibleForPitchedRoof(circle, [], Math.PI * 36), false);

    // Small rectangular courtyard building
    const smallRect: Point2D[] = [
      [0, 0],
      [14, 0],
      [14, 14],
      [0, 14],
    ];
    const hole: Point2D[] = [
      [4, 4],
      [4, 10],
      [10, 10],
      [10, 4],
    ];
    assert.equal(isEligibleForPitchedRoof(smallRect, [hole], 160), false);
  });

  it('supports inward polygon offsetting and hole containment', () => {
    const outer: Point2D[] = [
      [0, 0],
      [20, 0],
      [20, 20],
      [0, 20],
    ];
    const hole: Point2D[] = [
      [6, 6],
      [6, 14],
      [14, 14],
      [14, 6],
    ];
    assert.equal(pointInPolygonWithHoles(3, 3, outer, [hole]), true);
    assert.equal(pointInPolygonWithHoles(10, 10, outer, [hole]), false);

    const inset = offsetPolygon2D(outer, 0.5);
    assert.ok(inset !== null && inset.length === 4);
  });

  it('simplifies lon/lat rings into clean local XZ polygons', () => {
    const lonLatRing: Array<[number, number]> = [
      [-8.6130, 41.1450],
      [-8.6129, 41.1450],
      [-8.6128, 41.1450],
      [-8.6128, 41.1452],
      [-8.6130, 41.1452],
      [-8.6130, 41.1450],
    ];
    const simplified = cleanAndSimplifyRingXZ(lonLatRing);
    assert.equal(simplified.length, 4);
  });
});
