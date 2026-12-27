/**
 * @file styles.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary OSM building filtering, metric height estimation, roof classification, and color toning.
 *
 * @description
 * Filters out underground levels, street furniture, and non-building elements (preventing
 * floating street artifacts), parses OSM dimensional tags, normalizes saturated OSM wall and
 * roof colors in HSL space to realistic Porto architectural tones, enforces flat roofs on
 * large/irregular footprints, and assigns stone foundation gradient palettes.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { hasExplicitPitchedRoofTag, isEligibleForPitchedRoof } from '../../geo/polygon2d.ts';
import type { Point2D } from '../../geo/projection.ts';

// ---------- CONSTANTS

const PALETTE_RIBEIRA = ['#cfa65e', '#b27860', '#98655a', '#d8cdbb', '#c39a78', '#8b978d', '#cbbd9c'];
const PALETTE_HISTORIC = ['#dfd2bc', '#d4c4a8', '#c99a80', '#b47e6c', '#cdb588', '#c7cfd1', '#e4e0d6'];
const PALETTE_AZULEJO = ['#c4d2dc', '#b6c7d2', '#d4dee4', '#acc0ce', '#dfe5e8'];
const ROOF_FLAT_HISTORIC = ['#96462f', '#a45138', '#8b402d', '#9c4c34'];
const PALETTE_BAIXA = ['#e1d9c9', '#d4ccbb', '#cabfa9', '#d6dde0', '#e6e1d6'];
const PALETTE_BOAVISTA = ['#dadce0', '#c8cdd2', '#b3bac2', '#e2dfd8', '#a3b0bc'];
const PALETTE_GAIA_CELLAR = ['#eae2d6', '#dfd6c7', '#cfc4b2'];

const ROOF_TERRACOTTA = ['#a54d33', '#b85a3d', '#92432e', '#bf6647'];
const ROOF_MODERN = ['#555c65', '#646a73', '#494f58'];

const NEUTRAL_LIMESTONE = new THREE.Color('#e5dfd4');

// ---------- TYPES

export type FacadeKind = 'historic' | 'azulejo' | 'modern';

export interface ParsedHeight {
  wallHeight: number;
  roofHeight: number;
  minHeight: number;
  floorHeight: number;
}

export interface BuildingStyle {
  foundationTopColor: THREE.Color;
  foundationBaseColor: THREE.Color;
  plinthColor: THREE.Color;
  wallColor: THREE.Color;
  roofColor: THREE.Color;
  flatRoof: boolean;
  facadeKind: FacadeKind;
}

// ---------- HELPER FUNCTIONS

function parseOsmNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = String(raw).trim().replace(',', '.');
  const m = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*(m|ft|feet)?$/i);
  if (!m) return null;
  const val = parseFloat(m[1]);
  if (!Number.isFinite(val)) return null;
  const unit = m[2]?.toLowerCase();
  return unit === 'ft' || unit === 'feet' ? val * 0.3048 : val;
}

// ---------- PUBLIC API / EXPORTS

export function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PT_COLOR_WORDS: Record<string, string> = {
  branco: '#e9e5dc',
  amarelo: '#d8b44a',
  ocre: '#c49a45',
  vermelho: '#b04a3a',
  azul: '#5b7fa6',
  verde: '#6e8f74',
  cinzento: '#9a9b9c',
  cinza: '#9a9b9c',
  bege: '#d2c4a8',
  castanho: '#8a6244',
  laranja: '#c9773c',
  preto: '#333333',
  rosa: '#c98f8f',
  creme: '#e3d9c1',
};

function resolveColorToken(token: string): string | null {
  const t = token.trim().toLowerCase();
  if (!t) return null;
  // Avoid spamming Three.js warnings for free-text colour tags (e.g. "Azulejo amarelo e azul").
  if (/^#[0-9a-f]{3,8}$/.test(t) || /^(rgb|rgba|hsl|hsla)\(/.test(t)) return t;
  if (/^[a-z]+$/.test(t)) {
    for (const word of t.split(/[^a-z]+/)) {
      if (PT_COLOR_WORDS[word]) return PT_COLOR_WORDS[word];
    }
    if (typeof CSS !== 'undefined' && CSS.supports?.('color', t)) return t;
    if (typeof document !== 'undefined') {
      const probe = document.createElement('span');
      probe.style.color = t;
      if (probe.style.color) return t;
    }
    if (['white', 'yellow', 'red', 'blue', 'green', 'grey', 'gray', 'beige', 'brown', 'orange', 'black', 'pink', 'cream', 'tan', 'ivory', 'maroon', 'navy', 'silver'].includes(t)) {
      return t;
    }
  }
  return null;
}

export function normalizeOsmColor(raw: string | undefined, kind: 'wall' | 'roof'): THREE.Color | null {
  if (!raw) return null;
  const firstToken = raw.split(';')[0]?.trim();
  if (!firstToken) return null;
  const resolved = resolveColorToken(firstToken);
  if (!resolved) return null;

  const col = new THREE.Color(resolved);

  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);

  if (kind === 'wall') {
    const originalS = hsl.s;
    hsl.s = Math.min(hsl.s, 0.38);
    hsl.l = Math.max(0.34, Math.min(0.84, hsl.l));
    col.setHSL(hsl.h, hsl.s, hsl.l);
    if (originalS > 0.52) {
      col.lerp(NEUTRAL_LIMESTONE, 0.24);
    }
  } else {
    hsl.s = Math.min(hsl.s, 0.44);
    hsl.l = Math.max(0.24, Math.min(0.60, hsl.l));
    col.setHSL(hsl.h, hsl.s, hsl.l);
  }
  return col;
}

export function shouldSkipNonBuildingTag(tags: Record<string, string>): boolean {
  const bVal = tags.building;
  const partVal = tags['building:part'];
  if (!bVal && !partVal) return true;
  if (bVal === 'no' || bVal === 'bridge' || bVal === 'construction' || tags.ruins === 'yes') return true;
  if (tags.location === 'underground' || tags.tunnel === 'yes') return true;

  const layer = parseOsmNumber(tags.layer);
  if (layer !== null && layer < 0) {
    return true;
  }

  const level = parseOsmNumber(tags.level);
  if (level !== null && level < 0 && !tags['building:levels'] && !tags.height) {
    return true;
  }

  const manMade = tags.man_made;
  if (
    (manMade === 'storage_tank' ||
      manMade === 'silo' ||
      manMade === 'chimney' ||
      manMade === 'mast' ||
      manMade === 'water_tower') &&
    (!bVal || bVal === 'yes' || bVal === 'industrial')
  ) {
    return true;
  }

  return false;
}

export function parseBuildingDimensions(
  tags: Record<string, string>,
  centroidX: number,
  centroidZ: number,
  area: number,
  seed: number
): ParsedHeight {
  const isModernZone =
    (centroidX < -900 && centroidZ < -500) ||
    tags.building === 'commercial' ||
    tags.building === 'office';
  const floorHeight = isModernZone ? 3.3 : 3.15;

  let minHeight = parseOsmNumber(tags['min_height']) ?? 0;
  if (minHeight <= 0) {
    const minLevels = parseOsmNumber(tags['building:min_level']);
    if (minLevels !== null && minLevels > 0 && minLevels < 40) {
      minHeight = minLevels * floorHeight;
    }
  }
  if (minHeight < 0 || minHeight > 120) minHeight = 0;

  let explicitRoofH = parseOsmNumber(tags['roof:height']);
  if (explicitRoofH === null) {
    const roofLevels = parseOsmNumber(tags['roof:levels']);
    if (roofLevels !== null && roofLevels > 0 && roofLevels <= 4) {
      explicitRoofH = roofLevels * 2.5;
    }
  }
  if (explicitRoofH !== null && (explicitRoofH < 0 || explicitRoofH > 20)) {
    explicitRoofH = null;
  }

  let totalHeight = parseOsmNumber(tags.height || tags['building:height']);
  if (totalHeight !== null && (totalHeight <= 1.8 || totalHeight > 220)) {
    totalHeight = null;
  }

  const levels = parseOsmNumber(tags['building:levels']);
  const type = tags.building;
  const defaultRoofH =
    tags['roof:shape'] === 'flat' || type === 'commercial' || type === 'office' || type === 'industrial'
      ? 0
      : Math.min(3.2, Math.max(1.2, Math.sqrt(area) * 0.13));
  const roofH = explicitRoofH ?? defaultRoofH;

  if (totalHeight !== null) {
    const netTotal = Math.max(2.2, totalHeight - minHeight);
    const clampedRoof = Math.min(roofH, netTotal * 0.35);
    return {
      wallHeight: Math.max(2.2, netTotal - clampedRoof),
      roofHeight: clampedRoof,
      minHeight,
      floorHeight,
    };
  }

  if (levels !== null && levels > 0 && levels < 70) {
    return {
      wallHeight: Math.max(2.6, levels * floorHeight + 0.4),
      roofHeight: roofH,
      minHeight,
      floorHeight,
    };
  }

  let wallHeight: number;
  if (type === 'roof' || type === 'carport') {
    wallHeight = 3.2 + (seed % 2) * 0.6;
  } else if (type === 'garage' || type === 'garages' || type === 'shed' || type === 'hut' || type === 'kiosk') {
    wallHeight = 2.8 + (seed % 2) * 0.5;
  } else if (area < 30) {
    wallHeight = 3.2 + (seed % 3);
  } else if (area < 65) {
    wallHeight = 6.2 + (seed % 4);
  } else if (type === 'church' || type === 'cathedral' || type === 'chapel') {
    wallHeight = 14 + (seed % 5);
  } else if (type === 'industrial' || type === 'warehouse') {
    wallHeight = 7.2 + (seed % 4);
  } else if (type === 'house' || type === 'detached' || type === 'semidetached_house' || type === 'terrace') {
    wallHeight = 6.6 + (seed % 3);
  } else if (centroidX > -1200 && centroidX < 1000 && centroidZ > -700 && centroidZ < 600) {
    wallHeight = 11.5 + (seed % 8);
  } else if (centroidZ > 450) {
    wallHeight = 7.8 + (seed % 6);
  } else {
    wallHeight = 9.5 + (seed % 9);
  }

  return { wallHeight, roofHeight: roofH, minHeight, floorHeight };
}

export function shouldUseFlatRoof(
  tags: Record<string, string>,
  outer: Point2D[],
  holes2D: Point2D[][],
  area: number,
  height: number
): boolean {
  const roofShape = tags['roof:shape'];
  const type = tags.building;

  if (
    roofShape === 'flat' ||
    height > 23 ||
    type === 'commercial' ||
    type === 'office' ||
    type === 'industrial' ||
    type === 'warehouse' ||
    type === 'hospital' ||
    type === 'school' ||
    type === 'university' ||
    type === 'civic' ||
    type === 'public' ||
    type === 'roof'
  ) {
    return true;
  }

  // Untagged roofs: small, roughly rectangular footprints (< 250 m2) get pitched terracotta.
  // An explicit roof:shape tag (gabled/hipped/...) allows larger footprints up to 1800 m2.
  return !isEligibleForPitchedRoof(outer, holes2D, area, hasExplicitPitchedRoofTag(tags));
}

export function chooseBuildingStyle(
  tags: Record<string, string>,
  centroidX: number,
  centroidZ: number,
  height: number,
  seed: number,
  outer?: Point2D[],
  holes2D: Point2D[][] = [],
  area = 0
): BuildingStyle {
  const isRibeiraFront = centroidX > -800 && centroidX < 550 && centroidZ > 150 && centroidZ < 620;
  const isGaiaCellar = centroidZ > 500 && centroidZ < 1100 && centroidX > -900 && centroidX < 500 && height < 13;
  const isHistoric = centroidX > -1400 && centroidX < 1200 && centroidZ > -950 && centroidZ < 950;
  const isBoavistaOrModern =
    (centroidX < -900 && centroidZ < -500) ||
    height > 23 ||
    tags.building === 'commercial' ||
    tags.building === 'office';

  let facadeKind: FacadeKind;
  let wallHex: string;

  if (isBoavistaOrModern) {
    facadeKind = 'modern';
    wallHex = PALETTE_BOAVISTA[seed % PALETTE_BOAVISTA.length];
  } else if (isRibeiraFront) {
    facadeKind = seed % 6 === 0 ? 'azulejo' : 'historic';
    wallHex =
      facadeKind === 'azulejo'
        ? PALETTE_AZULEJO[seed % PALETTE_AZULEJO.length]
        : PALETTE_RIBEIRA[seed % PALETTE_RIBEIRA.length];
  } else if (isGaiaCellar) {
    facadeKind = 'historic';
    wallHex = PALETTE_GAIA_CELLAR[seed % PALETTE_GAIA_CELLAR.length];
  } else if (isHistoric && seed % 4 === 0) {
    facadeKind = 'azulejo';
    wallHex = PALETTE_AZULEJO[seed % PALETTE_AZULEJO.length];
  } else if (isHistoric) {
    facadeKind = 'historic';
    wallHex = PALETTE_HISTORIC[seed % PALETTE_HISTORIC.length];
  } else {
    facadeKind = seed % 5 === 0 ? 'azulejo' : 'historic';
    wallHex = PALETTE_BAIXA[seed % PALETTE_BAIXA.length];
  }

  const explicitWall = normalizeOsmColor(tags['building:colour'], 'wall');
  const explicitRoof = normalizeOsmColor(tags['roof:colour'], 'roof');

  const flatRoof = outer
    ? shouldUseFlatRoof(tags, outer, holes2D, area, height)
    : tags['roof:shape'] === 'flat' ||
      height > 23 ||
      tags.building === 'commercial' ||
      tags.building === 'office' ||
      tags.building === 'industrial' ||
      tags.building === 'warehouse' ||
      tags.building === 'roof' ||
      area >= 250 ||
      holes2D.length > 0;

  // Porto's large building stock keeps terracotta roofs even on big/hipped blocks; a flat parapet
  // deck in a historic district still reads far closer to the city in terracotta than in slate gray.
  const roofPalette = flatRoof
    ? isBoavistaOrModern
      ? ROOF_MODERN
      : ROOF_FLAT_HISTORIC
    : ROOF_TERRACOTTA;
  const roofHex = roofPalette[seed % roofPalette.length];

  return {
    foundationTopColor: new THREE.Color('#b6aea1'),
    foundationBaseColor: new THREE.Color('#7f786d'),
    plinthColor: new THREE.Color('#c2bab0'),
    wallColor: explicitWall ?? new THREE.Color(wallHex),
    roofColor: explicitRoof ?? new THREE.Color(roofHex),
    flatRoof,
    facadeKind,
  };
}
