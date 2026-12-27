# Road Network Rebuild — Design Plan

Target: make road generation realistic, correct, and ready for future moving vehicles.

Status: **plan only, no code implemented yet.** Pointers checked against `main` at `8c7650f` on 25/12/2026.

---

## 1. Diagnosis of the current system

### 1.1 Vertical "90°" kinks and gaps (terrain bugs)

Where: `src/world/geometry/meshBatch.ts` → `addConformedRoadSegment()` (L293), driven by
`src/world/roads.ts` → `subdividePolylineXZ()` (L204, 3.5 m steps, 48-step cap per OSM edge).

Failure chain, per 3.5 m segment:

1. Each segment samples terrain at left/center/right of **both** ends (`hL0..hR1`) plus three
   midpoints, then collapses each end to `Math.max(hL, hC, hR) + lift`.
2. A "bump hack" (L332–343) then raises **both** ends if the mid cross-section needed more:
   `y0 += bump; y1 += bump`. The same block also drops any segment with
   `minCrossH < 0.25 && Math.max(hC0, hC1) < 0.8` (L332).
3. Because every segment makes these decisions **independently**, adjacent segments disagree by
   meters wherever the terrain input is non-smooth. The terrain inputs are non-smooth by design:
   - `SURFACE_CELL = 8` m bilinear grid (`src/world/terrain/terrainMesh.ts` L24) — coarse steps.
   - Water clamping (`WATER_CLAMP_DEPTH_M` in `src/world/terrain.ts`) forces sharp drops near
     rivers/sea.
   - Landmark pads (`src/world/terrain/pads.ts`, 24 m smoothstep skirt) create cliffs that
     cross-cut streets.
4. Segments dropped at L332 leave gaps mid-road.

Result: staircase profiles that read as vertical "90°" folds, plus holes.

### 1.2 Bridges are deleted, not built

`src/world/roads.ts` L457: `if (r.tunnel || r.bridge) continue;`

Every OSM-tagged bridge road is dropped. Only the 6 hand-modeled Douro bridges exist
(`src/landmarks/bridges/ponte*.ts`, assembled by `buildDouroBridges(terrain, materials)` in
`src/landmarks/bridges.ts`). All viaducts (Freixo approach viaducts, Avenida edifícios
viaduct sections, minor street bridges, Foz footbridges) are holes.

### 1.3 Road classes are cosmetic

`ROAD_SPECS` (`src/world/roads.ts` L68) is only `{ width, color, lift, isCalcada? }`.
Consequences:

- `lanes` is parsed in `src/world/osm/normalize.ts` L291 (`OsmRoad.lanes`, optional string in
  `src/world/osm/types.ts`) but never consumed.
- `layer`, `oneway`, `maxspeed`, `surface`, `bridge` value (yes/viaduct/movable), `tunnel`
  value are not requested by the Overpass query (`buildOverpassQuery`,
  `src/world/osm/normalize.ts` L430) — only boolean `bridge`/`tunnel` survive.
- The query fetches only 15 `highway` values; missing: `footway`, `steps`, `path`, `track`,
  `cycleway`, `motorway_junction`, `road`. Porto's stair streets (`steps`) are a large share of
  its pedestrian network and are invisible today.
- No medians, sidewalks-as-geometry, curbs, guardrails, or markings. Roads and tram ribbons
  z-fight with same-class crossings at identical lift.

### 1.4 No topology → nothing for vehicles to drive on

Roads are independent per-chunk polylines; the only spatial structure is `RoadCorridorIndex`
(`src/world/roads.ts`), a segment bucket grid used for park carving and tree placement. There is
no node/edge graph, no lane centerlines, no connectivity — a vehicle system cannot exist on top
of this.

### 1.5 What already works (keep)

- Worker + transferable `RawGeometryBuffers` pipeline (`src/world/geometry/meshBatch.ts`,
  `src/workers/cityBuilder.worker.ts`).
- Sector grid (4×3) batching + frustum culling.
- Park/plaza/beach terrain-conforming surfaces with road carving (`emitSurfacePolygon`).
- Douro bridge hand models and `LANDMARK_EXCLUSIONS` registry (needed to avoid double decks).
  The registry is derived from `src/landmarks/data/landmarkManifest.ts` via
  `src/landmarks/exclusionsData.ts`; each bridge exclusion carries `deckClearanceY` and lives in
  `src/landmarks/data/bridges/`. Builders are bound by catalog id in
  `src/landmarks/landmarkBuilders.ts`.

---

## 2. Target architecture

One shared processing spine produces two outputs:

```txt
OSM chunks
   │  (extended tags: layer, oneway, lanes, maxspeed, bridge value, surface)
   ▼
roadNetwork.ts ── graph build (nodes = shared endpoints, ways split at junctions)
   │
   ▼
profile.ts ── per-way: uniform resample → plan smoothing → Y profile
   │           (terrain sample → moving average → per-class grade limiter)
   │           bridges: spline profile anchored to approach terrain
   │
   ├──► A. Rendering: crossSection.ts + meshBatch (ribbons, sidewalks, decks, piers)
   │        + intersection patches + procedural markings shader
   │
   └── B. TrafficNetwork transferable buffer (lane paths, speeds, oneway, connectivity)
            → future vehicle runtime consumes as-is
```

---

## 3. Phases

### Phase 1 — Data foundation (small, no visual change)

**Files:** `src/world/osm/normalize.ts` (`buildOverpassQuery` L430, road parsing L283–297),
`src/world/osm/types.ts` (`OsmRoad` L27–34, `OsmRailway` L36–41).

1. Extend the Overpass highway regex with `footway|steps|path|track|cycleway|motorway_junction|road`.
2. Persist on `OsmRoad`:
   - `layer: number` (default 0) — stacking order for overpasses.
   - `oneway: boolean` / `onewayReverse: boolean` (`oneway=-1`).
   - `lanes: number` (parsed, fallback by class).
   - `maxspeed: number | null` (parse `xx` and `XX mph`).
   - `bridge: string` (`'' | 'yes' | 'viaduct' | 'movable' | ...`).
   - `tunnel: string` (same).
   - `surface: string` (asphalt, cobblestone, sett — Porto center is largely calçada/sett).
   - `service: string` (parking_aisle, driveway → can be skipped or thinned).
3. Same for `OsmRailway` (layer, bridge, tunnel).
4. Cache version bump for `src/world/osm/cache.ts` (IndexedDB schema v4, DB name
   `porto-3d-osm-v4`) + pre-baked JSON regen, since normalized shape changes.

### Phase 2 — Profile engine (kills the 90° bugs; biggest visual win)

**New file:** `src/world/roads/profile.ts`. **Rework:** `subdividePolylineXZ` usage in
`src/world/roads.ts`; `addConformedRoadSegment` in `meshBatch.ts`.

Per way:

1. **Uniform resample** in XZ at adaptive step (2 m residential, 3 m motorway; no 48-step cap).
2. **Plan smoothing**: 1–2 Chaikin iterations (or Catmull-Rom resample) so corners are arcs, not
   polyline elbows. Fillet radius by class (motorway 60 m, primary 25 m, residential 8 m).
3. **Y profile**:
   - Terrain sample at each centerline point.
   - Moving average, window ≈ 15–25 m (odd count).
   - **Grade limiter** per class: clamp `|Δy/Δx|` to max grade (residential 12%, secondary 10%,
     primary 8%, motorway 6%). Iterate forward/backward passes until stable. This is the actual
     fix: terrain noise steeper than a buildable road grade gets absorbed instead of reproduced.
   - Force endpoints to raw terrain (so ways join their neighbors).
4. **Bridge profile**: do NOT sample terrain along the span. Fit a Catmull-Rom spline through the
   OSM points with Y at anchors = terrain at the two approach points; interior Y = spline.
5. `addConformedRoadSegment` replacement takes the precomputed profile point (one Y per
   cross-section). Delete `Math.max(hL,hC,hR)` and the bump hack. Keep the skirt/embankment
   logic, driven by `profileY - terrainY` sign (embankment slope 1:2, retaining wall when slope
   would exceed ~1:1.5 or space is tight).

Acceptance: no vertical folds across pad skirts or water clamps; no mid-road gaps; profiles
within grade limits per class.

### Phase 3 — Real cross-sections + markings (realism)

**Files:** `src/world/roads.ts` (`ROAD_SPECS` → cross-section table), `meshBatch.ts` (new
`addRoadCrossSection`), road material (markings shader).

1. `RoadSpec` becomes:

```ts
interface RoadSpec {
  lanes: number;          // default per class, overridden by OSM lanes
  laneWidth: number;      // motorway 3.7, primary 3.4, residential 2.8
  shoulder: number;       // motorway 2.5, primary 0.5, residential 0
  sidewalk: { width: number; height: number } | null;  // Porto calcada 1.8–2.5 m wide, 0.13 m curb
  median: number;         // motorway/trunk 2–3 m, else 0
  markings: 'dashed-center' | 'dual-carriageway' | 'none';
  material: 'asphalt' | 'sett' | 'calcada';
}
```

1. Emit per way (single draw per material, per sector):
   - Asphalt ribbon across full carriageway; sidewalk ribbons as separate raised strips with
     curb drop (reuse existing calcada material).
   - Guardrails (motorway/trunk/primary over embankment > 2 m) as thin instanced walls.
2. **Procedural markings shader** on the road material using the UVs already emitted
   (`uSpan` across, `vLen` along): center dash line, solid edge lines, lane dashes when
   `lanes > 2`, subtle wear/patch noise. Zero extra geometry; per-class dash period via
   vertex attribute or material variant.
3. Footways/steps: thin calcada ribbons; `steps` rendered as stair-step skirt strips (Porto
   flavor, cheap).
4. Tram/light_rail: twin-rail UV pattern on the existing ribbon instead of flat brown.

### Phase 4 — Graph, intersections, bridges, layering

**New file:** `src/world/roads/network.ts`.

1. **Graph build**: hash endpoints (grid-bucketed, tolerance ~0.5 m) → nodes; split ways at
   nodes of degree ≥ 3. Store per-node: position (3D from profile), incident edges.
2. **Intersection patches**: at each degree ≥ 3 node, emit a rounded polygon (radius =
   max incident half-width + 1 m) at `max(incident lift) + 0.02`. Ends z-fighting between
   overlapping ribbons; roundabouts emerge from OSM circle ways + patches.
3. **Layering**: sort ribbons by (`layer`, `bridge`?) into render groups; vertical offset
   `ΔY = layer * 4 m` heuristic when ways overlap in XZ but differ in `layer` (Freixo viaduct
   over surface streets).
4. **Bridge decks**: `bridge !== ''` ways render as deck ribbons (Phase 2 spline profile) with:
   deck thickness (0.6–1.2 m by class), parapets both sides, instanced piers every 25–30 m where
   `deckY - terrainY > 3`, abutment boxes where deck meets terrain. Clip decks inside hand-modeled
   Douro bridge envelopes via `LANDMARK_EXCLUSIONS` (`src/landmarks/exclusionsData.ts`, derived
   from `src/landmarks/data/landmarkManifest.ts`) and the `deckClearanceY` value in each
   `src/landmarks/data/bridges/*.ts` entry, to avoid doubles.
5. **Tunnels**: still skip geometry; optionally short portal frames at both ends.

### Phase 5 — Traffic-ready network export

**New file:** `src/world/traffic/networkData.ts` (pure, transferable — runs in the existing
worker pass).

From the Phase 4 graph, for each directed lane:

```ts
interface TrafficNetworkBuffer {
  lanePaths: Float32Array;   // flattened [x,y,z ...] per lane polyline + offsets table
  laneMeta: Float32Array;    // [classId, speedKmh, oneway, edgeId, ...] per lane
  nodes: Float32Array;       // junction positions
  connectivity: Uint32Array; // node → incoming/outgoing lane indices
}
```

- Lane geometry = profile centerline offset by `(laneIndex - (lanes-1)/2) * laneWidth`.
- Speed = `maxspeed` else class default (motorway 100, primary 50, residential 30…).
- Direction = `oneway` else bidirectional (two directed lanes).
- This is data-only: no runtime yet. Future vehicle runtime (InstancedMesh + path following +
  car-following spacing; intersection yielding via connectivity) plugs in without re-touching OSM.

---

## 4. Sequencing and risk

| Phase | Effort | Visual impact | Risk |
| --- | --- | --- | --- |
| 1 Data | S | none (enabler) | cache invalidation — bump versions |
| 2 Profile | M | **high** — fixes 90° + gaps | grade limiter tuning; anchor seams between ways |
| 3 Cross-sections | M | high — class legibility | draw-call budget; keep 1 draw/material/sector |
| 4 Graph+bridges | L | medium-high | intersection patch overlap order; Douro deck clipping |
| 5 Traffic data | M | none (enabler) | low — pure data |

Recommended order: 1 → 2 → 3 → 4 → 5. Phases 2 and 3 are independently shippable; 4 needs 2;
5 needs 4. All heavy work stays in `cityBuilder.worker.ts` with transferable buffers, so the
main thread cost is unchanged.

## 5. Non-goals for v1

- Polygon-union intersection meshing (Mapbox-style exact junction polygons) — patches are enough
  at this camera range; revisit only if patches visibly fail at street level.
- Animated traffic AI (separate follow-up project consuming Phase 5 output).
- Per-lane turn restrictions / `turn:lanes`.
