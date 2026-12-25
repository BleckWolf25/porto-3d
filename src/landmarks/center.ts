/**
 * @file center.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates Porto's historic-center landmarks (one module per landmark in ./center).
 *
 * @description
 * Composes every per-landmark builder in ./center into the single center-landmarks group.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import type { TerrainSystem } from '../world/terrain.ts';
import { buildAlfandegaNova } from './center/alfandegaNova.ts';
import { buildIgrejaDeSaoFrancisco } from './center/igrejaDeSaoFrancisco.ts';
import { buildCamaraMunicipalDoPorto } from './center/camaraMunicipalDoPorto.ts';
import { buildCapelaDasAlmas } from './center/capelaDasAlmas.ts';
import { buildTorreDosClerigos } from './center/torreDosClerigos.ts';
import { buildHospitalSantoAntonio } from './center/hospitalSantoAntonio.ts';
import { buildIgrejaDoCarmo } from './center/igrejaDoCarmo.ts';
import { buildIgrejaSantoIldefonso } from './center/igrejaSantoIldefonso.ts';
import { buildLivrariaLello } from './center/livrariaLello.ts';
import { buildMercadoDoBolhao } from './center/mercadoDoBolhao.ts';
import { buildEstacaoSaoBento } from './center/estacaoSaoBento.ts';
import { buildPacoEpiscopal } from './center/pacoEpiscopal.ts';
import { buildPalacioDaBolsa } from './center/palacioDaBolsa.ts';
import { buildSeCatedral } from './center/seCatedral.ts';

// ---------- PUBLIC API / EXPORTS

export function buildCenterLandmarks(terrain: TerrainSystem, materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'center-landmarks';
  group.add(
    buildTorreDosClerigos(terrain, materials),
    buildSeCatedral(terrain, materials),
    buildPacoEpiscopal(terrain, materials),
    buildEstacaoSaoBento(terrain, materials),
    buildCamaraMunicipalDoPorto(terrain, materials),
    buildPalacioDaBolsa(terrain, materials),
    buildIgrejaDeSaoFrancisco(terrain, materials),
    buildAlfandegaNova(terrain, materials),
    buildIgrejaDoCarmo(terrain, materials),
    buildMercadoDoBolhao(terrain, materials),
    buildCapelaDasAlmas(terrain, materials),
    buildIgrejaSantoIldefonso(terrain, materials),
    buildLivrariaLello(terrain, materials),
    buildHospitalSantoAntonio(terrain, materials)
  );
  return group;
}
