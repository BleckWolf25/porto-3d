/**
 * @file specs.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Cross-section, material, lane, speed and grade tables for every Porto street and rail class.
 *
 * @description
 * One source of truth shared by the road renderer, the terrain profiler and the traffic
 * network export. Values follow OSM class conventions and Porto street geometry (narrow
 * calçada sidewalks, sett-paved living streets, stair streets as steps).
 *
 * @since 27/12/2026
 * @updated 27/12/2026
 */

// ---------- TYPES

export type RoadMaterial = 'asphalt' | 'calcada' | 'track';
export type RoadMarkings = 'dashed' | 'none';

export interface RoadSpec {
  width: number;
  lanes: number;
  laneWidth: number;
  sidewalk: number;
  median: number;
  material: RoadMaterial;
  color: string;
  markings: RoadMarkings;
  lift: number;
  maxGrade: number;
  speedKmh: number;
  step: number;
  bridgeThickness: number;
  /** True for pedestrian-only ways that must not be used as vehicle lanes. */
  pedestrianOnly: boolean;
}

export interface RailSpec {
  width: number;
  color: string;
  lift: number;
  maxGrade: number;
  speedKmh: number;
  step: number;
  bridgeThickness: number;
  isMetro: boolean;
  isTram: boolean;
}

export type RoadClassId = number;

// ---------- CONSTANTS

export const ROAD_CLASS_IDS: Record<string, RoadClassId> = {
  motorway: 1,
  motorway_link: 2,
  trunk: 3,
  trunk_link: 4,
  primary: 5,
  primary_link: 6,
  secondary: 7,
  secondary_link: 8,
  tertiary: 9,
  tertiary_link: 10,
  residential: 11,
  unclassified: 12,
  living_street: 13,
  pedestrian: 14,
  service: 15,
  road: 16,
  track: 17,
  footway: 18,
  steps: 19,
  path: 20,
  cycleway: 21,
  motorway_junction: 15,
};

const BASE: Omit<RoadSpec, 'width' | 'lanes' | 'laneWidth' | 'sidewalk' | 'color' | 'material' | 'maxGrade' | 'speedKmh' | 'pedestrianOnly'> = {
  median: 0,
  markings: 'none',
  lift: 0.34,
  step: 4,
  bridgeThickness: 0.8,
};

function spec(partial: Partial<RoadSpec> & Pick<RoadSpec, 'width' | 'color'>): RoadSpec {
  const width = partial.width;
  const lanes = partial.lanes ?? Math.max(1, Math.round(width / 3.2));
  const laneWidth = partial.laneWidth ?? (lanes > 1 ? width / lanes : width);
  return {
    ...BASE,
    sidewalk: 0,
    material: 'asphalt',
    maxGrade: 0.14,
    speedKmh: 30,
    pedestrianOnly: false,
    ...partial,
    lanes,
    laneWidth,
  };
}

// Surface lifts are small because the LiDAR ground model already contains the road surface.
// Large lifts made every street float above its verges. Steep Porto hills need realistic grades,
// especially on footways, paths and stair streets.
export const ROAD_SPECS: Record<string, RoadSpec> = {
  motorway: spec({ width: 14, lanes: 4, color: '#272b30', maxGrade: 0.08, speedKmh: 100, markings: 'dashed', lift: 0.10, step: 8, bridgeThickness: 1.2, sidewalk: 0 }),
  motorway_link: spec({ width: 8.5, lanes: 2, color: '#2b2f35', maxGrade: 0.10, speedKmh: 60, lift: 0.09, step: 7, bridgeThickness: 1.0 }),
  trunk: spec({ width: 12, lanes: 4, color: '#2b2f35', maxGrade: 0.09, speedKmh: 90, markings: 'dashed', lift: 0.10, step: 7, bridgeThickness: 1.1 }),
  trunk_link: spec({ width: 8, lanes: 2, color: '#30343b', maxGrade: 0.11, speedKmh: 55, lift: 0.09, step: 7, bridgeThickness: 0.9 }),
  primary: spec({ width: 10.5, lanes: 2, laneWidth: 3.5, sidewalk: 1.6, color: '#30343b', maxGrade: 0.12, speedKmh: 50, markings: 'dashed', lift: 0.08, step: 5, bridgeThickness: 1.0 }),
  primary_link: spec({ width: 7.4, lanes: 2, color: '#343940', maxGrade: 0.14, speedKmh: 40, lift: 0.08, step: 6, bridgeThickness: 0.9 }),
  secondary: spec({ width: 8.5, lanes: 2, sidewalk: 1.4, color: '#353a42', maxGrade: 0.14, speedKmh: 40, markings: 'dashed', lift: 0.07, step: 6, bridgeThickness: 0.9 }),
  secondary_link: spec({ width: 6.5, lanes: 2, color: '#3a3f47', maxGrade: 0.16, speedKmh: 35, lift: 0.07, step: 6, bridgeThickness: 0.8 }),
  tertiary: spec({ width: 7.2, lanes: 2, sidewalk: 1.2, color: '#3c4149', maxGrade: 0.16, speedKmh: 35, lift: 0.07, step: 6, bridgeThickness: 0.8 }),
  tertiary_link: spec({ width: 6.0, lanes: 2, color: '#40454d', maxGrade: 0.18, speedKmh: 30, lift: 0.06, step: 6, bridgeThickness: 0.8 }),
  residential: spec({ width: 5.8, lanes: 2, color: '#464b52', maxGrade: 0.20, speedKmh: 30, lift: 0.06, step: 8, bridgeThickness: 0.7 }),
  unclassified: spec({ width: 5.5, lanes: 2, color: '#494e56', maxGrade: 0.22, speedKmh: 30, lift: 0.06, step: 8, bridgeThickness: 0.7 }),
  road: spec({ width: 6.0, lanes: 2, color: '#464b52', maxGrade: 0.20, speedKmh: 30, lift: 0.06, step: 8 }),
  living_street: spec({ width: 5.2, lanes: 1, color: '#8f8779', material: 'calcada', maxGrade: 0.22, speedKmh: 20, lift: 0.05, step: 8, pedestrianOnly: true }),
  pedestrian: spec({ width: 6.4, lanes: 1, color: '#9c9486', material: 'calcada', maxGrade: 0.25, speedKmh: 15, lift: 0.05, step: 8, pedestrianOnly: true }),
  service: spec({ width: 3.8, lanes: 1, color: '#4f545b', maxGrade: 0.25, speedKmh: 20, lift: 0.05, step: 8, bridgeThickness: 0.6 }),
  footway: spec({ width: 2.4, lanes: 1, color: '#aca495', material: 'calcada', maxGrade: 0.45, speedKmh: 5, lift: 0.05, step: 8, pedestrianOnly: true }),
  steps: spec({ width: 2.2, lanes: 1, color: '#b3ab9c', material: 'calcada', maxGrade: 0.95, speedKmh: 4, lift: 0.04, step: 5, pedestrianOnly: true }),
  path: spec({ width: 2.0, lanes: 1, color: '#a99f8d', material: 'calcada', maxGrade: 0.55, speedKmh: 5, lift: 0.05, step: 8, pedestrianOnly: true }),
  cycleway: spec({ width: 2.2, lanes: 1, color: '#a99f8d', material: 'calcada', maxGrade: 0.30, speedKmh: 15, lift: 0.05, step: 8, pedestrianOnly: true }),
  track: spec({ width: 3.5, lanes: 1, color: '#9a907f', material: 'track', maxGrade: 0.35, speedKmh: 15, lift: 0.05, step: 8, pedestrianOnly: false }),
  motorway_junction: spec({ width: 3.8, lanes: 1, color: '#4f545b', maxGrade: 0.25, speedKmh: 20, lift: 0.05, step: 8 }),
};

export const DEFAULT_ROAD_SPEC = ROAD_SPECS.residential;

export function getRoadSpec(highway: string): RoadSpec {
  return ROAD_SPECS[highway] ?? DEFAULT_ROAD_SPEC;
}

export const RAIL_SPECS: Record<string, RailSpec> = {
  tram: { width: 3.2, color: '#6a645a', lift: 0.07, maxGrade: 0.18, speedKmh: 20, step: 6, bridgeThickness: 0.7, isMetro: false, isTram: true },
  light_rail: { width: 3.6, color: '#4c4640', lift: 0.10, maxGrade: 0.10, speedKmh: 60, step: 7, bridgeThickness: 1.0, isMetro: true, isTram: false },
  subway: { width: 3.6, color: '#4c4640', lift: 0.10, maxGrade: 0.10, speedKmh: 60, step: 7, bridgeThickness: 1.0, isMetro: true, isTram: false },
  monorail: { width: 3.4, color: '#4c4640', lift: 0.10, maxGrade: 0.10, speedKmh: 50, step: 7, bridgeThickness: 1.0, isMetro: true, isTram: false },
  rail: { width: 3.2, color: '#3e3a35', lift: 0.14, maxGrade: 0.06, speedKmh: 80, step: 7, bridgeThickness: 1.1, isMetro: false, isTram: false },
  narrow_gauge: { width: 2.8, color: '#3e3a35', lift: 0.12, maxGrade: 0.08, speedKmh: 50, step: 7, bridgeThickness: 1.0, isMetro: false, isTram: false },
  funicular: { width: 3.0, color: '#5a544b', lift: 0.10, maxGrade: 0.45, speedKmh: 15, step: 5, bridgeThickness: 0.8, isMetro: false, isTram: false },
};

export const RAIL_CLASS_IDS: Record<string, RoadClassId> = {
  tram: 40,
  light_rail: 41,
  subway: 42,
  monorail: 43,
  rail: 44,
  narrow_gauge: 45,
  funicular: 46,
};

export const DEFAULT_RAIL_SPEC = RAIL_SPECS.light_rail;

export function getRailSpec(railway: string): RailSpec {
  return RAIL_SPECS[railway] ?? DEFAULT_RAIL_SPEC;
}
