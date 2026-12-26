<!--
  @file HudOverlay.svelte

  @version 1.1.0
  @author BleckWolf25
  @license MIT

  @summary Architectural viewport HUD, layer switcher, landmark inspector, and scene diagnostics.

  @description
  Provides a streamlined telemetry card with Full City vs. Landmarks-Only mode toggle,
  collapsible popover tools (Layers, Landmarks catalog with isolation support, and Inspect
  diagnostics/lighting controls), keyboard shortcuts (1-8 presets, H hide UI, L landmarks mode,
  I inspect, R reset camera), and a responsive camera preset strip. Marks the header and
  toolbar while a drawer is open so phones can hide the header under the drawer.

  @since 09/12/2026
  @updated 26/12/2026
-->
<script lang="ts">
  // ---------- IMPORTS
  import type { CameraPreset, LandmarkCatalogEntry } from '../landmarks/landmarkRegistry.ts';
  import { filterLandmarksByQuery } from '../state/cityViewState.ts';
  import type {
    LayerKey,
    LayersState,
    LightingConfig,
    SceneDiagnostics,
    ViewMode,
  } from '../types.ts';

  // ---------- TYPES
  type DrawerTab = 'layers' | 'landmarks' | 'inspect' | null;

  interface Props {
    demStatus: string;
    osmStatus: string;
    progressPct: number;
    coordsText: string;
    hasFailedTiles: boolean;
    hudCollapsed: boolean;
    activePresetId: string;
    viewMode: ViewMode;
    isolatedLandmarkId: string | null;
    layersVisible: LayersState;
    lightingConfig: LightingConfig;
    diagnostics: SceneDiagnostics;
    presets: CameraPreset[];
    landmarks: LandmarkCatalogEntry[];
    onToggleHud: () => void;
    onToggleViewMode: () => void;
    onSelectPreset: (presetId: string) => void;
    onSelectLandmark: (landmarkId: string, isolate: boolean) => void;
    onClearIsolation: () => void;
    onToggleLayer: (name: LayerKey, visible: boolean) => void;
    onUpdateLighting: (patch: Partial<LightingConfig>) => void;
    onResetView: () => void;
    onRetryTiles: () => void;
  }

  // ---------- PROPS & STATE
  const {
    demStatus,
    osmStatus,
    progressPct,
    coordsText,
    hasFailedTiles,
    hudCollapsed,
    activePresetId,
    viewMode,
    isolatedLandmarkId,
    layersVisible,
    lightingConfig,
    diagnostics,
    presets,
    landmarks,
    onToggleHud,
    onToggleViewMode,
    onSelectPreset,
    onSelectLandmark,
    onClearIsolation,
    onToggleLayer,
    onUpdateLighting,
    onResetView,
    onRetryTiles,
  }: Props = $props();

  // Phones start with the drawer closed so the map is clear on first view.
  let activeDrawer = $state<DrawerTab>(
    typeof window !== 'undefined' && window.innerWidth <= 720 ? null : 'layers'
  );
  let landmarkQuery = $state('');
  let isolateOnJump = $state(false);

  const filteredLandmarks = $derived(filterLandmarksByQuery(landmarks, landmarkQuery));
  const isolatedEntry = $derived(
    isolatedLandmarkId ? landmarks.find((l) => l.id === isolatedLandmarkId) ?? null : null
  );

  // ---------- HELPER FUNCTIONS
  function toggleDrawer(tab: Exclude<DrawerTab, null>): void {
    activeDrawer = activeDrawer === tab ? null : tab;
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (event.key === 'Escape') {
        (document.activeElement as HTMLElement).blur();
      }
      return;
    }

    if (event.key === 'h' || event.key === 'H') {
      onToggleHud();
    } else if (event.key === 'l' || event.key === 'L') {
      onToggleViewMode();
    } else if (event.key === 'i' || event.key === 'I') {
      toggleDrawer('inspect');
    } else if (event.key === 'r' || event.key === 'R') {
      onResetView();
    } else if (event.key === 'Escape') {
      if (isolatedLandmarkId) {
        onClearIsolation();
      } else {
        activeDrawer = null;
      }
    } else if (/^[1-8]$/.test(event.key)) {
      const idx = Number(event.key) - 1;
      if (presets[idx]) {
        onSelectPreset(presets[idx].id);
      }
    }
  }
</script>

<!-- ---------- GLOBAL KEYBOARD SHORTCUTS ---------- -->

<svelte:window onkeydown={handleKeydown} />

<!-- ---------- TELEMETRY & VIEW MODE PANEL ---------- -->

{#if !hudCollapsed}
  <header class="hud-top-left" class:drawer-open={activeDrawer !== null} aria-label="City model status">
    <div class="hud-title-row">
      <h1>Porto 1:1</h1>
      <div class="mode-switch" role="group" aria-label="Viewport render mode">
        <button
          type="button"
          class="mode-btn"
          class:active={viewMode === 'city'}
          aria-pressed={viewMode === 'city'}
          onclick={() => {
            if (viewMode !== 'city') onToggleViewMode();
          }}
        >
          Full city
        </button>
        <button
          type="button"
          class="mode-btn"
          class:active={viewMode === 'landmarks-only'}
          aria-pressed={viewMode === 'landmarks-only'}
          title="Hide all procedural city geometry (L)"
          onclick={() => {
            if (viewMode !== 'landmarks-only') onToggleViewMode();
          }}
        >
          Landmarks only
        </button>
      </div>
    </div>
    <p class="hud-subtitle">Porto, Vila Nova de Gaia, and Boavista at 1 m scale</p>

    <div class="status-grid">
      <div class="status-row">
        <span class="status-label">Terrain</span>
        <span class="status-value">{demStatus}</span>
      </div>
      <div class="status-row">
        <span class="status-label">Urban fabric</span>
        <span class="status-value">{osmStatus}</span>
      </div>
      <div class="status-row">
        <span class="status-label">Target</span>
        <span class="status-value mono">{coordsText}</span>
      </div>
    </div>

    {#if progressPct < 100}
      <div class="progress-track" aria-hidden="true">
        <div class="progress-fill" style:width={`${progressPct}%`}></div>
      </div>
    {/if}

    {#if isolatedEntry}
      <div class="isolation-banner">
        <span>Isolating {isolatedEntry.name}</span>
        <button type="button" class="btn-secondary" onclick={onClearIsolation}>
          Show all landmarks
        </button>
      </div>
    {/if}

    {#if hasFailedTiles}
      <div class="action-row">
        <button type="button" class="btn-secondary" onclick={onRetryTiles}>
          Retry failed tiles
        </button>
      </div>
    {/if}
  </header>
{/if}

<!-- ---------- UTILITY TOOLS & DRAWERS ---------- -->

<aside class="hud-top-right" class:drawer-open={activeDrawer !== null} aria-label="Viewport tools and layers">
  <div class="toolbar-row">
    {#if !hudCollapsed}
      <button
        type="button"
        class="btn-icon"
        class:active={activeDrawer === 'layers'}
        aria-expanded={activeDrawer === 'layers'}
        onclick={() => toggleDrawer('layers')}
      >
        Layers
      </button>
      <button
        type="button"
        class="btn-icon"
        class:active={activeDrawer === 'landmarks'}
        aria-expanded={activeDrawer === 'landmarks'}
        onclick={() => toggleDrawer('landmarks')}
      >
        Landmarks
      </button>
      <button
        type="button"
        class="btn-icon"
        class:active={activeDrawer === 'inspect'}
        aria-expanded={activeDrawer === 'inspect'}
        title="Diagnostics and sun inspector (I)"
        onclick={() => toggleDrawer('inspect')}
      >
        Inspect
      </button>
    {/if}

    <button
      type="button"
      class="btn-icon"
      aria-expanded={!hudCollapsed}
      title="Toggle overlay (H)"
      onclick={onToggleHud}
    >
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M2 8s2.4-4 6-4 6 4 6 4-2.4 4-6 4-6-4-6-4Z" stroke="currentColor" stroke-width="1.4" />
        <circle cx="8" cy="8" r="1.8" stroke="currentColor" stroke-width="1.4" />
      </svg>
      <span>{hudCollapsed ? 'Show UI' : 'Hide UI'}</span>
    </button>
  </div>

  {#if !hudCollapsed && activeDrawer === 'layers'}
    <div class="drawer-panel">
      <div class="panel-heading">Scene layers</div>

      {#if viewMode === 'landmarks-only'}
        <p class="drawer-note">
          Landmarks-only mode is hiding procedural terrain, water, buildings, roads, and parks.
        </p>
      {/if}

      <label class="toggle-item">
        <input
          type="checkbox"
          checked={viewMode === 'landmarks-only' ? true : layersVisible.landmarks}
          disabled={viewMode === 'landmarks-only'}
          onchange={(e) => onToggleLayer('landmarks', e.currentTarget.checked)}
        />
        <span>Hand-made 3D landmarks ({landmarks.length})</span>
      </label>
      <label class="toggle-item" class:disabled={viewMode === 'landmarks-only'}>
        <input
          type="checkbox"
          checked={layersVisible.buildings}
          disabled={viewMode === 'landmarks-only'}
          onchange={(e) => onToggleLayer('buildings', e.currentTarget.checked)}
        />
        <span>OSM buildings (1:1 footprints)</span>
      </label>
      <label class="toggle-item" class:disabled={viewMode === 'landmarks-only'}>
        <input
          type="checkbox"
          checked={layersVisible.roads}
          disabled={viewMode === 'landmarks-only'}
          onchange={(e) => onToggleLayer('roads', e.currentTarget.checked)}
        />
        <span>Roads, metro, and rail beds</span>
      </label>
      <label class="toggle-item" class:disabled={viewMode === 'landmarks-only'}>
        <input
          type="checkbox"
          checked={layersVisible.parks}
          disabled={viewMode === 'landmarks-only'}
          onchange={(e) => onToggleLayer('parks', e.currentTarget.checked)}
        />
        <span>Parks and trees</span>
      </label>
      <label class="toggle-item" class:disabled={viewMode === 'landmarks-only'}>
        <input
          type="checkbox"
          checked={layersVisible.terrain}
          disabled={viewMode === 'landmarks-only'}
          onchange={(e) => onToggleLayer('terrain', e.currentTarget.checked)}
        />
        <span>Terrarium DEM terrain</span>
      </label>
      <label class="toggle-item" class:disabled={viewMode === 'landmarks-only'}>
        <input
          type="checkbox"
          checked={layersVisible.water}
          disabled={viewMode === 'landmarks-only'}
          onchange={(e) => onToggleLayer('water', e.currentTarget.checked)}
        />
        <span>Douro River and Atlantic</span>
      </label>
    </div>
  {/if}

  {#if !hudCollapsed && activeDrawer === 'landmarks'}
    <div class="drawer-panel landmarks-drawer">
      <div class="panel-heading">Hand-made landmarks</div>
      <input
        type="search"
        class="search-input"
        placeholder="Filter landmarks or zones..."
        aria-label="Filter hand-made landmarks"
        bind:value={landmarkQuery}
      />

      <label class="toggle-item">
        <input type="checkbox" bind:checked={isolateOnJump} />
        <span>Isolate model on selection</span>
      </label>

      <div class="landmark-list" role="list">
        {#each filteredLandmarks as item (item.id)}
          <button
            type="button"
            class="landmark-item"
            class:selected={isolatedLandmarkId === item.id}
            onclick={() => onSelectLandmark(item.id, isolateOnJump || viewMode === 'landmarks-only')}
          >
            <span class="landmark-name">{item.name}</span>
            <span class="landmark-zone">{item.zone}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}

  {#if !hudCollapsed && activeDrawer === 'inspect'}
    <div class="drawer-panel inspect-drawer">
      <div class="panel-heading">Scene diagnostics</div>
      <div class="diag-grid">
        <div class="status-row">
          <span class="status-label">Triangles</span>
          <span class="status-value mono">{diagnostics.triangles.toLocaleString()}</span>
        </div>
        <div class="status-row">
          <span class="status-label">Draw calls</span>
          <span class="status-value mono">{diagnostics.drawCalls.toLocaleString()}</span>
        </div>
        <div class="status-row">
          <span class="status-label">Buildings</span>
          <span class="status-value mono">{diagnostics.buildingsCount.toLocaleString()}</span>
        </div>
        <div class="status-row">
          <span class="status-label">Water polygons</span>
          <span class="status-value mono">{diagnostics.waterPolygonsCount.toLocaleString()}</span>
        </div>
        <div class="status-row">
          <span class="status-label">Deduped shells</span>
          <span class="status-value mono">{diagnostics.skippedDuplicates.toLocaleString()}</span>
        </div>
        <div class="status-row">
          <span class="status-label">Build pass</span>
          <span class="status-value mono">{diagnostics.generationTimeMs} ms</span>
        </div>
      </div>

      <div class="panel-heading">Sun and shading</div>
      <label class="slider-item">
        <span>Sun elevation ({Math.round(lightingConfig.sunElevationDeg)} deg)</span>
        <input
          type="range"
          min="5"
          max="85"
          step="1"
          value={lightingConfig.sunElevationDeg}
          oninput={(e) => onUpdateLighting({ sunElevationDeg: Number(e.currentTarget.value) })}
        />
      </label>
      <label class="slider-item">
        <span>Sun azimuth ({Math.round(lightingConfig.sunAzimuthDeg)} deg)</span>
        <input
          type="range"
          min="0"
          max="359"
          step="1"
          value={lightingConfig.sunAzimuthDeg}
          oninput={(e) => onUpdateLighting({ sunAzimuthDeg: Number(e.currentTarget.value) })}
        />
      </label>
      <label class="toggle-item">
        <input
          type="checkbox"
          checked={lightingConfig.wireframe}
          onchange={(e) => onUpdateLighting({ wireframe: e.currentTarget.checked })}
        />
        <span>Wireframe overlay</span>
      </label>

      <div class="drawer-actions">
        <button type="button" class="btn-secondary" onclick={onResetView}>
          Reset camera (R)
        </button>
      </div>

      <p class="shortcuts-hint">
        Shortcuts: 1-8 presets, L landmarks-only, I inspect, R reset, H hide UI
      </p>
    </div>
  {/if}
</aside>

<!-- ---------- CAMERA PRESET STRIP ---------- -->

{#if !hudCollapsed}
  <nav class="hud-bottom" aria-label="Landmark camera presets">
    <div class="preset-strip">
      {#each presets as preset, idx (preset.id)}
        <button
          type="button"
          class="preset-btn"
          class:active={preset.id === activePresetId}
          title={`Shortcut ${idx + 1}`}
          onclick={() => onSelectPreset(preset.id)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  </nav>
{/if}
