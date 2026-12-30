/* Reusable region-aware physics module (7 modes + global inheritance).
   Every offset is computed in the surface's own local coordinate space.
   When loopSeamless=true (15s Reel exports), all motion uses exact periodic wrapping
   so frame 450 transitions cleanly back to frame 0 with zero jumps. */

import { TAU, hash1 } from './rng.js';

export const DEFAULT_GLOBAL_PHYSICS = {
  mode: 'float',      // float | gravity | orbit | repel | attract | bounce | vortex
  velocity: 42,       // 0..160
  gravity: 25,        // -100..100
  friction: 20,       // 0..100
  turbulence: 22,     // 0..100
  bounce: 65,         // 0..100
};

export const PHYSICS_MODES = [
  { id: 'float', label: 'Float / drift' },
  { id: 'gravity', label: 'Gravity & fall' },
  { id: 'orbit', label: 'Orbital motion' },
  { id: 'repel', label: 'Repulsion field' },
  { id: 'attract', label: 'Attraction field' },
  { id: 'bounce', label: 'Bounce inside surface' },
  { id: 'vortex', label: 'Vortex / swirl' },
];

export function resolveSurfacePhysics(regionPhysics, globalPhysics = DEFAULT_GLOBAL_PHYSICS) {
  const g = { ...DEFAULT_GLOBAL_PHYSICS, ...(globalPhysics || {}) };
  if (!regionPhysics || regionPhysics.inheritGlobal) {
    return { ...g, inheritGlobal: true };
  }
  return {
    inheritGlobal: false,
    mode: regionPhysics.mode || g.mode,
    velocity: Number.isFinite(regionPhysics.velocity) ? regionPhysics.velocity : g.velocity,
    gravity: Number.isFinite(regionPhysics.gravity) ? regionPhysics.gravity : g.gravity,
    friction: Number.isFinite(regionPhysics.friction) ? regionPhysics.friction : g.friction,
    turbulence: Number.isFinite(regionPhysics.turbulence) ? regionPhysics.turbulence : g.turbulence,
    bounce: Number.isFinite(regionPhysics.bounce) ? regionPhysics.bounce : g.bounce,
  };
}

function triangleWave(u) {
  const f = ((u % 1) + 1) % 1;
  return f < 0.5 ? f * 2 : 2 - f * 2;
}

export function computePhysicsOffset(i, localW, localH, t, loopSec, phys, seed = 1, loopSeamless = true) {
  const mode = phys.mode || 'float';
  const v = (Number(phys.velocity) || 0) / 45;
  const g = (Number(phys.gravity) || 0) / 100;
  const drag = (Number(phys.friction) || 0) / 100;
  const turb = (Number(phys.turbulence) || 0) / 100;
  const restitution = (Number(phys.bounce) || 0) / 100;

  const u = loopSeamless ? (((t % loopSec) + loopSec) % loopSec) / loopSec : t / loopSec;
  const angSeed = hash1(i * 17.3 + seed * 3.1) * TAU;
  const speedScale = 1 - drag * 0.68;

  // Periodic turbulence (integer harmonics -> exact seamless wrap)
  const tx = Math.sin(u * TAU * 2 + i * 4.7 + seed) * turb * 11;
  const ty = Math.cos(u * TAU * 3 + i * 3.2 + seed * 0.7) * turb * 11;

  let dx = 0;
  let dy = 0;

  if (mode === 'float') {
    const r = (6 + hash1(i * 11.9 + seed) * 14) * (0.4 + v * 0.6) * speedScale;
    dx = Math.cos(angSeed + u * TAU) * r;
    dy = Math.sin(angSeed + u * TAU * 2) * r * 0.72;
  } else if (mode === 'gravity') {
    if (loopSeamless) {
      // Staggered periodic wrap handled cleanly by vertical cycling inside caller bounds
      const falls = Math.max(1, Math.round(1 + Math.abs(g) * 1.5));
      const sign = g >= 0 ? 1 : -1;
      const frac = (u * falls + hash1(i * 7.1 + seed)) % 1;
      const fallAmp = Math.max(40, localH * 0.24) * (0.5 + 0.5 * Math.abs(g)) * speedScale;
      dx = Math.sin(u * TAU * 2 + i) * v * 6 * speedScale;
      dy = sign * (frac - 0.5) * fallAmp;
    } else {
      const damp = drag < 0.001 ? t : (1 - Math.exp(-drag * t * 1.8)) / (drag * 1.8);
      dx = Math.cos(angSeed) * v * 8 * damp;
      dy = Math.sin(angSeed) * v * 6 * damp + 0.5 * g * 68 * t * t;
    }
  } else if (mode === 'orbit') {
    const r = (8 + hash1(i * 5.7 + seed) * 20) * (0.5 + v * 0.5) * speedScale;
    const cycles = Math.max(1, Math.round(1 + v * 0.6));
    const ang = u * TAU * cycles + i * 2.4 + seed * 0.1;
    dx = Math.cos(ang) * r;
    dy = Math.sin(ang) * r;
  } else if (mode === 'repel' || mode === 'attract') {
    const sign = mode === 'repel' ? 1 : -1;
    const wave = 0.5 - 0.5 * Math.cos(u * TAU * (loopSeamless ? 2 : 1.5));
    const push = wave * (14 + v * 16) * speedScale * sign;
    dx = Math.cos(angSeed) * push;
    dy = Math.sin(angSeed) * push;
  } else if (mode === 'vortex') {
    const r = (10 + hash1(i * 9.3 + seed) * 24) * (0.45 + v * 0.55) * speedScale;
    const swirl = Math.max(1, Math.round(1 + v * 0.8));
    const ang = u * TAU * swirl + i * 2.1 + seed;
    dx = Math.cos(ang) * r + Math.sin(u * TAU * 2 + i) * 5 * turb;
    dy = Math.sin(ang) * r + Math.cos(u * TAU * 2 + i) * 5 * turb;
  } else if (mode === 'bounce') {
    const spanX = Math.max(16, localW * 0.16) * (0.4 + restitution * 0.6) * speedScale;
    const spanY = Math.max(16, localH * 0.16) * (0.4 + restitution * 0.6) * speedScale;
    const bx = triangleWave(u * (1 + (i % 2)) + hash1(i * 3.7 + seed));
    const by = triangleWave(u * 2 + hash1(i * 8.1 + seed));
    dx = (bx - 0.5) * spanX * 2;
    dy = (by - 0.5) * spanY * 2;
  }

  return [dx + tx, dy + ty];
}
