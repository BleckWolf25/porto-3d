/**
 * @file serraDoPilar.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Mosteiro da Serra do Pilar.
 *
 * @description
 * Builds the cylindrical church, cloister, viaduct and barracks wing.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { placeAtTerrain } from '../helpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildSerraDoPilar(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.60755, 41.13815, terrain, -0.18);
  g.name = 'serra-do-pilar';

  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(58, 62, 16, 24), m.granite);
  terrace.position.set(0, -7, 0);
  terrace.castShadow = true;
  terrace.receiveShadow = true;
  g.add(terrace);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(56, 56, 0.4, 24), m.calcada);
  deck.position.set(0, 1.1, 0);
  deck.receiveShadow = true;
  g.add(deck);

  const viaductBase = new THREE.Mesh(new THREE.BoxGeometry(58, 22, 10), m.granite);
  viaductBase.position.set(-14, -10, -28);
  viaductBase.castShadow = true;
  viaductBase.receiveShadow = true;
  g.add(viaductBase);
  for (let i = -3; i <= 3; i++) {
    const archVoid = new THREE.Mesh(new THREE.BoxGeometry(4.8, 12, 10.6), m.darkGranite);
    archVoid.position.set(-14 + i * 7.8, -8, -28);
    archVoid.receiveShadow = true;
    g.add(archVoid);
  }

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17, 21, 32), m.whitePlaster);
  drum.position.set(-14, 10.5, 0);
  drum.castShadow = true;
  drum.receiveShadow = true;
  g.add(drum);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.15, 21.5, 1.3), m.clerigosGranite);
    pil.position.set(-14 + Math.cos(a) * 16.9, 10.5, Math.sin(a) * 16.9);
    pil.rotation.y = -a;
    g.add(pil);
  }

  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(17.8, 17.8, 1.3, 32), m.warmLimestone);
  cornice.position.set(-14, 21.2, 0);
  g.add(cornice);

  const coneRoof = new THREE.Mesh(new THREE.ConeGeometry(18.2, 7.8, 32), m.terracotta);
  coneRoof.position.set(-14, 25.4, 0);
  coneRoof.castShadow = true;
  g.add(coneRoof);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 7.5, 12), m.whitePlaster);
  lantern.position.set(-14, 31.0, 0);
  g.add(lantern);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(3.5, 3.4, 12), m.terracotta);
  lanternCap.position.set(-14, 36.2, 0);
  g.add(lanternCap);

  const bellTower = new THREE.Mesh(new THREE.BoxGeometry(6.8, 28, 6.8), m.clerigosGranite);
  bellTower.position.set(-31, 14, -7);
  bellTower.castShadow = true;
  const belfryCap = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.5, 4), m.terracotta);
  belfryCap.rotation.y = Math.PI / 4;
  belfryCap.position.set(-31, 30.2, -7);
  g.add(bellTower, belfryCap);

  const cloisterOuter = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 10.5, 28, 1, true), m.warmLimestoneDouble);
  cloisterOuter.position.set(16, 5.2, 0);
  cloisterOuter.castShadow = true;
  g.add(cloisterOuter);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 10, 8), m.granite);
    col.position.set(16 + Math.cos(a) * 11, 5, Math.sin(a) * 11);
    g.add(col);
  }
  const cloisterRoof = new THREE.Mesh(new THREE.TorusGeometry(13.5, 2.6, 4, 28), m.terracotta);
  cloisterRoof.rotation.x = Math.PI / 2;
  cloisterRoof.position.set(16, 11, 0);
  g.add(cloisterRoof);

  const wingLen = 158;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(wingLen, 10.5, 16), m.whitePlaster);
  wing.position.set(82, 5.2, 6);
  wing.castShadow = true;
  wing.receiveShadow = true;
  g.add(wing);

  const wingBase = new THREE.Mesh(new THREE.BoxGeometry(wingLen + 0.6, 10.0, 16.6), m.granite);
  wingBase.position.set(82, -4.2, 6);
  wingBase.castShadow = true;
  wingBase.receiveShadow = true;
  g.add(wingBase);

  const wingRoof = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, wingLen + 1, 3), m.terracotta);
  wingRoof.rotation.z = Math.PI / 2;
  wingRoof.scale.set(0.45, 1, 1);
  wingRoof.position.set(82, 12.2, 6);
  wingRoof.castShadow = true;
  g.add(wingRoof);

  for (let x = 22; x <= 148; x += 21) {
    const dormer = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.8, 4.5), m.whitePlaster);
    dormer.position.set(x, 12.8, -0.5);
    const dCap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.4, 4), m.terracotta);
    dCap.rotation.y = Math.PI / 4;
    dCap.position.set(x, 16.0, -0.5);
    g.add(dormer, dCap);
  }

  return g;
}
