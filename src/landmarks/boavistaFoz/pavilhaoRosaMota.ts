/**
 * @file pavilhaoRosaMota.ts
 *
 * @version 2.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 exterior replica of Pavilhão Rosa Mota (Super Bock Arena, Porto).
 *
 * @description
 * Replaces the generic cylinder-and-sphere placeholder with José Carlos Loureiro's iconic
 * 1951–1956 hemispherical concrete dome at Palácio de Cristal: 73.6 m cantilevered white ring
 * beam supported by 32 splayed concrete exterior buttresses, recessed reflective glazed lobby
 * curtain wall, curved SUPER BOCK ARENA roof-edge lettering facing North (-Z), spherical-cap
 * olive-sage ribbed dome shell (R_SPH = 40.45 m) with 32 radial concrete ribs and 576 instanced
 * normal-aligned circular skylight blisters, terracotta-red apex oculus collar with raised white
 * rim and acoustic cupola cap, curved SW maintenance track arc, and granite entrance plaza apron
 * with steps and circular concrete planters.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { placeAtTerrain, StrutBatch, V } from '../helpers.ts';
import {
  createPavilhaoRosaMotaPalette,
  type PavilhaoRosaMotaPalette,
} from './pavilhaoRosaMotaTextures.ts';

// ---------- CONSTANTS

const R_BASE = 36.0;
const Y_BEAM = 6.2;
const Y_APEX_VIRTUAL = 28.2;
const R_OCULUS = 10.2;

// Exact spherical cap passing through (r = 36.0, y = 6.2) and virtual apex (r = 0, y = 28.2)
const DOME_RISE = Y_APEX_VIRTUAL - Y_BEAM;
const R_SPH = (R_BASE * R_BASE + DOME_RISE * DOME_RISE) / (2 * DOME_RISE);
const Y_SPH_CENTER = Y_APEX_VIRTUAL - R_SPH;

const RIB_COUNT = 32;
const BLISTER_ROWS = 9;

// ---------- HELPER FUNCTIONS

function domeY(r: number): number {
  return Y_SPH_CENTER + Math.sqrt(Math.max(0, R_SPH * R_SPH - r * r));
}

function domeNormal(theta: number, r: number): THREE.Vector3 {
  const y = domeY(r);
  return new THREE.Vector3(
    Math.cos(theta) * r,
    y - Y_SPH_CENTER,
    Math.sin(theta) * r
  ).normalize();
}

function localTerrainDeltaY(
  group: THREE.Group,
  terrain: TerrainSystem,
  localX: number,
  localZ: number
): number {
  const cosR = Math.cos(group.rotation.y);
  const sinR = Math.sin(group.rotation.y);
  const wx = group.position.x + localX * cosR + localZ * sinR;
  const wz = group.position.z - localX * sinR + localZ * cosR;
  return terrain.sampleElevation(wx, wz) - group.position.y;
}

// ---------- SECTION BUILDERS

function buildPlazaAndPlanters(g: THREE.Group, pal: PavilhaoRosaMotaPalette, plinthBotY: number): void {
  // Paved circular entrance esplanade apron anchored solidly into Palácio de Cristal bluff
  const apronH = 0.14 - plinthBotY;
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(45.8, 46.2, apronH, 64),
    pal.plazaStone
  );
  apron.position.set(0, plinthBotY + apronH * 0.5, 0);
  apron.receiveShadow = true;
  g.add(apron);

  // Subtle North (-Z) entrance stair landing & flanking circular concrete planters (photo im27!)
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(24 + i * 1.4, 0.22, 0.9),
      pal.plazaStone
    );
    step.position.set(0, 0.04 - i * 0.14, -42.5 - i * 0.85);
    step.receiveShadow = true;
    g.add(step);
  }

  for (const sx of [-11.5, 11.5]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.35, 1.05, 16), pal.whiteConcrete);
    pot.position.set(sx, 0.66, -42.2);
    pot.castShadow = true;
    pot.receiveShadow = true;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.12, 16), pal.planterSoil);
    soil.position.set(sx, 1.15, -42.2);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), pal.planterFoliage);
    bush.scale.set(1.25, 0.55, 1.25);
    bush.position.set(sx, 1.35, -42.2);
    bush.castShadow = true;
    g.add(pot, soil, bush);
  }
}

function buildLobbyButtressesAndSign(g: THREE.Group, pal: PavilhaoRosaMotaPalette): void {
  // Solid dark inner backing drum safely behind the glass so hollow sky never shows through
  const core = new THREE.Mesh(new THREE.CylinderGeometry(32.5, 32.5, Y_BEAM, 48), pal.interiorCore);
  core.position.set(0, Y_BEAM * 0.5, 0);
  g.add(core);

  // Recessed glazed curtain lobby wall wrapping full circumference
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(35.35, 35.35, Y_BEAM - 0.1, 64, 1, true),
    pal.lobbyGlass
  );
  glass.position.set(0, (Y_BEAM - 0.1) * 0.5, 0);
  g.add(glass);

  // Cantilevered white concrete ring beam supporting the ribbed dome shell
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(36.75, 36.2, 0.72, 64), pal.whiteConcrete);
  beam.position.set(0, Y_BEAM + 0.12, 0);
  beam.castShadow = true;
  beam.receiveShadow = true;
  g.add(beam);

  // Lower concrete perimeter curb beneath glazing
  const curb = new THREE.Mesh(new THREE.CylinderGeometry(35.65, 35.85, 0.34, 64), pal.whiteConcrete);
  curb.position.set(0, 0.28, 0);
  curb.receiveShadow = true;
  g.add(curb);

  // 32 splayed white concrete exterior buttress piers leaning gracefully inward (im27 & im28!)
  const buttressGeom = new THREE.BoxGeometry(0.95, 7.25, 2.35);
  const buttresses = new THREE.InstancedMesh(buttressGeom, pal.whiteConcrete, RIB_COUNT);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < RIB_COUNT; i++) {
    const a = (i / RIB_COUNT) * Math.PI * 2;
    const pBot = V(Math.cos(a) * 38.6, 0.0, Math.sin(a) * 38.6);
    const pTop = V(Math.cos(a) * 35.8, Y_BEAM + 0.25, Math.sin(a) * 35.8);
    const mid = pBot.clone().add(pTop).multiplyScalar(0.5);
    const dir = pTop.clone().sub(pBot).normalize();
    dummy.position.copy(mid);
    dummy.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    // Align pier wide depth radially outward
    dummy.rotateY(-a + Math.PI * 0.5);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    buttresses.setMatrixAt(i, dummy.matrix);
  }
  buttresses.instanceMatrix.needsUpdate = true;
  buttresses.castShadow = true;
  buttresses.receiveShadow = true;
  g.add(buttresses);

  // Curved alpha-tested white "SUPER BOCK ARENA" roof-edge lettering facing North (-Z)
  const signArcLen = 0.64;
  const signGeom = new THREE.CylinderGeometry(
    36.35,
    36.35,
    2.45,
    24,
    1,
    true,
    Math.PI - signArcLen * 0.5,
    signArcLen
  );
  const sign = new THREE.Mesh(signGeom, pal.arenaSign);
  sign.position.set(0, Y_BEAM + 1.45, 0);
  g.add(sign);
}

function buildRibbedDomeBlistersAndOculus(g: THREE.Group, pal: PavilhaoRosaMotaPalette): void {
  // Smooth outward-facing LatheGeometry dome shell (bottom -> top points yield outward normals!)
  const profile: THREE.Vector2[] = [];
  const segsR = 26;
  for (let i = 0; i <= segsR; i++) {
    const t = i / segsR;
    const r = R_BASE + (R_OCULUS - R_BASE) * t;
    profile.push(new THREE.Vector2(r, domeY(r)));
  }
  const domeGeom = new THREE.LatheGeometry(profile, 64);
  const dome = new THREE.Mesh(domeGeom, pal.domeShell);
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  // 32 raised slender radial concrete ribs curving smoothly from ring beam to oculus collar
  const ribs = new StrutBatch();
  const ribSteps = 9;
  for (let i = 0; i < RIB_COUNT; i++) {
    const theta = (i / RIB_COUNT) * Math.PI * 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    for (let k = 0; k < ribSteps; k++) {
      const r0 = R_BASE - (k / ribSteps) * (R_BASE - R_OCULUS);
      const r1 = R_BASE - ((k + 1) / ribSteps) * (R_BASE - R_OCULUS);
      const n0 = domeNormal(theta, r0);
      const n1 = domeNormal(theta, r1);
      ribs.add(
        V(c * r0, domeY(r0), s * r0).addScaledVector(n0, 0.08),
        V(c * r1, domeY(r1), s * r1).addScaledVector(n1, 0.08),
        0.13
      );
    }
  }
  g.add(ribs.build(pal.domeRib, 5));

  // 576 instanced normal-aligned circular concrete skylight blisters (64 cols × 9 rows, 1 draw call!)
  const totalBlisters = RIB_COUNT * 2 * BLISTER_ROWS;
  const blisterOuterGeom = new THREE.CylinderGeometry(0.46, 0.58, 0.36, 8);
  const blisterCapGeom = new THREE.CylinderGeometry(0.32, 0.36, 0.08, 8);
  blisterCapGeom.translate(0, 0.17, 0);

  const blisters = new THREE.InstancedMesh(blisterOuterGeom, pal.blisterShell, totalBlisters);
  const lenses = new THREE.InstancedMesh(blisterCapGeom, pal.blisterLens, totalBlisters);
  const dummy = new THREE.Object3D();
  const up = V(0, 1, 0);
  let idx = 0;

  for (let row = 0; row < BLISTER_ROWS; row++) {
    const t = row / (BLISTER_ROWS - 1);
    const r = 12.0 + t * 21.6;
    const y = domeY(r);
    const scaleXZ = 0.62 + t * 0.44;
    for (let b = 0; b < RIB_COUNT; b++) {
      for (const offset of [0.3, 0.7]) {
        const theta = ((b + offset) / RIB_COUNT) * Math.PI * 2;
        const n = domeNormal(theta, r);
        dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
        dummy.position.addScaledVector(n, 0.06);
        dummy.quaternion.setFromUnitVectors(up, n);
        dummy.scale.set(scaleXZ, 1.0, scaleXZ);
        dummy.updateMatrix();
        blisters.setMatrixAt(idx, dummy.matrix);
        lenses.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
  }
  blisters.instanceMatrix.needsUpdate = true;
  lenses.instanceMatrix.needsUpdate = true;
  blisters.castShadow = true;
  blisters.receiveShadow = true;
  g.add(blisters, lenses);

  // Signature terracotta-red oculus collar ring + white clerestory drum + domed acoustic cap (im28/29/30!)
  const yOculus = domeY(R_OCULUS);
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 10.95, 0.85, 48),
    pal.oculusTerracotta
  );
  collar.position.set(0, yOculus - 0.12, 0);
  collar.castShadow = true;
  collar.receiveShadow = true;
  g.add(collar);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(8.35, 8.5, 1.35, 48), pal.whiteConcrete);
  drum.position.set(0, yOculus + 0.68, 0);
  drum.castShadow = true;
  drum.receiveShadow = true;
  g.add(drum);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 7.6, 0.55, 48), pal.cupolaCap);
  cap.position.set(0, yOculus + 1.24, 0);
  cap.receiveShadow = true;
  g.add(cap);

  // Distinctive curved metallic maintenance rail track sweeping across the SW quadrant (im29 & im30!)
  const trackPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const r = R_OCULUS + 0.6 + t * (R_BASE - R_OCULUS - 1.2);
    const theta = Math.PI * 0.48 + t * Math.PI * 0.55;
    const n = domeNormal(theta, r);
    trackPts.push(V(Math.cos(theta) * r, domeY(r), Math.sin(theta) * r).addScaledVector(n, 0.25));
  }
  const trackCurve = new THREE.CatmullRomCurve3(trackPts);
  const trackMesh = new THREE.Mesh(
    new THREE.TubeGeometry(trackCurve, 28, 0.14, 5, false),
    pal.steelTrack
  );
  trackMesh.castShadow = true;
  g.add(trackMesh);
}

// ---------- PUBLIC API / EXPORTS

export function buildPavilhaoRosaMota(terrain: TerrainSystem, _m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.62590, 41.14790, terrain, 0);
  g.name = 'pavilhao-rosa-mota';

  const minLocalDeltaY = Math.min(
    localTerrainDeltaY(g, terrain, -44, 0),
    localTerrainDeltaY(g, terrain, 44, 0),
    localTerrainDeltaY(g, terrain, 0, -44),
    localTerrainDeltaY(g, terrain, 0, 44)
  );
  const plinthBotY = Math.min(-2.2, minLocalDeltaY - 1.2);

  const pal = createPavilhaoRosaMotaPalette();
  buildPlazaAndPlanters(g, pal, plinthBotY);
  buildLobbyButtressesAndSign(g, pal);
  buildRibbedDomeBlistersAndOculus(g, pal);

  return g;
}
