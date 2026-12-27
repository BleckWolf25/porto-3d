/**
 * @file osmStitching.test.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Integration tests for OSM normalization, relation role filtering, and cross-chunk water stitching.
 *
 * @description
 * Tests stitchCoordSegments and WaterStitcher across split chunk boundaries (including island
 * inner holes), verifies Overpass query coverage of water/coastline/plazas, ensures relation
 * building parts suppress duplicate outlines, and attaches courtyard holes to enclosing outers.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getChunkBoundsList } from '../src/geo/projection.ts';
import { buildOverpassQuery, normalizeOverpassJson, stitchCoordSegments } from '../src/world/osm/normalize.ts';
import { WaterStitcher } from '../src/world/osm/waterStitcher.ts';

// ---------- TEST SUITE

describe('OSM normalization and cross-chunk water stitching', () => {
  it('stitches split open segments across chunk edges with tolerance into closed rings', () => {
    const segA: Array<[number, number]> = [
      [-8.6200, 41.1400],
      [-8.6150, 41.1400],
      [-8.6100, 41.1400],
    ];
    const segB: Array<[number, number]> = [
      [-8.6100004, 41.1400003],
      [-8.6100, 41.1420],
      [-8.6200, 41.1420],
    ];
    const segC: Array<[number, number]> = [
      [-8.6200, 41.1400001],
      [-8.6200, 41.1420],
    ];

    const res = stitchCoordSegments([segA, segB, segC]);
    assert.equal(res.openSegments.length, 0);
    assert.equal(res.closedRings.length, 1);
    assert.equal(res.closedRings[0].length, 4);
  });

  it('merges cross-chunk Douro water multipolygons with inner island holes without earcut spikes', () => {
    // Chunk 1 has the western bank + top half of an island
    const chunk1 = normalizeOverpassJson({
      elements: [
        { type: 'node', id: 1, lon: -8.620, lat: 41.139 },
        { type: 'node', id: 2, lon: -8.615, lat: 41.139 },
        { type: 'node', id: 3, lon: -8.615, lat: 41.142 },
        { type: 'node', id: 4, lon: -8.620, lat: 41.142 },
        { type: 'node', id: 10, lon: -8.616, lat: 41.140 },
        { type: 'node', id: 11, lon: -8.614, lat: 41.140 },
        { type: 'node', id: 12, lon: -8.614, lat: 41.141 },
        { type: 'node', id: 13, lon: -8.616, lat: 41.141 },
        { type: 'way', id: 101, nodes: [4, 1, 2] },
        { type: 'way', id: 103, nodes: [10, 11, 12] },
        {
          type: 'relation',
          id: 9001,
          tags: { type: 'multipolygon', natural: 'water', name: 'Rio Douro' },
          members: [
            { type: 'way', ref: 101, role: 'outer' },
            { type: 'way', ref: 103, role: 'inner' },
          ],
        },
      ],
    });

    // Chunk 2 has the eastern bank + bottom half of the island
    const chunk2 = normalizeOverpassJson({
      elements: [
        { type: 'node', id: 2, lon: -8.615, lat: 41.139 },
        { type: 'node', id: 5, lon: -8.610, lat: 41.139 },
        { type: 'node', id: 6, lon: -8.610, lat: 41.142 },
        { type: 'node', id: 4, lon: -8.620, lat: 41.142 },
        { type: 'node', id: 10, lon: -8.616, lat: 41.140 },
        { type: 'node', id: 12, lon: -8.614, lat: 41.141 },
        { type: 'node', id: 13, lon: -8.616, lat: 41.141 },
        { type: 'way', id: 102, nodes: [2, 5, 6, 4] },
        { type: 'way', id: 104, nodes: [12, 13, 10] },
        {
          type: 'relation',
          id: 9001,
          tags: { type: 'multipolygon', natural: 'water', name: 'Rio Douro' },
          members: [
            { type: 'way', ref: 102, role: 'outer' },
            { type: 'way', ref: 104, role: 'inner' },
          ],
        },
      ],
    });

    const stitcher = new WaterStitcher();
    stitcher.ingestChunk(chunk1);
    stitcher.ingestChunk(chunk2);
    const result = stitcher.finalize();

    assert.equal(result.polygonCount, 1);
    assert.equal(result.skippedDegenerate, 0);
    assert.ok(result.trianglesCount >= 4);
    assert.ok(result.geometry !== null);

    // Check water vs island containment
    const xzWater = { x: (-8.618 - -8.613) * 83900, z: -(41.1405 - 41.145) * 111060 };
    const xzIsland = { x: (-8.615 - -8.613) * 83900, z: -(41.1405 - 41.145) * 111060 };
    assert.equal(result.isPointInWaterXZ(xzWater.x, xzWater.z), true);
    assert.equal(result.isPointInWaterXZ(xzIsland.x, xzIsland.z), false);

    // Verify all vertex normals point cleanly upward (0, 1, 0) with no NaNs
    const normAttr = result.geometry!.getAttribute('normal');
    for (let i = 0; i < normAttr.count; i++) {
      assert.equal(normAttr.getX(i), 0);
      assert.equal(normAttr.getY(i), 1);
      assert.equal(normAttr.getZ(i), 0);
    }
  });

  it('suppresses outline way duplication and skips part members in building relations', () => {
    const chunk = normalizeOverpassJson({
      elements: [
        { type: 'node', id: 1, lon: -8.613, lat: 41.145 },
        { type: 'node', id: 2, lon: -8.612, lat: 41.145 },
        { type: 'node', id: 3, lon: -8.612, lat: 41.146 },
        { type: 'node', id: 4, lon: -8.613, lat: 41.146 },
        { type: 'way', id: 500, nodes: [1, 2, 3, 4, 1], tags: { building: 'yes', 'building:parts': 'yes' } },
        { type: 'way', id: 501, nodes: [1, 2, 3, 4, 1], tags: { 'building:part': 'yes', height: '18' } },
        {
          type: 'relation',
          id: 700,
          tags: { type: 'building', building: 'yes', 'building:parts': 'yes' },
          members: [
            { type: 'way', ref: 500, role: 'outline' },
            { type: 'way', ref: 501, role: 'part' },
          ],
        },
      ],
    });

    assert.equal(chunk.buildings.length, 0);
    assert.equal(chunk.buildingParts?.length, 1);
  });

  it('attaches multipolygon courtyard holes only to their enclosing outer ring', () => {
    const chunk = normalizeOverpassJson({
      elements: [
        // Outer 1 (no hole)
        { type: 'node', id: 1, lon: -8.618, lat: 41.145 },
        { type: 'node', id: 2, lon: -8.617, lat: 41.145 },
        { type: 'node', id: 3, lon: -8.617, lat: 41.146 },
        { type: 'node', id: 4, lon: -8.618, lat: 41.146 },
        // Outer 2 (with courtyard hole)
        { type: 'node', id: 11, lon: -8.612, lat: 41.145 },
        { type: 'node', id: 12, lon: -8.610, lat: 41.145 },
        { type: 'node', id: 13, lon: -8.610, lat: 41.147 },
        { type: 'node', id: 14, lon: -8.612, lat: 41.147 },
        // Courtyard inner inside Outer 2
        { type: 'node', id: 21, lon: -8.6114, lat: 41.1455 },
        { type: 'node', id: 22, lon: -8.6106, lat: 41.1455 },
        { type: 'node', id: 23, lon: -8.6106, lat: 41.1465 },
        { type: 'node', id: 24, lon: -8.6114, lat: 41.1465 },
        { type: 'way', id: 1, nodes: [1, 2, 3, 4, 1] },
        { type: 'way', id: 2, nodes: [11, 12, 13, 14, 11] },
        { type: 'way', id: 3, nodes: [21, 22, 23, 24, 21] },
        {
          type: 'relation',
          id: 800,
          tags: { type: 'multipolygon', building: 'yes' },
          members: [
            { type: 'way', ref: 1, role: 'outer' },
            { type: 'way', ref: 2, role: 'outer' },
            { type: 'way', ref: 3, role: 'inner' },
          ],
        },
      ],
    });

    assert.equal(chunk.buildings.length, 2);
    assert.equal(chunk.buildings[0].holes.length, 0);
    assert.equal(chunk.buildings[1].holes.length, 1);
  });

  it('includes water, riverbank, coastline, and building parts in Overpass queries', () => {
    const chunks = getChunkBoundsList();
    const query = buildOverpassQuery(chunks[0]);
    assert.ok(query.includes('natural"~"^(wood|scrub|heath|beach|sand|water|coastline)$'));
    assert.ok(query.includes('relation["natural"~"^(wood|scrub|water)$"]'));
    assert.ok(query.includes('waterway"~"^(riverbank|dock|canal)$'));
    assert.ok(query.includes('building:part'));
    assert.ok(query.includes('relation["leisure"~"^(park|garden|nature_reserve)$"]'));
  });
});
