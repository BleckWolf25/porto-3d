# ADR 0001: Landmark builders and landmark data stay in two trees

Status: Accepted
Date: 25/12/2026

## Context

Each landmark has a builder at `src/landmarks/<district>/<name>.ts` and a data module at
`src/landmarks/data/<district>/<name>.ts`. Both files use the same basename, but the landmark
lives in two folders.

The split exists because the builder tree imports `three` and the data tree does not. Terrain
pads and OSM building exclusion checks load landmark data inside the worker path. Importing
builders there would pull `three` into that path.

## Decision

Keep the split. Do not move data next to builders.

- The data tree stays free of `three` imports.
- `src/landmarks/data/landmarkManifest.ts` lists every landmark once in district order and
  drives `exclusionsData.ts` and the district aggregators.
- `src/landmarks/landmarkBuilders.ts` binds catalog ids to builders on the `three` side.

## Consequences

- Adding a landmark means one builder file, one data file, one manifest row, and one builder
  registry entry. The exclusion and catalog arrays are derived from the manifest.
- Moving to a single tree later would touch every data import. Do it as one change, not
  partially.
