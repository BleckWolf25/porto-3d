/**
 * @file landmarkManifest.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Ordered manifest of every landmark's exclusion footprints and catalog entry, grouped by district.
 *
 * @description
 * Lists each landmark data module once in district order (bridges, center, boavistaFoz, gaia).
 * exclusionsData.ts derives LANDMARK_EXCLUSIONS and LANDMARK_CATALOG from this list, and the
 * district aggregators select their rows by district. This tree stays free of three imports so
 * the OSM worker and terrain pads can load exclusions without the renderer; builders are bound
 * by catalog id in ../landmarkBuilders.ts.
 *
 * @since 25/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import type { LandmarkCatalogEntry, LandmarkExclusion } from '../types.ts';
import { casaDaMusicaCatalog, casaDaMusicaExclusions } from './boavistaFoz/casaDaMusica.ts';
import { casteloDoQueijoCatalog, casteloDoQueijoExclusions } from './boavistaFoz/casteloDoQueijo.ts';
import { estadioDoDragaoCatalog, estadioDoDragaoExclusions } from './boavistaFoz/estadioDoDragao.ts';
import { farolimDeFelgueirasCatalog, farolimDeFelgueirasExclusions } from './boavistaFoz/farolimDeFelgueiras.ts';
import { forteDeSaoJoaoBaptistaCatalog, forteDeSaoJoaoBaptistaExclusions } from './boavistaFoz/forteDeSaoJoaoBaptista.ts';
import { pavilhaoRosaMotaCatalog, pavilhaoRosaMotaExclusions } from './boavistaFoz/pavilhaoRosaMota.ts';
import { rotundaDaBoavistaCatalog, rotundaDaBoavistaExclusions } from './boavistaFoz/rotundaDaBoavista.ts';
import { ponteDaArrabidaCatalog, ponteDaArrabidaExclusions } from './bridges/ponteDaArrabida.ts';
import { ponteDeSaoJoaoCatalog, ponteDeSaoJoaoExclusions } from './bridges/ponteDeSaoJoao.ts';
import { ponteDoFreixoCatalog, ponteDoFreixoExclusions } from './bridges/ponteDoFreixo.ts';
import { ponteDoInfanteCatalog, ponteDoInfanteExclusions } from './bridges/ponteDoInfante.ts';
import { ponteDomLuisICatalog, ponteDomLuisIExclusions } from './bridges/ponteDomLuisI.ts';
import { ponteMariaPiaCatalog, ponteMariaPiaExclusions } from './bridges/ponteMariaPia.ts';
import { alfandegaNovaCatalog, alfandegaNovaExclusions } from './center/alfandegaNova.ts';
import { camaraMunicipalDoPortoCatalog, camaraMunicipalDoPortoExclusions } from './center/camaraMunicipalDoPorto.ts';
import { capelaDasAlmasCatalog, capelaDasAlmasExclusions } from './center/capelaDasAlmas.ts';
import { estacaoSaoBentoCatalog, estacaoSaoBentoExclusions } from './center/estacaoSaoBento.ts';
import { hospitalSantoAntonioCatalog, hospitalSantoAntonioExclusions } from './center/hospitalSantoAntonio.ts';
import { igrejaDeSaoFranciscoCatalog, igrejaDeSaoFranciscoExclusions } from './center/igrejaDeSaoFrancisco.ts';
import { igrejaDoCarmoCatalog, igrejaDoCarmoExclusions } from './center/igrejaDoCarmo.ts';
import { igrejaSantoIldefonsoCatalog, igrejaSantoIldefonsoExclusions } from './center/igrejaSantoIldefonso.ts';
import { livrariaLelloCatalog, livrariaLelloExclusions } from './center/livrariaLello.ts';
import { mercadoDoBolhaoCatalog, mercadoDoBolhaoExclusions } from './center/mercadoDoBolhao.ts';
import { pacoEpiscopalCatalog, pacoEpiscopalExclusions } from './center/pacoEpiscopal.ts';
import { palacioDaBolsaCatalog, palacioDaBolsaExclusions } from './center/palacioDaBolsa.ts';
import { seCatedralCatalog, seCatedralExclusions } from './center/seCatedral.ts';
import { torreDosClerigosCatalog, torreDosClerigosExclusions } from './center/torreDosClerigos.ts';
import { portWineLodgesCatalog, portWineLodgesExclusions } from './gaia/portWineLodges.ts';
import { serraDoPilarCatalog, serraDoPilarExclusions } from './gaia/serraDoPilar.ts';
import { telefericoDeGaiaCatalog, telefericoDeGaiaExclusions } from './gaia/telefericoDeGaia.ts';

// ---------- TYPES

/**
 * Represents the district folder that owns a landmark builder and aggregator group.
 */
export type LandmarkDistrict = 'bridges' | 'center' | 'boavistaFoz' | 'gaia';

/**
 * Represents one landmark row pairing its exclusion footprints, catalog entry and district.
 */
export interface LandmarkManifestEntry {
  district: LandmarkDistrict;
  exclusions: LandmarkExclusion[];
  catalog: LandmarkCatalogEntry;
}

// ---------- CONSTANTS

export const LANDMARK_MANIFEST: LandmarkManifestEntry[] = [
  { district: 'bridges', exclusions: ponteDomLuisIExclusions, catalog: ponteDomLuisICatalog },
  { district: 'bridges', exclusions: ponteDaArrabidaExclusions, catalog: ponteDaArrabidaCatalog },
  { district: 'bridges', exclusions: ponteDoInfanteExclusions, catalog: ponteDoInfanteCatalog },
  { district: 'bridges', exclusions: ponteMariaPiaExclusions, catalog: ponteMariaPiaCatalog },
  { district: 'bridges', exclusions: ponteDeSaoJoaoExclusions, catalog: ponteDeSaoJoaoCatalog },
  { district: 'bridges', exclusions: ponteDoFreixoExclusions, catalog: ponteDoFreixoCatalog },
  { district: 'center', exclusions: torreDosClerigosExclusions, catalog: torreDosClerigosCatalog },
  { district: 'center', exclusions: seCatedralExclusions, catalog: seCatedralCatalog },
  { district: 'center', exclusions: pacoEpiscopalExclusions, catalog: pacoEpiscopalCatalog },
  { district: 'center', exclusions: estacaoSaoBentoExclusions, catalog: estacaoSaoBentoCatalog },
  { district: 'center', exclusions: camaraMunicipalDoPortoExclusions, catalog: camaraMunicipalDoPortoCatalog },
  { district: 'center', exclusions: palacioDaBolsaExclusions, catalog: palacioDaBolsaCatalog },
  { district: 'center', exclusions: igrejaDeSaoFranciscoExclusions, catalog: igrejaDeSaoFranciscoCatalog },
  { district: 'center', exclusions: alfandegaNovaExclusions, catalog: alfandegaNovaCatalog },
  { district: 'center', exclusions: igrejaDoCarmoExclusions, catalog: igrejaDoCarmoCatalog },
  { district: 'center', exclusions: mercadoDoBolhaoExclusions, catalog: mercadoDoBolhaoCatalog },
  { district: 'center', exclusions: capelaDasAlmasExclusions, catalog: capelaDasAlmasCatalog },
  { district: 'center', exclusions: igrejaSantoIldefonsoExclusions, catalog: igrejaSantoIldefonsoCatalog },
  { district: 'center', exclusions: livrariaLelloExclusions, catalog: livrariaLelloCatalog },
  { district: 'center', exclusions: hospitalSantoAntonioExclusions, catalog: hospitalSantoAntonioCatalog },
  { district: 'boavistaFoz', exclusions: casaDaMusicaExclusions, catalog: casaDaMusicaCatalog },
  { district: 'boavistaFoz', exclusions: rotundaDaBoavistaExclusions, catalog: rotundaDaBoavistaCatalog },
  { district: 'boavistaFoz', exclusions: pavilhaoRosaMotaExclusions, catalog: pavilhaoRosaMotaCatalog },
  { district: 'boavistaFoz', exclusions: casteloDoQueijoExclusions, catalog: casteloDoQueijoCatalog },
  { district: 'boavistaFoz', exclusions: forteDeSaoJoaoBaptistaExclusions, catalog: forteDeSaoJoaoBaptistaCatalog },
  { district: 'boavistaFoz', exclusions: farolimDeFelgueirasExclusions, catalog: farolimDeFelgueirasCatalog },
  { district: 'boavistaFoz', exclusions: estadioDoDragaoExclusions, catalog: estadioDoDragaoCatalog },
  { district: 'gaia', exclusions: serraDoPilarExclusions, catalog: serraDoPilarCatalog },
  { district: 'gaia', exclusions: portWineLodgesExclusions, catalog: portWineLodgesCatalog },
  { district: 'gaia', exclusions: telefericoDeGaiaExclusions, catalog: telefericoDeGaiaCatalog }
];
