/**
 * @file abortTimeout.ts
 *
 * @version 1.0.0
 * @author BleckWolf25
 * @license MIT
 *
 * @summary Builds an abort signal that fires after a timeout.
 *
 * @description
 * Uses AbortSignal.timeout when the browser supports it. Older iOS Safari versions lack that
 * helper, so this falls back to an AbortController with a timer. A missing helper must not break
 * pre-baked tile loading.
 *
 * @since 26/12/2026
 * @updated 26/12/2026
 */
// ---------- PUBLIC API / EXPORTS

export function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(ms);
  }
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}
