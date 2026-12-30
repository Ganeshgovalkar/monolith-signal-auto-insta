/* Reusable Mask-Based Surface Region Renderer.
   Enforces:
   - Strictly isolated "evenodd" mask clipping (patterns never spill onto neighbours)
   - Local surface coordinate transform (pattern follows its region when transformed)
   - Per-region independent physics, pattern, animation behaviour & outline boil */

import { hash1, TAU } from './rng.js';
import { resolveSurfacePhysics } from './physics.js';
import { computeBehaviourState } from './animationBehaviours.js';
import { PATTERN_REGISTRY } from './patterns.js';

function strokeBoilingLoops(ctx, loops, color, lineWidth, amp, offX, offY, stepSeed) {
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
      const jx = (hash1(i * 13.7 + l * 97 + stepSeed * 5.3) - 0.5) * amp;
      const jy = (hash1(i * 19.3 + l * 53 + stepSeed * 7.9) - 0.5) * amp;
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

function drawRegionScratches(ctx, w, h, seed, scratchStep, color, count = 28) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    if (hash1(i * 17.3 + scratchStep * 11.1 + seed) < 0.34) continue;
    const x = hash1(i * 5.9 + seed) * w + (hash1(i * 3.1 + scratchStep * 7.3) - 0.5) * 18;
    const y = hash1(i * 8.3 + seed) * h + (hash1(i * 9.7 + scratchStep * 5.9) - 0.5) * 18;
    const ang = hash1(i * 13.3 + seed) * TAU + (hash1(scratchStep + i) - 0.5) * 0.7;
    const len = 10 + hash1(i * 4.7 + seed) * 22;
    ctx.lineWidth = 1.6 + hash1(i * 2.1 + seed) * 1.4;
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

  // Optional subtle local region transform (patterns ALWAYS move inside the surface's coordinate space!)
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

  // Subtle independent 6 FPS drypoint scratch marks on primary garment surfaces
  if (regionCfg.scratchesOverlay !== false && region.id === 'coat_shirt' && regionCfg.pattern !== 'hatch') {
    drawRegionScratches(ctx, w, h, seed + 713, clocks.scratchStep, markColor, 42);
  }
  ctx.restore();

  // 3. Separate 10 FPS hand-inked outline animation (+ subtle peach registration ghost on coat/hat)
  const boilAmt = Number(regionCfg.outlineBoil ?? 3.6);
  if (boilAmt > 0 && region.outlineLoops && region.outlineLoops.length > 0) {
    if (region.id === 'coat_shirt' || region.id === 'accessory') {
      const gx = Math.cos(clocks.loopU * TAU) * 3.0;
      const gy = Math.sin(clocks.loopU * TAU) * 2.2;
      strokeBoilingLoops(ctx, region.outlineLoops, palette.peach, 2.8, boilAmt * 0.85, gx, gy, clocks.outlineStep + 31);
    }
    strokeBoilingLoops(
      ctx,
      region.outlineLoops,
      palette.ink,
      region.id === 'coat_shirt' ? 4.8 : 3.2,
      boilAmt,
      0,
      0,
      clocks.outlineStep
    );
  } else {
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = region.id === 'coat_shirt' ? 4.8 : 3.2;
    ctx.lineJoin = 'round';
    ctx.stroke(path2d);
  }

  // 4. Shaggy perimeter fringe strokes (for outer cloak edges)
  if (region.fringeEdges && region.fringeEdges.length > 0) {
    ctx.strokeStyle = palette.ink;
    ctx.lineCap = 'round';
    for (let i = 0; i < region.fringeEdges.length; i++) {
      const f = region.fringeEdges[i];
      const len = 10 + (i % 4) * 3.5;
      const sway = Math.sin(clocks.loopU * TAU * 2 + i * 0.7) * 2.2;
      ctx.lineWidth = 2.6 + (i % 3) * 0.85;
      ctx.beginPath();
      ctx.moveTo(f.x - f.nx * 2, f.y - f.ny * 2);
      ctx.lineTo(f.x + f.nx * len + sway, f.y + f.ny * len);
      ctx.stroke();
    }
  }

  ctx.restore();
}
