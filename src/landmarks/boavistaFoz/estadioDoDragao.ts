/**
 * @file estadioDoDragao.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Estádio do Dragão.
 *
 * @description
 * Builds Estádio do Dragão as a named group.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createEstadioDoDragaoPalette } from './estadioDoDragaoTextures.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { doubleSided, instancedBoxes, loftRing, placeAtTerrain, ringXZ, StrutBatch, V } from '../helpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildEstadioDragaoDetailed(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const pal = createEstadioDoDragaoPalette(m);

  const g = placeAtTerrain(-8.5839, 41.1618, terrain, 0.14);
  g.name = 'estadio-do-dragao';

  const seatMat = doubleSided(pal.portoBlue);
  const concreteDS = doubleSided(pal.whiteConcrete);
  const glassDS = doubleSided(pal.glass);

  const hf = (th: number): number => 0.64 + 0.36 * Math.pow(Math.abs(Math.cos(th)), 1.4);
  const flat = (): number => 1;
  const SEGS = 96;

  const runoff = new THREE.Mesh(new THREE.BoxGeometry(82, 0.3, 120), pal.parkTurfFlat);
  runoff.position.set(0, 0.1, 0);
  runoff.receiveShadow = true;
  g.add(runoff);

  const pitch = new THREE.Mesh(new THREE.BoxGeometry(68, 0.2, 105), pal.pitchGrass);
  pitch.position.set(0, 0.35, 0);
  pitch.receiveShadow = true;
  g.add(pitch);

  const goals = new StrutBatch();
  for (const zs of [-1, 1]) {
    const z = zs * 52.5;
    goals.add(V(-3.66, 0.4, z), V(-3.66, 2.85, z), 0.06);
    goals.add(V(3.66, 0.4, z), V(3.66, 2.85, z), 0.06);
    goals.add(V(-3.66, 2.85, z), V(3.66, 2.85, z), 0.06);
    goals.add(V(-3.66, 2.85, z), V(-3.66, 0.4, z + zs * 2), 0.03);
    goals.add(V(3.66, 2.85, z), V(3.66, 0.4, z + zs * 2), 0.03);
  }
  g.add(goals.build(pal.whitePlaster, 5));

  g.add(
    loftRing(
      [
        { a: 104, b: 128, y: -16 },
        { a: 104, b: 128, y: 4 },
        { a: 100, b: 124, y: 6.5 },
        { a: 92, b: 116, y: 6.5 },
      ],
      SEGS,
      flat,
      concreteDS,
      16,
      1
    )
  );

  g.add(
    loftRing(
      [
        { a: 40, b: 59, y: 0.8 },
        { a: 52, b: 71, y: 8.5, raked: true },
        { a: 63, b: 82, y: 17, raked: true },
      ],
      SEGS,
      hf,
      seatMat,
      40,
      12
    )
  );
  g.add(
    loftRing(
      [
        { a: 63, b: 82, y: 17, raked: true },
        { a: 63.5, b: 82.5, y: 20.5, raked: true },
        { a: 70, b: 89, y: 22, raked: true },
      ],
      SEGS,
      hf,
      concreteDS,
      24,
      1
    )
  );
  g.add(
    loftRing(
      [
        { a: 70, b: 89, y: 22, raked: true },
        { a: 81, b: 100, y: 31, raked: true },
        { a: 92, b: 111, y: 41, raked: true },
      ],
      SEGS,
      hf,
      seatMat,
      40,
      14
    )
  );
  g.add(
    loftRing(
      [
        { a: 92, b: 111, y: 41, raked: true },
        { a: 96, b: 115, y: 41, raked: true },
        { a: 97, b: 116, y: 6.5 },
      ],
      SEGS,
      hf,
      concreteDS,
      48,
      1
    )
  );
  g.add(
    loftRing(
      [
        { a: 97.4, b: 116.4, y: 14 },
        { a: 97.4, b: 116.4, y: 18.5 },
      ],
      SEGS,
      flat,
      glassDS,
      60,
      1
    )
  );

  const piers: { p: THREE.Vector3; ry: number; s: [number, number, number] }[] = [];
  const nP = 48;
  for (let i = 0; i < nP; i++) {
    const th = ((i + 0.5) / nP) * Math.PI * 2;
    const [x, z] = ringXZ(98.2, 117.2, th);
    const [x2, z2] = ringXZ(98.2, 117.2, th + 0.01);
    const ry = Math.atan2(-(z2 - z), x2 - x);
    const h = 34 * hf(th) + 2;
    piers.push({ p: V(x, 6.5 + h * 0.5 - 2, z), ry, s: [1.1, h, 3.2] });
  }
  g.add(instancedBoxes(pal.whiteConcrete, piers));

  const towers: { p: THREE.Vector3; ry: number; s: [number, number, number] }[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      towers.push({ p: V(sx * 94, 18, sz * 112), ry: sx * sz * 0.5, s: [11, 36, 11] });
    }
  }
  g.add(instancedBoxes(pal.whiteConcrete, towers));

  const ZMAX = 100;
  const archY = (t: number): number => 28 + 28 * (1 - t * t);
  const archX = (t: number): number => 56 - 6 * t * t;
  const roofInnerX = (t: number): number => 52 - 12 * t * t;
  const roofOuterX = (t: number): number => 99 - 8 * t * t;
  const roofInnerY = (t: number): number => archY(t) - 4;
  const roofOuterY = (t: number): number => roofInnerY(t) - 11 * (1 - t * t);

  const NT = 40;
  const NS = 8;
  const arches = new StrutBatch();
  const hangers = new StrutBatch();

  for (const xs of [-1, 1]) {
    const pos: number[] = [];
    const uvs: number[] = [];
    const ix: number[] = [];
    for (let i = 0; i <= NT; i++) {
      const t = -0.94 + (1.88 * i) / NT;
      for (let j = 0; j <= NS; j++) {
        const s = j / NS;
        const x = xs * (roofInnerX(t) + (roofOuterX(t) - roofInnerX(t)) * s);
        const y = roofInnerY(t) + (roofOuterY(t) - roofInnerY(t)) * s;
        pos.push(x, y, t * ZMAX);
        uvs.push(i / 4, s * 2);
      }
    }
    for (let i = 0; i < NT; i++) {
      for (let j = 0; j < NS; j++) {
        const a0 = i * (NS + 1) + j;
        const a1 = a0 + 1;
        const b0 = a0 + NS + 1;
        const b1 = b0 + 1;
        if (xs > 0) {
          ix.push(a0, b0, a1, a1, b0, b1);
        } else {
          ix.push(a0, a1, b0, a1, b1, b0);
        }
      }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(ix);
    geom.computeVertexNormals();
    const roof = new THREE.Mesh(geom, pal.stadiumTranslucent);
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    for (let i = 0; i <= NT; i += 2) {
      const t = -0.94 + (1.88 * i) / NT;
      const zi = t * ZMAX;
      hangers.add(V(xs * roofInnerX(t), roofInnerY(t), zi), V(xs * roofOuterX(t), roofOuterY(t), zi), 0.16);
      arches.add(V(xs * archX(t), archY(t) - 4.2, zi), V(xs * roofInnerX(t), roofInnerY(t), zi), 0.12);
    }

    const SEG = 28;
    for (let i = 0; i < SEG; i++) {
      const t0 = -0.94 + (1.88 * i) / SEG;
      const t1 = -0.94 + (1.88 * (i + 1)) / SEG;
      const z0 = t0 * ZMAX;
      const z1 = t1 * ZMAX;
      const top0 = V(xs * archX(t0), archY(t0), z0);
      const top1 = V(xs * archX(t1), archY(t1), z1);
      const in0 = V(xs * archX(t0) - 2.3, archY(t0) - 4.2, z0);
      const in1 = V(xs * archX(t1) - 2.3, archY(t1) - 4.2, z1);
      const out0 = V(xs * archX(t0) + 2.3, archY(t0) - 4.2, z0);
      const out1 = V(xs * archX(t1) + 2.3, archY(t1) - 4.2, z1);
      arches.add(top0, top1, 0.55);
      arches.add(in0, in1, 0.42);
      arches.add(out0, out1, 0.42);
      arches.add(in0, top0, 0.24);
      arches.add(out0, top0, 0.24);
      arches.add(in0, top1, 0.2);
      arches.add(out0, top1, 0.2);
      arches.add(in0, out0, 0.18);
    }

    for (const zs of [-1, 1]) {
      const t = zs * 0.94;
      const foot = V(xs * (archX(t) + 6), 6, zs * (ZMAX + 14));
      const head = V(xs * archX(t), archY(t) - 2, zs * ZMAX);
      const dir = head.clone().sub(foot);
      const len = dir.length();
      const leg = new THREE.Mesh(new THREE.BoxGeometry(6.5, len, 8), pal.whiteConcrete);
      leg.position.copy(foot).addScaledVector(dir, 0.5);
      leg.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
      leg.castShadow = true;
      g.add(leg);
    }
  }
  g.add(arches.build(pal.whiteConcrete, 6));
  g.add(hangers.build(pal.whiteConcrete, 4));

  const lights: { p: THREE.Vector3; s: [number, number, number] }[] = [];
  for (const xs of [-1, 1]) {
    for (let i = 2; i < NT - 1; i += 2) {
      const t = -0.94 + (1.88 * i) / NT;
      lights.push({ p: V(xs * (roofInnerX(t) - 0.4), roofInnerY(t) - 0.8, t * ZMAX), s: [0.6, 0.6, 3.2] });
    }
  }
  g.add(instancedBoxes(pal.warmInteriorGlow, lights, false));

  return g;
}
