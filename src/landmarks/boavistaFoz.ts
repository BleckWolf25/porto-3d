/**
 * @file boavistaFoz.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates Boavista and Foz landmarks (one module per landmark in ./boavistaFoz).
 *
 * @description
 * Composes every per-landmark builder in ./boavistaFoz into the single boavista-foz-landmarks group.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import type { TerrainSystem } from '../world/terrain.ts';
import { buildCasaDaMusica } from './boavistaFoz/casaDaMusica.ts';
import { buildCasteloDoQueijo } from './boavistaFoz/casteloDoQueijo.ts';
import { buildEstadioDoDragao } from './boavistaFoz/estadioDoDragao.ts';
import { buildFarolimDeFelgueiras } from './boavistaFoz/farolimDeFelgueiras.ts';
import { buildForteDeSaoJoaoBaptista } from './boavistaFoz/forteDeSaoJoaoBaptista.ts';
import { buildPavilhaoRosaMota } from './boavistaFoz/pavilhaoRosaMota.ts';
import { buildRotundaDaBoavista } from './boavistaFoz/rotundaDaBoavista.ts';

// ---------- PUBLIC API / EXPORTS

export function buildBoavistaFozLandmarks(terrain: TerrainSystem, materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'boavista-foz-landmarks';
  group.add(
    buildCasaDaMusica(terrain, materials),
    buildRotundaDaBoavista(terrain, materials),
    buildPavilhaoRosaMota(terrain, materials),
    buildEstadioDoDragao(terrain, materials),
    buildCasteloDoQueijo(terrain, materials),
    buildForteDeSaoJoaoBaptista(terrain, materials),
    buildFarolimDeFelgueiras(materials)
  );
  return group;
}
