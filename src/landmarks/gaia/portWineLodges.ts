/**
 * @file portWineLodges.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Hand-modeled Port wine lodges of Vila Nova de Gaia.
 *
 * @description
 * Builds the riverfront lodges with custom timber/plaster signage.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { createSignMaterial, type CityMaterials } from '../../world/materials.ts';
import type { TerrainSystem } from '../../world/terrain.ts';
import { placeAtTerrain } from '../helpers.ts';

// ---------- PUBLIC API / EXPORTS

export function buildPortWineLodges(terrain: TerrainSystem, m: CityMaterials): THREE.Group {
  const root = new THREE.Group();
  root.name = 'gaia-port-wine-lodges';

  const lodges = [
    { label: 'CALÉM', bg: '#f4efe6', fg: '#782624', lon: -8.61140, lat: 41.13795, w: 56, h: 11.5, d: 30, rot: 0.12 },
    { label: 'SANDEMAN', bg: '#1c1d20', fg: '#f4efe6', lon: -8.61260, lat: 41.13760, w: 68, h: 12, d: 34, rot: 0.14 },
    { label: 'RAMOS PINTO', bg: '#f4efe6', fg: '#233245', lon: -8.61520, lat: 41.13710, w: 54, h: 11, d: 30, rot: 0.22 },
    { label: "TAYLOR'S", bg: '#213a2c', fg: '#f4efe6', lon: -8.61390, lat: 41.13420, w: 72, h: 11, d: 42, rot: -0.1 },
    { label: "GRAHAM'S", bg: '#1e2736', fg: '#f4efe6', lon: -8.62380, lat: 41.13980, w: 86, h: 12, d: 48, rot: 0.25 },
  ];

  for (const l of lodges) {
    const g = placeAtTerrain(l.lon, l.lat, terrain, l.rot);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(l.w + 0.6, 4.2, l.d + 0.6), m.granite);
    plinth.position.set(0, 1.0, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(l.w, l.h - 2.6, l.d), m.whitePlaster);
    body.position.set(0, (l.h - 2.6) * 0.5 + 3.1, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const roof = new THREE.Mesh(new THREE.CylinderGeometry(l.d * 0.55, l.d * 0.55, l.w + 0.6, 3), m.lodgeRoofDark);
    roof.rotation.z = Math.PI / 2;
    roof.position.set(0, l.h + l.d * 0.14 - 0.5, 0);
    roof.scale.set(0.45, 1, 1);
    roof.castShadow = true;
    g.add(roof);

    const signMat = createSignMaterial(l.label, l.bg, l.fg);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(l.w * 0.62, 3.6, 0.5), signMat);
    sign.position.set(0, l.h + 5.2, -l.d * 0.12);
    g.add(sign);

    root.add(g);
  }

  return root;
}
