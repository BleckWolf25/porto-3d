# Porto 1:1

A 1:1 scale 3D replica of Porto, Portugal built with Svelte 5, Threlte and Three.js (`LiDAR` terrain + `OpenStreetMap` data). Runs in the browser.

## Project Layout

| Path | Responsibility |
| --- | --- |
| `src/components` | `PortoScene.svelte` viewport, lighting and sky, `HudOverlay.svelte` layers, landmark catalog, inspect tools and shortcuts |
| `src/world` | Terrain mesh, `OpenStreetMap` buildings, roads, parks, Douro River and Atlantic water, procedural materials |
| `src/world/osm` | Overpass normalization, chunk cache, water stitching, `OSM` tag parsing |
| `src/landmarks` | 30 hand-made landmarks in four districts (`bridges`, `center`, `boavistaFoz`, `gaia`); builders and `three`-free data stay in two trees |
| `src/workers` | `cityBuilder.worker.ts` city mesh build off the main thread with transferable buffers |
| `src/state` | Device quality profile and framework-free view state helpers |
| `public/data` | Baked `DGT LiDAR` DEM (1440×960) and 24 `OpenStreetMap` spatial chunks |
| `scripts` | Offline data baker (`fetch-porto-data.ts`) and terrain accuracy audit (`terrain-audit.ts`) |
| `docs` | Design notes and architecture decision records |

## Keybindings

| Shortcut | Action |
| --- | --- |
| `1` – `8` | Fly to a camera preset |
| `L` | Toggle Full city / Landmarks only |
| `I` | Open or close the Inspect drawer |
| `H` | Hide or show the HUD |
| `R` | Reset the camera |
| `Esc` | Clear landmark isolation or close the open drawer |

## Building & Verification

```sh
bun install
bun run check
bun run lint
bun run typecheck
bun run terrain-audit
bun run build
bun run dev
```

To refresh the baked data, run `bun run fetch-data --force`. To force a quality profile, add `?quality=low` or `?quality=high` to the page URL.
