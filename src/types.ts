/**
 * @file types.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Shared application TypeScript contracts for layers, view modes, diagnostics, and scene API.
 *
 * @description
 * Defines the canonical layer keys, view modes (city vs landmarks-only inspection), lighting
 * inspector controls, live WebGL/generation diagnostics payloads, and imperative scene API
 * shared between App.svelte, HudOverlay.svelte, PortoScene.svelte, and state helpers.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */

// ---------- TYPES

export type LayerKey = 'landmarks' | 'buildings' | 'roads' | 'parks' | 'terrain' | 'water';

export type LayersState = Record<LayerKey, boolean>;

export type ViewMode = 'city' | 'landmarks-only';

export interface LightingConfig {
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  wireframe: boolean;
}

export interface SceneDiagnostics {
  triangles: number;
  drawCalls: number;
  geometries: number;
  textures: number;
  buildingsCount: number;
  waterPolygonsCount: number;
  landmarksCount: number;
  skippedDuplicates: number;
  demSource: string;
  generationTimeMs: number;
}

export interface PortoSceneApi {
  flyToPreset: (presetId: string) => void;
  flyToLandmark: (landmarkId: string, isolate?: boolean) => void;
  setIsolatedLandmark: (landmarkId: string | null) => void;
  resetView: () => void;
  retryFailedTiles: () => void;
  updateLighting: (config: LightingConfig) => void;
}

export interface OsmProgressPayload {
  totalBuildings: number;
  completedTiles: number;
  failedCount: number;
  totalTiles: number;
  phaseLabel?: string;
}
