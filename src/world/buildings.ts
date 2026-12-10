/**
 * @file buildings.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Barrel exports for Porto OSM building deduplication and 3D mesh synthesis.
 *
 * @description
 * Exposes BuildingSpatialDedupe, per-chunk buildBuildingsChunk, and the global cross-chunk
 * merged builder buildMergedCityBuildings.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */

// ---------- PUBLIC API / EXPORTS

export { BuildingSpatialDedupe } from './buildings/dedupe.ts';
export {
  buildBuildingsChunk,
  buildMergedCityBuildings,
  type BuildingsChunkResult,
} from './buildings/buildBuildingsChunk.ts';
