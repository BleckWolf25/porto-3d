/**
 * @file meshBatch.ts
 *
 * @version 2.2.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Growable Float32Array triangle and terrain-conformed ribbon geometry batch accumulators.
 *
 * @description
 * Collects per-sector building triangles and terrain-conformed road/park ribbons directly into
 * exponentially growing Float32Array buffers, exposing both Transferable raw buffers for Web
 * Worker offloading and direct THREE.BufferGeometry assembly.
 *
 * @since 09/12/2026
 * @updated 26/12/2026
 */
// ---------- IMPORTS
import * as THREE from 'three';

// ---------- TYPES

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface RawGeometryBuffers {
  pos: Float32Array;
  norm: Float32Array;
  uv: Float32Array | null;
  col: Float32Array;
}

class TypedFloatBuffer {
  public data: Float32Array;
  public length = 0;

  constructor(initialCapacity = 1024) {
    this.data = new Float32Array(initialCapacity);
  }

  public ensure(extra: number): number {
    const idx = this.length;
    const needed = idx + extra;
    if (needed > this.data.length) {
      let nextCap = Math.max(256, this.data.length);
      while (nextCap < needed) nextCap *= 2;
      const next = new Float32Array(nextCap);
      next.set(this.data.subarray(0, idx));
      this.data = next;
    }
    this.length = needed;
    return idx;
  }

  public toTrimmed(): Float32Array {
    return this.data.slice(0, this.length);
  }

  public release(): void {
    this.data = new Float32Array(0);
    this.length = 0;
  }
}

export function buildGeometryFromRawBuffers(raw: RawGeometryBuffers): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(raw.pos, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(raw.norm, 3));
  if (raw.uv) {
    geom.setAttribute('uv', new THREE.BufferAttribute(raw.uv, 2));
  }
  geom.setAttribute('color', new THREE.BufferAttribute(raw.col, 3));
  geom.computeBoundingSphere();
  return geom;
}

export function collectTransferables(buffers: Array<RawGeometryBuffers | null | undefined>, out: Transferable[]): void {
  for (const b of buffers) {
    if (!b) continue;
    out.push(b.pos.buffer, b.norm.buffer, b.col.buffer);
    if (b.uv) out.push(b.uv.buffer);
  }
}

// ---------- PUBLIC API / EXPORTS

export class BatchArrays {
  /** Disabled batches drop every triangle so lite mobile builds skip hidden underground shells. */
  public disabled = false;
  private posBuf = new TypedFloatBuffer(4096);
  private normBuf = new TypedFloatBuffer(4096);
  private uvBuf = new TypedFloatBuffer(2048);
  private colBuf = new TypedFloatBuffer(4096);

  public get vertexFloatCount(): number {
    return this.posBuf.length;
  }

  public pushTri(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    u2: number,
    v2: number,
    color: THREE.Color
  ): void {
    this.pushTriVertColors(ax, ay, az, bx, by, bz, cx, cy, cz, u0, v0, u1, v1, u2, v2, color, color, color);
  }

  public pushTriVertColors(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    u2: number,
    v2: number,
    cA: THREE.Color,
    cB: THREE.Color,
    cC: THREE.Color
  ): void {
    if (this.disabled) return;
    const ux = bx - ax;
    const uy = by - ay;
    const uz = bz - az;
    const vx = cx - ax;
    const vy = cy - ay;
    const vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-6 || !Number.isFinite(len)) return;
    nx /= len;
    ny /= len;
    nz /= len;

    const pIdx = this.posBuf.ensure(9);
    const p = this.posBuf.data;
    p[pIdx] = ax; p[pIdx + 1] = ay; p[pIdx + 2] = az;
    p[pIdx + 3] = bx; p[pIdx + 4] = by; p[pIdx + 5] = bz;
    p[pIdx + 6] = cx; p[pIdx + 7] = cy; p[pIdx + 8] = cz;

    const nIdx = this.normBuf.ensure(9);
    const n = this.normBuf.data;
    n[nIdx] = nx; n[nIdx + 1] = ny; n[nIdx + 2] = nz;
    n[nIdx + 3] = nx; n[nIdx + 4] = ny; n[nIdx + 5] = nz;
    n[nIdx + 6] = nx; n[nIdx + 7] = ny; n[nIdx + 8] = nz;

    const uIdx = this.uvBuf.ensure(6);
    const u = this.uvBuf.data;
    u[uIdx] = u0; u[uIdx + 1] = v0;
    u[uIdx + 2] = u1; u[uIdx + 3] = v1;
    u[uIdx + 4] = u2; u[uIdx + 5] = v2;

    const cIdx = this.colBuf.ensure(9);
    const c = this.colBuf.data;
    c[cIdx] = cA.r; c[cIdx + 1] = cA.g; c[cIdx + 2] = cA.b;
    c[cIdx + 3] = cB.r; c[cIdx + 4] = cB.g; c[cIdx + 5] = cB.b;
    c[cIdx + 6] = cC.r; c[cIdx + 7] = cC.g; c[cIdx + 8] = cC.b;
  }

  public toBufferData(): RawGeometryBuffers | null {
    if (this.posBuf.length === 0) return null;
    return {
      pos: this.posBuf.toTrimmed(),
      norm: this.normBuf.toTrimmed(),
      uv: this.uvBuf.toTrimmed(),
      col: this.colBuf.toTrimmed(),
    };
  }

  public toGeometry(): THREE.BufferGeometry | null {
    const raw = this.toBufferData();
    return raw ? buildGeometryFromRawBuffers(raw) : null;
  }

  public release(): void {
    this.posBuf.release();
    this.normBuf.release();
    this.uvBuf.release();
    this.colBuf.release();
  }
}

export class RibbonArrays {
  private posBuf = new TypedFloatBuffer(4096);
  private normBuf = new TypedFloatBuffer(4096);
  private uvBuf: TypedFloatBuffer | null = null;
  private colBuf = new TypedFloatBuffer(4096);

  public pushRawTri(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    nx: number, ny: number, nz: number,
    color: THREE.Color,
    u0 = 0, v0 = 0, u1 = 0, v1 = 0, u2 = 0, v2 = 0,
    includeUv = false
  ): void {
    const pIdx = this.posBuf.ensure(9);
    const p = this.posBuf.data;
    p[pIdx] = ax; p[pIdx + 1] = ay; p[pIdx + 2] = az;
    p[pIdx + 3] = bx; p[pIdx + 4] = by; p[pIdx + 5] = bz;
    p[pIdx + 6] = cx; p[pIdx + 7] = cy; p[pIdx + 8] = cz;

    const nIdx = this.normBuf.ensure(9);
    const n = this.normBuf.data;
    n[nIdx] = nx; n[nIdx + 1] = ny; n[nIdx + 2] = nz;
    n[nIdx + 3] = nx; n[nIdx + 4] = ny; n[nIdx + 5] = nz;
    n[nIdx + 6] = nx; n[nIdx + 7] = ny; n[nIdx + 8] = nz;

    const cIdx = this.colBuf.ensure(9);
    const c = this.colBuf.data;
    for (let k = 0; k < 9; k += 3) {
      c[cIdx + k] = color.r;
      c[cIdx + k + 1] = color.g;
      c[cIdx + k + 2] = color.b;
    }

    if (includeUv) {
      if (!this.uvBuf) this.uvBuf = new TypedFloatBuffer(2048);
      const uIdx = this.uvBuf.ensure(6);
      const u = this.uvBuf.data;
      u[uIdx] = u0; u[uIdx + 1] = v0;
      u[uIdx + 2] = u1; u[uIdx + 3] = v1;
      u[uIdx + 4] = u2; u[uIdx + 5] = v2;
    }
  }

  private pushTriangleWithNormal(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    u0: number, v0: number,
    u1: number, v1: number,
    u2: number, v2: number,
    color: THREE.Color,
    ensureUpward = false
  ): void {
    const ux = bx - ax;
    const uy = by - ay;
    const uz = bz - az;
    const vx = cx - ax;
    const vy = cy - ay;
    const vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-6) return;
    nx /= len;
    ny /= len;
    nz /= len;

    if (ensureUpward && ny < 0) {
      this.pushRawTri(ax, ay, az, cx, cy, cz, bx, by, bz, -nx, -ny, -nz, color, u0, v0, u2, v2, u1, v1, true);
    } else {
      this.pushRawTri(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, color, u0, v0, u1, v1, u2, v2, true);
    }
  }

  public addSegmentQuad(p0: Point3D, p1: Point3D, halfW: number, color: THREE.Color): void {
    if (p0.y < 0.8 && p1.y < 0.8) return;
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;

    const nx = -dz / len;
    const nz = dx / len;
    const ax = p0.x + nx * halfW;
    const az = p0.z + nz * halfW;
    const bx = p0.x - nx * halfW;
    const bz = p0.z - nz * halfW;
    const cx = p1.x - nx * halfW;
    const cz = p1.z - nz * halfW;
    const dxp = p1.x + nx * halfW;
    const dzp = p1.z + nz * halfW;

    const vLen = len * 0.08;
    const uSpan = halfW * 0.16;
    this.pushTriangleWithNormal(ax, p0.y, az, bx, p0.y, bz, cx, p1.y, cz, 0, 0, uSpan, 0, uSpan, vLen, color, true);
    this.pushTriangleWithNormal(ax, p0.y, az, cx, p1.y, cz, dxp, p1.y, dzp, 0, 0, uSpan, vLen, 0, vLen, color, true);
  }

  public addConformedRoadSegment(
    p0: Point3D,
    p1: Point3D,
    halfW: number,
    lift: number,
    color: THREE.Color,
    sampleElevation: (x: number, z: number) => number,
    addSkirts = true
  ): void {
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;

    const nx = -dz / len;
    const nz = dx / len;
    const ax = p0.x + nx * halfW;
    const az = p0.z + nz * halfW;
    const bx = p0.x - nx * halfW;
    const bz = p0.z - nz * halfW;
    const cx = p1.x - nx * halfW;
    const cz = p1.z - nz * halfW;
    const dxp = p1.x + nx * halfW;
    const dzp = p1.z + nz * halfW;

    // Skip only segments that run fully inside water. A road that touches the bank keeps
    // its ribbon so waterfront streets do not break into gaps.
    if (p0.y < 0.25 && p1.y < 0.25) return;

    const hL0 = sampleElevation(ax, az);
    const hR0 = sampleElevation(bx, bz);
    const hL1 = sampleElevation(dxp, dzp);
    const hR1 = sampleElevation(cx, cz);
    const hC0 = sampleElevation(p0.x, p0.z);
    const hC1 = sampleElevation(p1.x, p1.z);

    // The centerline keeps the shared profile height. Each edge follows the ground cross-slope
    // from the centerline height, so the ribbon drapes over hills instead of flying level.
    const y0 = p0.y + lift;
    const y1 = p1.y + lift;
    const edgeY = (base: number, hEdge: number, hCenter: number): number =>
      Math.max(hEdge + 0.05, base + Math.max(-2.5, Math.min(2.5, hEdge - hCenter)));
    const yL0 = edgeY(y0, hL0, hC0);
    const yR0 = edgeY(y0, hR0, hC0);
    const yL1 = edgeY(y1, hL1, hC1);
    const yR1 = edgeY(y1, hR1, hC1);

    const vLen = len * 0.08;
    const uSpan = halfW * 0.16;

    this.pushTriangleWithNormal(ax, yL0, az, bx, yR0, bz, cx, yR1, cz, 0, 0, uSpan, 0, uSpan, vLen, color, true);
    this.pushTriangleWithNormal(ax, yL0, az, cx, yR1, cz, dxp, yL1, dzp, 0, 0, uSpan, vLen, 0, vLen, color, true);

    if (addSkirts) {
      const skirtColor = color.clone().multiplyScalar(0.84);
      const dropL0 = Math.min(yL0 - 0.12, hL0 - 0.55);
      const dropL1 = Math.min(yL1 - 0.12, hL1 - 0.55);
      if (yL0 - hL0 > 0.7 || yL1 - hL1 > 0.7) {
        this.pushTriangleWithNormal(ax, dropL0, az, dxp, dropL1, dzp, dxp, yL1, dzp, 0, 0, vLen, 0, vLen, 1, skirtColor, false);
        this.pushTriangleWithNormal(ax, dropL0, az, dxp, yL1, dzp, ax, yL0, az, 0, 0, vLen, 1, 0, 1, skirtColor, false);
      }

      const dropR0 = Math.min(yR0 - 0.12, hR0 - 0.55);
      const dropR1 = Math.min(yR1 - 0.12, hR1 - 0.55);
      if (yR0 - hR0 > 0.7 || yR1 - hR1 > 0.7) {
        this.pushTriangleWithNormal(bx, yR0, bz, cx, yR1, cz, cx, dropR1, cz, 0, 1, vLen, 1, vLen, 0, skirtColor, false);
        this.pushTriangleWithNormal(bx, yR0, bz, cx, dropR1, cz, bx, dropR0, bz, 0, 1, vLen, 0, 0, 0, skirtColor, false);
      }
    }
  }

  /** Emits a vertical quad, visible from both sides. */
  private pushDoubleQuad(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
    color: THREE.Color
  ): void {
    this.pushTriangleWithNormal(ax, ay, az, bx, by, bz, cx, cy, cz, 0, 0, 1, 0, 1, 1, color, false);
    this.pushTriangleWithNormal(ax, ay, az, cx, cy, cz, dx, dy, dz, 0, 0, 1, 1, 0, 1, color, false);
    this.pushTriangleWithNormal(ax, ay, az, cx, cy, cz, bx, by, bz, 0, 0, 1, 0, 1, 1, color, false);
    this.pushTriangleWithNormal(ax, ay, az, dx, dy, dz, cx, cy, cz, 0, 0, 1, 0, 1, 1, color, false);
  }

  /** Bridge deck: top lane surface, underside, fascia and low parapets. No terrain skirts. */
  public addBridgeDeckSegment(
    p0: Point3D,
    p1: Point3D,
    halfW: number,
    lift: number,
    thickness: number,
    color: THREE.Color,
    sidewalk: number
  ): void {
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const nx = -dz / len;
    const nz = dx / len;
    const y0 = p0.y + lift;
    const y1 = p1.y + lift;
    const bot0 = y0 - thickness;
    const bot1 = y1 - thickness;

    const l0x = p0.x + nx * halfW;
    const l0z = p0.z + nz * halfW;
    const r0x = p0.x - nx * halfW;
    const r0z = p0.z - nz * halfW;
    const l1x = p1.x + nx * halfW;
    const l1z = p1.z + nz * halfW;
    const r1x = p1.x - nx * halfW;
    const r1z = p1.z - nz * halfW;

    // Carriageway and underside
    this.pushTriangleWithNormal(l0x, y0, l0z, r0x, y0, r0z, r1x, y1, r1z, 0, 0, 1, 0, 1, 1, color, true);
    this.pushTriangleWithNormal(l0x, y0, l0z, r1x, y1, r1z, l1x, y1, l1z, 0, 0, 1, 1, 0, 1, color, true);
    const under = color.clone().multiplyScalar(0.72);
    this.pushTriangleWithNormal(l0x, bot0, l0z, r0x, bot0, r0z, r1x, bot1, r1z, 0, 0, 1, 0, 1, 1, under, false);
    this.pushTriangleWithNormal(l0x, bot0, l0z, r1x, bot1, r1z, l1x, bot1, l1z, 0, 0, 1, 1, 0, 1, under, false);

    // Fascia sides
    const side = color.clone().multiplyScalar(0.82);
    this.pushDoubleQuad(l0x, bot0, l0z, l0x, y0, l0z, l1x, y1, l1z, l1x, bot1, l1z, side);
    this.pushDoubleQuad(r0x, bot0, r0z, r0x, y0, r0z, r1x, y1, r1z, r1x, bot1, r1z, side);

    // Parapets: outer face plus top cap, both sides
    const parapetH = 0.85;
    const parapetW = 0.28;
    const parapetColor = color.clone().lerp(new THREE.Color('#c9c2b6'), 0.45);
    for (const s of [1, -1]) {
      const ix0 = p0.x + nx * halfW * s;
      const iz0 = p0.z + nz * halfW * s;
      const ix1 = p1.x + nx * halfW * s;
      const iz1 = p1.z + nz * halfW * s;
      const ox0 = p0.x + nx * (halfW + parapetW) * s;
      const oz0 = p0.z + nz * (halfW + parapetW) * s;
      const ox1 = p1.x + nx * (halfW + parapetW) * s;
      const oz1 = p1.z + nz * (halfW + parapetW) * s;
      const top0 = y0 + parapetH;
      const top1 = y1 + parapetH;
      this.pushDoubleQuad(ox0, y0, oz0, ox1, y1, oz1, ox1, top1, oz1, ox0, top0, oz0, parapetColor);
      this.pushTriangleWithNormal(ox0, top0, oz0, ix0, top0, iz0, ix1, top1, iz1, 0, 0, 1, 0, 1, 1, parapetColor, true);
    }

    // Sidewalk on the deck (between carriageway edge and parapet)
    if (sidewalk > 0.2) {
      const swTop = y0 + 0.14;
      const swTop1 = y1 + 0.14;
      const swColor = new THREE.Color('#b7b0a4');
      for (const s of [1, -1]) {
        const ix0 = p0.x + nx * halfW * s;
        const iz0 = p0.z + nz * halfW * s;
        const ix1 = p1.x + nx * halfW * s;
        const iz1 = p1.z + nz * halfW * s;
        const w = Math.min(sidewalk, 2.2);
        const ox0 = p0.x + nx * (halfW + w) * s;
        const oz0 = p0.z + nz * (halfW + w) * s;
        const ox1 = p1.x + nx * (halfW + w) * s;
        const oz1 = p1.z + nz * (halfW + w) * s;
        this.pushTriangleWithNormal(ix0, swTop, iz0, ox0, swTop, oz0, ox1, swTop1, oz1, 0, 0, 1, 0, 1, 1, swColor, true);
        this.pushTriangleWithNormal(ix0, swTop, iz0, ox1, swTop1, oz1, ix1, swTop1, iz1, 0, 0, 1, 1, 0, 1, swColor, true);
      }
    }
  }

  /** Raised sidewalk strip along one side of a road, with a curb drop to the asphalt. */
  public addSidewalkSegment(
    p0: Point3D,
    p1: Point3D,
    innerHalfW: number,
    outerHalfW: number,
    lift: number,
    curbH: number,
    color: THREE.Color,
    side: 1 | -1
  ): void {
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const nx = (-dz / len) * side;
    const nz = (dx / len) * side;
    const roadY0 = p0.y + lift;
    const roadY1 = p1.y + lift;
    const topY0 = roadY0 + curbH;
    const topY1 = roadY1 + curbH;

    const i0x = p0.x + nx * innerHalfW;
    const i0z = p0.z + nz * innerHalfW;
    const i1x = p1.x + nx * innerHalfW;
    const i1z = p1.z + nz * innerHalfW;
    const o0x = p0.x + nx * outerHalfW;
    const o0z = p0.z + nz * outerHalfW;
    const o1x = p1.x + nx * outerHalfW;
    const o1z = p1.z + nz * outerHalfW;

    void roadY0;
    void roadY1;
    this.pushTriangleWithNormal(i0x, topY0, i0z, o0x, topY0, o0z, o1x, topY1, o1z, 0, 0, 1, 0, 1, 1, color, true);
    this.pushTriangleWithNormal(i0x, topY0, i0z, o1x, topY1, o1z, i1x, topY1, i1z, 0, 0, 1, 1, 0, 1, color, true);
  }

  /** Flat disc for junction patches and roundabout interiors. */
  public addFlatDisc(
    cx: number,
    cz: number,
    y: number,
    radius: number,
    color: THREE.Color,
    segments = 12
  ): void {
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const x0 = cx + Math.cos(a0) * radius;
      const z0 = cz + Math.sin(a0) * radius;
      const x1 = cx + Math.cos(a1) * radius;
      const z1 = cz + Math.sin(a1) * radius;
      this.pushTriangleWithNormal(cx, y, cz, x0, y, z0, x1, y, z1, 0, 0, 1, 0, 1, 1, color, true);
    }
  }

  /** Dashed centre line along a segment. Returns the updated dash phase. */
  public addDashSegment(
    p0: Point3D,
    p1: Point3D,
    y0: number,
    y1: number,
    halfWidth: number,
    color: THREE.Color,
    dashLen: number,
    gapLen: number,
    phase: number
  ): number {
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return phase;
    const nx = -dz / len;
    const nz = dx / len;
    const period = dashLen + gapLen;
    const slope = (y1 - y0) / len;
    let s = -phase;
    while (s < len) {
      const a = Math.max(0, s);
      const b = Math.min(len, s + dashLen);
      if (b - a > 0.2) {
        const ax = p0.x + (dx * a) / len;
        const az = p0.z + (dz * a) / len;
        const bx = p0.x + (dx * b) / len;
        const bz = p0.z + (dz * b) / len;
        const ay = y0 + slope * a + 0.03;
        const by = y0 + slope * b + 0.03;
        this.pushTriangleWithNormal(
          ax + nx * halfWidth, ay, az + nz * halfWidth,
          ax - nx * halfWidth, ay, az - nz * halfWidth,
          bx - nx * halfWidth, by, bz - nz * halfWidth,
          0, 0, 1, 0, 1, 1, color, true
        );
        this.pushTriangleWithNormal(
          ax + nx * halfWidth, ay, az + nz * halfWidth,
          bx - nx * halfWidth, by, bz - nz * halfWidth,
          bx + nx * halfWidth, by, bz + nz * halfWidth,
          0, 0, 1, 1, 0, 1, color, true
        );
      }
      s += period;
    }
    phase = (phase + len) % period;
    return phase;
  }

  /** Stair street: treads and risers along the segment. */
  public addStepSegment(p0: Point3D, p1: Point3D, halfW: number, color: THREE.Color): void {
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.1) return;
    const nx = -dz / len;
    const nz = dx / len;
    const dy = p1.y - p0.y;
    const steps = Math.max(1, Math.min(64, Math.round(Math.abs(dy) / 0.19)));
    for (let k = 0; k < steps; k++) {
      const t0 = k / steps;
      const t1 = (k + 1) / steps;
      const x0 = p0.x + dx * t0;
      const z0 = p0.z + dz * t0;
      const x1 = p0.x + dx * t1;
      const z1 = p0.z + dz * t1;
      const yPrev = p0.y + dy * t0;
      const yNext = p0.y + dy * t1;
      const treadY = yNext;
      this.pushTriangleWithNormal(
        x0 + nx * halfW, treadY, z0 + nz * halfW,
        x1 + nx * halfW, treadY, z1 + nz * halfW,
        x1 - nx * halfW, treadY, z1 - nz * halfW,
        0, 0, 1, 0, 1, 1, color, true
      );
      this.pushTriangleWithNormal(
        x0 + nx * halfW, treadY, z0 + nz * halfW,
        x1 - nx * halfW, treadY, z1 - nz * halfW,
        x0 - nx * halfW, treadY, z0 - nz * halfW,
        0, 0, 1, 1, 0, 1, color, true
      );
      if (Math.abs(dy) > 0.05) {
        const riserColor = color.clone().multiplyScalar(0.9);
        this.pushDoubleQuad(
          x0 + nx * halfW, yPrev, z0 + nz * halfW,
          x0 - nx * halfW, yPrev, z0 - nz * halfW,
          x0 - nx * halfW, treadY, z0 - nz * halfW,
          x0 + nx * halfW, treadY, z0 + nz * halfW,
          riserColor
        );
      }
    }
  }

  /** Vertical pier or abutment box between two elevations. */
  public addPier(cx: number, cz: number, bottomY: number, topY: number, halfW: number, color: THREE.Color): void {
    if (topY - bottomY < 0.5) return;
    const corners: Array<[number, number]> = [
      [cx - halfW, cz - halfW],
      [cx + halfW, cz - halfW],
      [cx + halfW, cz + halfW],
      [cx - halfW, cz + halfW],
    ];
    for (let i = 0; i < 4; i++) {
      const a = corners[i];
      const b = corners[(i + 1) % 4];
      this.pushDoubleQuad(a[0], bottomY, a[1], b[0], bottomY, b[1], b[0], topY, b[1], a[0], topY, a[1], color);
    }
  }

  public addWallSegment(p0: Point3D, p1: Point3D, height: number, color: THREE.Color): void {
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.3) return;
    const nx = -dz / len;
    const nz = dx / len;
    const halfT = 0.45;
    const y0 = p0.y - 1.8;
    const y1 = p0.y + height;
    const y0b = p1.y - 1.8;
    const y1b = p1.y + height;

    for (const s of [-1, 1]) {
      const x0 = p0.x + nx * halfT * s;
      const z0 = p0.z + nz * halfT * s;
      const x1 = p1.x + nx * halfT * s;
      const z1 = p1.z + nz * halfT * s;
      this.pushRawTri(x0, y0, z0, x1, y0b, z1, x1, y1b, z1, nx * s, 0, nz * s, color, 0, 0, len * 0.1, 0, len * 0.1, 1, true);
      this.pushRawTri(x0, y0, z0, x1, y1b, z1, x0, y1, z0, nx * s, 0, nz * s, color, 0, 0, len * 0.1, 1, 0, 1, true);
    }
  }

  public toBufferData(includeUv = false): RawGeometryBuffers | null {
    if (this.posBuf.length === 0) return null;
    return {
      pos: this.posBuf.toTrimmed(),
      norm: this.normBuf.toTrimmed(),
      uv: includeUv && this.uvBuf ? this.uvBuf.toTrimmed() : null,
      col: this.colBuf.toTrimmed(),
    };
  }

  public toGeometry(includeUv = false): THREE.BufferGeometry | null {
    const raw = this.toBufferData(includeUv);
    return raw ? buildGeometryFromRawBuffers(raw) : null;
  }

  public release(): void {
    this.posBuf.release();
    this.normBuf.release();
    this.colBuf.release();
    this.uvBuf?.release();
  }
}
