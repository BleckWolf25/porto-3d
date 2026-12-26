/**
 * @file deviceProfile.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Detects mobile and low-power devices and returns the render quality profile.
 *
 * @description
 * Reads the user agent, touch support, memory and CPU hints, and an optional `?quality=low|high`
 * URL override to choose renderer settings that stay inside mobile GPU and memory limits:
 * capped pixel ratio, no MSAA, no shadow map, and smaller procedural textures.
 *
 * @since 26/12/2026
 * @updated 26/12/2026
 */
// ---------- TYPES

export interface DeviceProfile {
  isMobile: boolean;
  lowPower: boolean;
  maxDpr: number;
  antialias: boolean;
  shadows: boolean;
  shadowMapSize: number;
  textureScale: number;
  maxTextureSize: number;
  anisotropy: number;
}

type QualityOverride = 'low' | 'high' | null;

// ---------- CONSTANTS

const MOBILE_UA = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|Opera Mini|IEMobile/i;

// ---------- HELPER FUNCTIONS

function readQualityOverride(): QualityOverride {
  if (typeof window === 'undefined') return null;
  try {
    const value = new URLSearchParams(window.location.search).get('quality');
    if (value === 'low' || value === 'high') return value;
  } catch {
    // Ignore malformed URLs.
  }
  return null;
}

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const uaData = (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData;
  if (uaData?.mobile === true) return true;
  if (MOBILE_UA.test(navigator.userAgent)) return true;
  if (typeof window !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 1) {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const minSide = Math.min(window.screen?.width ?? 10000, window.screen?.height ?? 10000);
    if (coarse || minSide <= 900) return true;
  }
  return false;
}

function isLowMemoryHint(): boolean {
  if (typeof navigator === 'undefined') return false;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (typeof memory === 'number' && memory <= 2) return true;
  const cores = navigator.hardwareConcurrency;
  if (typeof cores === 'number' && cores > 0 && cores <= 2) return true;
  return false;
}

// ---------- PUBLIC API / EXPORTS

let cachedProfile: DeviceProfile | null = null;

export function getDeviceProfile(): DeviceProfile {
  if (cachedProfile) return cachedProfile;

  const isMobile = isMobileDevice();
  const override = readQualityOverride();
  const lowPower = override === 'low' ? true : override === 'high' ? false : isMobile || isLowMemoryHint();

  cachedProfile = {
    isMobile,
    lowPower,
    maxDpr: lowPower ? 1.5 : 2,
    antialias: !lowPower,
    shadows: !lowPower,
    shadowMapSize: lowPower ? 1024 : 2048,
    textureScale: lowPower ? 0.5 : 1,
    maxTextureSize: lowPower ? 512 : 2048,
    anisotropy: lowPower ? 2 : 8
  };
  return cachedProfile;
}

export function resetDeviceProfileCache(): void {
  cachedProfile = null;
}

export function isWebGLAvailable(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as
      | WebGLRenderingContext
      | WebGL2RenderingContext
      | null;
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
