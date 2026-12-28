<!--
  @file PortoScene.svelte

  @version 2.8.1
  @author BleckWolf25
  @license MIT

  @summary Core Threlte 3D scene orchestrating Porto terrain, stitched water, landmarks, and city loading.

  @description
  Delegates Web Worker / HMR cache / fallback loading to cityLoader.ts, supports instant lighting
  mode switching between Full City and Landmarks-Only, precompiles shaders before reveal, throttles
  Sky environment updates while the sun sliders move, gates shadow-map updates to dirty changes,
  throttles diagnostic updates while orbiting, hides buried building foundations at aerial heights
  while keeping them at street level, picks landmarks on canvas clicks, and scrolls the river normal
  map on a low-rate task.

  @since 09/12/2026
  @updated 28/12/2026
-->
<script lang="ts">
  // ---------- IMPORTS
  import { onMount, tick } from 'svelte';
  import * as THREE from 'three';
  import type { OrbitControls as OrbitControlsImpl } from 'three/addons/controls/OrbitControls.js';
  import { Sky as SkyShader } from 'three/addons/objects/Sky.js';
  import { T, useTask, useThrelte } from '@threlte/core';
  import { OrbitControls, Sky } from '@threlte/extras';
  import { lonLatToXZ, xzToLonLat } from '../geo/projection.ts';
  import type { TerrainSystem } from '../world/terrain.ts';
  import { getSharedCityMaterials } from '../world/materials.ts';
  import { setPreferredAnisotropy } from '../world/materials/canvasUtils.ts';
  import { startCityWorldLoader, type CityLoaderHandle } from '../world/cityLoader.ts';
  import { CAMERA_PRESETS, LANDMARK_CATALOG, type CameraPreset } from '../landmarks/landmarkRegistry.ts';
  import { resolveEffectiveLayerVisibility } from '../state/cityViewState.ts';
  import { getDeviceProfile } from '../state/deviceProfile.ts';
  import type {
    LayersState,
    LightingConfig,
    OsmProgressPayload,
    PortoSceneApi,
    SceneDiagnostics,
    ViewMode,
  } from '../types.ts';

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
    onLandmarkPick?: (landmarkId: string) => void;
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
  const SHADOW_HALF = 600;
  const ISOLATED_SHADOW_HALF = 100;
  const DIAGNOSTICS_THROTTLE_MS = 200;
  const PICK_MAX_MOVE_PX = 6;
  const WATER_FRAME_MIN_SECONDS = 0.05;
  const FOUNDATION_LOD_ALTITUDE_M = 90;
  const profile = getDeviceProfile();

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
    onLandmarkPick,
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
  let lastDiagnosticsUpdate = 0;
  let diagnosticsRaf = 0;
  let skyMeshRef: THREE.Object3D | null = null;
  let skyElevationDeg = $state(29);
  let skyAzimuthDeg = $state(232);
  let environmentTarget: THREE.WebGLRenderTarget | null = null;
  let skyUpdateTimer: ReturnType<typeof setTimeout> | null = null;
  let pointerDown: { id: number; x: number; y: number; touch: boolean } | null = null;
  let waterNormalMap = $state.raw<THREE.Texture | null>(null);
  let waterFrameAccumulator = 0;
  let foundationMeshes: THREE.Mesh[] = [];
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  let activeTween: TweenState | null = null;
  let loaderHandle: CityLoaderHandle | null = null;
  let currentPresetId = CAMERA_PRESETS[0].id;
  let lastBuildingsCount = 0;
  let lastWaterPolygonsCount = 0;
  let lastSkippedDuplicates = 0;
  let lastGenDurationMs = 0;

  // ---------- HELPER FUNCTIONS
  function markShadowsDirty(): void {
    renderer.shadowMap.needsUpdate = true;
  }

  function updateSkyEnvironment(elevationDeg: number, azimuthDeg: number): void {
    // PMREM from the sky shader replaces the cube render target. The cube target generated
    // mipmaps on lazily initialized faces (six WebGL warnings) and could read back white
    // on drivers that handle that case badly.
    const envSky = new SkyShader();
    envSky.scale.setScalar(1000);
    const u = envSky.material.uniforms;
    u.turbidity.value = 3.4;
    u.rayleigh.value = 1.6;
    u.mieCoefficient.value = 0.003;
    u.mieDirectionalG.value = 0.82;
    u.sunPosition.value.setFromSphericalCoords(
      1,
      THREE.MathUtils.degToRad(90 - elevationDeg),
      THREE.MathUtils.degToRad(azimuthDeg)
    );
    const envScene = new THREE.Scene();
    envScene.add(envSky);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(envScene, 0, 0.1, 100);
    pmrem.dispose();
    envSky.material.dispose();
    envSky.geometry.dispose();
    scene.environment = target.texture;
    environmentTarget?.dispose();
    environmentTarget = target;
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

  async function precompileScene(): Promise<void> {
    await tick();
    if (!cameraRef) return;
    for (const mesh of foundationMeshes) mesh.visible = true;
    // Low-power devices compile lazily per material to avoid a memory spike at load.
    if (!profile.lowPower) {
      try {
        await renderer.compileAsync(scene, cameraRef);
      } catch {
        // Compilation is best effort; rendering still succeeds without it.
      }
    }
    updateFoundationLod();
    invalidate();
  }

  function collectFoundationMeshes(): void {
    foundationMeshes = [];
    if (!buildingsGroup) return;
    buildingsGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.name.startsWith('osm-foundations-')) {
        foundationMeshes.push(mesh);
      }
    });
    updateFoundationLod();
  }

  function updateFoundationLod(): boolean {
    if (!terrain || !cameraRef || foundationMeshes.length === 0) return false;
    const cam = cameraRef.position;
    const altitude = cam.y - terrain.sampleElevation(cam.x, cam.z);
    const show = altitude < FOUNDATION_LOD_ALTITUDE_M;
    let changed = false;
    for (const mesh of foundationMeshes) {
      if (mesh.visible !== show) {
        mesh.visible = show;
        changed = true;
      }
    }
    return changed;
  }

  function pickLandmarkAt(event: PointerEvent): string | null {
    if (!cameraRef || !landmarksGroup) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(pointerNdc, cameraRef);

    const targets: THREE.Object3D[] = [];
    for (const district of landmarksGroup.children) {
      if (!district.visible) continue;
      for (const child of district.children) {
        if (child.visible) targets.push(child);
      }
    }
    if (targets.length === 0) return null;

    const hits = raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      let node: THREE.Object3D | null = hit.object;
      while (node && node.parent && node.parent.parent !== landmarksGroup) {
        node = node.parent;
      }
      if (!node) continue;
      const entry = LANDMARK_CATALOG.find((item) => item.meshNames.includes(node.name));
      if (entry) return entry.id;
    }
    return null;
  }

  function handleCanvasPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    pointerDown = { id: event.pointerId, x: event.clientX, y: event.clientY, touch: event.pointerType === 'touch' };
  }

  function handleCanvasPointerCancel(event: PointerEvent): void {
    if (pointerDown && pointerDown.id === event.pointerId) pointerDown = null;
  }

  function handleCanvasPointerUp(event: PointerEvent): void {
    if (!pointerDown || pointerDown.id !== event.pointerId) return;
    const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    const maxMove = pointerDown.touch ? 14 : PICK_MAX_MOVE_PX;
    pointerDown = null;
    if (moved > maxMove) return;
    const landmarkId = pickLandmarkAt(event);
    if (landmarkId) {
      onLandmarkPick?.(landmarkId);
    }
  }

  function scheduleDiagnostics(): void {
    if (diagnosticsRaf) return;
    diagnosticsRaf = requestAnimationFrame(() => {
      diagnosticsRaf = 0;
      emitDiagnostics();
    });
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
      const minCamY = Math.max(
        2.5,
        terrain.sampleElevation(cameraRef.position.x, cameraRef.position.z) + 2.5
      );
      if (cameraRef.position.y < minCamY) {
        cameraRef.position.y = minCamY;
      }
    }

    const foundationVisibilityChanged = updateFoundationLod();

    if (sunLightRef) {
      const texel = (activeShadowHalf() * 2) / profile.shadowMapSize;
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

    const now = performance.now();
    if (foundationVisibilityChanged || now - lastDiagnosticsUpdate >= DIAGNOSTICS_THROTTLE_MS) {
      lastDiagnosticsUpdate = now;
      scheduleDiagnostics();
    }
  }

  // ---------- REACTIVE EFFECTS
  $effect(() => {
    const elevation = lightingConfig.sunElevationDeg;
    const azimuth = lightingConfig.sunAzimuthDeg;
    if (skyUpdateTimer) clearTimeout(skyUpdateTimer);
    skyUpdateTimer = setTimeout(() => {
      skyUpdateTimer = null;
      skyElevationDeg = elevation;
      skyAzimuthDeg = azimuth;
      updateSkyEnvironment(elevation, azimuth);
      invalidate();
    }, 150);
    return () => {
      if (skyUpdateTimer) clearTimeout(skyUpdateTimer);
      skyUpdateTimer = null;
    };
  });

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
      // The full-city shadow frustum is 1200 m wide at 2048 texels (about 0.59 m per
      // texel). A normal bias near one texel stops sloped terrain from self-shadowing in
      // dotted rows on drivers where the comparison filter falls back to NEAREST.
      sunLightRef.shadow.normalBias = isolatedLandmarkId ? 0.06 : 0.5;
      markShadowsDirty();
    }
    invalidate();
  });

  $effect(() => {
    void effectiveLayers;
    updateFoundationLod();
    markShadowsDirty();
    invalidate();
    scheduleDiagnostics();
  });

  $effect(() => {
    if (effectiveLayers.water && !prefersReducedMotion && waterNormalMap) {
      waterTask.start();
    } else {
      waterTask.stop();
    }
  });

  const waterTask = useTask(
    (delta) => {
      if (!waterNormalMap) return;
      waterFrameAccumulator += Math.min(0.1, delta);
      if (waterFrameAccumulator < WATER_FRAME_MIN_SECONDS) return;
      const step = waterFrameAccumulator;
      waterFrameAccumulator = 0;
      waterNormalMap.offset.x = (waterNormalMap.offset.x + step * 0.011) % 1;
      waterNormalMap.offset.y = (waterNormalMap.offset.y + step * 0.006) % 1;
      invalidate();
    },
    { autoStart: false, autoInvalidate: false }
  );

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
        scheduleDiagnostics();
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
    loaderHandle?.retryFailedTiles();
  }

  // ---------- LIFECYCLE
  onMount(() => {
    setPreferredAnisotropy(renderer.capabilities.getMaxAnisotropy());
    updateSkyEnvironment(skyElevationDeg, skyAzimuthDeg);
    const canvas = renderer.domElement;
    // OrbitControls captures the pointer on the canvas wrapper, so pointerup/pointercancel
    // do not reach the canvas itself. Listen on window to keep landmark picking working.
    canvas.addEventListener('pointerdown', handleCanvasPointerDown);
    window.addEventListener('pointerup', handleCanvasPointerUp);
    window.addEventListener('pointercancel', handleCanvasPointerCancel);

    // A lost context must not freeze the page. Three.js restores GPU state on its own;
    // these handlers only stop the default and request a fresh frame after restore.
    const onContextLost = (event: Event): void => {
      event.preventDefault();
    };
    const onContextRestored = (): void => {
      markShadowsDirty();
      invalidate();
    };
    const onViewportResize = (): void => {
      invalidate();
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);
    window.addEventListener('resize', onViewportResize);
    window.addEventListener('orientationchange', onViewportResize);
    window.visualViewport?.addEventListener('resize', onViewportResize);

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

    const sharedMaterials = getSharedCityMaterials();
    waterNormalMap = sharedMaterials.riverWater.normalMap ?? null;

    loaderHandle = startCityWorldLoader({
      materials: sharedMaterials,
      onDemStatus: (label) => onDemStatus?.(label),
      onOsmProgress: (info) => onOsmProgress?.(info),
      onTerrainReady: (objects) => {
        terrain = objects.terrain;
        terrainMesh = objects.terrainMesh;
        riverGroup = objects.riverGroup;
        landmarksGroup = objects.landmarksGroup;
        buildingsGroup = objects.buildingsGroup;
        roadsGroup = objects.roadsGroup;
        parksGroup = objects.parksGroup;

        applyPresetImmediate(CAMERA_PRESETS[0]);
        applyLandmarkIsolation(isolatedLandmarkId);
        markShadowsDirty();
        void precompileScene();
        onReady?.(api);
        invalidate();
      },
      onCityReady: (stats) => {
        lastBuildingsCount = stats.buildingsCount;
        lastWaterPolygonsCount = stats.waterPolygonsCount;
        lastSkippedDuplicates = stats.skippedDuplicates;
        lastGenDurationMs = stats.generationTimeMs;

        if (lightingConfig.wireframe) {
          applyWireframeSetting(true, true);
        }
        onOsmProgress?.({
          totalBuildings: stats.buildingsCount,
          completedTiles: stats.completedTiles,
          failedCount: stats.failedCount,
          totalTiles: stats.totalTiles,
        });
        collectFoundationMeshes();
        markShadowsDirty();
        void precompileScene();
        invalidate();
        scheduleDiagnostics();
      },
      onLandmarkHmrSwap: () => {
        applyLandmarkIsolation(isolatedLandmarkId);
        if (lightingConfig.wireframe) {
          applyWireframeSetting(true, true);
        }
        markShadowsDirty();
        invalidate();
        scheduleDiagnostics();
      },
    });

    return () => {
      if (diagnosticsRaf) cancelAnimationFrame(diagnosticsRaf);
      diagnosticsRaf = 0;
      tweenTask.stop();
      waterTask.stop();
      canvas.removeEventListener('pointerdown', handleCanvasPointerDown);
      window.removeEventListener('pointerup', handleCanvasPointerUp);
      window.removeEventListener('pointercancel', handleCanvasPointerCancel);
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
      window.removeEventListener('resize', onViewportResize);
      window.removeEventListener('orientationchange', onViewportResize);
      window.visualViewport?.removeEventListener('resize', onViewportResize);
      waterNormalMap = null;
      environmentTarget?.dispose();
      environmentTarget = null;
      foundationMeshes = [];
      loaderHandle?.destroy();
      loaderHandle = null;
    };
  });
</script>

<!-- ---------- SCENE GRAPH ---------- -->

<Sky
  elevation={skyElevationDeg}
  azimuth={skyAzimuthDeg}
  turbidity={3.4}
  rayleigh={1.6}
  mieCoefficient={0.003}
  mieDirectionalG={0.82}
  scale={24000}
  setEnvironment={false}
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
  castShadow={profile.shadows}
  shadow.mapSize={[profile.shadowMapSize, profile.shadowMapSize]}
  shadow.camera.near={50}
  shadow.camera.far={3600}
  shadow.camera.left={-SHADOW_HALF}
  shadow.camera.right={SHADOW_HALF}
  shadow.camera.top={SHADOW_HALF}
  shadow.camera.bottom={-SHADOW_HALF}
  shadow.bias={-0.0003}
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
