/**
 * @file bridges.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates the six Douro bridges (one module per bridge in ./bridges).
 *
 * @description
 * Composes every per-bridge builder in ./bridges into the single douro-bridges group.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import { buildPonteDaArrabida } from './bridges/ponteDaArrabida.ts';
import { buildPonteDoFreixo } from './bridges/ponteDoFreixo.ts';
import { buildPonteDoInfante } from './bridges/ponteDoInfante.ts';
import { buildPonteDomLuisI } from './bridges/ponteDomLuisI.ts';
import { buildPonteMariaPia } from './bridges/ponteMariaPia.ts';
import { buildPonteDeSaoJoao } from './bridges/ponteDeSaoJoao.ts';

// ---------- PUBLIC API / EXPORTS

export function buildDouroBridges(materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'douro-bridges';
  group.add(
    buildPonteDomLuisI(materials),
    buildPonteDaArrabida(materials),
    buildPonteDoInfante(materials),
    buildPonteMariaPia(materials),
    buildPonteDeSaoJoao(materials),
    buildPonteDoFreixo(materials)
  );
  return group;
}
