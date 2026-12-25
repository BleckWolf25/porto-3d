/**
 * @file rotundaDaBoavista.ts
 *
 * @version 2.0.2
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled 1:1 replica of Rotunda da Boavista and Monumento aos Heróis da Guerra Peninsular.
 *
 * @description
 * Replaces the cylindrical placeholder with the full 45.0 m José Marques da Silva / Alves de
 * Sousa victory column: cruciform stepped granite base, horizontally ribbed dado plinth with
 * 4 projecting buttresses, sculpted verdigris-bronze battle groups (Victory holding raised sword
 * & banner, twin spoked 1808 field cannons with crews & standard-bearer, Ponte das Barcas relief),
 * carved lower drum relief band with dentil collar, entasis-tapered fluted granite shaft, ornate
 * flared capital, and a sculpted bronze Lion pinning down the French Imperial Eagle with drooping
 * wings. Surrounded by the radial Jardim da Rotunda (central lawn, 12 calçada paths, benches,
 * uplights, ~115 instanced mature trees) inside the preserved r = 71.5..86.0 m ring road.
 *
 * @since 09/12/2026
 * @updated 25/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import type { CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { instancedBoxes, placeAtTerrain, StrutBatch, V } from '../helpers.ts';
import { createRotundaDaBoavistaPalette, type RotundaDaBoavistaPalette } from './rotundaDaBoavistaTextures.ts';

// ---------- CONSTANTS

const Y_MON_BASE = 0.55;

// ---------- TYPES

interface BoxItem {
  p: THREE.Vector3;
  ry?: number;
  rz?: number;
  s: [number, number, number];
}

// ---------- HELPER FUNCTIONS

function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addBronzeFigure(
  parent: THREE.Group,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY: number,
  scale: number,
  raiseLeftArm = false,
  raiseRightArm = false,
  leaning = 0
): void {
  const fig = new THREE.Group();
  fig.position.set(x, y, z);
  fig.rotation.set(leaning, rotY, 0);
  fig.scale.setScalar(scale);

  // Flowing skirt / legs base
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 0.95, 8), mat);
  lower.position.set(0, 0.48, 0);
  lower.castShadow = true;
  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.72, 8), mat);
  torso.position.set(0, 1.24, 0);
  torso.castShadow = true;
  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 9, 8), mat);
  head.position.set(0, 1.76, 0);
  head.castShadow = true;
  fig.add(lower, torso, head);

  // Arms
  for (const [sx, raised] of [
    [-1, raiseLeftArm],
    [1, raiseRightArm],
  ] as const) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.78, 6), mat);
    if (raised) {
      arm.position.set(sx * 0.34, 1.88, 0.08);
      arm.rotation.set(-0.22, 0, sx * -0.28);
    } else {
      arm.position.set(sx * 0.32, 1.26, 0.14);
      arm.rotation.set(-0.55, 0, sx * 0.25);
    }
    arm.castShadow = true;
    fig.add(arm);
  }

  parent.add(fig);
}

function buildFieldCannon(matBarrel: THREE.Material, matWheel: THREE.Material): THREE.Group {
  const cannon = new THREE.Group();
  const barrelPts = [
    new THREE.Vector2(0.0, -1.2),
    new THREE.Vector2(0.22, -1.1),
    new THREE.Vector2(0.26, -0.7),
    new THREE.Vector2(0.2, 0.0),
    new THREE.Vector2(0.16, 0.95),
    new THREE.Vector2(0.21, 1.08),
    new THREE.Vector2(0.11, 1.1),
    new THREE.Vector2(0.0, 0.8),
  ];
  const barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 10), matBarrel);
  barrel.rotation.x = Math.PI * 0.5 - 0.18;
  barrel.position.set(0, 0.92, 0.18);
  barrel.castShadow = true;
  cannon.add(barrel);

  // Carriage trail
  const trail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 2.3), matWheel);
  trail.position.set(0, 0.52, -0.82);
  trail.rotation.x = 0.28;
  trail.castShadow = true;
  cannon.add(trail);

  // Two spoked Napoleonic artillery wheels
  const spokes = new StrutBatch();
  for (const sx of [-0.72, 0.72]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.075, 6, 16), matWheel);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(sx, 0.76, 0.08);
    rim.castShadow = true;
    cannon.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 8), matWheel);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(sx, 0.76, 0.08);
    cannon.add(hub);

    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      spokes.addCoords(
        sx,
        0.76,
        0.08,
        sx,
        0.76 + Math.cos(a) * 0.74,
        0.08 + Math.sin(a) * 0.74,
        0.032
      );
    }
  }
  cannon.add(spokes.build(matWheel, 5));
  return cannon;
}

function buildLionAndEagleCrown(pal: RotundaDaBoavistaPalette): THREE.Group {
  const crown = new THREE.Group();
  crown.position.set(0, Y_MON_BASE + 40.7, 0);

  // 1. Crushed French Imperial Eagle draped over the capital edge (signature silhouette in im23/24!)
  const eagle = new THREE.Group();
  eagle.position.set(0, 0.35, 0.15);
  const eBody = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 10), pal.bronzeDark);
  eBody.scale.set(1.25, 0.62, 1.55);
  eBody.castShadow = true;
  eagle.add(eBody);

  // Sweeping drooping feathered wings curving DOWN past the abacus slab edges (im23!)
  for (const sx of [-1, 1]) {
    const wingUpper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.38, 1.15), pal.bronzeDark);
    wingUpper.position.set(sx * 1.65, 0.05, 0.15);
    wingUpper.rotation.z = sx * -0.58;
    wingUpper.rotation.y = sx * -0.25;
    wingUpper.castShadow = true;

    const wingTip = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.35, 6), pal.bronzeDark);
    wingTip.position.set(sx * 2.55, -1.05, 0.2);
    wingTip.rotation.z = sx * -0.25;
    wingTip.rotation.x = 0.22;
    wingTip.scale.set(0.55, 1.0, 1.25);
    wingTip.castShadow = true;

    eagle.add(wingUpper, wingTip);
  }
  // Spread fanned tail feathers jutting past back capital edge (im24 top-right!)
  const tailFan = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.65, 5), pal.bronzeDark);
  tailFan.position.set(0, -0.35, -2.05);
  tailFan.rotation.x = -Math.PI * 0.58;
  tailFan.scale.set(1.3, 1.0, 0.36);
  tailFan.castShadow = true;
  eagle.add(tailFan);
  crown.add(eagle);

  // 2. Muscular Bronze Lion pinning the eagle down (height peaks cleanly at 45.0 m total!)
  const lion = new THREE.Group();
  lion.position.set(0, 1.38, 0.05);

  const lTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 2.15, 6, 12), pal.bronzePatina);
  lTorso.rotation.x = Math.PI * 0.5 + 0.14;
  lTorso.position.set(0, 0.38, -0.1);
  lTorso.castShadow = true;
  lion.add(lTorso);

  // Broad muscular chest & shaggy mane ruff
  const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), pal.bronzePatina);
  mane.scale.set(1.05, 1.08, 1.15);
  mane.position.set(0, 0.85, 0.92);
  mane.castShadow = true;
  lion.add(mane);

  // Roaring head & snout slightly turned facing the city / Avenida da Boavista
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), pal.bronzePatina);
  head.scale.set(0.94, 0.92, 1.2);
  head.position.set(0.08, 1.18, 1.55);
  head.castShadow = true;
  lion.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.72), pal.bronzePatina);
  snout.position.set(0.12, 1.04, 2.08);
  snout.castShadow = true;
  lion.add(snout);

  // Muscular forelegs pinning the eagle & crouched hind legs
  for (const sx of [-0.68, 0.68]) {
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 1.75, 8), pal.bronzePatina);
    fore.position.set(sx, -0.25, 1.15);
    fore.rotation.x = -0.32;
    fore.castShadow = true;

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), pal.bronzePatina);
    paw.scale.set(1.0, 0.58, 1.35);
    paw.position.set(sx, -1.0, 1.45);
    paw.castShadow = true;

    const hind = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 1.65, 8), pal.bronzePatina);
    hind.position.set(sx, -0.35, -1.25);
    hind.rotation.x = 0.34;
    hind.castShadow = true;

    lion.add(fore, paw, hind);
  }

  // Sweeping curved tail arching back over the rump
  const tailCurve = new THREE.CatmullRomCurve3([
    V(0, 0.45, -1.5),
    V(0.38, 1.15, -2.05),
    V(0.22, 1.55, -1.75),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.14, 6, false), pal.bronzePatina);
  tail.castShadow = true;
  lion.add(tail);

  crown.add(lion);
  return crown;
}

function buildMonument(g: THREE.Group, pal: RotundaDaBoavistaPalette): void {
  const mon = new THREE.Group();
  mon.position.set(0, Y_MON_BASE, 0);
  const plinthBoxes: BoxItem[] = [];
  const groovedBoxes: BoxItem[] = [];
  const trimBoxes: BoxItem[] = [];

  // 1. Grand stepped octagonal/square base platform & 5 broad granite stairs (y = 0 .. 2.95 m)
  for (let i = 0; i < 5; i++) {
    const w = 17.6 - i * 0.72;
    const h = 0.58;
    plinthBoxes.push({ p: V(0, 0.29 + i * h, 0), s: [w, h, w] });
  }

  // 2. Ribbed / horizontally grooved dado plinth + 4 cruciform projecting buttress spurs (y = 2.9 .. 8.1 m)
  groovedBoxes.push({ p: V(0, 5.5, 0), s: [11.8, 5.2, 11.8] });
  groovedBoxes.push({ p: V(0, 5.1, 0), s: [14.8, 4.4, 8.2] });
  groovedBoxes.push({ p: V(0, 5.1, 0), s: [8.2, 4.4, 14.8] });
  // Projecting ledge cornices supporting the bronze sculpture groups
  trimBoxes.push({ p: V(0, 8.15, 0), s: [12.6, 0.42, 12.6] });
  trimBoxes.push({ p: V(0, 7.35, 0), s: [15.4, 0.36, 8.8] });
  trimBoxes.push({ p: V(0, 7.35, 0), s: [8.8, 0.36, 15.4] });

  // 3. Tapered main upper pedestal, cornice & square-to-round drum attic (y = 8.3 .. 18.4 m)
  plinthBoxes.push({ p: V(0, 11.95, 0), s: [7.6, 7.3, 7.6] });
  trimBoxes.push({ p: V(0, 15.85, 0), s: [8.8, 0.72, 8.8] });
  plinthBoxes.push({ p: V(0, 17.25, 0), s: [6.8, 2.15, 6.8] });
  trimBoxes.push({ p: V(0, 18.42, 0), s: [7.4, 0.4, 7.4] });

  mon.add(
    instancedBoxes(pal.granitePlinth, plinthBoxes),
    instancedBoxes(pal.graniteGrooved, groovedBoxes),
    instancedBoxes(pal.graniteTrim, trimBoxes)
  );

  // Carved inscription plaques on front (+Z) & rear (-Z) upper pedestal faces
  for (const sz of [1, -1]) {
    const tablet = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.65), pal.inscriptionTablet);
    tablet.position.set(0, 13.6, sz * 3.84);
    tablet.rotation.y = sz === 1 ? 0 : Math.PI;
    mon.add(tablet);
  }

  // 4. Sculpted Bronze Battle Groups resting solidly on the cruciform plinth ledges
  // Front (+Z) Heroic "Vitória" with raised sword & flowing battle banner (photo im23!)
  const victoryGroup = new THREE.Group();
  addBronzeFigure(victoryGroup, pal.bronzePatina, 0, 8.35, 4.45, 0, 2.25, true, true, -0.08);
  // Draped wing/cape sweeping behind Victory
  const cape = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 0.35), pal.bronzePatina);
  cape.position.set(-0.85, 10.6, 4.1);
  cape.rotation.set(0.18, 0.25, 0.24);
  cape.castShadow = true;
  victoryGroup.add(cape);
  // Raised vertical sword (right hand) & angled battle banner pole (left hand)
  const sword = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 2.4, 6), pal.bronzeDark);
  sword.position.set(-0.98, 13.6, 4.75);
  sword.rotation.z = 0.08;
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 4.2, 6), pal.bronzeDark);
  flagPole.position.set(1.2, 13.0, 4.65);
  flagPole.rotation.z = -0.35;
  const flagCloth = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.0, 4), pal.bronzePatina);
  flagCloth.position.set(1.85, 14.2, 4.6);
  flagCloth.rotation.z = -1.1;
  flagCloth.scale.set(0.28, 1.0, 1.0);
  victoryGroup.add(sword, flagPole, flagCloth);

  // Charging soldiers below Victory with angled rifles/bayonets
  addBronzeFigure(victoryGroup, pal.bronzePatina, -1.65, 7.52, 5.9, -0.25, 1.55, false, true, 0.14);
  addBronzeFigure(victoryGroup, pal.bronzePatina, 1.55, 7.52, 5.85, 0.2, 1.55, true, false, 0.16);
  addBronzeFigure(victoryGroup, pal.bronzeDark, -0.1, 7.42, 6.25, 0.1, 1.35, false, false, 0.65);
  const rifles = new StrutBatch();
  rifles.addCoords(-1.9, 8.6, 6.2, -0.6, 10.6, 6.9, 0.045);
  rifles.addCoords(1.75, 8.4, 6.1, 2.9, 10.2, 6.7, 0.045);
  victoryGroup.add(rifles.build(pal.bronzeDark, 5));
  mon.add(victoryGroup);

  // East & West (±X) Spoked 1808 Field Cannons + crew + angled flag-bearer standard (photo im24!)
  for (const sx of [-1, 1]) {
    const c = buildFieldCannon(pal.bronzePatina, pal.bronzeDark);
    c.position.set(sx * 5.6, 7.5, 0.2);
    c.rotation.y = sx * Math.PI * 0.5;
    mon.add(c);
    addBronzeFigure(mon, pal.bronzePatina, sx * 5.2, 7.52, -1.9, sx * 1.1, 1.55, false, true, 0.18);
    addBronzeFigure(mon, pal.bronzePatina, sx * 5.3, 7.52, 2.35, sx * 1.8, 1.55, true, false, -0.1);
  }
  // Dramatic jutting standard pennant off rear-left edge (unmistakable silhouette in im24!)
  const stdPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 5.8, 6), pal.bronzeDark);
  stdPole.position.set(-6.9, 10.6, 1.9);
  stdPole.rotation.z = 0.68;
  const stdCloth = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.6, 4), pal.bronzePatina);
  stdCloth.position.set(-8.05, 11.4, 1.9);
  stdCloth.rotation.z = 1.95;
  stdCloth.scale.set(0.32, 1.0, 1.0);
  mon.add(stdPole, stdCloth);

  // North (-Z) "Desastre da Ponte das Barcas" cascading bronze group
  const bridgeSlab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 3.8), pal.bronzeDark);
  bridgeSlab.position.set(0, 7.95, -5.2);
  bridgeSlab.rotation.x = -0.36;
  bridgeSlab.castShadow = true;
  mon.add(bridgeSlab);
  for (const bx of [-1.8, -0.5, 0.9, 2.1]) {
    addBronzeFigure(mon, pal.bronzePatina, bx, 7.55, -5.6, Math.PI + bx * 0.2, 1.45, true, false, 0.45);
  }

  // 5. Attic round base, sculpted lower drum relief band (y = 18.6 .. 27.3 m) & dentil collar
  const drumBasePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(3.35, 0.0),
    new THREE.Vector2(3.25, 0.45),
    new THREE.Vector2(2.9, 0.9),
    new THREE.Vector2(2.95, 1.35),
    new THREE.Vector2(2.58, 1.85),
    new THREE.Vector2(0.0, 1.85),
  ];
  const baseMesh = new THREE.Mesh(new THREE.LatheGeometry(drumBasePts, 28), pal.graniteTrim);
  baseMesh.position.set(0, 18.6, 0);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  mon.add(baseMesh);

  // Relief drum (featuring Generals Sepúlveda/Silveira, vertical niches & dentil frieze ring!)
  const reliefDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.48, 2.58, 7.1, 28), pal.columnRelief);
  reliefDrum.position.set(0, 23.9, 0);
  reliefDrum.castShadow = true;
  reliefDrum.receiveShadow = true;
  mon.add(reliefDrum);

  // 8 projecting carved stone relief fins encircling the lower drum
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.6, 0.48), pal.graniteTrim);
    fin.position.set(Math.cos(a) * 2.52, 23.2, Math.sin(a) * 2.52);
    fin.rotation.y = -a + Math.PI * 0.5;
    fin.castShadow = true;
    mon.add(fin);
  }

  // Prominent protruding dentil collar ring separating relief band from fluted shaft
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(2.74, 2.68, 1.35, 28), pal.graniteTrim);
  collar.position.set(0, 27.95, 0);
  collar.castShadow = true;
  mon.add(collar);

  // 6. Entasis-tapered monolithic fluted granite column shaft (y = 28.6 .. 38.6 m)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 2.42, 10.0, 28), pal.columnShaft);
  shaft.position.set(0, 33.6, 0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  mon.add(shaft);

  // 7. Flared capital + abacus slab (y = 38.6 .. 40.7 m) supporting the Lion & Eagle crown
  const capPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.98, 0.0),
    new THREE.Vector2(2.15, 0.25),
    new THREE.Vector2(2.55, 0.95),
    new THREE.Vector2(2.75, 1.5),
    new THREE.Vector2(2.45, 1.7),
    new THREE.Vector2(0.0, 1.7),
  ];
  const capMesh = new THREE.Mesh(new THREE.LatheGeometry(capPts, 24), pal.graniteTrim);
  capMesh.position.set(0, 38.6, 0);
  capMesh.castShadow = true;
  mon.add(capMesh);

  const abacus = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.55, 5.1), pal.graniteTrim);
  abacus.position.set(0, 40.45, 0);
  abacus.castShadow = true;
  mon.add(abacus);

  g.add(mon);
  g.add(buildLionAndEagleCrown(pal));
}

function buildGardenAndTrees(g: THREE.Group, pal: RotundaDaBoavistaPalette): void {
  // Solid ground apron dropping slightly below y=0 so park sits cleanly on hillsides
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(70.5, 70.5, 1.6, 56), pal.granitePlinth);
  apron.position.set(0, -0.5, 0);
  apron.receiveShadow = true;
  g.add(apron);

  // Radial aerial Jardim da Rotunda surface disc (strictly below ring road y=0.45!)
  const gardenDisc = new THREE.Mesh(new THREE.CircleGeometry(70.35, 64), pal.gardenGround);
  gardenDisc.rotation.x = -Math.PI / 2;
  gardenDisc.position.set(0, 0.34, 0);
  gardenDisc.receiveShadow = true;
  g.add(gardenDisc);

  // Low stone curb encircling the bright green central lawn (r = 19.3..19.9 m)
  const lawnCurb = new THREE.Mesh(new THREE.RingGeometry(19.25, 19.9, 48), pal.graniteTrim);
  lawnCurb.rotation.x = -Math.PI / 2;
  lawnCurb.position.set(0, 0.38, 0);
  lawnCurb.receiveShadow = true;
  g.add(lawnCurb);

  // Preserved outer curb, 3-lane roundabout asphalt & outer sidewalk curb matching city road level
  const innerCurb = new THREE.Mesh(new THREE.RingGeometry(70.3, 71.5, 64), pal.graniteTrim);
  innerCurb.rotation.x = -Math.PI / 2;
  innerCurb.position.set(0, 0.47, 0);
  innerCurb.receiveShadow = true;
  g.add(innerCurb);

  const ringRoad = new THREE.Mesh(new THREE.RingGeometry(71.5, 86.0, 64), pal.ringRoadAsphalt);
  ringRoad.rotation.x = -Math.PI / 2;
  ringRoad.position.set(0, 0.45, 0);
  ringRoad.receiveShadow = true;
  g.add(ringRoad);

  const outerCurb = new THREE.Mesh(new THREE.RingGeometry(86.0, 87.2, 64), pal.graniteTrim);
  outerCurb.rotation.x = -Math.PI / 2;
  outerCurb.position.set(0, 0.46, 0);
  outerCurb.receiveShadow = true;
  g.add(outerCurb);

  // Stone benches & subtle lawn uplight blocks around the central promenade (im26 detail!)
  const furniture: BoxItem[] = [];
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    furniture.push({
      p: V(Math.cos(a) * 21.8, 0.58, Math.sin(a) * 21.8),
      ry: -a + Math.PI * 0.5,
      s: [2.4, 0.48, 0.65],
    });
  }
  g.add(instancedBoxes(pal.graniteTrim, furniture, true));

  const uplights: BoxItem[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    uplights.push({ p: V(Math.cos(a) * 14.5, 0.52, Math.sin(a) * 14.5), ry: -a, s: [0.9, 0.36, 0.9] });
  }
  g.add(instancedBoxes(pal.uplightStone, uplights, false));

  // ~115 instanced mature London plane, oak, linden & sweetgum trees (only 2 draw calls!)
  const rand = seededRandom(1951);
  interface TreeSpec {
    x: number;
    z: number;
    scale: number;
    hMul: number;
    tint: THREE.Color;
  }
  const treePalette = [
    new THREE.Color('#2e5225'),
    new THREE.Color('#3d662d'),
    new THREE.Color('#4f7533'),
    new THREE.Color('#6f7e34'),
    new THREE.Color('#9c8639'),
  ];
  const trees: TreeSpec[] = [];

  // Dense outer avenue tree belt (r = 55..66 m, matching photo im25!)
  const outerCount = 46;
  for (let i = 0; i < outerCount; i++) {
    const a = (i / outerCount) * Math.PI * 2 + (rand() - 0.5) * 0.08;
    // Leave subtle avenue openings on radial spokes
    const r = 56.5 + rand() * 8.5;
    trees.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      scale: 1.05 + rand() * 0.55,
      hMul: 1.15 + rand() * 0.35,
      tint: treePalette[Math.floor(rand() * (rand() > 0.78 ? 5 : 4))],
    });
  }

  // Organic clustered mid-garden trees between radial paths (r = 28..49 m) keeping center lawn open
  for (let i = 0; i < 68; i++) {
    const spoke = i % 12;
    const a = ((spoke + 0.5) / 12) * Math.PI * 2 + (rand() - 0.5) * 0.24;
    const r = 28.0 + rand() * 22.0;
    trees.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      scale: 0.72 + rand() * 0.65,
      hMul: 1.0 + rand() * 0.45,
      tint: treePalette[Math.floor(rand() * treePalette.length)],
    });
  }

  const trunkGeom = new THREE.CylinderGeometry(0.22, 0.38, 4.8, 7);
  trunkGeom.translate(0, 2.4, 0);
  const crownGeom = new THREE.IcosahedronGeometry(3.5, 1);
  crownGeom.translate(0, 6.8, 0);

  const trunks = new THREE.InstancedMesh(trunkGeom, pal.treeTrunk, trees.length);
  const crowns = new THREE.InstancedMesh(crownGeom, pal.treeCrown, trees.length);
  trunks.castShadow = true;
  crowns.castShadow = true;
  crowns.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    dummy.position.set(t.x, 0.32, t.z);
    dummy.rotation.y = rand() * Math.PI * 2;
    dummy.scale.set(t.scale, t.scale * t.hMul, t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);
    crowns.setColorAt(i, t.tint);
  }
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  g.add(trunks, crowns);
}

// ---------- PUBLIC API / EXPORTS

export function buildRotundaDaBoavista(terrain: TerrainSystem, _m: CityMaterials): THREE.Group {
  const g = placeAtTerrain(-8.62910, 41.15795, terrain, 0);
  g.name = 'rotunda-da-boavista';

  const pal = createRotundaDaBoavistaPalette();
  buildGardenAndTrees(g, pal);
  buildMonument(g, pal);

  return g;
}
