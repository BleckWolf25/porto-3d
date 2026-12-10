/**
 * @file portoCenter.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates Porto's historic-center landmarks (one module per landmark in ./center).
 *
 * @description
 * Composes every per-landmark builder in ./center into the single porto-center-landmarks group.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import type { TerrainSystem } from '../world/terrain.ts';
import { buildAlfandega } from './center/alfandegaNova.ts';
import { buildIgrejaDeSaoFrancisco } from './center/igrejaDeSaoFrancisco.ts';
import { buildCamaraAliados } from './center/camaraAliados.ts';
import { buildCapelaDasAlmas } from './center/capelaDasAlmas.ts';
import { buildClerigos } from './center/torreDosClerigos.ts';
import { buildHospitalSantoAntonio } from './center/hospitalSantoAntonio.ts';
import { buildIgrejaDoCarmo } from './center/igrejaDoCarmo.ts';
import { buildIgrejaSantoIldefonso } from './center/igrejaSantoIldefonso.ts';
import { buildLivrariaLello } from './center/livrariaLello.ts';
import { buildMercadoDoBolhao } from './center/mercadoDoBolhao.ts';
import { buildSaoBento } from './center/estacaoSaoBento.ts';
import { buildPacoEpiscopal } from './center/pacoEpiscopal.ts';
import { buildPalacioDaBolsa } from './center/palacioDaBolsa.ts';
import { buildSeCatedral } from './center/seCatedral.ts';

// ---------- PUBLIC API / EXPORTS

export function buildPortoCenterLandmarks(terrain: TerrainSystem, materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'porto-center-landmarks';
  group.add(
    buildClerigos(terrain, materials),
    buildSeCatedral(terrain, materials),
    buildPacoEpiscopal(terrain, materials),
    buildSaoBento(terrain, materials),
    buildCamaraAliados(terrain, materials),
    buildPalacioDaBolsa(terrain, materials),
    buildIgrejaDeSaoFrancisco(terrain, materials),
    buildAlfandega(terrain, materials),
    buildIgrejaDoCarmo(terrain, materials),
    buildMercadoDoBolhao(terrain, materials),
    buildCapelaDasAlmas(terrain, materials),
    buildIgrejaSantoIldefonso(terrain, materials),
    buildLivrariaLello(terrain, materials),
    buildHospitalSantoAntonio(terrain, materials)
  );
  return group;
}
