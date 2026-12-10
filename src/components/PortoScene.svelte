<!--
  @file PortoScene.svelte

  @version 1.0.0
  @author BleckWolf25
  @license MIT

  @summary Core Threlte 3D scene orchestrating Porto terrain, stitched water, landmarks, and city mesh generation.

  @description
  Initializes TerrainSystem, Douro River, and all 28 hand-modeled landmarks immediately,
  streams all 24 spatial OSM tiles with retry recovery, stitches cross-chunk water multipolygons
  to clamp submerged riverbed vertices, merges city buildings and road-subtracted parks globally,
  supports Hand-Made 3D Models Only isolation mode, tunes directional shadow bias to prevent
  terrain acne, and reports real-time WebGL diagnostics.

  @since 09/12/2026
  @updated 09/12/2026
-->
<script lang="ts">
  // ---------- IMPORTS
  import * as THREE from 'three';
  import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
  import { T, useTask, useThrelte } from '@threlte/core';
  import { OrbitControls, Sky } from '@threlte/extras';
  import { getChunkBoundsList, lonLatToXZ, xzToLonLat, type ChunkBounds } from '../geo/projection.ts';
  import { TerrainSystem } from '../world/terrain.ts';
  import { createCityMaterials, type CityMaterials } from '../world/materials.ts';
  import { attachOsmWaterGeometry, createDouroRiverGroup } from '../world/river.ts';
  import { fetchOsmChunk, type NormalizedOsmChunk } from '../world/osmFetcher.ts';
  import { WaterStitcher } from '../world/osm/waterStitcher.ts';
  import { buildMergedCityBuildings } from '../world/buildings.ts';
  import { buildMergedRoadsAndParks } from '../world/roads.ts';
  import { disposeObject3D } from '../world/dispose.ts';
  import {
    CAMERA_PRESETS,
    LANDMARK_CATALOG,
    type CameraPreset,
  } from '../landmarks/landmarkRegistry.ts';
  import { buildDouroBridges } from '../landmarks/bridges.ts';
  import { buildPortoCenterLandmarks } from '../landmarks/portoCenter.ts';
  import { buildBoavistaFozEastLandmarks } from '../landmarks/boavistaFozEast.ts';
  import { buildGaiaLandmarks } from '../landmarks/gaia.ts';
  import { resolveEffectiveLayerVisibility } from '../state/cityViewState.ts';
  import type {
    LayersState,
    LightingConfig,
    OsmProgressPayload,
    PortoSceneApi,
    SceneDiagnostics,
    ViewMode,
  } from '../types.ts';
  import { onMount } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';

  // ---------- TYPES
  interface Props {
    layersVisible: LayersState;
    viewMode: ViewMode;
    isolatedLandmarkId: string | null;
    lightingConfig: LightingConfig;
    onDemStatus?: (label: string) => void;
    onOsmProgress?: (info: OsmProgressPayload) => void;
    onTargetMove?: (lat: number, lon: number, elev: number) => void;
    onDiagnostics?: (diag: SceneDiagnostics) => void;
    onReady?: (api: PortoSceneApi) => void;
  }

  interface TweenState {
    startPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endPos: THREE.Vector3;
    endTarget: THREE.Vector3;
    elapsed: number;
    duration: number;
  }

  // ---------- CONSTANTS
  const SHADOW_HALF = 850;
  const TEXEL_SIZE = (SHADOW_HALF * 2) / 2048;

  // ---------- PROPS & CONTEXT
  const {
    layersVisible,
    viewMode,
    isolatedLandmarkId,
    lightingConfig,
    onDemStatus,
    onOsmProgress,
    onTargetMove,
    onDiagnostics,
    onReady,
  }: Props = $props();

  const { renderer, scene, invalidate } = useThrelte();

  // ---------- STATE
  let cameraRef = $state.raw<THREE.PerspectiveCamera | undefined>(undefined);
  let controlsRef = $state.raw<OrbitControlsImpl | undefined>(undefined);
  let sunLightRef = $state.raw<THREE.DirectionalLight | undefined>(undefined);

  let terrain = $state.raw<TerrainSystem | null>(null);
  let materialsRef = $state.raw<CityMaterials | null>(null);
  let terrainMesh = $state.raw<THREE.Group | null>(null);
  let riverGroup = $state.raw<THREE.Group | null>(null);
  let landmarksGroup = $state.raw<THREE.Group | null>(null);
  let buildingsGroup = $state.raw<THREE.Group | null>(null);
  let roadsGroup = $state.raw<THREE.Group | null>(null);
  let parksGroup = $state.raw<THREE.Group | null>(null);

  const effectiveLayers = $derived(resolveEffectiveLayerVisibility(layersVisible, viewMode));
  const sunDir = $derived(
    new THREE.Vector3().setFromSphericalCoords(
      1,
      THREE.MathUtils.degToRad(90 - lightingConfig.sunElevationDeg),
      THREE.MathUtils.degToRad(lightingConfig.sunAzimuthDeg)
    )
  );

  const shadowCenter = new THREE.Vector3();
  let activeTween: TweenState | null = null;
  let failedTiles: ChunkBounds[] = [];
  let retryHandler: (() => Promise<void>) | null = null;
  let currentPresetId = CAMERA_PRESETS[0].id;
  let lastBuildingsCount = 0;
  let lastWaterPolygonsCount = 0;
  let lastSkippedDuplicates = 0;
  let lastGenDurationMs = 0;

  // ---------- REACTIVE EFFECTS
  $effect(() => {
    renderer.toneMappingExposure = 0.78;
    scene.environmentIntensity = viewMode === 'landmarks-only' ? 0.52 : 0.34;
    scene.fog =
      viewMode === 'landmarks-only'
        ? new THREE.FogExp2('#1c2430', 0.000018)
        : new THREE.FogExp2('#c8d6e2', 0.000042);
    scene.background = viewMode === 'landmarks-only' ? new THREE.Color('#18202a') : null;
    invalidate();
  });

  $effect(() => {
    if (!sunLightRef) return;
    const targetObj = sunLightRef.target;
    scene.add(targetObj);
    return () => {
      scene.remove(targetObj);
    };
  });

  $effect(() => {
    // Re-sync shadow vector whenever sun sliders move
    const dir = sunDir;
    if (sunLightRef && controlsRef) {
      sunLightRef.position.copy(controlsRef.target).addScaledVector(dir, 1500);
      sunLightRef.target.position.copy(controlsRef.target);
      sunLightRef.target.updateMatrixWorld();
      invalidate();
    }
  });

  $effect(() => {
    applyWireframeSetting(lightingConfig.wireframe);
    invalidate();
  });

  $effect(() => {
    applyLandmarkIsolation(isolatedLandmarkId);
    invalidate();
  });

  $effect(() => {
    void effectiveLayers;
    invalidate();
    emitDiagnostics();
  });

  // ---------- HELPER FUNCTIONS
  function emitDiagnostics(): void {
    const info = renderer.info;
    onDiagnostics?.({
      triangles: info.render.triangles,
      drawCalls: info.render.calls,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      buildingsCount: lastBuildingsCount,
      waterPolygonsCount: lastWaterPolygonsCount,
      landmarksCount: LANDMARK_CATALOG.length,
      skippedDuplicates: lastSkippedDuplicates,
      demSource: terrain?.sourceLabel ?? 'Loading',
      generationTimeMs: Math.round(lastGenDurationMs),
    });
  }

  function applyWireframeSetting(enabled: boolean): void {
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (mat && 'wireframe' in mat) {
          (mat as THREE.MeshStandardMaterial).wireframe = enabled;
        }
      }
    });
  }

  function applyLandmarkIsolation(landmarkId: string | null): void {
    if (!landmarksGroup) return;
    const entry = landmarkId ? LANDMARK_CATALOG.find((l) => l.id === landmarkId) ?? null : null;
    const allowed = entry ? new Set(entry.meshNames) : null;

    for (const district of landmarksGroup.children) {
      if (!allowed) {
        district.visible = true;
        for (const child of district.children) {
          child.visible = true;
        }
      } else {
        let anyVisible = false;
        for (const child of district.children) {
          const match = allowed.has(child.name);
          child.visible = match;
          if (match) anyVisible = true;
        }
        district.visible = anyVisible;
      }
    }
  }

  function syncCameraAndShadows(): void {
    if (!cameraRef || !controlsRef || !terrain) return;

    if (effectiveLayers.terrain) {
      const minCamY = Math.max(2.5, terrain.sampleElevation(cameraRef.position.x, cameraRef.position.z) + 2.5);
      if (cameraRef.position.y < minCamY) {
        cameraRef.position.y = minCamY;
      }
    }

    if (sunLightRef) {
      shadowCenter.set(
        Math.round(controlsRef.target.x / TEXEL_SIZE) * TEXEL_SIZE,
        Math.round(controlsRef.target.y / TEXEL_SIZE) * TEXEL_SIZE,
        Math.round(controlsRef.target.z / TEXEL_SIZE) * TEXEL_SIZE
      );
      sunLightRef.target.position.copy(shadowCenter);
      sunLightRef.target.updateMatrixWorld();
      sunLightRef.position.copy(shadowCenter).addScaledVector(sunDir, 1500);
    }

    const gps = xzToLonLat(controlsRef.target.x, controlsRef.target.z);
    const elev = terrain.sampleElevation(controlsRef.target.x, controlsRef.target.z);
    onTargetMove?.(gps.lat, gps.lon, elev);
    emitDiagnostics();
  }

  const tweenTask = useTask(
    (delta) => {
      if (!activeTween || !cameraRef || !controlsRef) {
        tweenTask.stop();
        return;
      }

      activeTween.elapsed += Math.min(0.05, delta);
      const t = Math.min(1, activeTween.elapsed / activeTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      cameraRef.position.lerpVectors(activeTween.startPos, activeTween.endPos, ease);
      controlsRef.target.lerpVectors(activeTween.startTarget, activeTween.endTarget, ease);
      controlsRef.update();
      syncCameraAndShadows();

      if (t >= 1) {
        activeTween = null;
        tweenTask.stop();
      }
    },
    { autoStart: false }
  );

  function flyToLonLatTarget(
    lon: number,
    lat: number,
    yOffset: number,
    offset: [number, number, number]
  ): void {
    if (!cameraRef || !controlsRef || !terrain) return;
    const tXZ = lonLatToXZ(lon, lat);
    const groundY = Math.max(0, terrain.sampleElevation(tXZ.x, tXZ.z));
    const endTarget = new THREE.Vector3(tXZ.x, groundY + yOffset, tXZ.z);
    const endPos = new THREE.Vector3(
      tXZ.x + offset[0],
      groundY + yOffset + offset[1],
      tXZ.z + offset[2]
    );

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      cameraRef.position.copy(endPos);
      controlsRef.target.copy(endTarget);
      controlsRef.update();
      syncCameraAndShadows();
      invalidate();
      return;
    }

    activeTween = {
      startPos: cameraRef.position.clone(),
      startTarget: controlsRef.target.clone(),
      endPos,
      endTarget,
      elapsed: 0,
      duration: 0.95,
    };
    tweenTask.start();
  }

  function applyPresetImmediate(preset: CameraPreset): void {
    if (!cameraRef || !controlsRef || !terrain) return;
    const tXZ = lonLatToXZ(preset.targetLon, preset.targetLat);
    const groundY = terrain.sampleElevation(tXZ.x, tXZ.z);
    controlsRef.target.set(tXZ.x, groundY + preset.targetYOffset, tXZ.z);
    cameraRef.position.set(
      tXZ.x + preset.offset[0],
      groundY + preset.targetYOffset + preset.offset[1],
      tXZ.z + preset.offset[2]
    );
    controlsRef.update();
    syncCameraAndShadows();
    invalidate();
  }

  function flyToPreset(presetId: string): void {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    currentPresetId = presetId;
    flyToLonLatTarget(preset.targetLon, preset.targetLat, preset.targetYOffset, preset.offset);
  }

  function flyToLandmark(landmarkId: string, isolate = false): void {
    const entry = LANDMARK_CATALOG.find((l) => l.id === landmarkId);
    if (!entry) return;
    if (isolate) {
      applyLandmarkIsolation(landmarkId);
    }
    flyToLonLatTarget(entry.lon, entry.lat, entry.targetYOffset, entry.inspectOffset);
  }

  function resetView(): void {
    flyToPreset(currentPresetId);
  }

  function retryFailedTiles(): void {
    if (failedTiles.length > 0 && retryHandler) {
      void retryHandler();
    }
  }

  // ---------- LIFECYCLE
  onMount(() => {
    let destroyed = false;

    async function initWorld(): Promise<void> {
      const t = new TerrainSystem();
      await t.init((label) => {
        if (!destroyed) onDemStatus?.(label);
      });
      if (destroyed) return;

      const mats = createCityMaterials();
      const tMesh = t.createTerrainMesh();
      const rGroup = createDouroRiverGroup(mats);

      const lGroup = new THREE.Group();
      lGroup.name = 'layer-landmarks';
      lGroup.add(
        buildDouroBridges(mats),
        buildPortoCenterLandmarks(t, mats),
        buildBoavistaFozEastLandmarks(t, mats),
        buildGaiaLandmarks(t, mats)
      );

      const bGroup = new THREE.Group();
      bGroup.name = 'layer-buildings';
      const rdGroup = new THREE.Group();
      rdGroup.name = 'layer-roads';
      const pGroup = new THREE.Group();
      pGroup.name = 'layer-parks';

      terrain = t;
      materialsRef = mats;
      terrainMesh = tMesh;
      riverGroup = rGroup;
      landmarksGroup = lGroup;
      buildingsGroup = bGroup;
      roadsGroup = rdGroup;
      parksGroup = pGroup;

      onDemStatus?.(t.sourceLabel);
      applyPresetImmediate(CAMERA_PRESETS[0]);
      applyLandmarkIsolation(isolatedLandmarkId);
      onReady?.({
        flyToPreset,
        flyToLandmark,
        setIsolatedLandmark: applyLandmarkIsolation,
        resetView,
        retryFailedTiles,
        updateLighting: () => {
          invalidate();
        },
      });
      invalidate();

      const chunks = getChunkBoundsList();
      const loadedChunks = new SvelteMap<string, NormalizedOsmChunk>();
      let completedTiles = 0;

      const yieldFrame = (): Promise<void> => new Promise((res) => setTimeout(res, 0));

      async function rebuildMergedCity(): Promise<void> {
        if (destroyed || !materialsRef) return;
        const startTime = performance.now();
        const chunkList = Array.from(loadedChunks.values());

        // 1. Stitch water multipolygons across all chunks & clamp riverbed terrain vertices
        onOsmProgress?.({
          totalBuildings: lastBuildingsCount,
          completedTiles,
          failedCount: failedTiles.length,
          totalTiles: chunks.length,
          phaseLabel: 'Stitching water multipolygons...',
        });
        const stitcher = new WaterStitcher();
        for (let i = 0; i < chunkList.length; i++) {
          stitcher.ingestChunk(chunkList[i]);
        }
        const waterResult = stitcher.finalize();
        lastWaterPolygonsCount = waterResult.polygonCount;
        if (riverGroup) {
          attachOsmWaterGeometry(riverGroup, waterResult.geometry, materialsRef.riverWater);
        }
        t.applyWaterPolygons(waterResult.isPointInWaterXZ, terrainMesh);
        await yieldFrame();
        if (destroyed) return;

        // 2. Clear previous procedural groups cleanly before rebuilding globally merged city meshes
        for (const grp of [bGroup, rdGroup, pGroup]) {
          while (grp.children.length > 0) {
            const child = grp.children[0];
            grp.remove(child);
            disposeObject3D(child);
          }
        }

        // 3. Build deduplicated buildings across all chunks (parts globally registered first)
        onOsmProgress?.({
          totalBuildings: lastBuildingsCount,
          completedTiles,
          failedCount: failedTiles.length,
          totalTiles: chunks.length,
          phaseLabel: 'Building deduplicated city blocks...',
        });
        const bRes = await buildMergedCityBuildings(chunkList, t, materialsRef, yieldFrame);
        if (destroyed) return;
        bGroup.add(bRes.group);
        lastBuildingsCount = bRes.count;
        lastSkippedDuplicates = bRes.skippedDuplicates;

        // 4. Build terrain-conformed roads and road-subtracted parks
        onOsmProgress?.({
          totalBuildings: lastBuildingsCount,
          completedTiles,
          failedCount: failedTiles.length,
          totalTiles: chunks.length,
          phaseLabel: 'Carving roads and parks...',
        });
        const rRes = await buildMergedRoadsAndParks(chunkList, t, materialsRef, yieldFrame);
        if (destroyed) return;
        rdGroup.add(rRes.roadsGroup);
        pGroup.add(rRes.parksGroup);

        lastGenDurationMs = performance.now() - startTime;
        applyWireframeSetting(lightingConfig.wireframe);
        onOsmProgress?.({
          totalBuildings: lastBuildingsCount,
          completedTiles,
          failedCount: failedTiles.length,
          totalTiles: chunks.length,
        });
        emitDiagnostics();
        invalidate();
      }

      async function fetchQueue(queue: ChunkBounds[]): Promise<void> {
        const concurrency = 3;
        let cursor = 0;
        const newFailed: ChunkBounds[] = [];

        async function worker(): Promise<void> {
          while (cursor < queue.length && !destroyed) {
            const chunk = queue[cursor++];
            try {
              const data = await fetchOsmChunk(chunk);
              if (destroyed) return;
              loadedChunks.set(chunk.id, data);
              completedTiles = loadedChunks.size;
            } catch {
              newFailed.push(chunk);
            }

            if (!destroyed) {
              onOsmProgress?.({
                totalBuildings: lastBuildingsCount,
                completedTiles,
                failedCount: newFailed.length,
                totalTiles: chunks.length,
              });
            }
          }
        }

        await Promise.all(Array.from({ length: concurrency }, () => worker()));
        if (!destroyed) {
          failedTiles = newFailed;
          await rebuildMergedCity();
        }
      }

      retryHandler = async () => {
        if (failedTiles.length === 0) return;
        const queue = failedTiles.slice();
        await fetchQueue(queue);
      };

      await fetchQueue(chunks);
    }

    void initWorld();

    return () => {
      destroyed = true;
      tweenTask.stop();
      disposeObject3D(terrainMesh);
      disposeObject3D(riverGroup);
      disposeObject3D(landmarksGroup);
      disposeObject3D(buildingsGroup);
      disposeObject3D(roadsGroup);
      disposeObject3D(parksGroup);
    };
  });
</script>

<!-- ---------- SCENE GRAPH ---------- -->

{#if viewMode !== 'landmarks-only'}
  <Sky
    elevation={lightingConfig.sunElevationDeg}
    azimuth={lightingConfig.sunAzimuthDeg}
    turbidity={3.4}
    rayleigh={1.6}
    mieCoefficient={0.003}
    mieDirectionalG={0.82}
    scale={24000}
    setEnvironment={true}
  />
{/if}

<T.PerspectiveCamera
  bind:ref={cameraRef}
  makeDefault
  fov={48}
  near={2.0}
  far={32000}
  position={[-100, 180, 750]}
>
  <OrbitControls
    bind:ref={controlsRef}
    enableDamping
    dampingFactor={0.065}
    maxPolarAngle={viewMode === 'landmarks-only' ? Math.PI * 0.92 : Math.PI * 0.485}
    minDistance={12}
    maxDistance={8500}
    screenSpacePanning={viewMode === 'landmarks-only'}
    onchange={syncCameraAndShadows}
    onstart={() => {
      activeTween = null;
      tweenTask.stop();
    }}
  />
</T.PerspectiveCamera>

<T.DirectionalLight
  bind:ref={sunLightRef}
  color="#fff1dc"
  intensity={viewMode === 'landmarks-only' ? 2.1 : 1.9}
  position={[1000, 900, 1000]}
  castShadow
  shadow.mapSize={[2048, 2048]}
  shadow.camera.near={50}
  shadow.camera.far={3600}
  shadow.camera.left={-SHADOW_HALF}
  shadow.camera.right={SHADOW_HALF}
  shadow.camera.top={SHADOW_HALF}
  shadow.camera.bottom={-SHADOW_HALF}
  shadow.bias={-0.0005}
  shadow.normalBias={0.5}
/>

<T.HemisphereLight
  args={viewMode === 'landmarks-only' ? ['#dbe8f4', '#504b44', 0.72] : ['#c4dcf0', '#685e50', 0.44]}
/>

{#if terrainMesh}
  <T is={terrainMesh} visible={effectiveLayers.terrain} dispose={false} />
{/if}

{#if riverGroup}
  <T is={riverGroup} visible={effectiveLayers.water} dispose={false} />
{/if}

{#if landmarksGroup}
  <T is={landmarksGroup} visible={effectiveLayers.landmarks} dispose={false} />
{/if}

{#if parksGroup}
  <T is={parksGroup} visible={effectiveLayers.parks} dispose={false} />
{/if}

{#if roadsGroup}
  <T is={roadsGroup} visible={effectiveLayers.roads} dispose={false} />
{/if}

{#if buildingsGroup}
  <T is={buildingsGroup} visible={effectiveLayers.buildings} dispose={false} />
{/if}
