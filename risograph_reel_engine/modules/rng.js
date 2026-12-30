/* Reusable deterministic PRNG & organic hand-inked drawing primitives.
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
    const jitter = 0.76 + 0.42 * hash1(seed + (i % sides) * 19.37) + wob;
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
