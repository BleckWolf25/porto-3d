/**
 * @file normalize.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Overpass QL query builder and Overpass JSON normalizer for buildings, roads, parks, and water.
 *
 * @description
 * Normalizes Overpass elements into closed polygon rings with tolerant endpoint stitching,
 * strictly handles relation building roles (outline vs part vs inner courtyard), binds each
 * courtyard hole to its enclosing outer ring, and extracts water ways and multipolygon member
 * segments for global cross-chunk stitching.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import { isOceanOnlyChunk, type ChunkBounds } from '../../geo/projection.ts';
import type {
  NormalizedOsmChunk,
  OsmBeach,
  OsmBuilding,
  OsmPark,
  OsmPlaza,
  OsmRailway,
  OsmRoad,
  OsmWall,
  OsmWater,
  OsmWaterSegment,
  OverpassElement,
  OverpassResponse,
} from './types.ts';

// ---------- CONSTANTS

const ENDPOINT_MATCH_TOL_DEG = 1.5e-6;
export const OSM_CHUNK_SCHEMA = 3;

export function parseOsmLayer(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : undefined;
}

export function parseOsmMaxspeed(raw: string | undefined): number | null {
  if (!raw) return null;
  const m = raw.trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(mph|km\/h|kmh)?/);
  if (!m) return null;
  const n = Number.parseFloat(m[1]);
  if (!Number.isFinite(n)) return null;
  return m[2] === 'mph' ? n * 1.60934 : n;
}

// ---------- TYPES

export interface StitchedRingsResult {
  closedRings: Array<Array<[number, number]>>;
  openSegments: Array<Array<[number, number]>>;
}

// ---------- HELPER FUNCTIONS

function pointsCloseLonLat(a: [number, number], b: [number, number], tol = ENDPOINT_MATCH_TOL_DEG): boolean {
  return Math.abs(a[0] - b[0]) <= tol && Math.abs(a[1] - b[1]) <= tol;
}

function dedupeLonLatChain(pts: Array<[number, number]>): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (out.length === 0 || !pointsCloseLonLat(out[out.length - 1], p, 1e-8)) {
      out.push([p[0], p[1]]);
    }
  }
  return out;
}

function pointInRingLonLat(lon: number, lat: number, ring: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function ringCentroidLonLat(ring: Array<[number, number]>): [number, number] {
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < ring.length; i++) {
    sx += ring[i][0];
    sy += ring[i][1];
  }
  return [sx / Math.max(1, ring.length), sy / Math.max(1, ring.length)];
}

function ringAreaAbsLonLat(ring: Array<[number, number]>): number {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(sum) * 0.5;
}

function isWaterTags(tags: Record<string, string>): boolean {
  if (tags.natural === 'water') return true;
  if (tags.waterway === 'riverbank' || tags.waterway === 'dock' || tags.waterway === 'canal') return true;
  if (tags.landuse === 'reservoir' || tags.landuse === 'basin') return true;
  if (tags.water && tags.water !== 'no') return true;
  return false;
}

/** Green space types kept in the extract: parks, woods, scrub, fields, cemeteries, sport lawns. */
function classifyGreen(tags: Record<string, string>): { isForest: boolean; kind: string } | null {
  if (isWaterTags(tags)) return null;
  if (tags.leisure === 'park' || tags.leisure === 'garden' || tags.leisure === 'nature_reserve') {
    return { isForest: false, kind: tags.leisure === 'nature_reserve' ? 'forest' : 'park' };
  }
  if (tags.landuse === 'forest' || tags.natural === 'wood') return { isForest: true, kind: 'forest' };
  if (tags.natural === 'scrub' || tags.natural === 'heath') return { isForest: true, kind: 'scrub' };
  if (tags.landuse === 'cemetery') return { isForest: false, kind: 'cemetery' };
  if (tags.leisure === 'playground' || tags.leisure === 'pitch') return { isForest: false, kind: 'pitch' };
  if (
    tags.landuse === 'grass' ||
    tags.landuse === 'meadow' ||
    tags.landuse === 'recreation_ground' ||
    tags.landuse === 'village_green'
  ) {
    return { isForest: false, kind: 'park' };
  }
  return null;
}

function assignHolesToOuters(
  outerRings: Array<Array<[number, number]>>,
  holeRings: Array<Array<[number, number]>>
): Array<Array<Array<[number, number]>>> {
  const assigned: Array<Array<Array<[number, number]>>> = outerRings.map(() => []);
  if (outerRings.length === 0 || holeRings.length === 0) return assigned;

  const areas = outerRings.map((r) => ringAreaAbsLonLat(r));

  for (const hole of holeRings) {
    const testPt = hole[0] ?? ringCentroidLonLat(hole);
    const cen = ringCentroidLonLat(hole);
    let bestIdx = -1;
    let bestArea = Infinity;
    for (let i = 0; i < outerRings.length; i++) {
      if (
        (pointInRingLonLat(testPt[0], testPt[1], outerRings[i]) ||
          pointInRingLonLat(cen[0], cen[1], outerRings[i])) &&
        areas[i] < bestArea
      ) {
        bestArea = areas[i];
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      assigned[bestIdx].push(hole);
    }
  }
  return assigned;
}

// ---------- PUBLIC API / EXPORTS

export function stitchCoordSegments(segmentsInput: Array<Array<[number, number]>>): StitchedRingsResult {
  const remaining = segmentsInput
    .map((s) => dedupeLonLatChain(s))
    .filter((s) => s.length >= 2);

  const closedRings: Array<Array<[number, number]>> = [];
  const openSegments: Array<Array<[number, number]>> = [];

  while (remaining.length > 0) {
    const current = remaining.shift()!;
    let isClosed = current.length >= 4 && pointsCloseLonLat(current[0], current[current.length - 1]);

    if (!isClosed) {
      let changed = true;
      while (changed) {
        changed = false;
        const start = current[0];
        const end = current[current.length - 1];
        if (current.length >= 4 && pointsCloseLonLat(start, end)) {
          isClosed = true;
          break;
        }

        for (let i = 0; i < remaining.length; i++) {
          const seg = remaining[i];
          const s0 = seg[0];
          const s1 = seg[seg.length - 1];
          if (pointsCloseLonLat(s0, end)) {
            current.push(...seg.slice(1));
            remaining.splice(i, 1);
            changed = true;
            break;
          }
          if (pointsCloseLonLat(s1, end)) {
            current.push(...seg.slice(0, -1).reverse());
            remaining.splice(i, 1);
            changed = true;
            break;
          }
          if (pointsCloseLonLat(s1, start)) {
            current.unshift(...seg.slice(0, -1));
            remaining.splice(i, 1);
            changed = true;
            break;
          }
          if (pointsCloseLonLat(s0, start)) {
            current.unshift(...seg.slice(1).reverse());
            remaining.splice(i, 1);
            changed = true;
            break;
          }
        }
      }
      if (current.length >= 4 && pointsCloseLonLat(current[0], current[current.length - 1])) {
        isClosed = true;
      }
    }

    if (isClosed) {
      const cleaned = current.slice();
      if (cleaned.length > 3 && pointsCloseLonLat(cleaned[0], cleaned[cleaned.length - 1])) {
        cleaned.pop();
      }
      if (cleaned.length >= 3) {
        closedRings.push(cleaned);
      }
    } else if (current.length >= 2) {
      openSegments.push(current);
    }
  }

  return { closedRings, openSegments };
}

export function normalizeOverpassJson(raw: OverpassResponse): NormalizedOsmChunk {
  const nodeMap = new Map<number, [number, number]>();
  const wayMap = new Map<number, OverpassElement>();
  const relationConsumedOutlineIds = new Set<number>();

  const buildings: OsmBuilding[] = [];
  const buildingParts: OsmBuilding[] = [];
  const roads: OsmRoad[] = [];
  const railways: OsmRailway[] = [];
  const parks: OsmPark[] = [];
  const plazas: OsmPlaza[] = [];
  const beaches: OsmBeach[] = [];
  const walls: OsmWall[] = [];
  const waters: OsmWater[] = [];

  for (const el of raw.elements ?? []) {
    if (el.type === 'node' && el.lon !== undefined && el.lat !== undefined) {
      nodeMap.set(el.id, [el.lon, el.lat]);
    } else if (el.type === 'way') {
      const existing = wayMap.get(el.id);
      if (!existing || el.tags) {
        wayMap.set(el.id, el);
      }
    }
  }

  // First pass: register relation outline ways so building outlines aren't emitted twice
  for (const el of raw.elements ?? []) {
    const tags = el.tags;
    if (!tags || el.type !== 'relation' || !Array.isArray(el.members)) continue;
    if (!tags.building && !tags['building:part']) continue;
    const hasParts = el.members.some((m) => m.role === 'part');
    for (const m of el.members) {
      if (m.type !== 'way') continue;
      if (m.role === 'outline' || m.role === 'outer' || (hasParts && m.role === '')) {
        relationConsumedOutlineIds.add(m.ref);
      }
    }
  }

  for (const el of raw.elements ?? []) {
    const tags = el.tags;
    if (!tags) continue;

    if (el.type === 'way') {
      const coords = (el.nodes ?? [])
        .map((nid) => nodeMap.get(nid))
        .filter((p): p is [number, number] => Boolean(p));
      if (coords.length < 2) continue;

      if (tags['building:part'] && tags['building:part'] !== 'no' && coords.length >= 3) {
        buildingParts.push({
          id: `wp${el.id}`,
          osmType: 'way',
          osmId: el.id,
          outer: coords,
          holes: [],
          tags,
        });
      } else if (tags.building && tags.building !== 'no' && coords.length >= 3) {
        if (relationConsumedOutlineIds.has(el.id)) continue;
        buildings.push({
          id: `w${el.id}`,
          osmType: 'way',
          osmId: el.id,
          outer: coords,
          holes: [],
          tags,
        });
      } else if (tags.highway) {
        if (coords.length >= 3 && tags.area === 'yes' && tags.highway === 'pedestrian') {
          plazas.push({ id: `wpz${el.id}`, outer: coords });
        } else {
          const bridgeKind = tags.bridge && tags.bridge !== 'no' ? tags.bridge : '';
          const tunnelKind = tags.tunnel && tags.tunnel !== 'no' ? tags.tunnel : '';
          roads.push({
            id: `w${el.id}`,
            coords,
            highway: tags.highway,
            lanes: tags.lanes,
            width: tags.width,
            sidewalk: tags.sidewalk,
            bridge: bridgeKind !== '',
            tunnel: tunnelKind !== '',
            bridgeKind: bridgeKind || undefined,
            tunnelKind: tunnelKind || undefined,
            layer: parseOsmLayer(tags.layer),
            oneway: tags.oneway === 'yes' || tags.oneway === '1' || tags.oneway === 'true',
            onewayReverse: tags.oneway === '-1',
            maxspeed: parseOsmMaxspeed(tags.maxspeed),
            surface: tags.surface,
            service: tags.service,
            access: tags.access,
            name: tags.name,
          });
        }
      } else if (tags.railway) {
        railways.push({
          id: `w${el.id}`,
          coords,
          railway: tags.railway,
          tunnel: tags.tunnel === 'yes',
          bridge: tags.bridge !== undefined && tags.bridge !== 'no',
          layer: parseOsmLayer(tags.layer),
          service: tags.service,
          name: tags.name,
        });
      } else if (coords.length >= 3 && (tags.place === 'square' || tags.landuse === 'plaza')) {
        plazas.push({ id: `wpl${el.id}`, outer: coords });
      } else if (coords.length >= 3 && classifyGreen(tags)) {
        const green = classifyGreen(tags)!;
        parks.push({
          id: `w${el.id}`,
          outer: coords,
          holes: [],
          isForest: green.isForest,
          kind: green.kind,
        });
      } else if (coords.length >= 3 && (tags.natural === 'beach' || tags.natural === 'sand')) {
        beaches.push({ id: `wb${el.id}`, outer: coords });
      } else if (tags.barrier === 'retaining_wall' || tags.barrier === 'city_wall') {
        walls.push({ id: `ww${el.id}`, coords });
      } else if (isWaterTags(tags) && coords.length >= 3) {
        if (pointsCloseLonLat(coords[0], coords[coords.length - 1])) {
          waters.push({
            id: `wwat${el.id}`,
            osmType: 'way',
            osmId: el.id,
            outer: coords,
            holes: [],
            tags,
          });
        } else {
          waters.push({
            id: `wwat${el.id}`,
            osmType: 'way',
            osmId: el.id,
            outer: [],
            holes: [],
            segments: [{ wayId: el.id, role: 'outer', coords }],
            tags,
          });
        }
      }
    } else if (el.type === 'relation' && Array.isArray(el.members)) {
      const isPartRelation =
        !tags.building && !!tags['building:part'] && tags['building:part'] !== 'no';
      if ((tags.building && tags.building !== 'no') || isPartRelation) {
        const outerSegs: Array<Array<[number, number]>> = [];
        const innerSegs: Array<Array<[number, number]>> = [];
        const outlineWayIds: number[] = [];
        const hasPartMembers = el.members.some((m) => m.role === 'part');

        for (const m of el.members) {
          if (m.type !== 'way') continue;
          if (m.role === 'part') continue;
          const w = wayMap.get(m.ref);
          if (!w) continue;
          const pts = (w.nodes ?? [])
            .map((id) => nodeMap.get(id))
            .filter((p): p is [number, number] => Boolean(p));
          if (pts.length < 2) continue;
          if (m.role === 'inner') {
            innerSegs.push(pts);
          } else {
            outerSegs.push(pts);
            outlineWayIds.push(m.ref);
          }
        }

        // If this relation exists purely to group building:parts without a distinct non-part shell, skip emitting redundant shell
        if (!isPartRelation && hasPartMembers && tags['building:parts'] === 'yes') continue;

        const { closedRings: outerRings } = stitchCoordSegments(outerSegs);
        const { closedRings: holeRings } = stitchCoordSegments(innerSegs);
        const holesByOuter = assignHolesToOuters(outerRings, holeRings);

        for (let i = 0; i < outerRings.length; i++) {
          const target = isPartRelation ? buildingParts : buildings;
          target.push({
            id: `${isPartRelation ? 'rp' : 'r'}${el.id}_${i}`,
            osmType: 'relation',
            osmId: el.id,
            outlineWayIds,
            outer: outerRings[i],
            holes: holesByOuter[i] ?? [],
            tags,
          });
        }
      } else if (
        isWaterTags(tags) &&
        (tags.type === 'multipolygon' || tags.natural === 'water' || tags.waterway === 'riverbank')
      ) {
        const segments: OsmWaterSegment[] = [];
        const outerSegs: Array<Array<[number, number]>> = [];
        const innerSegs: Array<Array<[number, number]>> = [];

        for (const m of el.members) {
          if (m.type !== 'way') continue;
          const w = wayMap.get(m.ref);
          if (!w) continue;
          const pts = (w.nodes ?? [])
            .map((id) => nodeMap.get(id))
            .filter((p): p is [number, number] => Boolean(p));
          if (pts.length < 2) continue;
          const role: 'outer' | 'inner' = m.role === 'inner' ? 'inner' : 'outer';
          segments.push({ wayId: m.ref, role, coords: pts });
          if (role === 'inner') innerSegs.push(pts);
          else outerSegs.push(pts);
        }

        const outerStitched = stitchCoordSegments(outerSegs);
        const innerStitched = stitchCoordSegments(innerSegs);

        waters.push({
          id: `rwat${el.id}`,
          osmType: 'relation',
          osmId: el.id,
          outer: outerStitched.closedRings[0] ?? [],
          holes: innerStitched.closedRings,
          segments,
          tags,
        });
      } else if (classifyGreen(tags) && el.members.some((m) => m.type === 'way')) {
        const green = classifyGreen(tags)!;
        const outerSegs: Array<Array<[number, number]>> = [];
        const innerSegs: Array<Array<[number, number]>> = [];
        for (const m of el.members) {
          if (m.type !== 'way') continue;
          const w = wayMap.get(m.ref);
          if (!w) continue;
          const pts = (w.nodes ?? [])
            .map((id) => nodeMap.get(id))
            .filter((p): p is [number, number] => Boolean(p));
          if (pts.length < 2) continue;
          if (m.role === 'inner') innerSegs.push(pts);
          else outerSegs.push(pts);
        }
        const { closedRings: outerRings } = stitchCoordSegments(outerSegs);
        const { closedRings: holeRings } = stitchCoordSegments(innerSegs);
        const holesByOuter = assignHolesToOuters(outerRings, holeRings);
        for (let i = 0; i < outerRings.length; i++) {
          parks.push({
            id: `r${el.id}_${i}`,
            outer: outerRings[i],
            holes: holesByOuter[i] ?? [],
            isForest: green.isForest,
            kind: green.kind,
          });
        }
      }
    }
  }

  return { schema: OSM_CHUNK_SCHEMA, buildings, buildingParts, roads, railways, parks, plazas, beaches, walls, waters };
}

export function buildOverpassQuery(chunk: ChunkBounds): string {
  const bbox = `${chunk.minLat.toFixed(5)},${chunk.minLon.toFixed(5)},${chunk.maxLat.toFixed(5)},${chunk.maxLon.toFixed(5)}`;
  return `[out:json][timeout:90];
(
  way["building"](${bbox});
  way["building:part"](${bbox});
  way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|residential|pedestrian|living_street|unclassified|service|footway|steps|path|track|cycleway|road|motorway_junction)$"](${bbox});
  way["railway"~"^(rail|light_rail|subway|tram|funicular|narrow_gauge|monorail)$"](${bbox});
  way["leisure"~"^(park|garden|nature_reserve|playground|pitch)$"](${bbox});
  way["landuse"~"^(grass|forest|meadow|recreation_ground|village_green|plaza|reservoir|basin|cemetery)$"](${bbox});
  way["place"="square"](${bbox});
  way["natural"~"^(wood|scrub|heath|beach|sand|water|coastline)$"](${bbox});
  way["waterway"~"^(riverbank|dock|canal)$"](${bbox});
  way["barrier"~"^(retaining_wall|city_wall|wall)$"](${bbox});
)->.localWays;
relation["building"](${bbox})->.bldRels;
relation["building:part"](${bbox})->.partRels;
relation["leisure"~"^(park|garden|nature_reserve)$"](${bbox})->.leisureRels;
relation["landuse"~"^(forest|grass|meadow|recreation_ground|village_green|cemetery)$"](${bbox})->.landuseRels;
relation["natural"~"^(wood|scrub|water)$"](${bbox})->.waterRels;
relation["waterway"="riverbank"](${bbox})->.riverbankRels;
(
  .localWays;
  way(r.bldRels);
  way(r.partRels);
  way(r.leisureRels);
  way(r.landuseRels);
  way(r.waterRels);
  way(r.riverbankRels);
)->.allWays;
(
  .bldRels;
  .partRels;
  .leisureRels;
  .landuseRels;
  .waterRels;
  .riverbankRels;
  .allWays;
);
out body qt;
node(w.allWays);
out skel qt;`;
}

export function hasChunkContent(
  chunk: ChunkBounds,
  data: NormalizedOsmChunk | null | undefined
): data is NormalizedOsmChunk {
  if (!data || !Array.isArray(data.buildings)) return false;
  const total =
    data.buildings.length +
    (data.roads?.length ?? 0) +
    (data.parks?.length ?? 0) +
    (data.waters?.length ?? 0);
  if (total > 0) return true;
  return isOceanOnlyChunk(chunk.col, chunk.row);
}
