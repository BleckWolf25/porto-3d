<!--
  @file PortoScene.svelte

  @version 2.0.0
  @author BleckWolf25
  @license MIT

  @summary Core Threlte 3D scene orchestrating Porto terrain, stitched water, landmarks, and worker city generation.

  @description
  Hydrates terrain and landmarks immediately from Web Worker surface generation or HMR worldCache,
  streams all 24 spatial OSM tiles off-thread into 4x3 frustum-culled spatial sectors, supports
  instantaneous Sky/environment toggling between Full City and Landmarks-Only mode without shader
  recompilation, gates shadow-map updates to dirty state changes, and uses district-level Vite HMR
  swapping for <50 ms landmark iteration.

  @since 09/12/2026
  @updated 10/12/2026
-->
<script lang="ts">
  // ---------- IMPORTS
  import * as THREE from 'three';
  import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
  import { T, useTask, useThrelte } from '@threlte/core';
  import { OrbitControls, Sky } from '@threlte/extras';
  import { getChunkBoundsList, lonLatToXZ, xzToLonLat, type ChunkBounds } from '../geo/projection.ts';
  import { TerrainSystem } from '../world/terrain.ts';
  import { getSharedCityMaterials } from '../world/materials.ts';
  import { attachOsmWaterGeometry, createDouroRiverGroup } from '../world/river.ts';
  import { fetchOsmChunk, type NormalizedOsmChunk } from '../world/osmFetcher.ts';
  import { WaterStitcher } from '../world/osm/waterStitcher.ts';
  import {
    assembleBuildingSectorsFromBuffers,
    buildMergedCityBuildings,
  } from '../world/buildings.ts';
  import {
    assembleRoadsAndParksFromBuffers,
    buildMergedRoadsAndParks,
  } from '../world/roads.ts';
  import { disposeObject3D } from '../world/dispose.ts';
  import { getCachedCityWorld, setCachedCityWorld } from '../world/worldCache.ts';
  import { clearHotLandmarksBinding, createHotLandmarksGroup } from '../landmarks/hotLandmarks.ts';
  import { CAMERA_PRESETS, LANDMARK_CATALOG, type CameraPreset } from '../landmarks/landmarkRegistry.ts';
  import { resolveEffectiveLayerVisibility } from '../state/cityViewState.ts';
  import type { WorkerRequest, WorkerResponse } from '../workers/cityBuilder.worker.ts';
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
  const ISOLATED_SHADOW_HALF = 120;

  function activeShadowHalf(): number {
    return isolatedLandmarkId ? ISOLATED_SHADOW_HALF : SHADOW_HALF;
  }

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
  let lastShadowX = Number.NaN;
  let lastShadowY = Number.NaN;
  let lastShadowZ = Number.NaN;
  let lastWireframe = false;
  let skyMeshRef: THREE.Object3D | null = null;

  let activeTween: TweenState | null = null;
  let failedTiles: ChunkBounds[] = [];
  let retryHandler: (() => Promise<void>) | null = null;
  let currentPresetId = CAMERA_PRESETS[0].id;
  let lastBuildingsCount = 0;
  let lastWaterPolygonsCount = 0;
  let lastSkippedDuplicates = 0;
  let lastGenDurationMs = 0;

  // ---------- HELPER FUNCTIONS
  function markShadowsDirty(): void {
    renderer.shadowMap.needsUpdate = true;
  }

  function findSkyMesh(): THREE.Object3D | null {
    if (skyMeshRef && skyMeshRef.parent) return skyMeshRef;
    for (const child of scene.children) {
      const mat = (child as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (mat?.uniforms?.sunPosition) {
        skyMeshRef = child;
        return child;
      }
    }
    return null;
  }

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

  function applyWireframeSetting(enabled: boolean, force = false): void {
    if (!force && enabled === lastWireframe) return;
    lastWireframe = enabled;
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
    markShadowsDirty();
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
      const texel = (activeShadowHalf() * 2) / 2048;
      const nx = Math.round(controlsRef.target.x / texel) * texel;
      const ny = Math.round(controlsRef.target.y / texel) * texel;
      const nz = Math.round(controlsRef.target.z / texel) * texel;
      if (nx !== lastShadowX || ny !== lastShadowY || nz !== lastShadowZ) {
        lastShadowX = nx;
        lastShadowY = ny;
        lastShadowZ = nz;
        shadowCenter.set(nx, ny, nz);
        sunLightRef.target.position.copy(shadowCenter);
        sunLightRef.target.updateMatrixWorld();
        sunLightRef.position.copy(shadowCenter).addScaledVector(sunDir, 1500);
        markShadowsDirty();
      }
    }

    const gps = xzToLonLat(controlsRef.target.x, controlsRef.target.z);
    const elev = terrain.sampleElevation(controlsRef.target.x, controlsRef.target.z);
    onTargetMove?.(gps.lat, gps.lon, elev);
    emitDiagnostics();
  }

  // ---------- REACTIVE EFFECTS
  $effect(() => {
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMappingExposure = 0.78;
    scene.environmentIntensity = viewMode === 'landmarks-only' ? 0.36 : 0.34;
    scene.fog =
      viewMode === 'landmarks-only'
        ? new THREE.FogExp2('#1c2430', 0.000018)
        : new THREE.FogExp2('#c8d6e2', 0.000042);
    scene.background = viewMode === 'landmarks-only' ? new THREE.Color('#18202a') : null;

    const sky = findSkyMesh();
    if (sky) {
      sky.visible = viewMode !== 'landmarks-only';
    }
    markShadowsDirty();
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
    const dir = sunDir;
    if (sunLightRef && controlsRef) {
      sunLightRef.position.copy(controlsRef.target).addScaledVector(dir, 1500);
      sunLightRef.target.position.copy(controlsRef.target);
      sunLightRef.target.updateMatrixWorld();
      markShadowsDirty();
      invalidate();
    }
  });

  $effect(() => {
    applyWireframeSetting(lightingConfig.wireframe);
    invalidate();
  });

$effect(() => {
    applyLandmarkIsolation(isolatedLandmarkId);
    if (sunLightRef) {
      const half = activeShadowHalf();
      const cam = sunLightRef.shadow.camera;
      cam.left = -half;
      cam.right = half;
      cam.top = half;
      cam.bottom = -half;
      cam.updateProjectionMatrix();
      sunLightRef.shadow.normalBias = isolatedLandmarkId ? 0.08 : 0.5;
      markShadowsDirty();
    }
    invalidate();
  });

  $effect(() => {
    void effectiveLayers;
    markShadowsDirty();
    invalidate();
    emitDiagnostics();
  });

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
    let activeWorker: Worker | null = null;
    const mats = getSharedCityMaterials();

    const api: PortoSceneApi = {
      flyToPreset,
      flyToLandmark,
      setIsolatedLandmark: applyLandmarkIsolation,
      resetView,
      retryFailedTiles,
      updateLighting: () => {
        markShadowsDirty();
        invalidate();
      },
    };

    const handleLandmarkHmrSwap = (): void => {
      applyLandmarkIsolation(isolatedLandmarkId);
      if (lightingConfig.wireframe) {
        applyWireframeSetting(true, true);
      }
      markShadowsDirty();
      emitDiagnostics();
      invalidate();
    };

    const cached = getCachedCityWorld();
    if (cached) {
      terrain = cached.terrain;
      terrainMesh = cached.terrainMesh;
      riverGroup = cached.riverGroup;
      buildingsGroup = cached.buildingsGroup;
      roadsGroup = cached.roadsGroup;
      parksGroup = cached.parksGroup;
      landmarksGroup = createHotLandmarksGroup(cached.terrain, mats, handleLandmarkHmrSwap);

      lastBuildingsCount = cached.buildingsCount;
      lastWaterPolygonsCount = cached.waterPolygonsCount;
      lastSkippedDuplicates = cached.skippedDuplicates;
      lastGenDurationMs = cached.generationTimeMs;

      onDemStatus?.(cached.terrain.sourceLabel);
      onOsmProgress?.({
        totalBuildings: cached.buildingsCount,
        completedTiles: cached.completedTiles,
        failedCount: 0,
        totalTiles: cached.totalTiles,
      });
      applyPresetImmediate(CAMERA_PRESETS[0]);
      applyLandmarkIsolation(isolatedLandmarkId);
      if (lightingConfig.wireframe) applyWireframeSetting(true, true);
      markShadowsDirty();
      emitDiagnostics();
      onReady?.(api);
      invalidate();

      return () => {
        destroyed = true;
        tweenTask.stop();
        clearHotLandmarksBinding();
        disposeObject3D(landmarksGroup, false);
      };
    }

    async function initFallbackMainThread(): Promise<void> {
      const t = new TerrainSystem();
      await t.init((label) => {
        if (!destroyed) onDemStatus?.(label);
      });
      if (destroyed) return;

      const tMesh = t.createTerrainMesh();
      const rGroup = createDouroRiverGroup(mats);
      const lGroup = createHotLandmarksGroup(t, mats, handleLandmarkHmrSwap);
      const bGroup = new THREE.Group();
      bGroup.name = 'layer-buildings';
      const rdGroup = new THREE.Group();
      rdGroup.name = 'layer-roads';
      const pGroup = new THREE.Group();
      pGroup.name = 'layer-parks';

      terrain = t;
      terrainMesh = tMesh;
      riverGroup = rGroup;
      landmarksGroup = lGroup;
      buildingsGroup = bGroup;
      roadsGroup = rdGroup;
      parksGroup = pGroup;

      onDemStatus?.(t.sourceLabel);
      applyPresetImmediate(CAMERA_PRESETS[0]);
      applyLandmarkIsolation(isolatedLandmarkId);
      markShadowsDirty();
      onReady?.(api);
      invalidate();

      const chunks = getChunkBoundsList();
      const loadedChunks = new SvelteMap<string, NormalizedOsmChunk>();
      let completedTiles = 0;
      const yieldFrame = (): Promise<void> => new Promise((res) => setTimeout(res, 0));

      async function rebuildMergedCity(): Promise<void> {
        if (destroyed) return;
        const startTime = performance.now();
        const chunkList = Array.from(loadedChunks.values());

        onOsmProgress?.({
          totalBuildings: lastBuildingsCount,
          completedTiles,
          failedCount: failedTiles.length,
          totalTiles: chunks.length,
          phaseLabel: 'Stitching water multipolygons...',
        });
        const stitcher = new WaterStitcher();
        for (let i = 0; i < chunkList.length; i++) stitcher.ingestChunk(chunkList[i]);
        const waterResult = stitcher.finalize();
        lastWaterPolygonsCount = waterResult.polygonCount;
        attachOsmWaterGeometry(rGroup, waterResult.geometry, mats.riverWater);
        t.applyWaterPolygons(waterResult.isPointInWaterXZ, tMesh);
        await yieldFrame();
        if (destroyed) return;

        for (const grp of [bGroup, rdGroup, pGroup]) {
          while (grp.children.length > 0) {
            const child = grp.children[0];
            grp.remove(child);
            disposeObject3D(child, false);
          }
        }

        const bRes = await buildMergedCityBuildings(chunkList, t, mats, yieldFrame);
        if (destroyed) return;
        bGroup.add(bRes.group);
        lastBuildingsCount = bRes.count;
        lastSkippedDuplicates = bRes.skippedDuplicates;

        const rRes = await buildMergedRoadsAndParks(chunkList, t, mats, yieldFrame);
        if (destroyed) return;
        rdGroup.add(rRes.roadsGroup);
        pGroup.add(rRes.parksGroup);

        lastGenDurationMs = performance.now() - startTime;
        if (lightingConfig.wireframe) applyWireframeSetting(true, true);
        if (failedTiles.length === 0) {
          setCachedCityWorld({
            terrain: t,
            terrainMesh: tMesh,
            riverGroup: rGroup,
            buildingsGroup: bGroup,
            roadsGroup: rdGroup,
            parksGroup: pGroup,
            buildingsCount: lastBuildingsCount,
            waterPolygonsCount: lastWaterPolygonsCount,
            skippedDuplicates: lastSkippedDuplicates,
            generationTimeMs: lastGenDurationMs,
            totalTiles: chunks.length,
            completedTiles,
          });
        }
        onOsmProgress?.({
          totalBuildings: lastBuildingsCount,
          completedTiles,
          failedCount: failedTiles.length,
          totalTiles: chunks.length,
        });
        markShadowsDirty();
        emitDiagnostics();
        invalidate();
      }

      async function fetchQueue(queue: ChunkBounds[]): Promise<void> {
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
        await Promise.all(Array.from({ length: 4 }, () => worker()));
        if (!destroyed) {
          failedTiles = newFailed;
          await rebuildMergedCity();
        }
      }

      retryHandler = async () => {
        if (failedTiles.length === 0) return;
        await fetchQueue(failedTiles.slice());
      };

      await fetchQueue(chunks);
    }

    if (typeof Worker !== 'undefined') {
      const t = new TerrainSystem();
      const totalTiles = getChunkBoundsList().length;
      const bGroup = new THREE.Group();
      bGroup.name = 'layer-buildings';
      const rdGroup = new THREE.Group();
      rdGroup.name = 'layer-roads';
      const pGroup = new THREE.Group();
      pGroup.name = 'layer-parks';

      try {
        activeWorker = new Worker(new URL('../workers/cityBuilder.worker.ts', import.meta.url), {
          type: 'module',
        });

        activeWorker.onmessage = (event: MessageEvent<WorkerResponse>) => {
          if (destroyed) return;
          const msg = event.data;

          if (msg.type === 'dem-status') {
            onDemStatus?.(msg.label);
          } else if (msg.type === 'terrain-ready') {
            t.hydrateSurface(msg);
            const tMesh = t.createTerrainMesh();
            const rGroup = createDouroRiverGroup(mats);
            const lGroup = createHotLandmarksGroup(t, mats, handleLandmarkHmrSwap);

            terrain = t;
            terrainMesh = tMesh;
            riverGroup = rGroup;
            landmarksGroup = lGroup;
            buildingsGroup = bGroup;
            roadsGroup = rdGroup;
            parksGroup = pGroup;

            onDemStatus?.(t.sourceLabel);
            applyPresetImmediate(CAMERA_PRESETS[0]);
            applyLandmarkIsolation(isolatedLandmarkId);
            markShadowsDirty();
            onReady?.(api);
            invalidate();
          } else if (msg.type === 'osm-progress') {
            onOsmProgress?.({
              ...msg.payload,
              totalBuildings: lastBuildingsCount,
            });
          } else if (msg.type === 'city-ready') {
            t.updateSurfaceArray(msg.surface, terrainMesh);

            if (riverGroup) {
              let waterGeom: THREE.BufferGeometry | null = null;
              if (msg.waterBuffers) {
                waterGeom = new THREE.BufferGeometry();
                waterGeom.setAttribute('position', new THREE.BufferAttribute(msg.waterBuffers.pos, 3));
                waterGeom.setAttribute('normal', new THREE.BufferAttribute(msg.waterBuffers.norm, 3));
                if (msg.waterBuffers.uv) {
                  waterGeom.setAttribute('uv', new THREE.BufferAttribute(msg.waterBuffers.uv, 2));
                }
                waterGeom.computeBoundingSphere();
              }
              attachOsmWaterGeometry(riverGroup, waterGeom, mats.riverWater);
            }

            for (const grp of [bGroup, rdGroup, pGroup]) {
              while (grp.children.length > 0) {
                const child = grp.children[0];
                grp.remove(child);
                disposeObject3D(child, false);
              }
            }

            const bRes = assembleBuildingSectorsFromBuffers(msg.buildings, mats);
            bGroup.add(bRes.group);
            const rRes = assembleRoadsAndParksFromBuffers(msg.roadsAndParks, mats);
            rdGroup.add(rRes.roadsGroup);
            pGroup.add(rRes.parksGroup);

            lastBuildingsCount = bRes.count;
            lastWaterPolygonsCount = msg.waterPolygonsCount;
            lastSkippedDuplicates = bRes.skippedDuplicates;
            lastGenDurationMs = msg.generationTimeMs;
            failedTiles = msg.failedTiles;

            if (lightingConfig.wireframe) applyWireframeSetting(true, true);

            const completedTiles = totalTiles - failedTiles.length;
            if (failedTiles.length === 0 && terrainMesh && riverGroup) {
              setCachedCityWorld({
                terrain: t,
                terrainMesh,
                riverGroup,
                buildingsGroup: bGroup,
                roadsGroup: rdGroup,
                parksGroup: pGroup,
                buildingsCount: lastBuildingsCount,
                waterPolygonsCount: lastWaterPolygonsCount,
                skippedDuplicates: lastSkippedDuplicates,
                generationTimeMs: lastGenDurationMs,
                totalTiles,
                completedTiles,
              });
              activeWorker?.terminate();
              activeWorker = null;
            }

            onOsmProgress?.({
              totalBuildings: lastBuildingsCount,
              completedTiles,
              failedCount: failedTiles.length,
              totalTiles,
            });
            markShadowsDirty();
            emitDiagnostics();
            invalidate();
          }
        };

        activeWorker.onerror = () => {
          if (destroyed) return;
          activeWorker?.terminate();
          activeWorker = null;
          if (!terrain) {
            void initFallbackMainThread();
          }
        };

        retryHandler = async () => {
          if (!activeWorker || failedTiles.length === 0) return;
          activeWorker.postMessage({
            type: 'retry',
            origin: window.location.origin,
            tiles: failedTiles.slice(),
          } satisfies WorkerRequest);
        };

        activeWorker.postMessage({
          type: 'start',
          origin: window.location.origin,
        } satisfies WorkerRequest);
      } catch {
        void initFallbackMainThread();
      }
    } else {
      void initFallbackMainThread();
    }

    return () => {
      destroyed = true;
      tweenTask.stop();
      activeWorker?.terminate();
      clearHotLandmarksBinding();
      disposeObject3D(landmarksGroup, false);
      if (!getCachedCityWorld()) {
        disposeObject3D(terrainMesh, false);
        disposeObject3D(riverGroup, false);
        disposeObject3D(buildingsGroup, false);
        disposeObject3D(roadsGroup, false);
        disposeObject3D(parksGroup, false);
      }
    };
  });
</script>

<!-- ---------- SCENE GRAPH ---------- -->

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
