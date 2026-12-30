/* Reusable smooth directional animation behaviour module.
   Every behaviour flows continuously with consistent velocity, gentle acceleration,
   easing, and seamless periodic looping — zero chaotic random frame-jumping. */

import {
  TAU,
  easeInOutSine,
  easeInOutCubic,
  smoothEasedProgress,
  smoothPeriodicNoise,
  smoothInterpolatedNoise,
} from './rng.js';

export { easeInOutSine, easeInOutCubic, smoothEasedProgress, smoothInterpolatedNoise };

export const ANIMATION_BEHAVIOURS = [
  { id: 'breathe', label: 'Breathing / pulsing' },
  { id: 'flow', label: 'Flow / drift' },
  { id: 'reveal', label: 'Progressive reveal' },
  { id: 'jitter', label: 'Smooth hand tremor' },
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
    loopSec,
    // Smooth continuous periodic phases (exact loop at loopU=0 and loopU=1)
    boilPhase: loopU * TAU,
    outlinePhase: loopU * TAU,
    scratchPhase: loopU * TAU,
    // Legacy stepped indices retained for backwards compatibility only
    boilStep: Math.floor(loopU * loopSec * boilFps) % Math.max(1, Math.round(loopSec * boilFps)),
    scratchStep: Math.floor(loopU * loopSec * scratchFps) % Math.max(1, Math.round(loopSec * scratchFps)),
    outlineStep: Math.floor(loopU * loopSec * outlineFps) % Math.max(1, Math.round(loopSec * outlineFps)),
  };
}

export function directionalTileCycles(dirX, dirY, baseCycles = 1) {
  const scale = Math.max(1, Math.round(baseCycles));
  const ax = Math.abs(dirX);
  const ay = Math.abs(dirY);
  const norm = Math.max(ax, ay, 0.001);
  return {
    nx: Math.round((dirX / norm) * scale),
    ny: Math.round((dirY / norm) * scale),
  };
}

export function computeBehaviourState(regionCfg, clocks, loopSec = 15) {
  const motion = regionCfg.motion || 'breathe';
  const spd = Math.max(0.15, Math.min(2.4, Number(regionCfg.speed ?? 50) / 50));
  const seed = Number(regionCfg.seedOffset ?? 0);
  const flowAngleDeg = Number.isFinite(Number(regionCfg.flowAngleDeg)) ? Number(regionCfg.flowAngleDeg) : 90;
  const flowRad = (flowAngleDeg * Math.PI) / 180;
  const dirX = Math.cos(flowRad);
  const dirY = Math.sin(flowRad);
  const perpX = -dirY;
  const perpY = dirX;

  const { loopU } = clocks;

  // Calm integer cycle counts ensure smooth velocity & exact seamless 15s looping
  const cycles = Math.max(1, Math.round(spd * 1.4));
  const phase = loopU * TAU * cycles + seed * 0.11;
  const easedU = smoothEasedProgress(loopU, 0.14);
  const flowU = smoothEasedProgress(loopU * cycles, 0.12);
  const gentleBreath = Math.sin(loopU * TAU * cycles + seed * 0.05);

  return {
    motion,
    spd,
    phase,
    cycles,
    flowAngleDeg,
    dirX,
    dirY,
    perpX,
    perpY,
    easedU,
    // All regions maintain subtle graceful motion along their chosen flow direction
    driftU: motion === 'flow' ? flowU : easedU,
    driftCycles: motion === 'flow' ? Math.max(1, Math.round(spd * 2)) : 1,
    pulse: motion === 'breathe'
      ? 1 + easeInOutSine(0.5 + 0.5 * gentleBreath) * 0.13 - 0.06
      : 1 + gentleBreath * 0.025,
    flowU,
    revealPhase: loopU * TAU,
    revealFrac: motion === 'reveal' ? 0.25 + 0.75 * easeInOutSine(0.5 - 0.5 * Math.cos(loopU * TAU)) : 1,
    // Smooth interpolated hand-drawn tremor — zero random jumping between frames
    jitX: motion === 'jitter' ? smoothInterpolatedNoise(loopU, 10, seed + 17.3) * 3.6 : 0,
    jitY: motion === 'jitter' ? smoothInterpolatedNoise(loopU, 10, seed + 53.9) * 3.6 : 0,
    rot: motion === 'rotate' ? Math.sin(loopU * TAU) * 0.16 : 0,
    morphWob: motion === 'morph'
      ? smoothPeriodicNoise(phase, seed * 0.31) * 0.20
      : smoothPeriodicNoise(loopU * TAU, seed * 0.19) * 0.04,
  };
}
