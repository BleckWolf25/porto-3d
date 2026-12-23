/**
 * @file materials.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Shared PBR material registry for Porto terrain, water, roads, buildings, and monuments.
 *
 * @description
 * Instantiates all Three.js materials used across procedural city chunks and hand-made landmarks,
 * tuning riverWater albedo and Fresnel roughness/envMapIntensity to eliminate harsh sky glare,
 * establishing depth-offset priority between roads and parks, and preventing unlit black materials.
 *
 * @since 09/12/2026
 * @updated 23/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import {
  createFoundationGraniteMaps,
  createGranitePlinthMaps,
  createHistoricFacadeMaps,
  createModernFacadeMaps,
  createOsmAzulejoFacadeMaps,
  createTerracottaMaps,
} from './materials/buildingTextures.ts';
import { createSignMaterial } from './materials/canvasUtils.ts';
import {
  createAzulejoMuralMaps,
  createBoardConcreteDiagMaps,
  createCalcadaMaps,
  createClockDialTexture,
  createConcreteMaps,
  createCorrugatedGlassMaps,
  createFootballPitchTexture,
  createMonumentGraniteMaps,
  createSaoBentoMaps,
  createSlateMansardTexture,
  createTerraceGridMaps,
  createTowerPerforatedMaps,
  createWaterNormalTexture,
  createZincMansardMaps,
} from './materials/landmarkTextures.ts';

// ---------- TYPES

export interface CityMaterials {
  osmFoundationGranite: THREE.MeshStandardMaterial;
  osmPlinthGranite: THREE.MeshStandardMaterial;
  osmFacadeHistoric: THREE.MeshStandardMaterial;
  osmFacadeAzulejo: THREE.MeshStandardMaterial;
  osmFacadeModern: THREE.MeshStandardMaterial;
  buildingRoofs: THREE.MeshStandardMaterial;
  granite: THREE.MeshStandardMaterial;
  darkGranite: THREE.MeshStandardMaterial;
  clerigosGranite: THREE.MeshStandardMaterial;
  saoBentoSandstone: THREE.MeshStandardMaterial;
  saoBentoZinc: THREE.MeshStandardMaterial;
  warmLimestone: THREE.MeshStandardMaterial;
  warmLimestoneDouble: THREE.MeshStandardMaterial;
  whitePlaster: THREE.MeshStandardMaterial;
  whiteConcrete: THREE.MeshStandardMaterial;
  boardConcreteDiag: THREE.MeshStandardMaterial;
  towerPerforatedConcrete: THREE.MeshStandardMaterial;
  terraceStoneGrid: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  lodgeRoofDark: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  bridgeSteelBlue: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  goldLeaf: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  corrugatedGlass: THREE.MeshPhysicalMaterial;
  warmInteriorGlow: THREE.MeshStandardMaterial;
  stadiumTranslucent: THREE.MeshPhysicalMaterial;
  azulejo: THREE.MeshStandardMaterial;
  clockDial: THREE.MeshStandardMaterial;
  turqClockDial: THREE.MeshStandardMaterial;
  calcada: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  roadVertex: THREE.MeshStandardMaterial;
  parkTurf: THREE.MeshStandardMaterial;
  parkTurfFlat: THREE.MeshStandardMaterial;
  palmTrunk: THREE.MeshStandardMaterial;
  palmLeaf: THREE.MeshStandardMaterial;
  riverWater: THREE.MeshStandardMaterial;
  pitchGrass: THREE.MeshStandardMaterial;
  portoBlue: THREE.MeshStandardMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  treeCrown: THREE.MeshStandardMaterial;
}

// ---------- PUBLIC API / EXPORTS
export { createSignMaterial };

let cachedMaterials: CityMaterials | null = null;

function markSharedResources(mats: CityMaterials): void {
  for (const mat of Object.values(mats)) {
    mat.userData.shared = true;
    const rec = mat as unknown as Record<string, unknown>;
    for (const key of ['map', 'bumpMap', 'roughnessMap', 'normalMap', 'emissiveMap', 'aoMap']) {
      const tex = rec[key];
      if (tex instanceof THREE.Texture) {
        tex.userData.shared = true;
      }
    }
  }
}

export function getSharedCityMaterials(): CityMaterials {
  if (!cachedMaterials) {
    cachedMaterials = createCityMaterials();
    markSharedResources(cachedMaterials);
  }
  return cachedMaterials;
}

export function createCityMaterials(): CityMaterials {
  const foundationMaps = createFoundationGraniteMaps();
  const plinthMaps = createGranitePlinthMaps();
  const historicMaps = createHistoricFacadeMaps();
  const osmAzulejoMaps = createOsmAzulejoFacadeMaps();
  const modernMaps = createModernFacadeMaps();
  const roofMaps = createTerracottaMaps();
  const graniteMaps = createMonumentGraniteMaps('#dcd7ce');
  const clerigosMaps = createMonumentGraniteMaps('#d5cec2');
  const saoBentoMaps = createSaoBentoMaps();
  const zincMaps = createZincMansardMaps();
  const diagConcMaps = createBoardConcreteDiagMaps();
  const towerPerfMaps = createTowerPerforatedMaps();
  const terraceGridMaps = createTerraceGridMaps();
  const azulejoMuralMaps = createAzulejoMuralMaps();
  const calcadaMaps = createCalcadaMaps();
  const concreteMaps = createConcreteMaps();
  const corrugatedMaps = createCorrugatedGlassMaps();
  const clockMap = createClockDialTexture('#f5f0e4', '#8b6f38');
  const turqClockMap = createClockDialTexture('#73b8b0', '#c7a455');
  const pitchMap = createFootballPitchTexture();
  const slateMap = createSlateMansardTexture();
  const waterNormal = createWaterNormalTexture();

  return {
    osmFoundationGranite: new THREE.MeshStandardMaterial({
      map: foundationMaps.map,
      bumpMap: foundationMaps.bumpMap,
      bumpScale: 0.42,
      roughnessMap: foundationMaps.roughnessMap,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.03,
    }),
    osmPlinthGranite: new THREE.MeshStandardMaterial({
      map: plinthMaps.map,
      bumpMap: plinthMaps.bumpMap,
      bumpScale: 0.42,
      roughnessMap: plinthMaps.roughnessMap,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.04,
    }),
    osmFacadeHistoric: new THREE.MeshStandardMaterial({
      map: historicMaps.map,
      bumpMap: historicMaps.bumpMap,
      bumpScale: 0.4,
      roughnessMap: historicMaps.roughnessMap,
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.06,
    }),
    osmFacadeAzulejo: new THREE.MeshStandardMaterial({
      map: osmAzulejoMaps.map,
      bumpMap: osmAzulejoMaps.bumpMap,
      bumpScale: 0.3,
      roughnessMap: osmAzulejoMaps.roughnessMap,
      vertexColors: true,
      roughness: 0.52,
      metalness: 0.08,
    }),
    osmFacadeModern: new THREE.MeshStandardMaterial({
      map: modernMaps.map,
      bumpMap: modernMaps.bumpMap,
      bumpScale: 0.32,
      roughnessMap: modernMaps.roughnessMap,
      vertexColors: true,
      roughness: 0.70,
      metalness: 0.16,
    }),
    buildingRoofs: new THREE.MeshStandardMaterial({
      map: roofMaps.map,
      bumpMap: roofMaps.bumpMap,
      bumpScale: 0.35,
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.03,
    }),
    granite: new THREE.MeshStandardMaterial({
      color: '#a8a095',
      map: graniteMaps.map,
      bumpMap: graniteMaps.bumpMap,
      bumpScale: 0.5,
      roughness: 0.86,
      metalness: 0.04,
    }),
    darkGranite: new THREE.MeshStandardMaterial({
      color: '#7a736b',
      map: graniteMaps.map,
      bumpMap: graniteMaps.bumpMap,
      bumpScale: 0.55,
      roughness: 0.88,
      metalness: 0.04,
    }),
    clerigosGranite: new THREE.MeshStandardMaterial({
      color: '#a29686',
      map: clerigosMaps.map,
      bumpMap: clerigosMaps.bumpMap,
      bumpScale: 0.6,
      roughness: 0.86,
      metalness: 0.04,
    }),
    saoBentoSandstone: new THREE.MeshStandardMaterial({
      color: '#d8c7a8',
      map: saoBentoMaps.map,
      bumpMap: saoBentoMaps.bumpMap,
      bumpScale: 0.45,
      roughness: 0.82,
      metalness: 0.04,
    }),
    saoBentoZinc: new THREE.MeshStandardMaterial({
      color: '#9ca8a6',
      map: zincMaps.map,
      bumpMap: zincMaps.bumpMap,
      bumpScale: 0.35,
      roughness: 0.52,
      metalness: 0.24,
    }),
    warmLimestone: new THREE.MeshStandardMaterial({
      color: '#eae2d6',
      map: graniteMaps.map,
      bumpMap: graniteMaps.bumpMap,
      bumpScale: 0.26,
      roughness: 0.74,
      metalness: 0.03,
    }),
    warmLimestoneDouble: new THREE.MeshStandardMaterial({
      color: '#eae2d6',
      map: graniteMaps.map,
      bumpMap: graniteMaps.bumpMap,
      bumpScale: 0.26,
      roughness: 0.74,
      metalness: 0.03,
      side: THREE.DoubleSide,
    }),
    whitePlaster: new THREE.MeshStandardMaterial({
      color: '#f0ece3',
      roughness: 0.82,
      metalness: 0.02,
    }),
    whiteConcrete: new THREE.MeshStandardMaterial({
      color: '#eae6de',
      map: concreteMaps.map,
      bumpMap: concreteMaps.bumpMap,
      bumpScale: 0.3,
      roughness: 0.74,
      metalness: 0.05,
    }),
    boardConcreteDiag: new THREE.MeshStandardMaterial({
      color: '#ebe7df',
      map: diagConcMaps.map,
      bumpMap: diagConcMaps.bumpMap,
      bumpScale: 0.42,
      roughness: 0.72,
      metalness: 0.05,
    }),
    towerPerforatedConcrete: new THREE.MeshStandardMaterial({
      color: '#e3dfd7',
      map: towerPerfMaps.map,
      bumpMap: towerPerfMaps.bumpMap,
      bumpScale: 0.45,
      roughness: 0.75,
      metalness: 0.04,
    }),
    terraceStoneGrid: new THREE.MeshStandardMaterial({
      color: '#d4cdc2',
      map: terraceGridMaps.map,
      bumpMap: terraceGridMaps.bumpMap,
      bumpScale: 0.38,
      roughness: 0.82,
      metalness: 0.02,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: '#ad5036',
      map: roofMaps.map,
      bumpMap: roofMaps.bumpMap,
      bumpScale: 0.45,
      roughness: 0.82,
      metalness: 0.02,
    }),
    lodgeRoofDark: new THREE.MeshStandardMaterial({
      color: '#7d5642',
      map: roofMaps.map,
      bumpMap: roofMaps.bumpMap,
      bumpScale: 0.48,
      roughness: 0.86,
      metalness: 0.03,
    }),
    slateRoof: new THREE.MeshStandardMaterial({
      color: '#545f6b',
      map: slateMap,
      roughness: 0.62,
      metalness: 0.14,
    }),
    wroughtIron: new THREE.MeshStandardMaterial({
      color: '#343b42',
      roughness: 0.44,
      metalness: 0.72,
    }),
    bridgeSteelBlue: new THREE.MeshStandardMaterial({
      color: '#8099af',
      roughness: 0.42,
      metalness: 0.76,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: '#766145',
      roughness: 0.4,
      metalness: 0.76,
    }),
    goldLeaf: new THREE.MeshStandardMaterial({
      color: '#cca347',
      roughness: 0.28,
      metalness: 0.85,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#5b8299',
      roughness: 0.08,
      metalness: 0.18,
      reflectivity: 0.9,
      envMapIntensity: 1.35,
      transparent: true,
      opacity: 0.78,
    }),
    corrugatedGlass: new THREE.MeshPhysicalMaterial({
      map: corrugatedMaps.map,
      bumpMap: corrugatedMaps.bumpMap,
      bumpScale: 0.75,
      roughnessMap: corrugatedMaps.roughnessMap,
      roughness: 0.14,
      metalness: 0.22,
      transparent: true,
      opacity: 0.9,
    }),
    warmInteriorGlow: new THREE.MeshStandardMaterial({
      color: '#ffdca8',
      emissive: '#d49a4a',
      emissiveIntensity: 0.45,
      roughness: 0.6,
    }),
    stadiumTranslucent: new THREE.MeshPhysicalMaterial({
      color: '#dce7ef',
      roughness: 0.34,
      metalness: 0.06,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    }),
    azulejo: new THREE.MeshStandardMaterial({
      map: azulejoMuralMaps.map,
      bumpMap: azulejoMuralMaps.bumpMap,
      bumpScale: 0.3,
      roughnessMap: azulejoMuralMaps.roughnessMap,
      roughness: 0.26,
      metalness: 0.08,
    }),
    clockDial: new THREE.MeshStandardMaterial({
      map: clockMap,
      roughness: 0.42,
      metalness: 0.05,
    }),
    turqClockDial: new THREE.MeshStandardMaterial({
      map: turqClockMap,
      roughness: 0.4,
      metalness: 0.08,
    }),
    calcada: new THREE.MeshStandardMaterial({
      map: calcadaMaps.map,
      bumpMap: calcadaMaps.bumpMap,
      bumpScale: 0.35,
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    asphalt: new THREE.MeshStandardMaterial({
      color: '#30343a',
      roughness: 0.92,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    roadVertex: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    parkTurf: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
    parkTurfFlat: new THREE.MeshStandardMaterial({
      color: '#486837',
      roughness: 0.94,
      metalness: 0.0,
    }),
    palmTrunk: new THREE.MeshStandardMaterial({
      color: '#6b5a49',
      roughness: 0.95,
    }),
    palmLeaf: new THREE.MeshStandardMaterial({
      color: '#446b32',
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
    // Deep Douro teal with controlled roughness and low envMapIntensity to prevent harsh white glare
    riverWater: new THREE.MeshStandardMaterial({
      color: '#0e2d36',
      normalMap: waterNormal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.56,
      metalness: 0.02,
      envMapIntensity: 0.22,
    }),
    pitchGrass: new THREE.MeshStandardMaterial({
      map: pitchMap,
      roughness: 0.88,
      metalness: 0.0,
    }),
    portoBlue: new THREE.MeshStandardMaterial({
      color: '#16376b',
      roughness: 0.52,
      metalness: 0.12,
    }),
    treeTrunk: new THREE.MeshStandardMaterial({
      color: '#4c3a2b',
      roughness: 0.95,
    }),
    treeCrown: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.88,
    }),
  };
}
