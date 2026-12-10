/**
 * @file pads.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Smooth terrain leveling pads for hand-modeled landmark plazas and coastal forts.
 *
 * @description
 * Computes planar target elevations beneath landmark footprints and blends terrain smoothly
 * across a 24-meter skirt radius with inverse-distance weighting so monuments sit flush
 * without floating or cliff clipping.
 *
 * @since 09/12/2026
 * @updated 09/12/2026
 */
// ---------- IMPORTS
import { lonLatToXZ } from '../../geo/projection.ts';
import { LANDMARK_EXCLUSIONS } from '../../landmarks/landmarkRegistry.ts';

// ---------- CONSTANTS

export const PAD_BLEND = 24;

// ---------- TYPES

export interface LandmarkPad {
  cx: number;
  cz: number;
  radius: number | null;
  halfW: number;
  halfD: number;
  cosR: number;
  sinR: number;
  reach2: number;
  forceLand: boolean;
  explicitY: number | undefined;
  height: number;
}

// ---------- HELPER FUNCTIONS

function padSignedDistance(p: LandmarkPad, x: number, z: number): number {
  const dx = x - p.cx;
  const dz = z - p.cz;
  if (p.radius !== null) return Math.hypot(dx, dz) - p.radius;
  const lx = dx * p.cosR - dz * p.sinR;
  const lz = dx * p.sinR + dz * p.cosR;
  return Math.max(Math.abs(lx) - p.halfW, Math.abs(lz) - p.halfD);
}

// ---------- PUBLIC API / EXPORTS

export function buildLandmarkPads(sampleNatural: (x: number, z: number) => number): LandmarkPad[] {
  const pads: LandmarkPad[] = [];
  for (const ex of LANDMARK_EXCLUSIONS) {
    if (ex.pad === false) continue;
    const c = lonLatToXZ(ex.lon, ex.lat);
    const rot = ex.rotY ?? 0;
    const radius = ex.radius ?? null;
    const halfW = ex.halfW ?? 0;
    const halfD = ex.halfD ?? 0;
    const extent = radius !== null ? radius : Math.hypot(halfW, halfD);
    const pad: LandmarkPad = {
      cx: c.x,
      cz: c.z,
      radius,
      halfW,
      halfD,
      cosR: Math.cos(rot),
      sinR: Math.sin(rot),
      reach2: (extent + PAD_BLEND + 2) * (extent + PAD_BLEND + 2),
      forceLand: ex.forceLand === true,
      explicitY: ex.groundY,
      height: 0,
    };

    if (pad.explicitY !== undefined) {
      pad.height = pad.explicitY;
    } else {
      let sum = 0;
      let n = 0;
      let total = 0;
      for (let i = -4; i <= 4; i++) {
        for (let j = -4; j <= 4; j++) {
          total++;
          let lx: number;
          let lz: number;
          if (radius !== null) {
            if (Math.hypot(i, j) > 4) {
              total--;
              continue;
            }
            lx = (i / 4) * radius;
            lz = (j / 4) * radius;
          } else {
            lx = (i / 4) * halfW;
            lz = (j / 4) * halfD;
          }
          const wx = c.x + lx * pad.cosR + lz * pad.sinR;
          const wz = c.z - lx * pad.sinR + lz * pad.cosR;
          const h = sampleNatural(wx, wz);
          if (h > 0.05) {
            sum += h;
            n++;
          }
        }
      }
      if (n === 0 || (n / total < 0.5 && !pad.forceLand)) continue;
      pad.height = sum / n;
    }
    pads.push(pad);
  }
  return pads;
}

export function applyLandmarkPads(pads: LandmarkPad[], x: number, z: number, h: number): number {
  let wSum = 0;
  let hwSum = 0;
  let maxT = 0;
  let allowWaterRaise = false;

  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    const dx = x - p.cx;
    const dz = z - p.cz;
    if (dx * dx + dz * dz > p.reach2) continue;
    const sd = padSignedDistance(p, x, z);
    if (sd >= PAD_BLEND) continue;

    if (p.forceLand) allowWaterRaise = true;
    const q = sd <= 0 ? 1 : 1 - sd / PAD_BLEND;
    const t = q * q * (3 - 2 * q);
    if (t > maxT) maxT = t;

    const dist = sd <= 0.15 ? 0.15 : sd;
    const w = (t * t) / (dist * dist);
    wSum += w;
    hwSum += w * p.height;
  }

  if (wSum <= 0) return h;
  if (h < 0.05 && !allowWaterRaise) return h;

  const padH = hwSum / wSum;
  return h + (padH - h) * maxT;
}
