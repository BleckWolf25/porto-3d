<!--
  @file App.svelte

  @version 1.4.0
  @author BleckWolf25
  @license MIT

  @summary Root Svelte 5 application shell linking the Threlte 3D viewport and HUD controls.

  @description
  Maintains top-level reactive state for layer visibility, Hand-Made 3D Models Only view mode,
  landmark isolation, lighting inspection parameters, live coordinates, tile loading progress,
  and WebGL scene diagnostics.

  @since 09/12/2026
  @updated 26/12/2026
-->
<script lang="ts">
  // ---------- IMPORTS
  import * as THREE from 'three';
  import { Canvas } from '@threlte/core';
  import PortoScene from './components/PortoScene.svelte';
  import HudOverlay from './components/HudOverlay.svelte';
  import { CAMERA_PRESETS, LANDMARK_CATALOG } from './landmarks/landmarkRegistry.ts';
  import { getDeviceProfile, isWebGLAvailable } from './state/deviceProfile.ts';
  import {
    DEFAULT_DIAGNOSTICS,
    DEFAULT_LAYERS_STATE,
    DEFAULT_LIGHTING_CONFIG,
    clampLightingConfig,
    computeProgressPercent,
    formatCoordinates,
    toggleLayerState,
    toggleViewMode,
  } from './state/cityViewState.ts';
  import type {
    LayerKey,
    LayersState,
    LightingConfig,
    OsmProgressPayload,
    PortoSceneApi,
    SceneDiagnostics,
    ViewMode,
  } from './types.ts';

  // ---------- STATE
  let demStatus = $state('Loading LiDAR elevation...');
  let osmStatus = $state('Queued 24 spatial tiles');
  let progressPct = $state(0);
  let coordsText = $state('41.1399° N, 8.6093° W | 0 m');
  let hasFailedTiles = $state(false);
  let hudCollapsed = $state(false);
  let activePresetId = $state(CAMERA_PRESETS[0].id);
  let viewMode = $state<ViewMode>('city');
  let isolatedLandmarkId = $state<string | null>(null);

  let layersVisible = $state<LayersState>({ ...DEFAULT_LAYERS_STATE });
  let lightingConfig = $state<LightingConfig>({ ...DEFAULT_LIGHTING_CONFIG });
  let diagnostics = $state<SceneDiagnostics>({ ...DEFAULT_DIAGNOSTICS });

  let sceneApi = $state.raw<PortoSceneApi | null>(null);
  let lastTargetUpdate = 0;

  const deviceProfile = getDeviceProfile();
  const webglAvailable = isWebGLAvailable();

  function createPortoRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
    return new THREE.WebGLRenderer({
      canvas,
      antialias: deviceProfile.antialias,
      alpha: true,
      powerPreference: deviceProfile.lowPower ? 'default' : 'high-performance'
    });
  }

  // ---------- EVENT HANDLERS
  function handleTargetMove(lat: number, lon: number, elev: number): void {
    const now = performance.now();
    if (now - lastTargetUpdate < 90) return;
    lastTargetUpdate = now;
    coordsText = formatCoordinates(lat, lon, elev);
  }

  function handleOsmProgress(info: OsmProgressPayload): void {
    progressPct = computeProgressPercent(info.completedTiles, info.failedCount, info.totalTiles);
    hasFailedTiles = info.failedCount > 0;
    if (info.phaseLabel) {
      osmStatus = info.phaseLabel;
    } else if (info.failedCount > 0) {
      osmStatus = `${info.totalBuildings.toLocaleString()} buildings (${info.failedCount} failed)`;
    } else {
      osmStatus = `${info.totalBuildings.toLocaleString()} buildings (${info.completedTiles}/${info.totalTiles} tiles)`;
    }
  }

  function handleSelectPreset(presetId: string): void {
    activePresetId = presetId;
    isolatedLandmarkId = null;
    sceneApi?.flyToPreset(presetId);
  }

  function handleToggleViewMode(): void {
    viewMode = toggleViewMode(viewMode);
    if (viewMode === 'city') {
      isolatedLandmarkId = null;
    }
  }

  function handleSelectLandmark(landmarkId: string, isolate: boolean): void {
    if (isolate) {
      viewMode = 'landmarks-only';
      isolatedLandmarkId = landmarkId;
    }
    sceneApi?.flyToLandmark(landmarkId, isolate);
  }

  function handleClearIsolation(): void {
    isolatedLandmarkId = null;
    sceneApi?.setIsolatedLandmark(null);
  }

  function handleToggleLayer(name: LayerKey, visible: boolean): void {
    layersVisible = toggleLayerState(layersVisible, name, visible);
  }

  function handleUpdateLighting(patch: Partial<LightingConfig>): void {
    lightingConfig = clampLightingConfig(lightingConfig, patch);
    sceneApi?.updateLighting(lightingConfig);
  }

  function handleResetView(): void {
    isolatedLandmarkId = null;
    sceneApi?.resetView();
  }

  function handleRetryTiles(): void {
    sceneApi?.retryFailedTiles();
  }
</script>

<!-- ---------- VIEWPORT ---------- -->

<div class="viewport" aria-label="3D view of Porto, Vila Nova de Gaia, and Boavista">
  {#if webglAvailable}
    <Canvas
      createRenderer={createPortoRenderer}
      shadows={deviceProfile.shadows ? THREE.PCFShadowMap : false}
      toneMapping={THREE.ACESFilmicToneMapping}
      dpr={[1, deviceProfile.maxDpr]}
      renderMode="on-demand"
    >
      <PortoScene
      {layersVisible}
      {viewMode}
      {isolatedLandmarkId}
      {lightingConfig}
      onDemStatus={(label) => {
        demStatus = label;
      }}
      onOsmProgress={handleOsmProgress}
      onTargetMove={handleTargetMove}
      onDiagnostics={(diag) => {
        diagnostics = diag;
      }}
      onLandmarkPick={(landmarkId) => {
        handleSelectLandmark(landmarkId, viewMode === 'landmarks-only');
      }}
      onReady={(api) => {
        sceneApi = api;
      }}
    />
    </Canvas>
  {:else}
    <div class="gl-fallback" role="alert">
      <h1>Porto 1:1</h1>
      <p>This device or browser cannot start WebGL, so the 3D city cannot show.</p>
      <p>Turn on hardware acceleration or try a newer browser.</p>
    </div>
  {/if}
  <div class="vignette" aria-hidden="true"></div>
</div>

<!-- ---------- HUD OVERLAY ---------- -->

<HudOverlay
  {demStatus}
  {osmStatus}
  {progressPct}
  {coordsText}
  {hasFailedTiles}
  {hudCollapsed}
  {activePresetId}
  {viewMode}
  {isolatedLandmarkId}
  {layersVisible}
  {lightingConfig}
  {diagnostics}
  presets={CAMERA_PRESETS}
  landmarks={LANDMARK_CATALOG}
  onToggleHud={() => {
    hudCollapsed = !hudCollapsed;
  }}
  onToggleViewMode={handleToggleViewMode}
  onSelectPreset={handleSelectPreset}
  onSelectLandmark={handleSelectLandmark}
  onClearIsolation={handleClearIsolation}
  onToggleLayer={handleToggleLayer}
  onUpdateLighting={handleUpdateLighting}
  onResetView={handleResetView}
  onRetryTiles={handleRetryTiles}
/>
