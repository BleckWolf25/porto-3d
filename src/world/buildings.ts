/**
 * @file buildings.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Barrel exports for Porto OSM building deduplication and 3D mesh synthesis.
 *
 * @description
 * Exposes BuildingSpatialDedupe, per-chunk buildBuildingsChunk, global cross-chunk merged
 * builder buildMergedCityBuildings, and worker-safe sector buffer builders.
 *
 * @since 09/12/2026
 * @updated 10/12/2026
 */

// ---------- PUBLIC API / EXPORTS

export { BuildingSpatialDedupe } from './buildings/dedupe.ts';
export {
  assembleBuildingSectorsFromBuffers,
  buildBuildingsChunk,
  buildCityBuildingsBuffers,
  buildMergedCityBuildings,
  type BuildingSectorBuffers,
  type BuildingsChunkResult,
  type CityBuildingsBufferResult,
} from './buildings/buildBuildingsChunk.ts';
