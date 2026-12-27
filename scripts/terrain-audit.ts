/**
 * @file terrain-audit.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary CLI verification script auditing DEM surface consistency and building skirt clearance.
 *
 * @description
 * Loads public/data/dem-z14.json, builds the 8 m unified surface, ray-casts mesh triangles
 * against TerrainSystem.sampleElevation, stress-tests 2,500 random building footprints for
 * terrain-through-roof or gap-under-wall violations, and compares elevations to control points.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import fs from 'node:fs';
import * as THREE from 'three';
import { TerrainSystem } from '../src/world/terrain.ts';
import { lonLatToXZ, type Point2D } from '../src/geo/projection.ts';

// ---------- CONSTANTS

const REFERENCE: Array<[string, number, number, number]> = [
  ['Clérigos (street level)', -8.61435, 41.14574, 80],
  ['Casa da Música', -8.6307, 41.1589, 88],
  ['Rotunda da Boavista', -8.6291, 41.15795, 90],
  ['Serra do Pilar', -8.6075, 41.1382, 100],
  ['Palácio de Cristal', -8.6256, 41.1483, 80],
  ['Castelo do Queijo', -8.6899, 41.1684, 4],
];

// ---------- MAIN AUDIT

async function runAudit(): Promise<void> {
  const t = new TerrainSystem();
  const demPath = fs.existsSync('public/data/dem-lidar.json')
    ? 'public/data/dem-lidar.json'
    : 'public/data/dem-z14.json';
  console.log(`DEM source: ${demPath}`);
  const dem = JSON.parse(fs.readFileSync(demPath, 'utf8')) as {
    cols: number;
    rows: number;
    heights: number[];
  };
  t.gridCols = dem.cols;
  t.gridRows = dem.rows;
  t.demGrid = Float32Array.from(dem.heights);

  const t0 = Date.now();
  await t.buildSurface();
  console.log(`surface built in ${Date.now() - t0} ms (${t.surfaceCols}x${t.surfaceRows})`);

  const geom = t.buildInnerGeometry();
  const mesh = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  mesh.updateMatrixWorld(true);
  const rc = new THREE.Raycaster();
  let maxErr = 0;
  let sumErr = 0;
  const N = 1500;
  let seed = 12345;
  const rnd = (): number => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  for (let i = 0; i < N; i++) {
    const x = -2500 + rnd() * 5200;
    const z = -2200 + rnd() * 3800;
    rc.set(new THREE.Vector3(x, 400, z), new THREE.Vector3(0, -1, 0));
    const hit = rc.intersectObject(mesh, false)[0];
    if (!hit) continue;
    const e = Math.abs(hit.point.y - t.sampleElevation(x, z));
    maxErr = Math.max(maxErr, e);
    sumErr += e;
  }
  console.log(`mesh-vs-sampler  mean ${(sumErr / N).toFixed(4)} m   max ${maxErr.toFixed(4)} m`);

  let poke = 0;
  let hover = 0;
  const B = 2500;
  for (let i = 0; i < B; i++) {
    const cx = -2500 + rnd() * 5200;
    const cz = -2200 + rnd() * 3800;
    const w = 6 + rnd() * 14;
    const d = 8 + rnd() * 22;
    const rot = rnd() * Math.PI;
    const ring: Point2D[] = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [
      cx + a * Math.cos(rot) - b * Math.sin(rot),
      -(cz + a * Math.sin(rot) + b * Math.cos(rot)),
    ]);
    const fp = t.sampleFootprint(ring);
    if (fp.mean < 0.25 || fp.waterFraction > 0.35) continue;
    const height = 9 + rnd() * 10;
    const slopeSpan = Math.max(0, fp.max - fp.min);
    const safetyMargin = Math.max(2.5, slopeSpan * 0.3 + 2.0);
    const base = fp.min - safetyMargin;
    const eave = Math.max(fp.max + 2.8, fp.mean + height);
    let pk = false;
    let hv = false;
    for (let a = -1; a <= 1; a += 0.1) {
      for (let b = -1; b <= 1; b += 0.1) {
        const x = cx + a * w * Math.cos(rot) - b * d * Math.sin(rot);
        const z = cz + a * w * Math.sin(rot) + b * d * Math.cos(rot);
        const h = t.sampleElevation(x, z);
        if (h > eave - 0.2) pk = true;
        if (h < base - 0.3) hv = true;
      }
    }
    if (pk) poke++;
    if (hv) hover++;
  }
  console.log(`footprint test (${B} random buildings): terrain-through-roof ${poke}   gap-under-walls ${hover}`);

  let se = 0;
  for (const [name, lon, lat, ref] of REFERENCE) {
    const { x, z } = lonLatToXZ(lon, lat);
    const h = t.sampleElevation(x, z);
    se += (h - ref) ** 2;
    console.log(`${name.padEnd(26)} ref ${String(ref).padStart(4)}  model ${h.toFixed(1).padStart(6)}  delta ${(h - ref).toFixed(1).padStart(6)}`);
  }
  console.log(`RMSE vs reference table: ${Math.sqrt(se / REFERENCE.length).toFixed(1)} m (reference values are approximate)`);
}

// ---------- ENTRYPOINT

void runAudit();
