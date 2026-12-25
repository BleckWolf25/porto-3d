/**
 * @file landmarkPalettes.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Registry mapping every catalogued landmark id to its texture palette factory.
 *
 * @description
 * Collects the create<Name>Palette factories exported by the per-landmark *Textures modules so
 * tests and tooling can inspect each landmark material seam without importing the builders.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import type { CityMaterials } from '../world/materials.ts';
import { createCasaDaMusicaPalette } from './boavistaFoz/casaDaMusicaTextures.ts';
import { createCasteloDoQueijoPalette } from './boavistaFoz/casteloDoQueijoTextures.ts';
import { createEstadioDoDragaoPalette } from './boavistaFoz/estadioDoDragaoTextures.ts';
import { createFarolimDeFelgueirasPalette } from './boavistaFoz/farolimDeFelgueirasTextures.ts';
import { createForteDeSaoJoaoBaptistaPalette } from './boavistaFoz/forteDeSaoJoaoBaptistaTextures.ts';
import { createPavilhaoRosaMotaPalette } from './boavistaFoz/pavilhaoRosaMotaTextures.ts';
import { createRotundaDaBoavistaPalette } from './boavistaFoz/rotundaDaBoavistaTextures.ts';
import { createPonteDaArrabidaPalette } from './bridges/ponteDaArrabidaTextures.ts';
import { createPonteDeSaoJoaoPalette } from './bridges/ponteDeSaoJoaoTextures.ts';
import { createPonteDomLuisIPalette } from './bridges/ponteDomLuisITextures.ts';
import { createPonteDoFreixoPalette } from './bridges/ponteDoFreixoTextures.ts';
import { createPonteDoInfantePalette } from './bridges/ponteDoInfanteTextures.ts';
import { createPonteMariaPiaPalette } from './bridges/ponteMariaPiaTextures.ts';
import { createAlfandegaNovaPalette } from './center/alfandegaNovaTextures.ts';
import { createCamaraMunicipalDoPortoPalette } from './center/camaraMunicipalDoPortoTextures.ts';
import { createCapelaDasAlmasPalette } from './center/capelaDasAlmasTextures.ts';
import { createEstacaoSaoBentoPalette } from './center/estacaoSaoBentoTextures.ts';
import { createHospitalSantoAntonioPalette } from './center/hospitalSantoAntonioTextures.ts';
import { createIgrejaDeSaoFranciscoPalette } from './center/igrejaDeSaoFranciscoTextures.ts';
import { createIgrejaDoCarmoPalette } from './center/igrejaDoCarmoTextures.ts';
import { createLivrariaLelloPalette } from './center/livrariaLelloTextures.ts';
import { createMercadoDoBolhaoPalette } from './center/mercadoDoBolhaoTextures.ts';
import { createPacoEpiscopalPalette } from './center/pacoEpiscopalTextures.ts';
import { createPalacioDaBolsaPalette } from './center/palacioDaBolsaTextures.ts';
import { createIgrejaSantoIldefonsoPalette } from './center/igrejaSantoIldefonsoTextures.ts';
import { createSeCatedralPalette } from './center/seCatedralTextures.ts';
import { createTorreDosClerigosPalette } from './center/torreDosClerigosTextures.ts';
import { createPortWineLodgesPalette } from './gaia/portWineLodgesTextures.ts';
import { createSerraDoPilarPalette } from './gaia/serraDoPilarTextures.ts';
import { createTelefericoDeGaiaPalette } from './gaia/telefericoDeGaiaTextures.ts';

// ---------- TYPES

/**
 * Represents a factory that builds the material palette of one landmark.
 */
export type LandmarkPaletteFactory = (materials: CityMaterials) => object;

// ---------- CONSTANTS

export const LANDMARK_PALETTES: Record<string, LandmarkPaletteFactory> = {
  'ponte-dom-luis-i': createPonteDomLuisIPalette,
  'ponte-arrabida': createPonteDaArrabidaPalette,
  'ponte-infante': createPonteDoInfantePalette,
  'ponte-maria-pia': createPonteMariaPiaPalette,
  'ponte-sao-joao': createPonteDeSaoJoaoPalette,
  'ponte-freixo': createPonteDoFreixoPalette,
  'torre-dos-clerigos': createTorreDosClerigosPalette,
  'se-catedral': createSeCatedralPalette,
  'paco-episcopal': createPacoEpiscopalPalette,
  'estacao-sao-bento': createEstacaoSaoBentoPalette,
  'camara-municipal-do-porto': createCamaraMunicipalDoPortoPalette,
  'palacio-da-bolsa': createPalacioDaBolsaPalette,
  'igreja-de-sao-francisco': createIgrejaDeSaoFranciscoPalette,
  'alfandega-nova': createAlfandegaNovaPalette,
  'igreja-do-carmo': createIgrejaDoCarmoPalette,
  'mercado-do-bolhao': createMercadoDoBolhaoPalette,
  'capela-das-almas': createCapelaDasAlmasPalette,
  'igreja-santo-ildefonso': createIgrejaSantoIldefonsoPalette,
  'livraria-lello': createLivrariaLelloPalette,
  'hospital-santo-antonio': createHospitalSantoAntonioPalette,
  'casa-da-musica': createCasaDaMusicaPalette,
  'rotunda-da-boavista': createRotundaDaBoavistaPalette,
  'pavilhao-rosa-mota': createPavilhaoRosaMotaPalette,
  'castelo-do-queijo': createCasteloDoQueijoPalette,
  'forte-de-sao-joao-baptista': createForteDeSaoJoaoBaptistaPalette,
  'farolim-de-felgueiras': createFarolimDeFelgueirasPalette,
  'estadio-do-dragao': createEstadioDoDragaoPalette,
  'serra-do-pilar': createSerraDoPilarPalette,
  'gaia-port-wine-lodges': createPortWineLodgesPalette,
  'teleferico-de-gaia': createTelefericoDeGaiaPalette
};
