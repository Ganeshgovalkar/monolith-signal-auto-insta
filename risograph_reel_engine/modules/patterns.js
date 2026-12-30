/* Reusable 16 handmade folk-pattern generators (local surface space).
   Two core guarantees:
   1. Smooth, continuous directional movement — every pattern glides along (dirX, dirY)
      wrapping cleanly by EXACT periodic tile/surface spans so frame 450 (t=15.0s)
      matches frame 0 (t=0.0s) pixel-for-pixel with zero snaps or jumps.
   2. High visual differentiation — every family has unmistakable shape, geometry, stroke
      direction, fill weight, and rhythm while preserving imperfect screen-print charm. */

import { TAU, hash1, drawOrganicPoly, drawAlmond, smoothPeriodicNoise } from './rng.js';
import { computePhysicsOffset } from './physics.js';
import { directionalTileCycles } from './animationBehaviours.js';

export const PATTERN_FAMILIES = [
  { id: 'spots', label: '01 · Irregular polka dots' },
  { id: 'cells', label: '02 · Ringed organic cells' },
  { id: 'waves', label: '03 · Wavy contour ribbons' },
  { id: 'hatch', label: '04 · Diagonal crosshatching' },
  { id: 'grain', label: '05 · Drifting stipple mist' },
  { id: 'checks', label: '06 · Distorted checkerboard' },
  { id: 'eyes', label: '07 · Repetitive eye motifs' },
  { id: 'fringe', label: '08 · Stitch & fringe dashes' },
  { id: 'scales', label: '09 · Scalloped fish scales' },
  { id: 'spirals', label: '10 · Rotating coils / spirals' },
  { id: 'sunbursts', label: '11 · Solar ray bursts' },
  { id: 'zigzag', label: '12 · Sharp chevrons / zigzag' },
  { id: 'rosettes', label: '13 · Folk rosettes / blooms' },
  { id: 'rings', label: '14 · Concentric oval rings' },
  { id: 'stripes', label: '15 · Uneven flowing stripes' },
  { id: 'leaves', label: '16 · Drifting veined leaves' },
];

function densityFactor(regionCfg) {
  return Math.max(0.18, Math.min(1.25, Number(regionCfg.density ?? 65) / 65));
}

function wrapRange(val, span, minStart) {
  return (((val - minStart) % span) + span) % span + minStart;
}

function revealWaveAlpha(normX, normY, beh) {
  if (beh.motion !== 'reveal') return 1;
  const proj = normX * beh.dirX + normY * beh.dirY;
  const wave = 0.5 + 0.5 * Math.cos(beh.revealPhase - proj * TAU);
  const smooth = wave * wave * (3 - 2 * wave);
  return 0.28 + 0.72 * smooth;
}

function getFlowMeta(env, baseCycles = 1) {
  const { beh } = env;
  const { nx, ny } = directionalTileCycles(beh.dirX, beh.dirY, Math.max(baseCycles, beh.driftCycles || 1));
  return { u: beh.driftU, nx, ny };
}

function getUnitFlowInts(beh) {
  const sx = Math.abs(beh.dirX) >= 0.22 ? Math.sign(beh.dirX) : 0;
  const sy = Math.abs(beh.dirY) >= 0.22 ? Math.sign(beh.dirY) : 0;
  return sx === 0 && sy === 0 ? { ix: 0, iy: 1 } : { ix: sx, iy: sy };
}

function drawSpotOrCell(ctx, env, isCell) {
  const { w, h, seed, clocks, beh, phys, baseColor, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
  const dMul = densityFactor(regionCfg);
  const colStep = isCell ? Math.max(30, Math.round(52 / Math.sqrt(dMul))) : Math.max(22, Math.round(35 / Math.sqrt(dMul)));
  const rowStep = isCell ? Math.max(28, Math.round(48 / Math.sqrt(dMul))) : Math.max(20, Math.round(31 / Math.sqrt(dMul)));
  // Exact 4x4 handmade tile repeat -> seamless pixel-exact loop when offset by integer periods
  const tileN = 4;
  const periodX = colStep * tileN;
  const periodY = rowStep * tileN;
  const { u, nx, ny } = getFlowMeta(env, 1);
  const shiftX = wrapRange(u * nx * periodX, periodX, 0);
  const shiftY = wrapRange(u * (nx === 0 && ny === 0 ? 1 : ny) * periodY, periodY, 0);

  const cols = Math.ceil((w + periodX * 2) / colStep);
  const rows = Math.ceil((h + periodY * 2) / rowStep);

  for (let c = -tileN; c < cols; c++) {
    const tc = ((c % tileN) + tileN) % tileN;
    const baseColX = c * colStep + shiftX - periodX;
    for (let r = -tileN; r < rows; r++) {
      const tr = ((r % tileN) + tileN) % tileN;
      const ti = tc * tileN + tr + 1; // periodic motif ID 1..16
      const stagger = (tc & 1) * (rowStep * 0.48);
      const jx = (hash1(ti * 3.7 + seed) - 0.5) * colStep * 0.24;
      const jy = (hash1(ti * 7.3 + seed) - 0.5) * rowStep * 0.24;
      const baseX = baseColX + jx;
      const baseY = r * rowStep + stagger + jy + shiftY - periodY;
      if (baseX < -colStep * 1.5 || baseX > w + colStep * 1.5 || baseY < -rowStep * 1.5 || baseY > h + rowStep * 1.5) continue;

      const relX = (baseX - w * 0.5) / Math.max(1, w * 0.5);
      const relY = (baseY - h * 0.5) / Math.max(1, h * 0.5);
      const [px, py] = computePhysicsOffset(ti, w, h, clocks.t, loopSec, phys, seed, loopSeamless, {
        x: beh.dirX, y: beh.dirY, relX, relY,
      });
      const smoothBoilX = smoothPeriodicNoise(clocks.boilPhase + ti * 0.41, seed + 5) * 1.05;
      const smoothBoilY = smoothPeriodicNoise(clocks.boilPhase + ti * 0.41 + 1.57, seed + 19) * 1.05;
      const x = baseX + px * 0.42 + beh.jitX + smoothBoilX;
      const y = baseY + py * 0.42 + beh.jitY + smoothBoilY;
      const wob = beh.morphWob * Math.sin(beh.phase + ti * 0.55);
      ctx.globalAlpha = revealWaveAlpha(baseX / Math.max(1, w), baseY / Math.max(1, h), beh);

      if (isCell) {
        const baseRx = (11.5 + hash1(ti * 5.3 + seed) * 8.0) * beh.pulse;
        const baseRy = baseRx * (0.76 + hash1(ti * 9.1 + seed) * 0.26);
        const rot = hash1(ti * 2.9 + seed) * 2.2 + smoothPeriodicNoise(clocks.boilPhase + ti * 0.3, seed) * 0.08;
        ctx.strokeStyle = hash1(ti * 19.7 + seed) > 0.72 ? shadow : mark;
        ctx.lineWidth = 3.0 + hash1(ti * 13.7 + seed) * 1.3;
        drawOrganicPoly(ctx, x, y, baseRx, baseRy, rot, ti * 13.1 + seed, 10, wob * 0.65);
        ctx.stroke();

        const nucOffX = Math.cos(rot) * baseRx * 0.14;
        const nucOffY = Math.sin(rot) * baseRy * 0.14;
        ctx.fillStyle = baseColor === mark ? shadow : mark;
        ctx.beginPath();
        ctx.arc(x + nucOffX, y + nucOffY, Math.max(2.6, baseRx * 0.24), 0, TAU);
        ctx.fill();
      } else {
        const baseRx = (5.4 + hash1(ti * 5.3 + seed) * 4.4) * beh.pulse;
        const baseRy = baseRx * (0.80 + hash1(ti * 9.1 + seed) * 0.26);
        ctx.fillStyle = hash1(ti * 19.7 + seed) > 0.76 ? shadow : mark;
        drawOrganicPoly(ctx, x, y, baseRx, baseRy, hash1(ti * 2.9 + seed) * 2.2, ti * 13.1 + seed, 7, wob * 0.45);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

export const PATTERN_REGISTRY = {
  spots(ctx, env) { drawSpotOrCell(ctx, env, false); },
  cells(ctx, env) { drawSpotOrCell(ctx, env, true); },

  waves(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const stepY = Math.max(13, Math.round(24 / Math.sqrt(dMul)));
    const amp = 7 + (Number(phys.turbulence ?? 22) / 100) * 12;
    const { u, ny } = getFlowMeta(env, 1);
    const waveCycles = Math.max(1, Math.round(beh.driftCycles || 1));
    const periodY = stepY * 4;
    const driftY = wrapRange(u * (ny === 0 ? 1 : ny) * periodY, periodY, 0);
    const flowSign = beh.dirX >= 0 ? 1 : -1;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let idx = 0;
    for (let y0 = -periodY * 2; y0 < h + periodY * 2; y0 += stepY) {
      idx++;
      const modIdx = ((idx % 4) + 4) % 4;
      ctx.strokeStyle = modIdx === 0 ? shadow : mark;
      ctx.lineWidth = 2.4 + hash1(modIdx * 4.1 + seed) * 2.1;
      const baseY = y0 + driftY - periodY;
      ctx.globalAlpha = revealWaveAlpha(0.5, baseY / Math.max(1, h), beh);
      const phaseShift = -flowSign * clocks.loopU * TAU * waveCycles + modIdx * 0.72 + (seed % 11) * 0.25;
      ctx.beginPath();
      for (let x = -18; x <= w + 24; x += 12) {
        const y = baseY +
          Math.sin(x * 0.02 + phaseShift + baseY * 0.004) * amp * beh.pulse +
          Math.sin(x * 0.009 - phaseShift * 0.5 + modIdx) * (amp * 0.36) +
          smoothPeriodicNoise(clocks.boilPhase + x * 0.01 + modIdx, seed + modIdx) * 1.1 +
          beh.jitY * 0.6;
        if (x === -18) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },

  hatch(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const total = Math.min(340, Math.max(48, Math.round((w * h) / 2700 * dMul)));
    const pad = 42;
    const spanW = w + pad * 2;
    const spanH = h + pad * 2;
    const { ix, iy } = getUnitFlowInts(beh);
    // Exact integer span wrap guarantees seamless loop at u=0 and u=1
    const driftX = beh.easedU * ix * spanW;
    const driftY = beh.easedU * iy * spanH;
    const baseAngle = -0.78;

    ctx.lineCap = 'round';
    for (let i = 0; i < total; i++) {
      const bx = wrapRange(hash1(i * 5.1 + seed) * spanW - pad + driftX, spanW, -pad);
      const by = wrapRange(hash1(i * 7.9 + seed) * spanH - pad + driftY, spanH, -pad);
      const cross = i % 3 === 0 ? 1.50 : 0;
      const ang = baseAngle + cross + (hash1(i * 3.3 + seed) - 0.5) * 0.34 +
        smoothPeriodicNoise(clocks.loopU * TAU + i * 0.37, seed) * 0.08;
      const len = (14 + hash1(i * 4.7 + seed) * 22) * beh.pulse;
      ctx.strokeStyle = i % 5 === 0 ? shadow : mark;
      ctx.lineWidth = 1.7 + hash1(i * 2.1 + seed) * 1.8;
      ctx.globalAlpha = revealWaveAlpha(bx / Math.max(1, w), by / Math.max(1, h), beh);
      ctx.beginPath();
      ctx.moveTo(bx + beh.jitX * 0.5, by + beh.jitY * 0.5);
      ctx.lineTo(bx + beh.jitX * 0.5 + Math.cos(ang) * len, by + beh.jitY * 0.5 + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },

  grain(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(820, Math.max(100, Math.round((w * h) / 760 * dMul)));
    const pad = 18;
    const spanW = w + pad * 2;
    const spanH = h + pad * 2;
    const { ix, iy } = getUnitFlowInts(beh);
    const driftX = beh.easedU * ix * spanW;
    const driftY = beh.easedU * iy * spanH;

    for (let i = 0; i < count; i++) {
      // Two-speed integer parallax (1x and 2x full span -> exact loop wrap!)
      const mult = (i % 2) === 0 ? 1 : 2;
      const x = wrapRange(hash1(i * 7.1 + seed) * spanW - pad + driftX * mult, spanW, -pad) +
        smoothPeriodicNoise(clocks.boilPhase + i * 0.25, seed) * 1.15 + beh.jitX * 0.5;
      const y = wrapRange(hash1(i * 11.3 + seed) * spanH - pad + driftY * mult, spanH, -pad) +
        smoothPeriodicNoise(clocks.boilPhase + i * 0.25 + 1.5, seed + 13) * 1.15 + beh.jitY * 0.5;
      const r = (1.1 + hash1(i * 13.7 + seed) * 2.3) * (0.92 + 0.08 * Math.sin(clocks.loopU * TAU + i)) * beh.pulse;
      ctx.fillStyle = i % 4 === 0 ? shadow : mark;
      ctx.globalAlpha = (0.46 + hash1(i * 17.3 + seed) * 0.44) * revealWaveAlpha(x / Math.max(1, w), y / Math.max(1, h), beh);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  checks(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const cellW = Math.max(24, Math.round(58 / Math.sqrt(dMul)));
    const cellH = Math.max(22, Math.round(50 / Math.sqrt(dMul)));
    const periodX = cellW * 2;
    const periodY = cellH * 2;
    const { u, nx, ny } = getFlowMeta(env, 1);
    const offX = wrapRange(u * (nx === 0 && ny === 0 ? 1 : nx) * periodX, periodX, 0);
    const offY = wrapRange(u * ny * periodY, periodY, 0);
    const cols = Math.ceil(w / cellW) + 8;
    const rows = Math.ceil(h / cellH) + 8;

    for (let r = -4; r < rows; r++) {
      const yBase = r * cellH + offY - periodY;
      // Smooth world-anchored skew wave guarantees identical visual shape at u=0 and u=1
      const rowSkew = Math.sin(clocks.loopU * TAU + (yBase / Math.max(1, h)) * TAU) * (6 + beh.morphWob * 10);
      for (let c = -4; c < cols; c++) {
        if (((r + c) & 1) !== 0) continue;
        const xBase = c * cellW + offX - periodX + rowSkew + beh.jitX * 0.6;
        const tilt = 4.5 + Math.sin(((c & 1) * Math.PI) + ((r & 1) * Math.PI) + seed * 0.01) * 2.5;
        ctx.fillStyle = ((r & 1) === 0 && (c & 1) === 0) ? shadow : mark;
        ctx.globalAlpha = revealWaveAlpha(xBase / Math.max(1, w), yBase / Math.max(1, h), beh);
        ctx.beginPath();
        ctx.moveTo(xBase + tilt, yBase + beh.jitY * 0.6);
        ctx.lineTo(xBase + cellW - 3 + tilt, yBase + 1.5 + beh.jitY * 0.6);
        ctx.lineTo(xBase + cellW - 5, yBase + cellH - 2.5 + beh.jitY * 0.6);
        ctx.lineTo(xBase - 2, yBase + cellH - 1 + beh.jitY * 0.6);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  },

  eyes(ctx, env) {
    const { w, h, seed, clocks, beh, phys, baseColor, mark, shadow, regionCfg, loopSec, loopSeamless, palette } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(40, Math.max(5, Math.round((w * h) / 15500 * dMul)));
    const pad = 44;
    const spanW = w + pad * 2;
    const spanH = h + pad * 2;
    const { ix, iy } = getUnitFlowInts(beh);
    const blinkCycle = clocks.t % 5.0;
    let blinkScale = 1.0;
    if (blinkCycle > 4.68) {
      const bt = (blinkCycle - 4.68) / 0.32;
      blinkScale = Math.max(0.14, 1 - Math.sin(bt * Math.PI) * 0.86);
    }

    for (let i = 0; i < count; i++) {
      const baseX = wrapRange(hash1(i * 8.3 + seed) * spanW - pad + beh.easedU * ix * spanW, spanW, -pad);
      const baseY = wrapRange(hash1(i * 11.7 + seed) * spanH - pad + beh.easedU * iy * spanH, spanH, -pad);
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless, {
        x: beh.dirX, y: beh.dirY,
        relX: (baseX - w * 0.5) / Math.max(1, w * 0.5),
        relY: (baseY - h * 0.5) / Math.max(1, h * 0.5),
      });
      const x = baseX + px * 0.45 + beh.jitX;
      const y = baseY + py * 0.45 + beh.jitY;
      const ew = (26 + hash1(i * 5.9 + seed) * 24) * beh.pulse;
      const eh = ew * 0.48 * blinkScale;
      const gx = Math.sin(clocks.loopU * TAU + i * 0.55) * ew * 0.14;
      ctx.save();
      ctx.globalAlpha = revealWaveAlpha(baseX / Math.max(1, w), baseY / Math.max(1, h), beh);
      ctx.translate(x, y);
      ctx.rotate((hash1(i * 2.3 + seed) - 0.5) * 0.38 + Math.sin(clocks.loopU * TAU + i) * 0.06);
      drawAlmond(ctx, 0, 0, ew, eh);
      ctx.fillStyle = i % 3 === 0 ? (palette.eyeSclera || shadow) : mark;
      ctx.fill();
      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(gx, 0, Math.max(2.6, eh * 0.40), 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },

  fringe(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const stepX = Math.max(20, Math.round(30 / Math.sqrt(dMul)));
    const stepY = Math.max(18, Math.round(24 / Math.sqrt(dMul)));
    const tileN = 4;
    const periodX = stepX * tileN;
    const periodY = stepY * tileN;
    const { u, nx, ny } = getFlowMeta(env, 1);
    const shiftX = wrapRange(u * nx * periodX, periodX, 0);
    const shiftY = wrapRange(u * (nx === 0 && ny === 0 ? 1 : ny) * periodY, periodY, 0);

    const cols = Math.ceil((w + periodX * 2) / stepX);
    const rows = Math.ceil((h + periodY * 2) / stepY);

    ctx.lineCap = 'round';
    for (let r = -tileN; r < rows; r++) {
      const tr = ((r % tileN) + tileN) % tileN;
      for (let c = -tileN; c < cols; c++) {
        const tc = ((c % tileN) + tileN) % tileN;
        const ti = tr * tileN + tc + 1;
        const x = c * stepX + (tr & 1) * stepX * 0.35 + shiftX - periodX + beh.jitX * 0.45;
        const y = r * stepY + shiftY - periodY + beh.jitY * 0.45;
        if (x < -stepX * 2 || x > w + stepX * 2 || y < -stepY * 2 || y > h + stepY * 2) continue;
        const a = Math.PI * 0.5 + Math.sin(x * 0.02 + y * 0.015 + clocks.loopU * TAU) * 0.24 + (hash1(ti * 3.1 + seed) - 0.5) * 0.22;
        const len = (11 + (ti % 3) * 3.5) * beh.pulse;
        ctx.strokeStyle = ti % 5 === 0 ? shadow : mark;
        ctx.lineWidth = 2.2 + (ti % 2) * 0.8;
        ctx.globalAlpha = revealWaveAlpha(x / Math.max(1, w), y / Math.max(1, h), beh);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  },

  scales(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const s = Math.max(30, Math.round(48 / Math.sqrt(dMul)));
    const rowH = s * 0.56;
    const periodX = s * 2;
    const periodY = rowH * 2;
    const { u, nx, ny } = getFlowMeta(env, 1);
    const driftX = wrapRange(u * nx * periodX, periodX, 0);
    const driftY = wrapRange(u * (ny === 0 && nx === 0 ? 1 : ny) * periodY, periodY, 0);
    const rows = Math.ceil(h / rowH) + 8;
    const cols = Math.ceil(w / s) + 8;

    ctx.lineCap = 'round';
    for (let r = -4; r < rows; r++) {
      const tr = r & 1;
      for (let c = -4; c < cols; c++) {
        const tc = c & 1;
        const x = c * s + tr * s * 0.5 + driftX - periodX + beh.jitX * 0.5;
        const y = r * rowH + driftY - periodY + beh.jitY * 0.5;
        const rr = s * (0.44 + beh.morphWob * 0.08) * beh.pulse;
        const color = (tr ^ tc) === 0 ? mark : shadow;
        const wob = smoothPeriodicNoise(clocks.boilPhase + (x * 0.015 + y * 0.015), seed) * 0.035;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6 + (hash1((tr * 13 + tc * 7) + seed) * 1.1);
        ctx.globalAlpha = revealWaveAlpha(x / Math.max(1, w), y / Math.max(1, h), beh);
        ctx.beginPath();
        ctx.arc(x, y, rr * (1 + wob), Math.PI * 0.08, Math.PI * 0.92);
        ctx.stroke();
        // Inner scallop ridge dot differentiates scales cleanly from waves
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y + rr * 0.42, Math.max(2.2, s * 0.075), 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  },

  spirals(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(44, Math.max(6, Math.round((w * h) / 14500 * dMul)));
    const pad = 42;
    const spanW = w + pad * 2;
    const spanH = h + pad * 2;
    const { ix, iy } = getUnitFlowInts(beh);

    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const baseX = wrapRange(hash1(i * 4.3 + seed) * spanW - pad + beh.easedU * ix * spanW, spanW, -pad);
      const baseY = wrapRange(hash1(i * 9.7 + seed) * spanH - pad + beh.easedU * iy * spanH, spanH, -pad);
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless, {
        x: beh.dirX, y: beh.dirY,
        relX: (baseX - w * 0.5) / Math.max(1, w * 0.5),
        relY: (baseY - h * 0.5) / Math.max(1, h * 0.5),
      });
      const cx = baseX + px * 0.45 + beh.jitX;
      const cy = baseY + py * 0.45 + beh.jitY;
      const maxR = (15 + hash1(i * 12.1 + seed) * 21) * beh.pulse;
      const dir = i % 2 === 0 ? 1 : -1;
      const rot = dir * clocks.loopU * TAU + i * 0.7;
      ctx.strokeStyle = i % 4 === 0 ? shadow : mark;
      ctx.lineWidth = 2.4 + hash1(i + seed) * 1.4;
      ctx.globalAlpha = revealWaveAlpha(baseX / Math.max(1, w), baseY / Math.max(1, h), beh);
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4.8; a += 0.24) {
        const rr = (a / (Math.PI * 4.8)) * maxR;
        const wob = 1 + smoothPeriodicNoise(clocks.boilPhase + a * 0.5 + i * 0.4, seed) * 0.05;
        const sx = cx + Math.cos(a * dir + rot) * rr * wob;
        const sy = cy + Math.sin(a * dir + rot) * rr * wob;
        if (a === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },

  sunbursts(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(32, Math.max(4, Math.round((w * h) / 18500 * dMul)));
    const pad = 48;
    const spanW = w + pad * 2;
    const spanH = h + pad * 2;
    const { ix, iy } = getUnitFlowInts(beh);

    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const baseX = wrapRange(hash1(i * 6.3 + seed) * spanW - pad + beh.easedU * ix * spanW, spanW, -pad);
      const baseY = wrapRange(hash1(i * 10.9 + seed) * spanH - pad + beh.easedU * iy * spanH, spanH, -pad);
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless, {
        x: beh.dirX, y: beh.dirY,
        relX: (baseX - w * 0.5) / Math.max(1, w * 0.5),
        relY: (baseY - h * 0.5) / Math.max(1, h * 0.5),
      });
      const cx = baseX + px * 0.45 + beh.jitX;
      const cy = baseY + py * 0.45 + beh.jitY;
      const r = (19 + hash1(i * 3.1 + seed) * 24) * beh.pulse;
      const rays = 9 + Math.floor(hash1(i * 15.1 + seed) * 6);
      const spin = clocks.loopU * TAU * (i % 2 === 0 ? 1 : -1);
      ctx.strokeStyle = i % 3 === 0 ? shadow : mark;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = revealWaveAlpha(baseX / Math.max(1, w), baseY / Math.max(1, h), beh);
      for (let k = 0; k < rays; k++) {
        const a = (k / rays) * TAU + spin;
        const len = r * (0.76 + hash1(i * 20 + k + seed) * 0.44);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r * 0.28, cy + Math.sin(a) * r * 0.28);
        ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.fillStyle = mark;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.22, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  zigzag(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const stepY = Math.max(20, Math.round(34 / Math.sqrt(dMul)));
    const stepX = Math.max(22, Math.round(32 / Math.sqrt(dMul)));
    const periodX = stepX * 2;
    const periodY = stepY * 3;
    const { u, nx, ny } = getFlowMeta(env, 1);
    const driftX = wrapRange(u * nx * periodX, periodX, 0);
    const driftY = wrapRange(u * (ny === 0 && nx === 0 ? 1 : ny) * periodY, periodY, 0);

    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 3;
    let rIdx = 0;
    for (let y0 = -periodY * 2; y0 < h + periodY * 2; y0 += stepY) {
      rIdx++;
      const modR = ((rIdx % 3) + 3) % 3;
      ctx.strokeStyle = modR === 0 ? shadow : mark;
      ctx.lineWidth = 2.8 + hash1(modR * 3.1 + seed) * 1.4;
      const baseY = y0 + driftY - periodY;
      ctx.globalAlpha = revealWaveAlpha(0.5, baseY / Math.max(1, h), beh);
      ctx.beginPath();
      let p = 0;
      for (let x = -periodX * 2; x <= w + periodX * 2; x += stepX * 0.5) {
        const peak = (p % 2 === 1 ? stepY * 0.54 : 0) * beh.pulse;
        const wob = smoothPeriodicNoise(clocks.boilPhase + p * 0.4 + modR * 0.5, seed) * 1.0;
        const xx = x + driftX + beh.jitX * 0.5;
        const yy = baseY + peak + wob + beh.jitY * 0.5;
        if (p === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
        p++;
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },

  rosettes(ctx, env) {
    const { w, h, seed, clocks, beh, phys, baseColor, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(34, Math.max(4, Math.round((w * h) / 17000 * dMul)));
    const pad = 42;
    const spanW = w + pad * 2;
    const spanH = h + pad * 2;
    const { ix, iy } = getUnitFlowInts(beh);

    for (let i = 0; i < count; i++) {
      const baseX = wrapRange(hash1(i * 5.3 + seed) * spanW - pad + beh.easedU * ix * spanW, spanW, -pad);
      const baseY = wrapRange(hash1(i * 9.1 + seed) * spanH - pad + beh.easedU * iy * spanH, spanH, -pad);
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless, {
        x: beh.dirX, y: beh.dirY,
        relX: (baseX - w * 0.5) / Math.max(1, w * 0.5),
        relY: (baseY - h * 0.5) / Math.max(1, h * 0.5),
      });
      const cx = baseX + px * 0.45 + beh.jitX;
      const cy = baseY + py * 0.45 + beh.jitY;
      const r = (13 + hash1(i * 11.7 + seed) * 16) * beh.pulse;
      const petals = 5 + Math.floor(hash1(i * 2.7 + seed) * 4);
      ctx.save();
      ctx.globalAlpha = revealWaveAlpha(baseX / Math.max(1, w), baseY / Math.max(1, h), beh);
      ctx.translate(cx, cy);
      ctx.rotate(clocks.loopU * TAU * (i % 2 === 0 ? 1 : -1) + i);
      ctx.fillStyle = i % 3 === 0 ? shadow : mark;
      for (let k = 0; k < petals; k++) {
        ctx.rotate(TAU / petals);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.62, r * 0.30, r * 0.58, (hash1(i * 13 + k) - 0.5) * 0.12, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.25, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },

  rings(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(30, Math.max(4, Math.round((w * h) / 19500 * dMul)));
    const pad = 48;
    const spanW = w + pad * 2;
    const spanH = h + pad * 2;
    const { ix, iy } = getUnitFlowInts(beh);

    for (let i = 0; i < count; i++) {
      const baseX = wrapRange(hash1(i * 3.1 + seed) * spanW - pad + beh.easedU * ix * spanW, spanW, -pad);
      const baseY = wrapRange(hash1(i * 7.7 + seed) * spanH - pad + beh.easedU * iy * spanH, spanH, -pad);
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless, {
        x: beh.dirX, y: beh.dirY,
        relX: (baseX - w * 0.5) / Math.max(1, w * 0.5),
        relY: (baseY - h * 0.5) / Math.max(1, h * 0.5),
      });
      const cx = baseX + px * 0.45 + beh.jitX;
      const cy = baseY + py * 0.45 + beh.jitY;
      const r = (12 + hash1(i * 14.3 + seed) * 21) * beh.pulse;
      ctx.strokeStyle = i % 3 === 0 ? shadow : mark;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = revealWaveAlpha(baseX / Math.max(1, w), baseY / Math.max(1, h), beh);
      for (let k = 0; k < 3; k++) {
        const breathR = 0.52 + k * 0.36 + Math.sin(clocks.loopU * TAU + i + k * 0.6) * 0.08 + beh.morphWob * 0.14;
        ctx.beginPath();
        ctx.ellipse(
          cx, cy,
          r * breathR,
          r * breathR * 0.78,
          Math.sin(clocks.loopU * TAU + i) * 0.18 + hash1(i + seed) * 0.6,
          0, TAU
        );
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  },

  stripes(ctx, env) {
    const { w, h, seed, clocks, beh, mark, shadow, regionCfg } = env;
    const dMul = densityFactor(regionCfg);
    const stepX = Math.max(22, Math.round(40 / Math.sqrt(dMul)));
    const periodX = stepX * 2;
    const { u, nx } = getFlowMeta(env, 1);
    const driftX = wrapRange(u * (nx === 0 ? 1 : nx) * periodX, periodX, 0);
    const flowSign = beh.dirY >= 0 ? 1 : -1;

    ctx.lineCap = 'round';
    let sIdx = 0;
    for (let x0 = -periodX * 2; x0 < w + periodX * 2; x0 += stepX) {
      sIdx++;
      const modIdx = ((sIdx % 2) + 2) % 2;
      const unevenW = modIdx === 0 ? 8.5 + hash1(seed * 0.3) * 4.5 : 4.2 + hash1(seed * 0.7) * 3.0;
      ctx.strokeStyle = modIdx === 0 ? mark : shadow;
      ctx.lineWidth = unevenW * (0.90 + 0.10 * beh.pulse);
      const baseX = x0 + driftX - periodX;
      ctx.globalAlpha = revealWaveAlpha(baseX / Math.max(1, w), 0.5, beh);
      const phaseShift = -flowSign * clocks.loopU * TAU * Math.max(1, Math.round(beh.driftCycles || 1)) + modIdx * 0.55;
      ctx.beginPath();
      for (let y = -18; y <= h + 24; y += 14) {
        const xx = baseX +
          Math.sin(y * 0.016 + phaseShift + baseX * 0.004) * 8.5 +
          smoothPeriodicNoise(clocks.boilPhase + y * 0.012 + modIdx, seed) * 1.1 +
          beh.jitX * 0.5;
        if (y === -18) ctx.moveTo(xx, y);
        else ctx.lineTo(xx, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },

  leaves(ctx, env) {
    const { w, h, seed, clocks, beh, phys, mark, shadow, regionCfg, loopSec, loopSeamless } = env;
    const dMul = densityFactor(regionCfg);
    const count = Math.min(44, Math.max(6, Math.round((w * h) / 14000 * dMul)));
    const pad = 46;
    const spanW = w + pad * 2;
    const spanH = h + pad * 2;
    const { ix, iy } = getUnitFlowInts(beh);

    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const baseX = wrapRange(hash1(i * 7.3 + seed) * spanW - pad + beh.easedU * ix * spanW, spanW, -pad);
      const baseY = wrapRange(hash1(i * 13.1 + seed) * spanH - pad + beh.easedU * iy * spanH, spanH, -pad);
      const [px, py] = computePhysicsOffset(i, w, h, clocks.t, loopSec, phys, seed, loopSeamless, {
        x: beh.dirX, y: beh.dirY,
        relX: (baseX - w * 0.5) / Math.max(1, w * 0.5),
        relY: (baseY - h * 0.5) / Math.max(1, h * 0.5),
      });
      const cx = baseX + px * 0.45 + beh.jitX;
      const cy = baseY + py * 0.45 + beh.jitY;
      const len = (24 + hash1(i * 2.9 + seed) * 28) * beh.pulse;
      const flowBaseAng = Math.atan2(beh.dirY, beh.dirX);
      const ang = flowBaseAng + (hash1(i * 6.7 + seed) - 0.5) * 0.9 + Math.sin(clocks.loopU * TAU + i) * 0.16;
      ctx.save();
      ctx.globalAlpha = revealWaveAlpha(baseX / Math.max(1, w), baseY / Math.max(1, h), beh);
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.strokeStyle = i % 3 === 0 ? shadow : mark;
      ctx.lineWidth = 2.2;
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
    ctx.globalAlpha = 1;
  },
};
