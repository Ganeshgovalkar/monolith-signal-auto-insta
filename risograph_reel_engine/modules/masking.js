/* Reusable Mask-Based Surface Region Renderer.
   Enforces:
   - Strictly isolated "evenodd" mask clipping (patterns never spill onto neighbours)
   - Local surface coordinate transform (pattern follows its region when transformed)
   - Smooth, directional organic outline ripple & drifting drypoint scratches
     (zero chaotic discrete frame-jumping, exact seamless 15s looping) */

import { hash1, TAU, smoothPeriodicNoise } from './rng.js';
import { resolveSurfacePhysics } from './physics.js';
import { computeBehaviourState } from './animationBehaviours.js';
import { PATTERN_REGISTRY } from './patterns.js';

function strokeSmoothLoops(ctx, loops, color, lineWidth, amp, offX, offY, phase) {
  if (!loops || loops.length === 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let l = 0; l < loops.length; l++) {
    const lp = loops[l];
    if (lp.length < 3) continue;
    ctx.beginPath();
    for (let i = 0; i < lp.length; i++) {
      // Smooth continuous harmonic contour boil (organic handmade edge, zero random snapping)
      const pArg = phase + i * 0.48 + l * 1.9;
      const jx = smoothPeriodicNoise(pArg, i * 2.1 + l * 17) * amp * 0.52;
      const jy = smoothPeriodicNoise(pArg + 1.57, i * 3.7 + l * 29) * amp * 0.52;
      const px = lp[i][0] + offX + jx;
      const py = lp[i][1] + offY + jy;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawSmoothRegionScratches(ctx, w, h, seed, beh, color, count = 26) {
  const pad = 28;
  const spanW = w + pad * 2;
  const spanH = h + pad * 2;
  const ix = Math.abs(beh.dirX) >= 0.22 ? Math.sign(beh.dirX) : 0;
  const iy = Math.abs(beh.dirY) >= 0.22 ? Math.sign(beh.dirY) : 0;
  const driftX = beh.easedU * (ix === 0 && iy === 0 ? 0 : ix) * spanW;
  const driftY = beh.easedU * (ix === 0 && iy === 0 ? 1 : iy) * spanH;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const rawX = hash1(i * 5.9 + seed) * spanW - pad + driftX;
    const rawY = hash1(i * 8.3 + seed) * spanH - pad + driftY;
    const x = (((rawX + pad) % spanW) + spanW) % spanW - pad;
    const y = (((rawY + pad) % spanH) + spanH) % spanH - pad;
    const ang = hash1(i * 13.3 + seed) * TAU + smoothPeriodicNoise(beh.revealPhase + i * 0.4, seed) * 0.14;
    const len = 10 + hash1(i * 4.7 + seed) * 18;
    // Calm breathing visibility instead of flashing on/off randomly
    ctx.globalAlpha = 0.42 + 0.36 * (0.5 + 0.5 * Math.sin(beh.revealPhase + i * 0.9));
    ctx.lineWidth = 1.4 + hash1(i * 2.1 + seed) * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderRegionSurface(ctx, region, regionCfg, globalPhysics, clocks, palette, opts = {}) {
  if (!region || !region.svgPath) return;
  const path2d = region._path2d || (region._path2d = new Path2D(region.svgPath));
  const bounds = region.bounds || { minX: 0, maxX: 1080, minY: 0, maxY: 1920 };
  const w = Math.max(24, bounds.maxX - bounds.minX);
  const h = Math.max(24, bounds.maxY - bounds.minY);
  const pivot = region.pivot || { x: bounds.minX + w * 0.5, y: bounds.minY + h * 0.5 };

  const inverted = Boolean(regionCfg.inverted);
  const baseColor = inverted ? palette.peach : palette.ink;
  const markColor = inverted ? palette.ink : palette.peach;
  const markShadow = inverted ? palette.ink : palette.peachShadow;
  const phys = resolveSurfacePhysics(regionCfg.physics, globalPhysics);
  const beh = computeBehaviourState(regionCfg, clocks, opts.loopSec || 15);
  const seed = (Number(opts.seed || 20261230) + Number(regionCfg.seedOffset || 0)) >>> 0;

  const tx = Number(regionCfg.tx || 0);
  const ty = Number(regionCfg.ty || 0);
  const rotDeg = Number(regionCfg.rotDeg || 0);
  const rotRad = (rotDeg * Math.PI) / 180;

  ctx.save();
  if (tx || ty || rotRad) {
    ctx.translate(pivot.x + tx, pivot.y + ty);
    ctx.rotate(rotRad);
    ctx.translate(-pivot.x, -pivot.y);
  }

  // 1. Base surface silhouette fill
  ctx.fillStyle = baseColor;
  ctx.fill(path2d, 'evenodd');

  // 2. Strict region-clipped local pattern render
  const patFn = PATTERN_REGISTRY[regionCfg.pattern] || PATTERN_REGISTRY.spots;
  ctx.save();
  ctx.clip(path2d, 'evenodd');
  ctx.translate(bounds.minX, bounds.minY);
  if (beh.motion === 'rotate') {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(beh.rot);
    ctx.translate(-w * 0.5, -h * 0.5);
  }
  patFn(ctx, {
    w,
    h,
    seed,
    clocks,
    beh,
    phys,
    baseColor,
    mark: markColor,
    shadow: markShadow,
    regionCfg,
    loopSec: opts.loopSec || 15,
    loopSeamless: opts.loopSeamless !== false,
    palette,
  });

  // Subtle smoothly drifting drypoint marks on coat_shirt (skip on linear/fine textures)
  const skipScratches = regionCfg.pattern === 'hatch' || regionCfg.pattern === 'fringe' || regionCfg.pattern === 'grain';
  if (regionCfg.scratchesOverlay !== false && region.id === 'coat_shirt' && !skipScratches) {
    drawSmoothRegionScratches(ctx, w, h, seed + 713, beh, markColor, 26);
  }
  ctx.restore();

  // 3. Separate smooth hand-inked outline ripple (+ subtle 1-cycle peach registration orbit)
  const boilAmt = Number(regionCfg.outlineBoil ?? 3.6);
  const outlinePhase = clocks.outlinePhase ?? clocks.loopU * TAU;
  if (boilAmt > 0 && region.outlineLoops && region.outlineLoops.length > 0) {
    if (region.id === 'coat_shirt' || region.id === 'accessory') {
      const gx = Math.cos(outlinePhase) * 2.8;
      const gy = Math.sin(outlinePhase) * 2.0;
      strokeSmoothLoops(ctx, region.outlineLoops, palette.peach, 2.8, boilAmt * 0.72, gx, gy, outlinePhase + 0.9);
    }
    strokeSmoothLoops(
      ctx,
      region.outlineLoops,
      palette.ink,
      region.id === 'coat_shirt' ? 4.8 : 3.2,
      boilAmt,
      0,
      0,
      outlinePhase
    );
  } else {
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = region.id === 'coat_shirt' ? 4.8 : 3.2;
    ctx.lineJoin = 'round';
    ctx.stroke(path2d);
  }

  // 4. Smoothly swaying shaggy perimeter fringe strokes
  if (region.fringeEdges && region.fringeEdges.length > 0) {
    ctx.strokeStyle = palette.ink;
    ctx.lineCap = 'round';
    for (let i = 0; i < region.fringeEdges.length; i++) {
      const f = region.fringeEdges[i];
      const len = 10 + (i % 4) * 3.5;
      const sway = Math.sin(outlinePhase + i * 0.55) * 2.4;
      ctx.lineWidth = 2.6 + (i % 3) * 0.85;
      ctx.beginPath();
      ctx.moveTo(f.x - f.nx * 2, f.y - f.ny * 2);
      ctx.lineTo(f.x + f.nx * len + sway, f.y + f.ny * len);
      ctx.stroke();
    }
  }

  ctx.restore();
}
