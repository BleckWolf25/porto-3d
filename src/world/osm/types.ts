/**
 * @file types.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Normalized OpenStreetMap feature schemas and Overpass JSON response contracts.
 *
 * @description
 * Defines the serializable intermediate schemas for buildings, building parts, roads, railways,
 * parks, plazas, beaches, walls, and stitched water multipolygons emitted by normalize.ts and
 * consumed by the 3D mesh builders.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- TYPES
export interface OsmBuilding {
  id: string;
  osmType?: 'way' | 'relation';
  osmId?: number;
  outlineWayIds?: number[];
  outer: Array<[number, number]>;
  holes: Array<Array<[number, number]>>;
  tags: Record<string, string>;
}

export interface OsmRoad {
  id: string;
  coords: Array<[number, number]>;
  highway: string;
  lanes?: string;
  width?: string;
  sidewalk?: string;
  bridge: boolean;
  tunnel: boolean;
  bridgeKind?: string;
  tunnelKind?: string;
  layer?: number;
  oneway?: boolean;
  onewayReverse?: boolean;
  maxspeed?: number | null;
  surface?: string;
  service?: string;
  access?: string;
  name?: string;
}

export interface OsmRailway {
  id: string;
  coords: Array<[number, number]>;
  railway: string;
  tunnel: boolean;
  bridge?: boolean;
  layer?: number;
  service?: string;
  name?: string;
}

export interface OsmPark {
  id: string;
  outer: Array<[number, number]>;
  holes?: Array<Array<[number, number]>>;
  isForest: boolean;
  kind?: string;
}

export interface OsmBeach {
  id: string;
  outer: Array<[number, number]>;
}

export interface OsmPlaza {
  id: string;
  outer: Array<[number, number]>;
}

export interface OsmWall {
  id: string;
  coords: Array<[number, number]>;
}

export interface OsmWaterSegment {
  wayId: number;
  role: 'outer' | 'inner';
  coords: Array<[number, number]>;
}

export interface OsmWater {
  id: string;
  osmType: 'way' | 'relation';
  osmId: number;
  outer: Array<[number, number]>;
  holes: Array<Array<[number, number]>>;
  segments?: OsmWaterSegment[];
  isCoastline?: boolean;
  tags: Record<string, string>;
}

export interface NormalizedOsmChunk {
  schema?: number;
  buildings: OsmBuilding[];
  buildingParts?: OsmBuilding[];
  roads: OsmRoad[];
  railways: OsmRailway[];
  parks: OsmPark[];
  plazas?: OsmPlaza[];
  beaches?: OsmBeach[];
  walls?: OsmWall[];
  waters?: OsmWater[];
}

export interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  tags?: Record<string, string>;
  members?: Array<{ type: string; ref: number; role: string }>;
}

export interface OverpassResponse {
  remark?: string;
  elements?: OverpassElement[];
}
