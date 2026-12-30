/* Reusable 16 handmade folk-pattern generators (zero duplication, local surface space).
   Every function renders inside (0..localW, 0..localH) using seeded PRNG only and preserves
   irregular spacing, hand-drawn wobble, and rough screen-print imperfections. */

import { TAU, hash1, drawOrganicPoly, drawAlmond } from './rng.js';
import { computePhysicsOffset } from './physics.js';

export const PATTERN_FAMILIES = [
  { id: 'spots', label: '01 · Irregular polka dots' },
  { id: 'cells', label: '02 · Organic cells' },
  { id: 'waves', label: '03 · Wavy contour lines' },
  { id: 'hatch', label: '04 · Scribble / crosshatching' },
  { id: 'grain', label: '05 · Stipple and grain' },
  { id: 'checks', label: '06 · Distorted checkerboard' },
  { id: 'eyes', label: '07 · Repetitive eye motifs' },
  { id: 'fringe', label: '08 · Stitch and fringe' },
  { id: 'scales', label: '09 · Fish scales' },
  { id: 'spirals', label: '10 · Spirals and coils' },
  { id: 'sunbursts', label: '11 · Sunbursts / rays' },
  { id: 'zigzag', label: '12 · Zigzag / chevrons' },
  { id: 'rosettes', label: '13 · Folk rosettes / flowers' },
  { id: 'rings', label: '14 · Concentric rings' },
  { id: 'stripes', label: '15 · Uneven stripes' },
  { id: 'leaves', label: '16 · Leaves / feathers' },
];

function densityFactor(regionCfg) {
  return Math.max(0.18, Math.min(1.25, Number(regionCfg.density ?? 65) / 65));
}

function drawSpotOrCell(ctx, env, isCell) {
  const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
  const dMul = densityFactor(regionCfg);
  const colStep = isCell ? Math.max(24, Math.round(44 / Math.sqrt(dMul))) : Math.max(22, Math.round(35 / Math.sqrt(dMul)));
  const rowStep = isCell ? Math.max(22, Math.round(40 / Math.sqrt(dMul))) : Math.max(20, Math.round(31 / Math.sqrt(dMul)));
  const cols = Math.ceil((w + colStep * 2) / colStep);
  const rows = Math.ceil((h + rowStep * 2) / rowStep);
  const wrapH = rows * rowStep;
  const flowY = beh.motion === 'flow' ? beh.flowU * wrapH : 0;

  let i = 0;
  for (let c = -1; c < cols; c++) {
    const baseX = c * colStep;
    for (let r = -1; r < rows; r++) {
      i++;
      if (beh.motion === 'reveal' && hash1(i * 11.7 + seed) > beh.revealFrac) continue;
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless);
      const stagger = (c & 1) * (rowStep * 0.48);
      const jx = (hash1(i * 3.7 + seed) - 0.5) * colStep * 0.28;
      const jy = (hash1(i * 7.3 + seed) - 0.5) * rowStep * 0.28;
      const boilX = (hash1(i * 13.1 + clocks.boilStep * 7.1 + seed) - 0.5) * 1.9;
      const boilY = (hash1(i * 17.9 + clocks.boilStep * 11.3 + seed) - 0.5) * 1.9;
      const x = baseX + jx + px + beh.jitX + boilX;
      const yRaw = r * rowStep + stagger + jy + flowY;
      const y = (((yRaw % wrapH) + wrapH) % wrapH) - rowStep + py + beh.jitY + boilY;
      const baseRx = isCell ? 10 + hash1(i * 5.3 + seed) * 9.5 : 5.8 + hash1(i * 5.3 + seed) * 4.8;
      const baseRy = baseRx * (0.76 + hash1(i * 9.1 + seed) * 0.34);
      const wob = beh.morphWob * Math.sin(beh.phase + i * 0.7);
      ctx.fillStyle = hash1(i * 19.7 + seed) > 0.78 ? shadow : mark;
      drawOrganicPoly(ctx, x, y, baseRx * beh.pulse, baseRy * beh.pulse, hash1(i * 2.9 + seed) * 2.2, i * 13.1 + seed, isCell ? 9 : 7, wob);
      ctx.fill();
    }
  }
}

export const PATTERN_REGISTRY = {
  spots(ctx, env) { drawSpotOrCell(ctx, env, false); },
  cells(ctx, env) { drawSpotOrCell(ctx, env, true); },

  waves(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const stepY = Math.max(11, Math.round(22 / Math.sqrt(dMul)));
    const amp = 7 + (Number(phys.turbulence ?? 22) / 100) * 15;
    const driftY = beh.motion === 'flow' ? (beh.flowU * stepY * 4) : 0;
    ctx.lineCap = 'round';
    let idx = 0;
    for (let y0 = -stepY * 4; y0 < h + stepY * 4; y0 += stepY) {
      idx++;
      if (beh.motion === 'reveal' && hash1(idx * 9.3 + seed) > beh.revealFrac) continue;
      ctx.strokeStyle = idx % 4 === 0 ? shadow : mark;
      ctx.lineWidth = 2.1 + hash1(idx * 4.1 + seed) * 2.2;
      const phaseShift = clocks.loopU * TAU * (idx % 2 === 0 ? 2 : -2) + hash1(idx + seed) * TAU;
      ctx.beginPath();
      for (let x = -12; x <= w + 16; x += 10) {
        const y = y0 - (driftY % (stepY * 4)) +
          Math.sin(x * 0.022 + phaseShift + y0 * 0.025) * amp * beh.pulse +
          Math.sin(x * 0.008 - phaseShift * 0.5 + idx) * (amp * 0.45) +
          (hash1(x * 0.1 + idx + clocks.boilStep * 3.7) - 0.5) * 1.6 + beh.jitY;
        if (x === -12) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  },

  hatch(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const total = Math.max(40, Math.round((w * h) / 2600 * dMul));
    const clamped = Math.min(360, total);
    const scStep = clocks.scratchStep;
    ctx.lineCap = 'round';
    for (let i = 0; i < clamped; i++) {
      if (beh.motion === 'reveal' && hash1(i * 6.3 + seed) > beh.revealFrac) continue;
      if (hash1(i * 19.1 + scStep * 7.7 + seed) < 0.14) continue;
      const bx = hash1(i * 5.1 + seed) * w;
      const by = hash1(i * 7.9 + seed) * h;
      const jx = (hash1(i * 11.3 + scStep * 5.1 + seed) - 0.5) * 8;
      const jy = (hash1(i * 13.7 + scStep * 9.3 + seed) - 0.5) * 8;
      const ang = -0.78 + (hash1(i * 3.3 + seed) - 0.5) * 0.85 + (i % 3 === 0 ? 1.52 : 0) + Math.sin(clocks.loopU * TAU * 2 + i) * 0.12;
      const len = (11 + hash1(i * 4.7 + seed) * 26) * beh.pulse;
      ctx.strokeStyle = i % 5 === 0 ? shadow : mark;
      ctx.lineWidth = 1.6 + hash1(i * 2.1 + seed) * 2.1;
      ctx.beginPath();
      ctx.moveTo(bx + jx + beh.jitX, by + jy + beh.jitY);
      ctx.lineTo(bx + jx + beh.jitX + Math.cos(ang) * len, by + jy + beh.jitY + Math.sin(ang) * len);
      ctx.stroke();
    }
  },

  grain(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(950, Math.max(90, Math.round((w * h) / 680 * dMul)));
    for (let i = 0; i < count; i++) {
      if (beh.motion === 'reveal' && hash1(i * 8.1 + seed) > beh.revealFrac) continue;
      const x = hash1(i * 7.1 + seed) * w + (hash1(i * 3.9 + clocks.boilStep * 5.1) - 0.5) * 2.4 + beh.jitX;
      const y = ((hash1(i * 11.3 + seed) * h + (beh.motion === 'flow' ? beh.flowU * h : 0)) % h) + beh.jitY;
      const r = (1.1 + hash1(i * 13.7 + seed) * 3.1) * beh.pulse;
      ctx.fillStyle = i % 4 === 0 ? shadow : mark;
      ctx.globalAlpha = 0.48 + hash1(i * 17.3 + seed) * 0.48;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  checks(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const cellW = Math.max(22, Math.round(58 / Math.sqrt(dMul)));
    const cellH = Math.max(20, Math.round(50 / Math.sqrt(dMul)));
    const offX = ((clocks.loopU * -cellW * 2) % (cellW * 2) + cellW * 2) % (cellW * 2);
    const offY = ((clocks.loopU * cellH * 2 * (beh.motion === 'flow' ? 2 : 1)) % (cellH * 2) + cellH * 2) % (cellH * 2);
    const cols = Math.ceil(w / cellW) + 5;
    const rows = Math.ceil(h / cellH) + 5;
    for (let r = -2; r < rows; r++) {
      const yBase = r * cellH + offY - cellH * 2;
      const rowSkew = Math.sin(clocks.loopU * TAU * 2 + r * 0.85 + seed) * (7 + beh.morphWob * 16);
      for (let c = -2; c < cols; c++) {
        if (((r + c) & 1) !== 0) continue;
        const xBase = c * cellW + offX - cellW * 2 + rowSkew - r * 7 + beh.jitX;
        const tilt = 5 + Math.sin(c * 1.1 + r + seed) * 3.5;
        ctx.fillStyle = (r + c) % 4 === 0 ? shadow : mark;
        ctx.beginPath();
        ctx.moveTo(xBase + tilt, yBase + beh.jitY);
        ctx.lineTo(xBase + cellW - 3 + tilt, yBase + 1.5 + beh.jitY);
        ctx.lineTo(xBase + cellW - 5, yBase + cellH - 2.5 + beh.jitY);
        ctx.lineTo(xBase - 2, yBase + cellH - 1 + beh.jitY);
        ctx.closePath();
        ctx.fill();
      }
    }
  },

  eyes(ctx, env) {
    const { w, h, seed, clocks, beh, phys, baseColor, mark, shadow, regionCfg, loopSec, loopSeamless, palette } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(44, Math.max(5, Math.round((w * h) / 14500 * dMul)));
    const blinkCycle = clocks.t % 5.0;
    let blinkScale = 1.0;
    if (blinkCycle > 4.78) blinkScale = Math.max(0.12, Math.abs(Math.cos(((blinkCycle - 4.78) / 0.22) * Math.PI)));

    for (let i = 0; i < count; i++) {
      if (beh.motion === 'reveal' && hash1(i * 4.3 + seed) > beh.revealFrac) continue;
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless);
      const x = hash1(i * 8.3 + seed) * w + px + beh.jitX;
      const y = hash1(i * 11.7 + seed) * h + py + beh.jitY;
      const ew = (26 + hash1(i * 5.9 + seed) * 26) * beh.pulse;
      const eh = ew * 0.48 * blinkScale;
      const gx = Math.sin(clocks.loopU * TAU * 2 + i) * ew * 0.14;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((hash1(i * 2.3 + seed) - 0.5) * 0.45 + Math.sin(clocks.loopU * TAU + i) * 0.08);
      drawAlmond(ctx, 0, 0, ew, eh);
      ctx.fillStyle = i % 3 === 0 ? (palette.eyeSclera || shadow) : mark;
      ctx.fill();
      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(gx, 0, Math.max(2.5, eh * 0.42), 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  },

  fringe(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const stepX = Math.max(18, Math.round(28 / Math.sqrt(dMul)));
    const stepY = Math.max(16, Math.round(22 / Math.sqrt(dMul)));
    ctx.lineCap = 'round';
    let si = 0;
    for (let y = -10; y < h + 16; y += stepY) {
      for (let x = -10; x < w + 16; x += stepX) {
        si++;
        if (beh.motion === 'reveal' && hash1(si * 3.7 + seed) > beh.revealFrac) continue;
        const jx = (hash1(si * 6.1 + clocks.boilStep * 6.1 + seed) - 0.5) * 3.2;
        const jy = (hash1(si * 8.9 + clocks.boilStep * 8.9 + seed) - 0.5) * 3.2;
        const a = Math.sin(y * 0.015 + si * 0.37 + seed) * 0.72 + Math.sin(clocks.loopU * TAU * 2 + si * 0.4) * 0.16;
        const len = (11 + (si % 4) * 4) * beh.pulse;
        ctx.strokeStyle = si % 6 === 0 ? shadow : mark;
        ctx.lineWidth = 2.1 + (si % 3) * 0.6;
        ctx.beginPath();
        ctx.moveTo(x + jx + beh.jitX, y + jy + beh.jitY);
        ctx.lineTo(x + jx + beh.jitX + Math.cos(a) * len, y + jy + beh.jitY + Math.sin(a) * len);
        ctx.stroke();
      }
    }
  },

  scales(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const s = Math.max(26, Math.round(46 / Math.sqrt(dMul)));
    const rows = Math.ceil(h / (s * 0.54)) + 4;
    const cols = Math.ceil(w / s) + 3;
    const driftY = beh.motion === 'flow' ? (beh.flowU * s * 1.08) : 0;
    ctx.lineCap = 'round';
    for (let r = -2; r < rows; r++) {
      for (let c = -1; c < cols; c++) {
        const idx = r * 53 + c * 7;
        const x = c * s + (r & 1) * s * 0.5 + (hash1(idx + seed) - 0.5) * 4 + beh.jitX;
        const y = r * s * 0.54 + driftY + (hash1(idx * 2 + clocks.boilStep * 2.1) - 0.5) * 2.0 + beh.jitY;
        const rr = s * (0.45 + beh.morphWob * 0.1) * beh.pulse;
        ctx.strokeStyle = ((r + c) % 3 === 0) ? shadow : mark;
        ctx.lineWidth = 2.2 + (hash1(idx + 9) * 1.4);
        ctx.beginPath();
        ctx.arc(x, y, rr, Math.PI * 0.96, Math.PI * 2.04);
        ctx.stroke();
      }
    }
  },

  spirals(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(48, Math.max(6, Math.round((w * h) / 13500 * dMul)));
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      if (beh.motion === 'reveal' && hash1(i * 5.7 + seed) > beh.revealFrac) continue;
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless);
      const cx = hash1(i * 4.3 + seed) * w + px + beh.jitX;
      const cy = hash1(i * 9.7 + seed) * h + py + beh.jitY;
      const maxR = (14 + hash1(i * 12.1 + seed) * 24) * beh.pulse;
      const dir = i % 2 === 0 ? 1 : -1;
      const rot = dir * clocks.loopU * TAU + i;
      ctx.strokeStyle = i % 4 === 0 ? shadow : mark;
      ctx.lineWidth = 2.2 + hash1(i + seed) * 1.5;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4.8; a += 0.28) {
        const rr = (a / (Math.PI * 4.8)) * maxR;
        const wob = 1 + (hash1(a * 3 + i + clocks.boilStep * 1.7) - 0.5) * 0.1;
        const sx = cx + Math.cos(a * dir + rot) * rr * wob;
        const sy = cy + Math.sin(a * dir + rot) * rr * wob;
        if (a === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
  },

  sunbursts(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(34, Math.max(4, Math.round((w * h) / 18000 * dMul)));
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      if (beh.motion === 'reveal' && hash1(i * 7.1 + seed) > beh.revealFrac) continue;
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless);
      const cx = hash1(i * 6.3 + seed) * w + px + beh.jitX;
      const cy = hash1(i * 10.9 + seed) * h + py + beh.jitY;
      const r = (18 + hash1(i * 3.1 + seed) * 26) * beh.pulse;
      const rays = 8 + Math.floor(hash1(i * 15.1 + seed) * 7);
      const spin = clocks.loopU * TAU * (i % 2 === 0 ? 1 : -1) * 0.5;
      ctx.strokeStyle = i % 3 === 0 ? shadow : mark;
      ctx.lineWidth = 2.0;
      for (let k = 0; k < rays; k++) {
        const a = (k / rays) * TAU + spin;
        const len = r * (0.72 + hash1(i * 20 + k + seed) * 0.55);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r * 0.28, cy + Math.sin(a) * r * 0.28);
        ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.fillStyle = mark;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.24, 0, TAU);
      ctx.fill();
    }
  },

  zigzag(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const stepY = Math.max(18, Math.round(32 / Math.sqrt(dMul)));
    const stepX = Math.max(18, Math.round(28 / Math.sqrt(dMul)));
    const driftY = beh.motion === 'flow' ? (beh.flowU * stepY * 2) : 0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let rIdx = 0;
    for (let y0 = -stepY * 2; y0 < h + stepY * 3; y0 += stepY) {
      rIdx++;
      ctx.strokeStyle = rIdx % 3 === 0 ? shadow : mark;
      ctx.lineWidth = 2.5 + hash1(rIdx * 3.1 + seed) * 1.6;
      const shiftX = Math.sin(clocks.loopU * TAU * 2 + rIdx * 0.6) * 12;
      ctx.beginPath();
      let p = 0;
      for (let x = -stepX; x <= w + stepX * 2; x += stepX * 0.5) {
        const peak = (p % 2 === 1 ? stepY * 0.42 : 0) * beh.pulse;
        const wob = (hash1(p * 7.3 + rIdx + clocks.boilStep * 2.3) - 0.5) * 2.4;
        const yy = y0 - (driftY % (stepY * 2)) + peak + wob + beh.jitY;
        if (p === 0) ctx.moveTo(x + shiftX + beh.jitX, yy);
        else ctx.lineTo(x + shiftX + beh.jitX, yy);
        p++;
      }
      ctx.stroke();
    }
  },

  rosettes(ctx, env) {
    const { w, h, seed, clocks, beh, phys, baseColor, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(36, Math.max(4, Math.round((w * h) / 16500 * dMul)));
    for (let i = 0; i < count; i++) {
      if (beh.motion === 'reveal' && hash1(i * 6.7 + seed) > beh.revealFrac) continue;
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless);
      const cx = hash1(i * 5.3 + seed) * w + px + beh.jitX;
      const cy = hash1(i * 9.1 + seed) * h + py + beh.jitY;
      const r = (12 + hash1(i * 11.7 + seed) * 16) * beh.pulse;
      const petals = 5 + Math.floor(hash1(i * 2.7 + seed) * 4);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(clocks.loopU * TAU * (i % 2 === 0 ? 1 : -1) * 0.5 + i);
      ctx.fillStyle = i % 3 === 0 ? shadow : mark;
      for (let k = 0; k < petals; k++) {
        ctx.rotate(TAU / petals);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.62, r * 0.28, r * 0.58, (hash1(i * 13 + k) - 0.5) * 0.16, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  },

  rings(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(32, Math.max(4, Math.round((w * h) / 19000 * dMul)));
    for (let i = 0; i < count; i++) {
      if (beh.motion === 'reveal' && hash1(i * 8.9 + seed) > beh.revealFrac) continue;
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless);
      const cx = hash1(i * 3.1 + seed) * w + px + beh.jitX;
      const cy = hash1(i * 7.7 + seed) * h + py + beh.jitY;
      const r = (12 + hash1(i * 14.3 + seed) * 22) * beh.pulse;
      ctx.strokeStyle = i % 3 === 0 ? shadow : mark;
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(
          cx, cy,
          r * (0.55 + k * 0.36 + beh.morphWob * 0.2),
          r * (0.42 + k * 0.28),
          Math.sin(clocks.loopU * TAU + i) * 0.22 + hash1(i + seed) * 0.6,
          0, TAU
        );
        ctx.stroke();
      }
    }
  },

  stripes(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const stepX = Math.max(18, Math.round(36 / Math.sqrt(dMul)));
    const driftX = beh.motion === 'flow' ? (beh.flowU * stepX * 2) : 0;
    ctx.lineCap = 'round';
    let sIdx = 0;
    for (let x0 = -stepX * 3; x0 < w + stepX * 3; x0 += stepX) {
      sIdx++;
      const unevenW = 4 + hash1(sIdx * 4.9 + seed) * 8.5;
      ctx.strokeStyle = sIdx % 4 === 0 ? shadow : mark;
      ctx.lineWidth = unevenW * (0.88 + 0.12 * beh.pulse);
      const phaseShift = clocks.loopU * TAU * 2 + sIdx * 0.5;
      ctx.beginPath();
      for (let y = -12; y <= h + 16; y += 14) {
        const xx = x0 + (driftX % (stepX * 2)) +
          Math.sin(y * 0.018 + phaseShift + x0 * 0.02) * 9.5 +
          (hash1(y * 0.1 + sIdx + clocks.boilStep * 2.1) - 0.5) * 2.0 + beh.jitX;
        if (y === -12) ctx.moveTo(xx, y);
        else ctx.lineTo(xx, y);
      }
      ctx.stroke();
    }
  },

  leaves(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(48, Math.max(6, Math.round((w * h) / 13000 * dMul)));
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      if (beh.motion === 'reveal' && hash1(i * 4.1 + seed) > beh.revealFrac) continue;
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless);
      const cx = hash1(i * 7.3 + seed) * w + px + beh.jitX;
      const cy = hash1(i * 13.1 + seed) * h + py + beh.jitY;
      const len = (24 + hash1(i * 2.9 + seed) * 30) * beh.pulse;
      const ang = hash1(i * 6.7 + seed) * TAU + Math.sin(clocks.loopU * TAU * 2 + i) * 0.16;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.strokeStyle = i % 3 === 0 ? shadow : mark;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0);
      ctx.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0);
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      for (let k = 1; k < 4; k++) {
        const q = k / 4;
        ctx.moveTo(len * q, 0);
        ctx.lineTo(len * q - len * 0.15, -len * 0.14);
        ctx.moveTo(len * q, 0);
        ctx.lineTo(len * q - len * 0.15, len * 0.14);
      }
      ctx.stroke();
      ctx.restore();
    }
  },
};
