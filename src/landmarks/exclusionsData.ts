/**
 * @file exclusionsData.ts
 *
 * @version 0.4.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Assembles landmark exclusion footprints, camera presets and the inspectable landmark catalog.
 *
 * @description
 * Composes the per-landmark data modules in ./data (original ordering preserved) and re-exports shared types and camera presets.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import { CAMERA_PRESETS } from './cameraPresets.ts';
import type { LandmarkCatalogEntry, LandmarkExclusion } from './types.ts';
import { casaDaMusicaCatalog, casaDaMusicaExclusions } from './data/boavistaFoz/casaDaMusica.ts';
import { casteloDoQueijoCatalog, casteloDoQueijoExclusions } from './data/boavistaFoz/casteloDoQueijo.ts';
import { estadioDoDragaoCatalog, estadioDoDragaoExclusions } from './data/boavistaFoz/estadioDoDragao.ts';
import { farolimDeFelgueirasCatalog, farolimDeFelgueirasExclusions } from './data/boavistaFoz/farolimDeFelgueiras.ts';
import { forteDaFozCatalog, forteDaFozExclusions } from './data/boavistaFoz/forteDaFoz.ts';
import { pavilhaoRosaMotaCatalog, pavilhaoRosaMotaExclusions } from './data/boavistaFoz/pavilhaoRosaMota.ts';
import { rotundaDaBoavistaCatalog, rotundaDaBoavistaExclusions } from './data/boavistaFoz/rotundaDaBoavista.ts';
import { ponteDaArrabidaCatalog, ponteDaArrabidaExclusions } from './data/bridges/ponteDaArrabida.ts';
import { ponteDeSaoJoaoCatalog, ponteDeSaoJoaoExclusions } from './data/bridges/ponteDeSaoJoao.ts';
import { ponteDluisCatalog, ponteDluisExclusions } from './data/bridges/ponteDluis.ts';
import { ponteDoFreixoCatalog, ponteDoFreixoExclusions } from './data/bridges/ponteDoFreixo.ts';
import { ponteDoInfanteCatalog, ponteDoInfanteExclusions } from './data/bridges/ponteDoInfante.ts';
import { ponteMariaPiaCatalog, ponteMariaPiaExclusions } from './data/bridges/ponteMariaPia.ts';
import { alfandegaNovaCatalog, alfandegaNovaExclusions } from './data/center/alfandegaNova.ts';
import { camaraAliadosCatalog, camaraAliadosExclusions } from './data/center/camaraAliados.ts';
import { capelaDasAlmasCatalog, capelaDasAlmasExclusions } from './data/center/capelaDasAlmas.ts';
import { estacaoSaoBentoCatalog, estacaoSaoBentoExclusions } from './data/center/estacaoSaoBento.ts';
import { hospitalSantoAntonioCatalog, hospitalSantoAntonioExclusions } from './data/center/hospitalSantoAntonio.ts';
import { igrejaDeSaoFranciscoCatalog, igrejaDeSaoFranciscoExclusions } from './data/center/igrejaDeSaoFrancisco.ts';
import { igrejaDoCarmoCatalog, igrejaDoCarmoExclusions } from './data/center/igrejaDoCarmo.ts';
import { igrejaSantoIldefonsoCatalog, igrejaSantoIldefonsoExclusions } from './data/center/igrejaSantoIldefonso.ts';
import { livrariaLelloCatalog, livrariaLelloExclusions } from './data/center/livrariaLello.ts';
import { mercadoDoBolhaoCatalog, mercadoDoBolhaoExclusions } from './data/center/mercadoDoBolhao.ts';
import { pacoEpiscopalCatalog, pacoEpiscopalExclusions } from './data/center/pacoEpiscopal.ts';
import { palacioDaBolsaCatalog, palacioDaBolsaExclusions } from './data/center/palacioDaBolsa.ts';
import { seCatedralCatalog, seCatedralExclusions } from './data/center/seCatedral.ts';
import { torreDosClerigosCatalog, torreDosClerigosExclusions } from './data/center/torreDosClerigos.ts';
import { portWineLodgesCatalog, portWineLodgesExclusions } from './data/gaia/portWineLodges.ts';
import { serraDoPilarCatalog, serraDoPilarExclusions } from './data/gaia/serraDoPilar.ts';
import { telefericoDeGaiaCatalog, telefericoDeGaiaExclusions } from './data/gaia/telefericoDeGaia.ts';

// ---------- PUBLIC API / EXPORTS

export { CAMERA_PRESETS };
export type { CameraPreset, LandmarkCatalogEntry, LandmarkExclusion, LandmarkZone } from './types.ts';

export const LANDMARK_EXCLUSIONS: LandmarkExclusion[] = [
  ...torreDosClerigosExclusions,
  ...seCatedralExclusions,
  ...pacoEpiscopalExclusions,
  ...estacaoSaoBentoExclusions,
  ...camaraAliadosExclusions,
  ...palacioDaBolsaExclusions,
  ...igrejaDeSaoFranciscoExclusions,
  ...alfandegaNovaExclusions,
  ...igrejaDoCarmoExclusions,
  ...mercadoDoBolhaoExclusions,
  ...capelaDasAlmasExclusions,
  ...igrejaSantoIldefonsoExclusions,
  ...livrariaLelloExclusions,
  ...hospitalSantoAntonioExclusions,
  ...casaDaMusicaExclusions,
  ...rotundaDaBoavistaExclusions,
  ...pavilhaoRosaMotaExclusions,
  ...estadioDoDragaoExclusions,
  ...casteloDoQueijoExclusions,
  ...forteDaFozExclusions,
  ...farolimDeFelgueirasExclusions,
  ...serraDoPilarExclusions,
  ...portWineLodgesExclusions,
  ...telefericoDeGaiaExclusions,
  ...ponteDluisExclusions,
  ...ponteDaArrabidaExclusions,
  ...ponteDoInfanteExclusions,
  ...ponteMariaPiaExclusions,
  ...ponteDeSaoJoaoExclusions,
  ...ponteDoFreixoExclusions,
];

export const LANDMARK_CATALOG: LandmarkCatalogEntry[] = [
  ponteDluisCatalog,
  ponteDaArrabidaCatalog,
  ponteDoInfanteCatalog,
  ponteMariaPiaCatalog,
  ponteDeSaoJoaoCatalog,
  ponteDoFreixoCatalog,
  torreDosClerigosCatalog,
  seCatedralCatalog,
  pacoEpiscopalCatalog,
  estacaoSaoBentoCatalog,
  camaraAliadosCatalog,
  palacioDaBolsaCatalog,
  igrejaDeSaoFranciscoCatalog,
  alfandegaNovaCatalog,
  igrejaDoCarmoCatalog,
  mercadoDoBolhaoCatalog,
  capelaDasAlmasCatalog,
  igrejaSantoIldefonsoCatalog,
  livrariaLelloCatalog,
  hospitalSantoAntonioCatalog,
  casaDaMusicaCatalog,
  rotundaDaBoavistaCatalog,
  pavilhaoRosaMotaCatalog,
  casteloDoQueijoCatalog,
  forteDaFozCatalog,
  farolimDeFelgueirasCatalog,
  estadioDoDragaoCatalog,
  serraDoPilarCatalog,
  portWineLodgesCatalog,
  telefericoDeGaiaCatalog,
];
