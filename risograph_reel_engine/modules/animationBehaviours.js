/* Reusable animation behaviour module (6 behaviours + independent stepped clocks).
   Each surface resolves its own behaviour state in local coordinate space. */

import { TAU, hash1 } from './rng.js';

export const ANIMATION_BEHAVIOURS = [
  { id: 'breathe', label: 'Breathing / pulsing' },
  { id: 'flow', label: 'Flow / drift' },
  { id: 'reveal', label: 'Progressive reveal' },
  { id: 'jitter', label: 'Hand-drawn jitter' },
  { id: 'rotate', label: 'Rotation' },
  { id: 'morph', label: 'Shape wobble / morph' },
];

export function computeClocks(t, loopSec = 15, opts = {}) {
  const safeT = ((Number(t) || 0) % loopSec + loopSec) % loopSec;
  const loopU = safeT / loopSec;
  const boilFps = opts.boilFps || 8;
  const scratchFps = opts.scratchFps || 6;
  const outlineFps = opts.outlineFps || 10;
  return {
    t: safeT,
    loopU,
    boilStep: Math.floor(loopU * loopSec * boilFps) % Math.max(1, Math.round(loopSec * boilFps)),
    scratchStep: Math.floor(loopU * loopSec * scratchFps) % Math.max(1, Math.round(loopSec * scratchFps)),
    outlineStep: Math.floor(loopU * loopSec * outlineFps) % Math.max(1, Math.round(loopSec * outlineFps)),
  };
}

export function computeBehaviourState(regionCfg, clocks, loopSec = 15) {
  const motion = regionCfg.motion || 'breathe';
  const spd = Math.max(0.1, Number(regionCfg.speed ?? 50) / 50);
  const seed = Number(regionCfg.seedOffset ?? 0);
  const { loopU, boilStep } = clocks;

  // Integer cycles inside loopSec ensure seamless periodic animation
  const cycles = Math.max(1, Math.round(spd * 2));
  const phase = loopU * TAU * cycles + seed * 0.13;

  return {
    motion,
    spd,
    phase,
    cycles,
    pulse: motion === 'breathe' ? 1 + Math.sin(phase) * 0.14 : 1,
    flowU: motion === 'flow' ? (loopU * cycles) % 1 : loopU,
    revealFrac: motion === 'reveal' ? 0.15 + 0.85 * (0.5 - 0.5 * Math.cos(loopU * TAU)) : 1,
    jitX: motion === 'jitter' ? (hash1(boilStep * 13.7 + seed) - 0.5) * 6.5 : 0,
    jitY: motion === 'jitter' ? (hash1(boilStep * 19.3 + seed) - 0.5) * 6.5 : 0,
    rot: motion === 'rotate' ? Math.sin(loopU * TAU) * 0.22 : 0,
    morphWob: motion === 'morph' ? Math.sin(phase) * 0.26 : 0,
  };
}
