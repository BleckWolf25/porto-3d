/**
 * @file casaDaMusica.ts
 *
 * @version 1.0.1
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Casa da Música.
 *
 * @description
 * Builds Casa da Música as a named group.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import { createCasaDaMusicaPalette } from './casaDaMusicaTextures.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { convexSolid, doubleSided, insetPanel, instancedBoxes, mullionGrid, placeAtTerrain, type Quad, StrutBatch, V } from '../helpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildCasaDaMusicaDetailed(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const pal = createCasaDaMusicaPalette(m);

  const g = placeAtTerrain(-8.6307, 41.1589, terrain, -0.35);
  g.name = 'casa-da-musica';

  const glassDS = doubleSided(pal.corrugatedGlass);
  const plainGlassDS = doubleSided(pal.glass);

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(124, 18, 98), pal.warmLimestone);
  plaza.position.set(0, -8.7, 0);
  plaza.receiveShadow = true;
  g.add(plaza);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(118, 0.25, 92), pal.terraceStoneGrid);
  deck.position.set(0, 0.42, 0);
  deck.receiveShadow = true;
  g.add(deck);

  g.add(
    instancedBoxes(
      pal.warmLimestone,
      [0, 1, 2, 3].map((i) => ({
        p: V(-64 - i * 3.2, -0.5 - i * 0.9, 0),
        s: [3.2, 1.8 + i * 1.8, 98 - i * 4] as [number, number, number],
      })),
      false
    )
  );

  const W: Quad = [V(-40, 8, -22), V(-40, 8, 26), V(-30, 42, 20), V(-30, 42, -16)];
  const E: Quad = [V(42, 10, 22), V(42, 10, -24), V(32, 44, -20), V(32, 44, 16)];

  const hullPoints: THREE.Vector3[] = [
    ...W,
    ...E,
    V(-28, 0, -28),
    V(34, 0, -30),
    V(32, 0, 28),
    V(-26, 0, 30),
    V(-22, 46, -12),
    V(24, 46, -12),
    V(24, 45, 12),
    V(-20, 46, 14),
  ];
  g.add(convexSolid(hullPoints, pal.boardConcreteDiag));

  for (const face of [W, E]) {
    const warm = insetPanel(face, 0.07, 0.93, 0.08, 0.88, 0.12, 1, 1, pal.warmInteriorGlow);
    const glass = insetPanel(face, 0.07, 0.93, 0.08, 0.88, 0.32, 18, 5, glassDS);
    g.add(warm, glass);
    g.add(mullionGrid(face, 0.07, 0.93, 0.08, 0.88, 0.42, 22, 4, 0.1, pal.wroughtIron));
  }

  const lobby = new THREE.Mesh(new THREE.BoxGeometry(42, 6.4, 0.5), plainGlassDS);
  lobby.position.set(2, 3.6, 29.2);
  g.add(lobby);
  const lobbyGrid = new StrutBatch();
  for (let i = 0; i <= 28; i++) {
    const x = -19 + i * 1.5;
    lobbyGrid.add(V(x, 0.4, 29.55), V(x, 6.8, 29.55), 0.07);
  }
  for (let j = 0; j < 4; j++) {
    lobbyGrid.add(V(-19, 1.2 + j * 1.8, 29.55), V(23, 1.2 + j * 1.8, 29.55), 0.09);
  }
  g.add(lobbyGrid.build(pal.wroughtIron, 4));

  // Glazed architectural entrance vestibule with warm interior core & limestone canopy
  const vestCore = new THREE.Mesh(new THREE.BoxGeometry(8.2, 6.4, 4.4), pal.warmInteriorGlow);
  vestCore.position.set(-15, 10.0, 27.1);
  const vestGlass = new THREE.Mesh(new THREE.BoxGeometry(9.0, 7.1, 5.0), plainGlassDS);
  vestGlass.position.set(-15, 10.2, 27.2);
  const vestCanopy = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.55, 5.6), pal.whiteConcrete);
  vestCanopy.position.set(-15, 14.0, 27.2);
  vestCanopy.castShadow = true;
  g.add(vestCore, vestGlass, vestCanopy);

  const stairSteps: { p: THREE.Vector3; s: [number, number, number] }[] = [];
  const nSteps = 24;
  const rise = 0.27;
  const run = 0.6;
  for (let i = 0; i < nSteps; i++) {
    const top = (i + 1) * rise;
    stairSteps.push({ p: V(-15, top * 0.5, 44 - i * run - run * 0.5), s: [8, top, run] });
  }
  g.add(instancedBoxes(pal.whiteConcrete, stairSteps));
  const landing = new THREE.Mesh(new THREE.BoxGeometry(8, 0.5, 5), pal.whiteConcrete);
  landing.position.set(-15, nSteps * rise - 0.25, 44 - nSteps * run - 2.5);
  landing.castShadow = true;
  g.add(landing);

  const slope = Math.atan2(rise, run);
  const stairLen = Math.hypot(nSteps * run, nSteps * rise);
  for (const sx of [-4.1, 4.1]) {
    const glassRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, stairLen), plainGlassDS);
    glassRail.position.set(-15 + sx, (nSteps * rise) / 2 + 0.7, 44 - (nSteps * run) / 2);
    glassRail.rotation.x = slope;
    const handRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, stairLen), pal.wroughtIron);
    handRail.position.set(-15 + sx, (nSteps * rise) / 2 + 1.3, 44 - (nSteps * run) / 2);
    handRail.rotation.x = slope;
    g.add(glassRail, handRail);
  }

  g.add(
    instancedBoxes(pal.whiteConcrete, [
      { p: V(-8, 47.3, -2), s: [14, 2.6, 9] },
      { p: V(12, 47.0, 3), s: [8, 2.0, 7] },
      { p: V(-14, 47.4, 8), s: [5, 2.8, 4] },
    ])
  );
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 5), plainGlassDS);
  skylight.position.set(14, 46.6, -6);
  g.add(skylight);

  // Flush travertine plaza seat benches along the terrace perimeter
  g.add(
    instancedBoxes(
      pal.warmLimestone,
      [
        { p: V(50, 0.65, -20), s: [16, 0.45, 0.75] },
        { p: V(50, 0.65, 20), s: [16, 0.45, 0.75] },
        { p: V(-44, 0.65, -38), s: [24, 0.45, 0.75] },
        { p: V(44, 0.65, 40), s: [22, 0.45, 0.75], ry: 0.1 },
      ],
      true
    )
  );

  return g;
}
