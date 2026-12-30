/* Reusable deterministic PRNG, smooth periodic noise & organic hand-inked primitives.
   Zero Math.random() calls — every surface and pattern stays reproducible per seed. */

export const TAU = Math.PI * 2;

export function hash32(x) {
  let h = (Math.floor(Number(x)) >>> 0) || 20261230;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function makeRng(seed) {
  let s = hash32(seed);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash1(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function drawOrganicPoly(ctx, x, y, rx, ry, rot, seed, sides = 7, wob = 0) {
  ctx.beginPath();
  for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * TAU + rot;
    const jitter = 0.78 + 0.36 * hash1(seed + (i % sides) * 19.37) + wob;
    const px = x + Math.cos(a) * rx * jitter;
    const py = y + Math.sin(a) * ry * jitter;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawAlmond(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y);
  ctx.bezierCurveTo(x - w * 0.22, y - h * 0.62, x + w * 0.22, y - h * 0.62, x + w * 0.5, y);
  ctx.bezierCurveTo(x + w * 0.22, y + h * 0.62, x - w * 0.22, y + h * 0.62, x - w * 0.5, y);
  ctx.closePath();
}

export function easeInOutSine(x) {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

export function easeInOutCubic(x) {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/* Smooth periodic directional progress with gentle acceleration/deceleration.
   Derivative is (1 - accelStrength * cos(TAU * f)) > 0 everywhere for accelStrength < 1,
   so patterns flow continuously forward with zero stops or snaps, wrapping seamlessly at u=1. */
export function smoothEasedProgress(u, accelStrength = 0.14) {
  const f = ((u % 1) + 1) % 1;
  return f - (Math.min(0.45, Math.max(0, accelStrength)) / TAU) * Math.sin(TAU * f);
}

/* C-infinity periodic harmonic noise in [-1, 1] over phase ∈ [0, TAU).
   Preserves subtle organic handmade wobble with zero sudden jumping. */
export function smoothPeriodicNoise(phase, seed = 0) {
  const s = seed * 0.713;
  return (
    Math.sin(phase + s) * 0.52 +
    Math.sin(phase * 2 + s * 1.73 + 1.1) * 0.30 +
    Math.sin(phase * 3 - s * 1.29 + 2.4) * 0.18
  );
}

/* Smoothly interpolated periodic control-point noise in [-1, 1] over u ∈ [0, 1).
   Ideal for calm hand-drawn ink boil and gentle tremor without discrete frame snaps. */
export function smoothInterpolatedNoise(u, freq = 8, seed = 0) {
  const N = Math.max(2, Math.round(freq));
  const fu = (((u % 1) + 1) % 1) * N;
  const i0 = Math.floor(fu) % N;
  const i1 = (i0 + 1) % N;
  const f = fu - Math.floor(fu);
  const s = f * f * (3 - 2 * f);
  const v0 = hash1(i0 * 37.17 + seed * 13.7) * 2 - 1;
  const v1 = hash1(i1 * 37.17 + seed * 13.7) * 2 - 1;
  return v0 + (v1 - v0) * s;
}
