# Change Log

All notable changes to this project will be documented in this file.

---

## [0.4.0] - 28/12/2026

### Added

- **DGT LiDAR terrain bake (`public/data`)**: Baked the 10 m DGT LiDAR MDT bare-earth grid (1440×960, CC BY 4.0, Direção-Geral do Território) as `dem-lidar.json`, and refreshed all 24 `OpenStreetMap` spatial tiles with richer tags.
- **Mobile and low-power profile (`src/state`)**: `deviceProfile.ts` detects phones and low-memory devices and caps pixel ratio, MSAA, shadow map, and procedural texture size; override with `?quality=low|high`. Low-power devices build a lite city mesh.
- **Terrain accuracy audit (`scripts`)**: `terrain-audit.ts` ray-casts the 8 m surface mesh against `TerrainSystem.sampleElevation`, stress-tests 2,500 random building footprints, and checks LiDAR control points.
- **Vercel deployment config (`vercel.json`)**: Bun install and build commands, immutable asset cache headers, and a one-day cache with stale-while-revalidate for city data.
- **Architecture decision records (`docs/adr`)**: ADR 0001 records why landmark builders and landmark data stay in two trees.
- **LLM export script (`scripts`)**: `exportForLLMs.sh` bundles `src/` and `scripts/` into one markdown file.

### Changed

- **Terrain, road network, and buildings rebuild (`src/world`)**: new 8 m surface mesh from the LiDAR grid, smoother riverbank slopes, one shared height profile per road way instead of per-segment bumps, and richer building finishes.
- **Landmark data pipeline (`src/landmarks`)**: one manifest lists every landmark once and drives the catalog, exclusion footprints, and district groups; the data tree stays free of `three` imports so the worker can load exclusions.
- **Render cost cuts (`src/world`, `src/components`)**: shared geometry, cheaper terrain, park, road, tree, river, and building draws, lazy district builds, merged static landmark meshes, GPU anisotropy, precompiled shaders, and throttled sky updates.
- **Sky environment (`src/components`)**: own `PMREMGenerator` environment from the `Sky` shader; removed the cube render target that logged lazy-mipmap warnings.
- **River water material (`src/world`)**: higher roughness, lower environment intensity, lower normal scale, and a larger UV tile to cut sky glare and visible tiling.
- **House style (`package.json`, `vite.config.ts`)**: added `clean-run` and `check-coverage` scripts, split `three` and Svelte vendor chunks, and raised the chunk size warning limit.

### Fixed

- **Duplicate bridge decks (`src/landmarks`)**: clip generated decks inside hand-made bridge envelopes by `deckClearanceY`, and restore landmark picking in the viewport.
- **Mobile header overlap (`src/components`)**: hide the header under open drawers and fit the toolbar on narrow phones.
- **Deployment rewrite (`vercel.json`)**: removed the catch-all rewrite that shadowed static assets and data.
- **WebGL context lost on probe (`src/state`)**: `isWebGLAvailable()` no longer calls `loseContext()`, so the console stays clean.
- **Shadow bias on full city view (`src/components`)**: raised `normalBias` to one shadow texel for the 1200 m shadow frustum to stop dotted self-shadow acne.
- **Environment lighting (`src/components`)**: fixed the environment lighting no-op and tuned shadows and water reflections.

## [0.3.0] - 25/12/2026

### Added

- **Complete landmark roster (`src/landmarks`)**: finished the 30 hand-made landmarks across four districts: 6 Douro bridges, 14 in the city center, 7 in Boavista and Foz, and 3 in Vila Nova de Gaia.
- **Landmark catalog and isolation (`src/landmarks`, `src/components`)**: viewport landmark picking, catalog search, and isolate-one-landmark mode with a tighter shadow frustum.
- **Vignette post effect (`src/components`)**: subtle screen vignette over the 3D viewport.

### Changed

- **Landmark builders refactor (`src/landmarks`)**: aligned file, export, id, and zone names with the catalog; shared texture helpers in `canvasUtils`; one texture palette seam per landmark.
- **Manifest-driven exclusions (`src/landmarks`)**: `landmarkManifest.ts` lists every landmark once and drives catalog entries, exclusion footprints, and district aggregators.
- **River water rework (`src/world`)**: new river surface geometry and wave textures, with a slow normal-map animation.
- **Render cost cuts (`src/world`)**: cut terrain, park, road, tree, river, and building draw cost; shared geometry; merged static landmark meshes; lazy district builds; GPU anisotropy; precompiled shaders.

## [0.2.0] - 23/12/2026

### Added

- **Center landmarks (`src/landmarks`)**: Igreja do Carmo, Palácio da Bolsa, Alfândega Nova, Estação de São Bento, Câmara Municipal, Igreja de São Francisco, Mercado do Bolhão, Capela das Almas, Igreja de Santo Ildefonso, Livraria Lello, and Hospital de Santo António.
- **Boavista and Foz landmarks (`src/landmarks`)**: Casa da Música, Estádio do Dragão, Rotunda da Boavista, Pavilhão Rosa Mota, Castelo do Queijo, Forte de São João Baptista, and Farolim de Felgueiras.
- **Gaia landmarks (`src/landmarks`)**: Serra do Pilar, Caves do Vinho do Porto, and Teleférico de Gaia.
- **City loader (`src/world`, `src/workers`)**: `cityLoader.ts` with Web Worker support for terrain and landmark management.

### Fixed

- **Bolhão model (`src/landmarks`)**: overhauled the Mercado do Bolhão model after the first draft.

## [0.1.0] - 29/11/2026

### Added

- **First prototype (`src`)**: Svelte 5, Threlte, and Three.js viewport for the Porto 1:1 model.
- **First landmarks (`src/landmarks`)**: Sé Catedral, Torre dos Clérigos, and Paço Episcopal models.
- **Material and cache management (`src/world`)**: shared material cache and chunk cache with an expiration check.
