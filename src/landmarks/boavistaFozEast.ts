/**
 * @file boavistaFozEast.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates Boavista, Foz and east-Porto landmarks (one module per landmark in ./boavistaFoz).
 *
 * @description
 * Composes every per-landmark builder in ./boavistaFoz into the single boavista-foz-east-landmarks group.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import type { TerrainSystem } from '../world/terrain.ts';
import { buildCasaDaMusicaDetailed } from './boavistaFoz/casaDaMusica.ts';
import { buildCasteloQueijo } from './boavistaFoz/casteloDoQueijo.ts';
import { buildEstadioDragaoDetailed } from './boavistaFoz/estadioDoDragao.ts';
import { buildFarolimFelgueiras } from './boavistaFoz/farolimDeFelgueiras.ts';
import { buildForteFoz } from './boavistaFoz/forteDaFoz.ts';
import { buildRosaMota } from './boavistaFoz/pavilhaoRosaMota.ts';
import { buildRotundaBoavista } from './boavistaFoz/rotundaDaBoavista.ts';

// ---------- PUBLIC API / EXPORTS

export function buildBoavistaFozEastLandmarks(terrain: TerrainSystem, materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'boavista-foz-east-landmarks';
  group.add(
    buildCasaDaMusicaDetailed(terrain, materials),
    buildRotundaBoavista(terrain, materials),
    buildRosaMota(terrain, materials),
    buildEstadioDragaoDetailed(terrain, materials),
    buildCasteloQueijo(terrain, materials),
    buildForteFoz(terrain, materials),
    buildFarolimFelgueiras(materials)
  );
  return group;
}
