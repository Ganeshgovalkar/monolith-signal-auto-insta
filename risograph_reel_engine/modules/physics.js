/* Reusable smooth directional region-aware physics module (7 modes + global inheritance).
   Every offset is computed in the surface's own local coordinate space along its
   preferred flow direction (dirX, dirY) with continuous eased motion, laminar swirls,
   cushioned sinusoidal bounce, and exact seamless looping — zero random snaps or sharp reversals. */

import { TAU, hash1, easeInOutSine, smoothPeriodicNoise } from './rng.js';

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
  { id: 'bounce', label: 'Cushioned bounce' },
  { id: 'vortex', label: 'Laminar vortex' },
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

function softCushionWave(phase) {
  // Smooth rounded wave instead of harsh triangleWave corners
  return Math.sin(phase) + 0.08 * Math.sin(phase * 3);
}

export function computePhysicsOffset(i, localW, localH, t, loopSec, phys, seed = 1, loopSeamless = true, flowDir = null) {
  const mode = phys.mode || 'float';
  const v = (Number(phys.velocity) || 0) / 48;
  const g = (Number(phys.gravity) || 0) / 100;
  const drag = (Number(phys.friction) || 0) / 100;
  const turb = (Number(phys.turbulence) || 0) / 100;
  const restitution = (Number(phys.bounce) || 0) / 100;

  const rawX = Number.isFinite(flowDir?.x) ? flowDir.x : 0;
  const rawY = Number.isFinite(flowDir?.y) ? flowDir.y : 1;
  const dirLen = Math.hypot(rawX, rawY) || 1;
  const dirX = rawX / dirLen;
  const dirY = rawY / dirLen;
  const perpX = -dirY;
  const perpY = dirX;

  const u = loopSeamless ? (((t % loopSec) + loopSec) % loopSec) / loopSec : t / loopSec;
  const speedScale = 1 - drag * 0.62;
  const phaseBias = (i * 0.42 + hash1(i * 11.9 + seed) * 1.15);

  // Smooth harmonic turbulence (coherent across neighbours, zero abrupt buzz)
  const tx = smoothPeriodicNoise(u * TAU + phaseBias * 0.7, seed + i * 0.13) * turb * 6.5;
  const ty = smoothPeriodicNoise(u * TAU * 2 + phaseBias * 0.55 + 1.4, seed + i * 0.17 + 19) * turb * 5.0;

  let dx = 0;
  let dy = 0;

  if (mode === 'float') {
    const amp = (6 + hash1(i * 11.9 + seed) * 8) * (0.45 + v * 0.55) * speedScale;
    const along = Math.sin(u * TAU + phaseBias) * amp;
    const sway = Math.sin(u * TAU * 2 + phaseBias * 0.65) * amp * 0.42;
    dx = dirX * along + perpX * sway;
    dy = dirY * along + perpY * sway;
  } else if (mode === 'gravity') {
    // Smooth continuous wave-biased buoyancy/fall — no mid-surface jump reset
    // (Primary continuous directional translation is handled by padded tile wrapping in patterns.js.)
    const sign = g >= 0 ? 1 : -1;
    const amp = (9 + hash1(i * 7.1 + seed) * 10) * (0.45 + 0.55 * Math.abs(g)) * (0.45 + v * 0.55) * speedScale;
    const along = sign * Math.sin(u * TAU + phaseBias * 0.45) * amp;
    const drift = Math.sin(u * TAU * 2 + phaseBias * 0.6) * amp * 0.24;
    dx = dirX * along + perpX * drift;
    dy = dirY * along + perpY * drift;
  } else if (mode === 'orbit') {
    const r = (6 + hash1(i * 5.7 + seed) * 11) * (0.5 + v * 0.5) * speedScale;
    const cycles = Math.max(1, Math.round(1 + v * 0.4));
    const ang = u * TAU * cycles + phaseBias;
    dx = Math.cos(ang) * r;
    dy = Math.sin(ang) * r * 0.86;
  } else if (mode === 'repel' || mode === 'attract') {
    const sign = mode === 'repel' ? 1 : -1;
    let rx = Number.isFinite(flowDir?.relX) ? flowDir.relX : Math.cos(hash1(i * 17.3 + seed) * TAU);
    let ry = Number.isFinite(flowDir?.relY) ? flowDir.relY : Math.sin(hash1(i * 17.3 + seed) * TAU);
    const rLen = Math.hypot(rx, ry);
    if (rLen > 0.001) { rx /= rLen; ry /= rLen; } else { rx = dirX; ry = dirY; }
    const pulse = easeInOutSine(0.5 - 0.5 * Math.cos(u * TAU * 2));
    const push = pulse * (10 + v * 10) * speedScale * sign;
    dx = rx * push;
    dy = ry * push;
  } else if (mode === 'vortex') {
    const r = (7 + hash1(i * 9.3 + seed) * 12) * (0.45 + v * 0.55) * speedScale;
    const swirl = Math.max(1, Math.round(1 + v * 0.45));
    const ang = u * TAU * swirl + phaseBias * 0.7;
    dx = Math.cos(ang) * r * 1.05 + dirX * Math.sin(u * TAU) * 3;
    dy = Math.sin(ang) * r * 0.85 + dirY * Math.sin(u * TAU) * 3;
  } else if (mode === 'bounce') {
    // Smooth cushioned sinusoidal bounce along directional & perpendicular axes
    const spanAlong = Math.min(28, Math.max(8, Math.min(localW, localH) * 0.09)) * (0.45 + restitution * 0.55) * speedScale;
    const spanPerp = spanAlong * 0.65;
    const bAlong = softCushionWave(u * TAU + phaseBias * 0.5) * spanAlong;
    const bPerp = softCushionWave(u * TAU * 2 + phaseBias * 0.35 + 0.8) * spanPerp;
    dx = dirX * bAlong + perpX * bPerp;
    dy = dirY * bAlong + perpY * bPerp;
  }

  return [dx + tx, dy + ty];
}
