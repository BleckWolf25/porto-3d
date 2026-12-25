/**
 * @file landmarkBuilders.ts
 *
 * @version 1.1.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Builder registry binding every catalogued landmark id to its procedural builder.
 *
 * @description
 * Adapts the per-landmark builders to one (terrain, materials) signature so the district
 * aggregators can compose their group straight from LANDMARK_MANIFEST, merges static opaque
 * meshes per material to cut draw calls, and stays outside the data tree so the data tree
 * remains three-free for the OSM worker.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import type { TerrainSystem } from '../world/terrain.ts';
import { mergeStaticMeshes } from './helpers.ts';
import { buildCasaDaMusica } from './boavistaFoz/casaDaMusica.ts';
import { buildCasteloDoQueijo } from './boavistaFoz/casteloDoQueijo.ts';
import { buildEstadioDoDragao } from './boavistaFoz/estadioDoDragao.ts';
import { buildFarolimDeFelgueiras } from './boavistaFoz/farolimDeFelgueiras.ts';
import { buildForteDeSaoJoaoBaptista } from './boavistaFoz/forteDeSaoJoaoBaptista.ts';
import { buildPavilhaoRosaMota } from './boavistaFoz/pavilhaoRosaMota.ts';
import { buildRotundaDaBoavista } from './boavistaFoz/rotundaDaBoavista.ts';
import { buildPonteDaArrabida } from './bridges/ponteDaArrabida.ts';
import { buildPonteDeSaoJoao } from './bridges/ponteDeSaoJoao.ts';
import { buildPonteDoFreixo } from './bridges/ponteDoFreixo.ts';
import { buildPonteDoInfante } from './bridges/ponteDoInfante.ts';
import { buildPonteDomLuisI } from './bridges/ponteDomLuisI.ts';
import { buildPonteMariaPia } from './bridges/ponteMariaPia.ts';
import { buildAlfandegaNova } from './center/alfandegaNova.ts';
import { buildCamaraMunicipalDoPorto } from './center/camaraMunicipalDoPorto.ts';
import { buildCapelaDasAlmas } from './center/capelaDasAlmas.ts';
import { buildEstacaoSaoBento } from './center/estacaoSaoBento.ts';
import { buildHospitalSantoAntonio } from './center/hospitalSantoAntonio.ts';
import { buildIgrejaDeSaoFrancisco } from './center/igrejaDeSaoFrancisco.ts';
import { buildIgrejaDoCarmo } from './center/igrejaDoCarmo.ts';
import { buildIgrejaSantoIldefonso } from './center/igrejaSantoIldefonso.ts';
import { buildLivrariaLello } from './center/livrariaLello.ts';
import { buildMercadoDoBolhao } from './center/mercadoDoBolhao.ts';
import { buildPacoEpiscopal } from './center/pacoEpiscopal.ts';
import { buildPalacioDaBolsa } from './center/palacioDaBolsa.ts';
import { buildSeCatedral } from './center/seCatedral.ts';
import { buildTorreDosClerigos } from './center/torreDosClerigos.ts';
import { buildPortWineLodges } from './gaia/portWineLodges.ts';
import { buildSerraDoPilar } from './gaia/serraDoPilar.ts';
import { buildTelefericoDeGaia } from './gaia/telefericoDeGaia.ts';

// ---------- TYPES

/**
 * Represents a landmark builder callable with terrain and the shared city materials.
 */
export type LandmarkBuilder = (terrain: TerrainSystem, materials: CityMaterials) => THREE.Group;

// ---------- CONSTANTS

const MERGE_SKIP = new Set(['rotunda-da-boavista']);

function wrapBuilder(id: string, builder: LandmarkBuilder): LandmarkBuilder {
  return (terrain, materials) => {
    const group = builder(terrain, materials);
    if (!MERGE_SKIP.has(id)) {
      mergeStaticMeshes(group);
    }
    return group;
  };
}

const RAW_BUILDERS: Record<string, LandmarkBuilder> = {
  'ponte-dom-luis-i': (_terrain, materials) => buildPonteDomLuisI(materials),
  'ponte-arrabida': (_terrain, materials) => buildPonteDaArrabida(materials),
  'ponte-infante': (_terrain, materials) => buildPonteDoInfante(materials),
  'ponte-maria-pia': (_terrain, materials) => buildPonteMariaPia(materials),
  'ponte-sao-joao': (_terrain, materials) => buildPonteDeSaoJoao(materials),
  'ponte-freixo': (_terrain, materials) => buildPonteDoFreixo(materials),
  'torre-dos-clerigos': buildTorreDosClerigos,
  'se-catedral': buildSeCatedral,
  'paco-episcopal': buildPacoEpiscopal,
  'estacao-sao-bento': buildEstacaoSaoBento,
  'camara-municipal-do-porto': buildCamaraMunicipalDoPorto,
  'palacio-da-bolsa': buildPalacioDaBolsa,
  'igreja-de-sao-francisco': buildIgrejaDeSaoFrancisco,
  'alfandega-nova': buildAlfandegaNova,
  'igreja-do-carmo': buildIgrejaDoCarmo,
  'mercado-do-bolhao': buildMercadoDoBolhao,
  'capela-das-almas': buildCapelaDasAlmas,
  'igreja-santo-ildefonso': buildIgrejaSantoIldefonso,
  'livraria-lello': buildLivrariaLello,
  'hospital-santo-antonio': buildHospitalSantoAntonio,
  'casa-da-musica': buildCasaDaMusica,
  'rotunda-da-boavista': buildRotundaDaBoavista,
  'pavilhao-rosa-mota': buildPavilhaoRosaMota,
  'castelo-do-queijo': buildCasteloDoQueijo,
  'forte-de-sao-joao-baptista': buildForteDeSaoJoaoBaptista,
  'farolim-de-felgueiras': (_terrain, materials) => buildFarolimDeFelgueiras(materials),
  'estadio-do-dragao': buildEstadioDoDragao,
  'serra-do-pilar': buildSerraDoPilar,
  'gaia-port-wine-lodges': buildPortWineLodges,
  'teleferico-de-gaia': buildTelefericoDeGaia
};

export const LANDMARK_BUILDERS: Record<string, LandmarkBuilder> = Object.fromEntries(
  Object.entries(RAW_BUILDERS).map(([id, builder]) => [id, wrapBuilder(id, builder)])
);
