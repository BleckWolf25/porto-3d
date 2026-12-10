/**
 * @file bridges.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Aggregates the six Douro bridges (one module per bridge in ./bridges).
 *
 * @description
 * Composes every per-bridge builder in ./bridges into the single douro-bridges group.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../world/materials.ts';
import { buildPonteArrabida } from './bridges/ponteDaArrabida.ts';
import { buildPonteFreixo } from './bridges/ponteDoFreixo.ts';
import { buildPonteInfante } from './bridges/ponteDoInfante.ts';
import { buildPonteLuisI } from './bridges/ponteDluis.ts';
import { buildPonteMariaPia } from './bridges/ponteMariaPia.ts';
import { buildPonteSaoJoao } from './bridges/ponteDeSaoJoao.ts';

// ---------- PUBLIC API / EXPORTS

export function buildDouroBridges(materials: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'douro-bridges';
  group.add(
    buildPonteLuisI(materials),
    buildPonteArrabida(materials),
    buildPonteInfante(materials),
    buildPonteMariaPia(materials),
    buildPonteSaoJoao(materials),
    buildPonteFreixo(materials)
  );
  return group;
}
