/**
 * @file cityViewState.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Pure state management and UI formatting utilities for the Porto 1:1 viewport.
 *
 * @description
 * Provides framework-agnostic defaults, visibility resolution for Hand-Made 3D Models Only
 * mode, lighting parameter clamping, landmark catalog search filtering, coordinate formatting,
 * and tile progress calculations so UI state logic is deterministically unit-testable.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry } from '../landmarks/exclusionsData.ts';
import type { LayerKey, LayersState, LightingConfig, SceneDiagnostics, ViewMode } from '../types.ts';

// ---------- CONSTANTS

export const DEFAULT_LAYERS_STATE: LayersState = {
  landmarks: true,
  buildings: true,
  roads: true,
  parks: true,
  terrain: true,
  water: true,
};

export const DEFAULT_LIGHTING_CONFIG: LightingConfig = {
  sunElevationDeg: 29,
  sunAzimuthDeg: 232,
  wireframe: false,
};

export const DEFAULT_DIAGNOSTICS: SceneDiagnostics = {
  triangles: 0,
  drawCalls: 0,
  geometries: 0,
  textures: 0,
  buildingsCount: 0,
  waterPolygonsCount: 0,
  landmarksCount: 0,
  skippedDuplicates: 0,
  demSource: 'Initializing',
  generationTimeMs: 0,
};

// ---------- PUBLIC API / EXPORTS

export function resolveEffectiveLayerVisibility(layers: LayersState, viewMode: ViewMode): LayersState {
  if (viewMode === 'landmarks-only') {
    return {
      landmarks: true,
      buildings: false,
      roads: false,
      parks: false,
      terrain: false,
      water: false,
    };
  }
  return { ...layers };
}

export function toggleLayerState(layers: LayersState, key: LayerKey, visible: boolean): LayersState {
  return { ...layers, [key]: visible };
}

export function toggleViewMode(mode: ViewMode): ViewMode {
  return mode === 'city' ? 'landmarks-only' : 'city';
}

export function clampLightingConfig(
  current: LightingConfig,
  patch: Partial<LightingConfig>
): LightingConfig {
  const elevRaw = patch.sunElevationDeg ?? current.sunElevationDeg;
  const azimRaw = patch.sunAzimuthDeg ?? current.sunAzimuthDeg;
  const wireframe = patch.wireframe ?? current.wireframe;
  const sunElevationDeg = Math.max(5, Math.min(85, Number.isFinite(elevRaw) ? elevRaw : current.sunElevationDeg));
  const normalizedAz = ((azimRaw % 360) + 360) % 360;
  const sunAzimuthDeg = Number.isFinite(azimRaw) ? normalizedAz : current.sunAzimuthDeg;
  return { sunElevationDeg, sunAzimuthDeg, wireframe };
}

export function formatCoordinates(lat: number, lon: number, elev: number): string {
  const latStr = `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lonStr} | ${Math.round(elev)} m`;
}

export function computeProgressPercent(
  completedTiles: number,
  failedCount: number,
  totalTiles: number
): number {
  if (totalTiles <= 0) return 0;
  const pct = Math.round(((completedTiles + failedCount) / totalTiles) * 100);
  return Math.max(0, Math.min(100, pct));
}

export function filterLandmarksByQuery(
  entries: LandmarkCatalogEntry[],
  query: string
): LandmarkCatalogEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter(
    (entry) =>
      entry.name.toLowerCase().includes(q) ||
      entry.zone.toLowerCase().includes(q) ||
      entry.id.toLowerCase().includes(q)
  );
}
