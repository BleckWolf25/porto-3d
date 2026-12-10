/**
 * @file bridgeHelpers.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Shared geometry builders for the hand-modeled Douro bridges.
 *
 * @description
 * Span framing, lattice/Eiffel piers, portal pylons, masonry boxes and procedural arch, wall, girder, strip and pier-shaft geometries.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';
import { lonLatToXZ } from '../../geo/projection.ts';
import { StrutBatch } from '../helpers.ts';

// ---------- PUBLIC API / EXPORTS

export function createSpanFrame(
  northLonLat: [number, number],
  southLonLat: [number, number]
): THREE.Group {
  const n = lonLatToXZ(northLonLat[0], northLonLat[1]);
  const s = lonLatToXZ(southLonLat[0], southLonLat[1]);
  const dx = s.x - n.x;
  const dz = s.z - n.z;
  const group = new THREE.Group();
  group.position.set((n.x + s.x) * 0.5, 0, (n.z + s.z) * 0.5);
  group.rotation.y = Math.atan2(dx, dz);
  return group;
}

export function addLatticeColumnLegs(
  struts: StrutBatch,
  xCenter: number,
  zCenter: number,
  yStart: number,
  yEnd: number,
  halfW: number,
  halfDBot: number,
  halfDTop: number,
  tiers: number,
  chordR = 0.2,
  braceR = 0.11
): void {
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    const y0 = yStart + (yEnd - yStart) * t0;
    const y1 = yStart + (yEnd - yStart) * t1;
    const hd0 = halfDBot + (halfDTop - halfDBot) * t0;
    const hd1 = halfDBot + (halfDTop - halfDBot) * t1;

    const c0 = [
      [xCenter - halfW, zCenter - hd0],
      [xCenter + halfW, zCenter - hd0],
      [xCenter + halfW, zCenter + hd0],
      [xCenter - halfW, zCenter + hd0],
    ];
    const c1 = [
      [xCenter - halfW, zCenter - hd1],
      [xCenter + halfW, zCenter - hd1],
      [xCenter + halfW, zCenter + hd1],
      [xCenter - halfW, zCenter + hd1],
    ];

    for (let k = 0; k < 4; k++) {
      const next = (k + 1) % 4;
      struts.addCoords(c0[k][0], y0, c0[k][1], c1[k][0], y1, c1[k][1], chordR);
      struts.addCoords(c1[k][0], y1, c1[k][1], c1[next][0], y1, c1[next][1], braceR * 1.15);
      struts.addCoords(c0[k][0], y0, c0[k][1], c1[next][0], y1, c1[next][1], braceR);
      struts.addCoords(c0[next][0], y0, c0[next][1], c1[k][0], y1, c1[k][1], braceR);
    }
  }
}

export function addEiffelTaperedPier(
  struts: StrutBatch,
  zCenter: number,
  yBot: number,
  yTop: number,
  halfWBot: number,
  halfWTop: number,
  halfDBot: number,
  halfDTop: number,
  tiers: number,
  chordR = 0.22,
  braceR = 0.1
): void {
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    const y0 = yBot + (yTop - yBot) * t0;
    const y1 = yBot + (yTop - yBot) * t1;
    const hw0 = halfWBot + (halfWTop - halfWBot) * t0;
    const hw1 = halfWBot + (halfWTop - halfWBot) * t1;
    const hd0 = halfDBot + (halfDTop - halfDBot) * t0;
    const hd1 = halfDBot + (halfDTop - halfDBot) * t1;

    const c0 = [
      [-hw0, zCenter - hd0],
      [hw0, zCenter - hd0],
      [hw0, zCenter + hd0],
      [-hw0, zCenter + hd0],
    ];
    const c1 = [
      [-hw1, zCenter - hd1],
      [hw1, zCenter - hd1],
      [hw1, zCenter + hd1],
      [-hw1, zCenter + hd1],
    ];

    for (let k = 0; k < 4; k++) {
      const next = (k + 1) % 4;
      struts.addCoords(c0[k][0], y0, c0[k][1], c1[k][0], y1, c1[k][1], chordR);
      struts.addCoords(c1[k][0], y1, c1[k][1], c1[next][0], y1, c1[next][1], braceR * 1.15);
      struts.addCoords(c0[k][0], y0, c0[k][1], c1[next][0], y1, c1[next][1], braceR);
      struts.addCoords(c0[next][0], y0, c0[next][1], c1[k][0], y1, c1[k][1], braceR);
    }
    if (i === 0) {
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4;
        struts.addCoords(c0[k][0], y0, c0[k][1], c0[next][0], y0, c0[next][1], braceR * 1.2);
      }
    }
  }
}

export function addOpenPortalPylon(
  struts: StrutBatch,
  zCenter: number,
  baseY: number,
  topY: number,
  portalClearY: number,
  halfTrackX: number,
  legHalfW: number,
  baseHalfD: number,
  topHalfD: number
): void {
  const tiers = 5;
  const totalH = topY - baseY;

  for (const xSign of [-1, 1]) {
    addLatticeColumnLegs(
      struts,
      xSign * halfTrackX,
      zCenter,
      baseY,
      topY,
      legHalfW,
      baseHalfD,
      topHalfD,
      tiers,
      0.23,
      0.11
    );
  }

  const xInL = -(halfTrackX - legHalfW);
  const xInR = halfTrackX - legHalfW;
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    const y0 = baseY + totalH * t0;
    const y1 = baseY + totalH * t1;
    if (y0 < portalClearY) continue;

    const hd0 = baseHalfD + (topHalfD - baseHalfD) * t0;
    const hd1 = baseHalfD + (topHalfD - baseHalfD) * t1;

    for (const zOff0 of [-hd0 * 0.7, hd0 * 0.7]) {
      const zOff1 = Math.sign(zOff0) * hd1 * 0.7;
      struts.addCoords(xInL, y0, zCenter + zOff0, xInR, y0, zCenter + zOff0, 0.16);
      struts.addCoords(xInL, y1, zCenter + zOff1, xInR, y1, zCenter + zOff1, 0.16);
      struts.addCoords(xInL, y0, zCenter + zOff0, xInR, y1, zCenter + zOff1, 0.11);
      struts.addCoords(xInR, y0, zCenter + zOff0, xInL, y1, zCenter + zOff1, 0.11);
    }
  }

  struts.addCoords(xInL, portalClearY, zCenter - 2.2, xInR, portalClearY, zCenter - 2.2, 0.18);
  struts.addCoords(xInL, portalClearY, zCenter + 2.2, xInR, portalClearY, zCenter + 2.2, 0.18);
  struts.addCoords(xInL, portalClearY, zCenter - 2.2, xInR, portalClearY, zCenter + 2.2, 0.12);
  struts.addCoords(xInR, portalClearY, zCenter - 2.2, xInL, portalClearY, zCenter + 2.2, 0.12);
}

export function addMasonryBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function buildCurvedArchRibGeometry(
  xMin: number,
  xMax: number,
  halfArch: number,
  segments: number,
  yExtFn: (t: number) => number,
  yIntFn: (t: number) => number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number]
  ): void => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  for (let i = 0; i < segments; i++) {
    const t0 = (i / segments) * 2 - 1;
    const t1 = ((i + 1) / segments) * 2 - 1;
    const z0 = t0 * halfArch;
    const z1 = t1 * halfArch;
    const ye0 = yExtFn(t0);
    const ye1 = yExtFn(t1);
    const yi0 = yIntFn(t0);
    const yi1 = yIntFn(t1);
    const u0 = z0 * 0.04;
    const u1 = z1 * 0.04;
    const wU = (xMax - xMin) * 0.04;

    const A0: [number, number, number] = [xMin, yi0, z0];
    const B0: [number, number, number] = [xMax, yi0, z0];
    const C0: [number, number, number] = [xMax, ye0, z0];
    const D0: [number, number, number] = [xMin, ye0, z0];

    const A1: [number, number, number] = [xMin, yi1, z1];
    const B1: [number, number, number] = [xMax, yi1, z1];
    const C1: [number, number, number] = [xMax, ye1, z1];
    const D1: [number, number, number] = [xMin, ye1, z1];

    pushTri(D0, D1, C1, [0, u0], [0, u1], [wU, u1]);
    pushTri(D0, C1, C0, [0, u0], [wU, u1], [wU, u0]);
    pushTri(A0, B1, A1, [0, u0], [wU, u1], [0, u1]);
    pushTri(A0, B0, B1, [0, u0], [wU, u0], [wU, u1]);
    pushTri(A0, A1, D1, [u0, 0], [u1, 0], [u1, 1]);
    pushTri(A0, D1, D0, [u0, 0], [u1, 1], [u0, 1]);
    pushTri(B0, C1, B1, [u0, 0], [u1, 1], [u1, 0]);
    pushTri(B0, C0, C1, [u0, 0], [u0, 1], [u1, 1]);

    if (i === 0) {
      pushTri(A0, D0, C0, [0, 0], [0, 1], [1, 1]);
      pushTri(A0, C0, B0, [0, 0], [1, 1], [1, 0]);
    }
    if (i === segments - 1) {
      pushTri(A1, B1, C1, [0, 0], [1, 0], [1, 1]);
      pushTri(A1, C1, D1, [0, 0], [1, 1], [0, 1]);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

export function buildTaperedWallGeometry(
  widthBotX: number,
  widthTopX: number,
  heightY: number,
  depthBotZ: number,
  depthTopZ: number
): THREE.BufferGeometry {
  const hwB = widthBotX * 0.5;
  const hwT = widthTopX * 0.5;
  const hdB = depthBotZ * 0.5;
  const hdT = depthTopZ * 0.5;

  const FL: [number, number, number] = [-hwB, 0, hdB];
  const FR: [number, number, number] = [hwB, 0, hdB];
  const BR: [number, number, number] = [hwB, 0, -hdB];
  const BL: [number, number, number] = [-hwB, 0, -hdB];

  const TFL: [number, number, number] = [-hwT, heightY, hdT];
  const TFR: [number, number, number] = [hwT, heightY, hdT];
  const TBR: [number, number, number] = [hwT, heightY, -hdT];
  const TBL: [number, number, number] = [-hwT, heightY, -hdT];

  const positions: number[] = [];
  const uvs: number[] = [];
  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number]
  ): void => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  pushTri(FL, FR, TFR, [0, 0], [1, 0], [1, 1]);
  pushTri(FL, TFR, TFL, [0, 0], [1, 1], [0, 1]);
  pushTri(BR, BL, TBL, [0, 0], [1, 0], [1, 1]);
  pushTri(BR, TBL, TBR, [0, 0], [1, 1], [0, 1]);
  pushTri(FR, BR, TBR, [0, 0], [1, 0], [1, 1]);
  pushTri(FR, TBR, TFR, [0, 0], [1, 1], [0, 1]);
  pushTri(BL, FL, TFL, [0, 0], [1, 0], [1, 1]);
  pushTri(BL, TFL, TBL, [0, 0], [1, 1], [0, 1]);
  pushTri(TFL, TFR, TBR, [0, 0], [1, 0], [1, 1]);
  pushTri(TFL, TBR, TBL, [0, 0], [1, 1], [0, 1]);
  pushTri(BL, BR, FR, [0, 0], [1, 0], [1, 1]);
  pushTri(BL, FR, FL, [0, 0], [1, 1], [0, 1]);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

export function buildVariableBoxGirderGeometry(
  zStart: number,
  zEnd: number,
  segments: number,
  deckTopYAtZ: number | ((z: number) => number),
  depthAtZ: (z: number) => number,
  topHalfW = 6.1,
  webTopHalfW = 4.9,
  botHalfW = 3.8,
  xCenter = 0
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const topYFn = typeof deckTopYAtZ === 'function' ? deckTopYAtZ : () => deckTopYAtZ;

  const profileAtZ = (z: number): Array<[number, number, number]> => {
    const d = depthAtZ(z);
    const ty = topYFn(z);
    return [
      [xCenter - topHalfW, ty, z],
      [xCenter - topHalfW, ty - 0.55, z],
      [xCenter - webTopHalfW, ty - 0.85, z],
      [xCenter - botHalfW, ty - d, z],
      [xCenter + botHalfW, ty - d, z],
      [xCenter + webTopHalfW, ty - 0.85, z],
      [xCenter + topHalfW, ty - 0.55, z],
      [xCenter + topHalfW, ty, z],
    ];
  };

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number]
  ): void => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  const pushCap = (p: Array<[number, number, number]>, flip: boolean): void => {
    const tris: Array<[number, number, number]> = [
      [0, 7, 6],
      [0, 6, 1],
      [1, 6, 5],
      [1, 5, 2],
      [2, 5, 4],
      [2, 4, 3],
    ];
    for (const [i0, i1, i2] of tris) {
      if (flip) {
        pushTri(p[i0], p[i2], p[i1], [0, 0], [1, 1], [1, 0]);
      } else {
        pushTri(p[i0], p[i1], p[i2], [0, 0], [1, 0], [1, 1]);
      }
    }
  };

  for (let i = 0; i < segments; i++) {
    const z0 = zStart + ((zEnd - zStart) * i) / segments;
    const z1 = zStart + ((zEnd - zStart) * (i + 1)) / segments;
    const p0 = profileAtZ(z0);
    const p1 = profileAtZ(z1);
    const u0 = z0 * 0.03;
    const u1 = z1 * 0.03;

    for (let k = 0; k < 8; k++) {
      const kn = (k + 1) % 8;
      pushTri(p0[k], p0[kn], p1[kn], [u0, k / 8], [u0, (k + 1) / 8], [u1, (k + 1) / 8]);
      pushTri(p0[k], p1[kn], p1[k], [u0, k / 8], [u1, (k + 1) / 8], [u1, k / 8]);
    }
    if (i === 0) pushCap(p0, false);
    if (i === segments - 1) pushCap(p1, true);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

export function buildCamberedStripGeometry(
  xCenter: number,
  width: number,
  yBotOffset: number,
  yTopOffset: number,
  zStart: number,
  zEnd: number,
  segments: number,
  deckTopYAtZ: (z: number) => number
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number]
  ): void => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  for (let i = 0; i < segments; i++) {
    const z0 = zStart + ((zEnd - zStart) * i) / segments;
    const z1 = zStart + ((zEnd - zStart) * (i + 1)) / segments;
    const y0 = deckTopYAtZ(z0);
    const y1 = deckTopYAtZ(z1);
    const u0 = z0 * 0.04;
    const u1 = z1 * 0.04;

    const p0: Array<[number, number, number]> = [
      [xCenter - hw, y0 + yTopOffset, z0],
      [xCenter - hw, y0 + yBotOffset, z0],
      [xCenter + hw, y0 + yBotOffset, z0],
      [xCenter + hw, y0 + yTopOffset, z0],
    ];
    const p1: Array<[number, number, number]> = [
      [xCenter - hw, y1 + yTopOffset, z1],
      [xCenter - hw, y1 + yBotOffset, z1],
      [xCenter + hw, y1 + yBotOffset, z1],
      [xCenter + hw, y1 + yTopOffset, z1],
    ];

    for (let k = 0; k < 4; k++) {
      const kn = (k + 1) % 4;
      pushTri(p0[k], p0[kn], p1[kn], [u0, 0], [u0, 1], [u1, 1]);
      pushTri(p0[k], p1[kn], p1[k], [u0, 0], [u1, 1], [u1, 0]);
    }
    if (i === 0) {
      pushTri(p0[0], p0[3], p0[2], [0, 0], [1, 0], [1, 1]);
      pushTri(p0[0], p0[2], p0[1], [0, 0], [1, 1], [0, 1]);
    }
    if (i === segments - 1) {
      pushTri(p1[0], p1[2], p1[3], [0, 0], [1, 1], [1, 0]);
      pushTri(p1[0], p1[1], p1[2], [0, 0], [0, 1], [1, 1]);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

export function buildSculptedPierShaftGeometry(
  yBot: number,
  yTop: number,
  slices: number,
  radialSegs: number,
  rxAtT: (t: number) => number,
  rzAtT: (t: number) => number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  const ringAt = (t: number): Array<[number, number, number]> => {
    const y = yBot + (yTop - yBot) * t;
    const rx = rxAtT(t);
    const rz = rzAtT(t);
    const pts: Array<[number, number, number]> = [];
    for (let s = 0; s < radialSegs; s++) {
      const a = (s / radialSegs) * Math.PI * 2;
      pts.push([Math.cos(a) * rx, y, Math.sin(a) * rz]);
    }
    return pts;
  };

  for (let i = 0; i < slices; i++) {
    const t0 = i / slices;
    const t1 = (i + 1) / slices;
    const r0 = ringAt(t0);
    const r1 = ringAt(t1);
    for (let s = 0; s < radialSegs; s++) {
      const sn = (s + 1) % radialSegs;
      const u0 = s / radialSegs;
      const u1 = (s + 1) / radialSegs;
      positions.push(
        r0[s][0], r0[s][1], r0[s][2],
        r1[s][0], r1[s][1], r1[s][2],
        r1[sn][0], r1[sn][1], r1[sn][2],
        r0[s][0], r0[s][1], r0[s][2],
        r1[sn][0], r1[sn][1], r1[sn][2],
        r0[sn][0], r0[sn][1], r0[sn][2]
      );
      uvs.push(u0, t0, u0, t1, u1, t1, u0, t0, u1, t1, u1, t0);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}
