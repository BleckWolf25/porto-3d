/**
 * @file mercadoDoBolhao.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Mercado do Bolhão.
 *
 * @description
 * Builds Mercado do Bolhão as a named, terrain-anchored group.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { addShadowBox, placeAtTerrain } from '../helpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildMercadoDoBolhao(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const bolhao = placeAtTerrain(-8.60685, 41.14925, terrain, 0.12);
  bolhao.name = 'mercado-do-bolhao';
  addShadowBox(bolhao, 68, 12, 8, 0, 6, -24, m.warmLimestone);
  addShadowBox(bolhao, 68, 12, 8, 0, 6, 24, m.warmLimestone);
  addShadowBox(bolhao, 8, 12, 56, -30, 6, 0, m.warmLimestone);
  addShadowBox(bolhao, 8, 12, 56, 30, 6, 0, m.warmLimestone);
  addShadowBox(bolhao, 52, 8, 36, 0, 4, 0, m.glass);
  addShadowBox(bolhao, 68, 2.5, 8, 0, 13.2, -24, m.terracotta);
  addShadowBox(bolhao, 68, 2.5, 8, 0, 13.2, 24, m.terracotta);
  return bolhao;
}
