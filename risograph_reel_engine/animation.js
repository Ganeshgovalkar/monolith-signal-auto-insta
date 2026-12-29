/* Pure Procedural HTML5 Canvas 2D Engine for @monolith_signal
   100% locked Taking Tiger Mountain (localhost:8777) risograph particle craft:
   - ZERO raster images (even optional Cloudflare ref only injects vector contour Path2D)
   - ZERO blurry glow, ZERO flat #000000 (Midnight Indigo #0E153A / #0A0F29 ink)
   - 108,000+ unique seed-driven 7-Gene Biomimetic Spirits anchored to shared joints
   - Flowing 7-point organic pebble/particle blobs, 8 FPS boiling stitches,
     skewed sliding checkerboards, synchronized closed-eyelid blinks & gaze drift */
(() => {
  "use strict";

  const CFG = window.SCENE_CONFIG;
  if (!CFG || !window.buildCreatureDNA) {
    throw new Error("Missing SCENE_CONFIG or buildCreatureDNA.");
  }

  const params = new URLSearchParams(window.location.search);
  const seedInit = (parseInt(params.get("seed") || "20261230", 10) || 20261230) >>> 0;
  const palOverride = CFG.palettes[params.get("palette")] ? params.get("palette") : undefined;
  const musicOverride = params.get("music") || undefined;
  const speed = Math.min(3, Math.max(0.1, parseFloat(params.get("speed") || "1") || 1));
  const isHeadless = params.get("headless") === "1" || params.get("headless") === "true";
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const stillMode = params.get("still") === "1" || (reducedMotion && !isHeadless);
  const hideHud = params.get("hud") === "0" || isHeadless;

  if (isHeadless) document.body.classList.add("headless");
  if (hideHud) document.body.classList.add("no-hud");

  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d", { alpha: false });
  const W = CFG.canvas.width;   // 1080
  const H = CFG.canvas.height;  // 1920
  const CX = W * 0.5;           // 540
  const TAU = Math.PI * 2;
  const LOOP = CFG.timing.loopDurationSec;

  /* ---------- Deterministic PRNG & helpers ---------- */
  function makeRng(seed) {
    let s = (seed >>> 0) || 7;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  const easeInOutSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
  const hash1 = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };

  function drawOrganicBlob(c, x, y, rx, ry, rot, seed) {
    const pts = 7;
    c.beginPath();
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * TAU + rot;
      const jitter = 0.80 + 0.36 * hash1(seed + (i % pts) * 19.37);
      const px = x + Math.cos(a) * rx * jitter;
      const py = y + Math.sin(a) * ry * jitter;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
  }

  function drawAlmond(x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.bezierCurveTo(x - w * 0.22, y - h * 0.62, x + w * 0.22, y - h * 0.62, x + w * 0.5, y);
    ctx.bezierCurveTo(x + w * 0.22, y + h * 0.62, x - w * 0.22, y + h * 0.62, x - w * 0.5, y);
    ctx.closePath();
  }

  function evalCubic(p0, p1, p2, p3, u) {
    const inv = 1 - u;
    return inv * inv * inv * p0 + 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u * p3;
  }

  /* ---------- Mutable active figure state ---------- */
  function getPalette(key) {
    const base = CFG.palettes[key] || CFG.palettes[CFG.defaultPalette];
    return {
      ...base,
      // Strict Taking Tiger Mountain aliases for procedural fallback (zero neon confetti!)
      blobPrimary: base.peach,
      blobSecondary: base.peachShadow,
      blobAccent: base.peach,
      checker: base.peach,
      scarf: base.peach,
      scarfAlt: base.peachShadow,
      fern: base.peach,
      fernAlt: base.peachShadow,
      petalA: base.eyeSclera,
      petalB: base.peach,
      eyeHighlight: base.faceEyes,
    };
  }

  let dna = window.buildCreatureDNA(seedInit, { palette: palOverride, music: musicOverride });
  let P = getPalette(dna.paletteKey);
  let customContour = null; // Cloudflare-traced 3-zone Taking Tiger Mountain pure vector paths
  let rng = makeRng(dna.seed);

  // Pre-cached static risograph paper grain backdrop (exact edge-to-edge full-bleed)
  const bgCanvas = document.createElement("canvas");
  bgCanvas.width = W;
  bgCanvas.height = H;
  const bgCtx = bgCanvas.getContext("2d", { alpha: false });

  // Cached per-seed procedural arrays
  let skySpecks = [];
  let headBlobs = [];
  let wingBlobs = [];
  let coatColBlobs = [];
  let hatSpeckDots = [];
  let gillStrokes = [];
  let torsoStitches = [];
  let scarfTailStitches = [];

  function rebuildBackgroundCache() {
    const rBg = makeRng(dna.seed + 101);
    bgCtx.fillStyle = P.bg;
    bgCtx.fillRect(0, 0, W, H);
    for (let i = 0; i < (CFG.density.bgGrainCount || 12000); i++) {
      const x = rBg() * W;
      const y = rBg() * H;
      const rad = 0.55 + rBg() * 1.45;
      const isLight = rBg() > 0.42;
      bgCtx.fillStyle = isLight
        ? `rgba(${P.bgGrainLight}, ${(0.03 + rBg() * 0.08).toFixed(3)})`
        : `rgba(${P.bgGrainDark}, ${(0.03 + rBg() * 0.07).toFixed(3)})`;
      bgCtx.fillRect(x, y, rad, rad);
    }
  }

  function rebuildProceduralTextures() {
    rng = makeRng(dna.seed ^ 0x51a7c3);
    const bMul = dna.morph.blobSizeMul;

    skySpecks = [];
    for (let i = 0; i < (CFG.density.skySpeckCount || 80); i++) {
      skySpecks.push({
        x: 34 + rng() * (W - 68),
        y: 34 + rng() * (H - 420),
        rx: (2.0 + rng() * 3.8) * Math.min(1.2, bMul),
        ry: (1.8 + rng() * 3.4) * Math.min(1.2, bMul),
        rot: rng() * TAU,
        cyclesY: 1 + (i % 2),
        ph: rng() * TAU,
        alt: i % 3,
        seed: i * 17.3 + 5,
      });
    }

    const headCols = CFG.density.headBlobCols || 26;
    const headRows = CFG.density.headBlobRows || 11;
    headBlobs = [];
    for (let col = 0; col < headCols; col++) {
      const cf = (col + 0.5) / headCols;
      const baseX = 76 + cf * 928;
      const fan = (cf - 0.5) * 0.36;
      for (let r = 0; r < headRows; r++) {
        headBlobs.push({
          baseX: baseX + (rng() - 0.5) * 10,
          yFrac: (r + (col % 2) * 0.5) / headRows,
          fan,
          rx: (9.2 + rng() * 4.4) * bMul,
          ry: (7.8 + rng() * 4.0) * bMul,
          rot: (rng() - 0.5) * 0.75,
          ph: rng() * TAU,
          tier: rng(),
          seed: (col * 41 + r) * 13.7,
        });
      }
    }

    const wingCols = CFG.density.wingBlobCols || 22;
    const wingRows = CFG.density.wingBlobRows || 18;
    wingBlobs = [];
    const halfCols = Math.ceil(wingCols * 0.5);
    for (let col = 0; col < halfCols; col++) {
      const cf = (col + 0.3) / halfCols;
      const dist = 54 + cf * 455;
      for (let r = 0; r < wingRows; r++) {
        wingBlobs.push({
          dist: dist + (rng() - 0.5) * 10,
          yFrac: (r + (col % 2) * 0.5) / wingRows,
          rx: (9.0 + rng() * 4.2) * bMul,
          ry: (7.6 + rng() * 3.8) * bMul,
          rot: cf * 0.4 + (rng() - 0.5) * 0.4,
          ph: rng() * TAU,
          tier: rng(),
          seed: (col * 53 + r) * 19.1,
        });
      }
    }

    // Exact Taking Tiger Mountain draped vertical coat blotch columns (33px col x 30px row)
    // Flows downward at 42px/s -> 15s * 42 = 630px = 21 * 30px exact seamless loop!
    coatColBlobs = [];
    const colStep = CFG.density.coatColStep || 33;
    const rowStep = CFG.density.coatRowStep || 30;
    const nCols = Math.ceil((W + 120) / colStep);
    const nRows = Math.ceil((H + 120) / rowStep);
    for (let col = 0; col < nCols; col++) {
      const baseX = -60 + col * colStep;
      const fan = (col - nCols * 0.5) * 0.055;
      for (let r = 0; r < nRows; r++) {
        const y0 = r * rowStep + (col % 2) * (rowStep * 0.5);
        coatColBlobs.push({
          baseX: baseX + (rng() - 0.5) * 6,
          y0,
          fan,
          rx: 8.6 + rng() * 4.0,
          ry: 7.8 + rng() * 3.8,
          rot: (rng() - 0.5) * 0.7,
          ph: rng() * TAU,
          warm: rng(),
          seed: (col * 100 + r) * 13.1,
        });
      }
    }

    // Exact Taking Tiger Mountain inverted speckled hat flecks (clipped into hatPath)
    hatSpeckDots = [];
    const hCount = Math.max(420, (CFG.density.hatDotCount || 240) * 2);
    for (let i = 0; i < hCount; i++) {
      hatSpeckDots.push({
        x: rng() * W,
        y: rng() * (H * 0.65),
        rx: 2.8 + rng() * 5.2,
        ry: 2.4 + rng() * 4.4,
        rot: rng() * Math.PI,
        ph: rng() * TAU,
        seed: i * 31.7 + 11,
      });
    }

    const gillCount = CFG.density.gillStrokeCount || 64;
    gillStrokes = [];
    for (let i = 0; i < gillCount; i++) {
      const u = i / (gillCount - 1);
      gillStrokes.push({
        angle: Math.PI * 0.08 + u * Math.PI * 0.84,
        innerR: 108 + (i % 3) * 12,
        outerR: 382 + Math.sin(u * Math.PI) * 32,
        w: 3.2 + (i % 2) * 1.4,
        warm: i % 3 === 0,
        seed: i * 23.1 + 7,
      });
    }

    const sCount = CFG.density.stitchCount || 145;
    torsoStitches = [];
    for (let i = 0; i < sCount; i++) {
      torsoStitches.push({
        rx: (rng() - 0.5) * 200,
        ry: rng() * 440,
        ang: (rng() - 0.5) * 0.65,
        len: 13 + rng() * 16,
        seed: i * 29.3 + 13,
      });
    }

    scarfTailStitches = [];
    for (let i = 0; i < 160; i++) {
      scarfTailStitches.push({
        side: i % 2 === 0 ? -1 : 1,
        xOff: (rng() - 0.5) * 52,
        yOff: rng() * 290,
        ang: Math.PI * 0.5 + (rng() - 0.5) * 0.7,
        len: 11 + rng() * 14,
        seed: i * 19.7 + 3,
      });
    }
  }

  /* ---------- Utility: fill any Path2D with flowing organic particle blobs ---------- */
  function fillWithFlowingBlobs(pathObj, topY, spanY, blobs, loopU, boilStep, mirrorSide = 0) {
    ctx.save();
    ctx.clip(pathObj);
    const dir = dna.morph.flowDir;
    const cycles = dna.morph.flowCycles;
    const step = 1 / cycles;

    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      const u = (b.yFrac + loopU * cycles * step) % 1;
      const y = topY + u * spanY;
      const wave = Math.sin(loopU * TAU * 2 + y * 0.011 + b.ph) * CFG.motion.coatWaveAmpX;
      const boilX = (hash1(b.seed + boilStep * 7.1) - 0.5) * 2.2;
      const boilY = (hash1(b.seed + boilStep * 11.3) - 0.5) * 2.2;
      const pulse = 1 + 0.1 * Math.sin(loopU * TAU * 3 + b.ph);

      let x;
      if (mirrorSide !== 0) {
        const push = dir === "outward" ? u * 54 : dir === "diagonal" ? u * 36 : u * 22;
        x = CX + mirrorSide * (b.dist + push) + wave + boilX;
      } else {
        const diagShift = dir === "diagonal" ? (u - 0.5) * 55 : 0;
        x = b.baseX + (u - 0.3) * 140 * b.fan + diagShift + wave + boilX;
      }

      ctx.fillStyle = b.tier > 0.72 ? P.blobSecondary : b.tier > 0.16 ? P.blobPrimary : P.blobAccent;
      drawOrganicBlob(ctx, x, y + boilY, b.rx * pulse, b.ry * pulse, (mirrorSide || 1) * b.rot, b.seed);
    }
    ctx.restore();
  }

  /* ---------- Shared Helper: crisp eye with synchronized closed-eyelid blink ---------- */
  function drawBlinkingEye(ex, ey, rx, ry, blinkScale, gazeX, gazeY, style = "almond") {
    if (blinkScale < 0.18) {
      ctx.save();
      if (style === "almond") {
        drawAlmond(ex, ey, rx * 2, ry * 2);
        ctx.fillStyle = P.ink;
        ctx.fill();
      } else {
        ctx.fillStyle = P.ink;
        ctx.beginPath();
        ctx.arc(ex, ey, rx * 1.05, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = style === "almond" ? P.eyeSclera : P.faceEyes;
      ctx.lineWidth = Math.max(4, rx * 0.12);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - rx * 0.85, ey + 1);
      ctx.quadraticCurveTo(ex, ey + ry * 0.45, ex + rx * 0.85, ey + 1);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(1, blinkScale);
    ctx.translate(-ex, -ey);

    if (style === "almond" || style === "slit") {
      drawAlmond(ex, ey, rx * 2, ry * 2);
      ctx.fillStyle = style === "slit" ? P.faceEyes : P.eyeSclera;
      ctx.fill();

      ctx.save();
      drawAlmond(ex, ey, rx * 2, ry * 2);
      ctx.clip();
      if (style === "slit") {
        ctx.fillStyle = P.ink;
        ctx.beginPath();
        ctx.ellipse(ex + gazeX, ey + gazeY, Math.max(5, rx * 0.18), ry * 0.85, 0, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = P.eyeIris;
        ctx.beginPath();
        ctx.arc(ex + gazeX, ey + gazeY, ry * 0.96, 0, TAU);
        ctx.fill();
        ctx.fillStyle = P.ink;
        ctx.beginPath();
        ctx.arc(ex + gazeX, ey + gazeY, ry * 0.58, 0, TAU);
        ctx.fill();
        ctx.fillStyle = P.eyeHighlight;
        ctx.beginPath();
        ctx.arc(ex + gazeX - ry * 0.22, ey + gazeY - ry * 0.2, Math.max(3, ry * 0.14), 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      drawAlmond(ex, ey, rx * 2, ry * 2);
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = Math.max(4, rx * 0.08);
      ctx.stroke();
    } else {
      ctx.fillStyle = P.faceEyes;
      ctx.beginPath();
      ctx.arc(ex, ey, rx, 0, TAU);
      ctx.fill();
      ctx.fillStyle = P.ink;
      ctx.beginPath();
      ctx.arc(ex + gazeX, ey + gazeY, rx * 0.44, 0, TAU);
      ctx.fill();
      ctx.fillStyle = P.eyeHighlight;
      ctx.beginPath();
      ctx.arc(ex + gazeX - rx * 0.16, ey + gazeY - rx * 0.16, Math.max(2, rx * 0.12), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ================================================================
     GENE 7: BOTANICAL / ATMOSPHERIC FRAMING
     ================================================================ */
  function drawSkyParticles(loopU, boilStep) {
    for (let i = 0; i < skySpecks.length; i++) {
      const s = skySpecks[i];
      const py = 34 + ((((s.y - 34) - loopU * s.cyclesY * (H - 420)) % (H - 420)) + (H - 420)) % (H - 420);
      const px = s.x + Math.sin(loopU * TAU + s.ph) * 8 + (hash1(s.seed + boilStep * 3.1) - 0.5) * 1.4;
      ctx.fillStyle = s.alt === 0 ? P.fern : s.alt === 1 ? P.blobSecondary : P.blobAccent;
      drawOrganicBlob(ctx, px, py, s.rx, s.ry, s.rot, s.seed);
    }
  }

  function drawFernSet(defs, loopU, boilStep, leafColor, altColor) {
    const sway = Math.sin(loopU * TAU * 2) * 5.0;
    for (let fIdx = 0; fIdx < defs.length; fIdx++) {
      const fd = defs[fIdx];
      const dxTip = sway * fd.side;
      const ex = fd.ex + dxTip;
      const ey = fd.ey + Math.cos(loopU * TAU * 2 + fIdx) * 3.0;

      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 7.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(fd.sx, fd.sy);
      ctx.bezierCurveTo(fd.c1x, fd.c1y, fd.c2x + dxTip * 0.6, fd.c2y, ex, ey);
      ctx.stroke();

      for (let i = 1; i <= fd.leaves; i++) {
        const u = i / (fd.leaves + 1);
        const px = evalCubic(fd.sx, fd.c1x, fd.c2x + dxTip * 0.6, ex, u);
        const py = evalCubic(fd.sy, fd.c1y, fd.c2y, ey, u);
        const pxN = evalCubic(fd.sx, fd.c1x, fd.c2x + dxTip * 0.6, ex, Math.min(1, u + 0.03));
        const pyN = evalCubic(fd.sy, fd.c1y, fd.c2y, ey, Math.min(1, u + 0.03));
        const tang = Math.atan2(pyN - py, pxN - px);
        const leafLen = (1 - u * 0.45) * 36;
        const leafW = (1 - u * 0.35) * 10.5;

        for (const perp of [-1, 1]) {
          const ang = tang + perp * 0.92;
          const bx = px + Math.cos(ang) * leafLen * 0.65 + (hash1(fIdx * 100 + i * 7 + perp + boilStep * 2.7) - 0.5) * (CFG.motion.fernBoilAmp || 2.2);
          const by = py + Math.sin(ang) * leafLen * 0.65 + (hash1(fIdx * 100 + i * 11 + perp + boilStep * 3.9) - 0.5) * (CFG.motion.fernBoilAmp || 2.2);
          ctx.fillStyle = P.ink;
          drawOrganicBlob(ctx, bx, by, leafLen * 0.66 + 3, leafW + 3, ang, fIdx * 50 + i * 5 + perp);
          ctx.fillStyle = (i + fIdx) % 5 === 0 ? altColor : leafColor;
          drawOrganicBlob(ctx, bx, by, leafLen * 0.62, leafW, ang, fIdx * 50 + i * 5 + perp);
        }
      }
      ctx.fillStyle = P.ink;
      drawOrganicBlob(ctx, ex, ey, 13, 13, 0, fIdx * 99 + 1);
      ctx.fillStyle = leafColor;
      drawOrganicBlob(ctx, ex, ey, 8.5, 8.5, 0.3, fIdx * 99 + 2);
    }
  }

  function drawFlora(loopU, boilStep) {
    const f = dna.genes.flora;
    if (f === "curling_ferns") {
      drawFernSet([
        { sx: 215, sy: 330, c1x: 82, c1y: 255, c2x: 88, c2y: 120, ex: 175, ey: 145, side: -1, leaves: 11 },
        { sx: 865, sy: 330, c1x: 998, c1y: 255, c2x: 992, c2y: 120, ex: 905, ey: 145, side: 1, leaves: 11 },
        { sx: 316, sy: 760, c1x: 168, c1y: 742, c2x: 82, c2y: 668, ex: 112, ey: 626, side: -1, leaves: 9 },
        { sx: 764, sy: 760, c1x: 912, c1y: 742, c2x: 998, c2y: 668, ex: 968, ey: 626, side: 1, leaves: 9 },
        { sx: 280, sy: 1626, c1x: 136, c1y: 1528, c2x: 86, c2y: 1368, ex: 138, ey: 1246, side: -1, leaves: 11 },
        { sx: 800, sy: 1626, c1x: 944, c1y: 1528, c2x: 994, c2y: 1368, ex: 942, ey: 1246, side: 1, leaves: 11 },
      ], loopU, boilStep, P.fern, P.fernAlt);
    } else if (f === "kelp_tendrils") {
      drawFernSet([
        { sx: 110, sy: 1632, c1x: 50, c1y: 1320, c2x: 170, c2y: 1020, ex: 84, ey: 680, side: -1, leaves: 14 },
        { sx: 970, sy: 1632, c1x: 1030, c1y: 1320, c2x: 910, c2y: 1020, ex: 996, ey: 680, side: 1, leaves: 14 },
        { sx: 180, sy: 1632, c1x: 120, c1y: 1420, c2x: 205, c2y: 1220, ex: 145, ey: 1010, side: -1, leaves: 9 },
        { sx: 900, sy: 1632, c1x: 960, c1y: 1420, c2x: 875, c2y: 1220, ex: 935, ey: 1010, side: 1, leaves: 9 },
      ], loopU, boilStep, P.fern, P.blobAccent);
    } else if (f === "floating_spores_moons") {
      // Symmetrical floating organic moon discs + dotted star orbit
      const orbs = [
        [152, 240, 48], [928, 240, 48],
        [106, 680, 26], [974, 680, 26],
        [158, 1460, 36], [922, 1460, 36],
      ];
      for (let i = 0; i < orbs.length; i++) {
        const [ox, oy, or] = orbs[i];
        const by = oy + Math.sin(loopU * TAU * 2 + i) * 14;
        ctx.fillStyle = P.ink;
        drawOrganicBlob(ctx, ox, by, or + 6, or + 6, 0.2, 1700 + i);
        ctx.fillStyle = i % 2 === 0 ? P.blobSecondary : P.fern;
        drawOrganicBlob(ctx, ox, by, or, or, 0.4, 1710 + i);
        ctx.fillStyle = P.bg;
        drawOrganicBlob(ctx, ox + (i % 2 === 0 ? -or * 0.35 : or * 0.35), by - or * 0.12, or * 0.72, or * 0.72, 0.1, 1720 + i);
      }
    } else if (f === "lotus_vines") {
      drawFernSet([
        { sx: 230, sy: 1626, c1x: 78, c1y: 1200, c2x: 72, c2y: 620, ex: 185, ey: 205, side: -1, leaves: 16 },
        { sx: 850, sy: 1626, c1x: 1002, c1y: 1200, c2x: 1008, c2y: 620, ex: 895, ey: 205, side: 1, leaves: 16 },
      ], loopU, boilStep, P.petalA, P.petalB);
    } else {
      // radial_botanical_frame — crisp ring of organic risograph leaf beads framing guardian
      const ringCount = 28;
      for (let i = 0; i < ringCount; i++) {
        const ang = (i / ringCount) * TAU + loopU * TAU * (1 / 3);
        const rx = CX + Math.cos(ang) * 485;
        const ry = 820 + Math.sin(ang) * 695;
        if (ry > 1610) continue;
        const rad = 14 + (i % 2) * 8;
        ctx.fillStyle = P.ink;
        drawOrganicBlob(ctx, rx, ry, rad + 4, rad * 0.72 + 4, ang, 1900 + i);
        ctx.fillStyle = i % 3 === 0 ? P.fern : i % 3 === 1 ? P.blobSecondary : P.petalA;
        drawOrganicBlob(ctx, rx, ry, rad, rad * 0.68, ang, 1910 + i);
      }
    }
  }

  /* ================================================================
     GENE 6: LOWER BASE & SLIDING CHECKERBOARD FLOOR
     ================================================================ */
  function drawFloorChecker(loopU, style = "skew") {
    const floorPath = new Path2D("M 0,1632 L 1080,1632 L 1080,1920 L 0,1920 Z");
    ctx.save();
    ctx.clip(floorPath);
    ctx.fillStyle = P.ink;
    ctx.fillRect(0, 1626, W, 300);

    const fCols = dna.morph.checkerCols;
    const fRows = 7;
    const cellW = W / fCols;
    const floorH = 300;
    const cellH = floorH / fRows;
    const slideX = ((loopU * -3 * 2 * cellW) % (cellW * 2) + cellW * 2) % (cellW * 2);
    const slideY = ((loopU * 4 * 2 * cellH) % (cellH * 2) + cellH * 2) % (cellH * 2);

    ctx.fillStyle = P.checker;
    for (let r = -3; r < fRows + 3; r++) {
      const yBase = 1624 + r * cellH + slideY - cellH * 2;
      const vNorm = Math.max(0, Math.min(1.2, (yBase - 1624) / floorH));
      const rowSkew = Math.sin(loopU * TAU * 2 + r * 0.9) * CFG.motion.pantsWaveAmp;
      for (let c = -3; c < fCols + 3; c++) {
        if ((r + c) % 2 !== 0) continue;
        const spread = 1.0 + vNorm * 0.42;
        const xLocal = (c * cellW + slideX - cellW * 2 + rowSkew) - CX;
        const xBase = CX + xLocal * spread;
        const wCell = cellW * spread;
        const tilt = style === "diamond" ? wCell * 0.45 : (xLocal / CX) * 14;
        ctx.beginPath();
        ctx.moveTo(xBase, yBase);
        ctx.lineTo(xBase + wCell - 2, yBase + 1);
        ctx.lineTo(xBase + wCell - 2 + tilt, yBase + cellH - 2);
        ctx.lineTo(xBase + tilt, yBase + cellH - 1);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 1632);
    ctx.lineTo(W, 1632);
    ctx.stroke();
  }

  function drawBaseAndFloor(loopU, boilStep) {
    const b = dna.genes.base;
    drawFloorChecker(loopU, b === "checker_arch_pedestal" ? "diamond" : "skew");

    if (b === "checkered_stem_roots") {
      const stemPath = new Path2D(
        "M 448,1080 L 632,1080 " +
        "C 640,1270 670,1445 738,1578 " +
        "C 772,1638 828,1678 868,1706 L 212,1706 " +
        "C 252,1678 308,1638 342,1578 " +
        "C 410,1445 440,1270 448,1080 Z"
      );
      ctx.save();
      ctx.clip(stemPath);
      ctx.fillStyle = P.ink;
      ctx.fillRect(190, 1070, 700, 645);
      const sTop = 1076;
      const sH = 636;
      const sRows = 14;
      const sRowH = sH / sRows;
      const sScroll = ((loopU * 12) % 2 + 2) % 2;
      for (let r = -2; r < sRows + 2; r++) {
        const y0 = sTop + (r + sScroll) * sRowH;
        const nyMid = Math.max(0, Math.min(1, (y0 - sTop) / sH));
        const halfW = 92 + nyMid * nyMid * 245;
        const waveX = Math.sin(loopU * TAU * 2 + nyMid * 4.8) * 7;
        for (let c = 0; c < 10; c++) {
          if ((r + c) % 2 !== 0) continue;
          const x0 = CX + waveX + Math.sin(((c / 10) - 0.5) * Math.PI) * halfW;
          const x1 = CX + waveX + Math.sin((((c + 1) / 10) - 0.5) * Math.PI) * halfW;
          ctx.fillStyle = ((r * 3 + c) % 9 === 0) ? P.scarfAlt : P.checker;
          ctx.fillRect(Math.min(x0, x1), y0, Math.abs(x1 - x0) - 1, sRowH - 2);
        }
      }
      ctx.restore();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 6.5;
      ctx.stroke(stemPath);

      // Organic tapered fungal root tendrils clutching floor
      const roots = [
        [446, 1520, 290, 1640, 82, 1742, 32],
        [478, 1565, 380, 1682, 244, 1818, 26],
        [512, 1595, 474, 1720, 428, 1862, 22],
        [568, 1595, 606, 1720, 652, 1862, 22],
        [602, 1565, 700, 1682, 836, 1818, 26],
        [634, 1520, 790, 1640, 998, 1742, 32],
      ];
      for (let i = 0; i < roots.length; i++) {
        const [x0, y0, mx, my, x1, y1, w] = roots[i];
        for (let s = 0; s <= 15; s++) {
          const u = s / 15;
          const inv = 1 - u;
          const rx = inv * inv * x0 + 2 * inv * u * mx + u * u * x1 + Math.sin(u * Math.PI * 2.4 + i) * 12 * u;
          const ry = inv * inv * y0 + 2 * inv * u * my + u * u * y1;
          const rad = Math.max(4.5, w * (1 - u * 0.8));
          const j = (hash1(i * 41 + s * 7 + boilStep * 2.9) - 0.5) * 2.0;
          ctx.fillStyle = P.ink;
          drawOrganicBlob(ctx, rx + j, ry + j, rad, rad * 0.82, 0.2, 1100 + i * 20 + s);
          if (s > 1 && s < 14 && s % 2 === 0) {
            ctx.fillStyle = P.checker;
            drawOrganicBlob(ctx, rx + j, ry - rad * 0.1 + j, rad * 0.44, rad * 0.35, 0.2, 1300 + i * 20 + s);
          }
        }
      }
    } else if (b === "diagonal_pants_floor") {
      // Wide Taking Tiger Mountain robe/legs sliding diagonally down-left
      const pantsPath = new Path2D("M 310,1080 L 770,1080 L 820,1690 L 260,1690 Z");
      ctx.save();
      ctx.clip(pantsPath);
      ctx.fillStyle = P.ink;
      ctx.fillRect(250, 1070, 580, 630);
      const cw = 72;
      const ch = 62;
      const ox = ((loopU * -4 * 2 * cw) % (cw * 2) + cw * 2) % (cw * 2);
      const oy = ((loopU * 6 * 2 * ch) % (ch * 2) + ch * 2) % (ch * 2);
      ctx.fillStyle = P.scarf;
      for (let r = -2; r < 14; r++) {
        const y = 1070 + r * ch + oy - ch * 2;
        const skew = Math.sin(loopU * TAU * 2 + r * 0.8) * 10;
        for (let c = -2; c < 12; c++) {
          if ((r + c) % 2 !== 0) continue;
          const x = 250 + c * cw + ox - cw * 2 + skew - r * 8;
          ctx.fillRect(x, y, cw - 3, ch - 3);
        }
      }
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(CX, 1180);
      ctx.lineTo(CX, 1700);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 6.5;
      ctx.stroke(pantsPath);
    } else if (b === "striped_totem_pillar") {
      const pillar = new Path2D("M 392,1080 L 688,1080 L 718,1690 L 362,1690 Z");
      ctx.save();
      ctx.clip(pillar);
      ctx.fillStyle = P.ink;
      ctx.fillRect(350, 1070, 380, 630);
      const bands = 16;
      const bh = 640 / bands;
      const shift = (loopU * 8) % 2;
      for (let i = -2; i < bands + 2; i++) {
        const y = 1070 + (i + shift) * bh;
        ctx.strokeStyle = i % 2 === 0 ? P.checker : P.blobSecondary;
        ctx.lineWidth = bh * 0.48;
        ctx.beginPath();
        for (let x = 350; x <= 730; x += 24) {
          const wy = y + Math.sin(x * 0.03 + i * 0.8 + loopU * TAU * 2) * 12;
          if (x === 350) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 6.5;
      ctx.stroke(pillar);
    } else {
      // checker_arch_pedestal
      const ped = new Path2D(
        "M 402,1080 L 678,1080 L 698,1360 L 760,1360 L 784,1510 L 840,1510 L 860,1690 " +
        "L 220,1690 L 240,1510 L 296,1510 L 320,1360 L 382,1360 Z"
      );
      ctx.save();
      ctx.clip(ped);
      ctx.fillStyle = P.ink;
      ctx.fillRect(210, 1070, 660, 630);
      const cw = 64;
      const ch = 56;
      const offY = ((loopU * 6 * 2 * ch) % (ch * 2) + ch * 2) % (ch * 2);
      for (let r = -2; r < 15; r++) {
        for (let c = 0; c < 12; c++) {
          if ((r + c) % 2 !== 0) continue;
          ctx.fillStyle = c % 4 === 0 ? P.blobSecondary : P.checker;
          ctx.fillRect(210 + c * cw, 1070 + r * ch + offY - ch * 2, cw - 2, ch - 2);
        }
      }
      // Dark archway recess carved into pedestal
      ctx.fillStyle = P.ink;
      ctx.beginPath();
      ctx.moveTo(462, 1690);
      ctx.lineTo(462, 1480);
      ctx.arc(CX, 1480, 78, Math.PI, 0);
      ctx.lineTo(618, 1690);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 6.5;
      ctx.stroke(ped);
    }
  }

  /* ================================================================
     GENE 5: SYMMETRICAL WINGS / SLEEVES / TAILS / RIBBONS
     ================================================================ */
  function drawAppendages(loopU, boilStep) {
    const a = dna.genes.appendages;
    const sx = dna.morph.wingScaleX;

    ctx.save();
    ctx.translate(CX, 1020);
    ctx.scale(sx, 1);
    ctx.translate(-CX, -1020);

    if (a === "luna_moth_wings") {
      const left = new Path2D(
        "M 484,912 C 378,822 198,768 84,806 C 32,826 30,894 80,952 C 150,1030 242,1084 306,1124 " +
        "C 242,1154 198,1198 202,1250 C 206,1296 262,1318 286,1362 C 304,1404 236,1492 204,1586 " +
        "C 216,1606 240,1594 266,1544 C 310,1468 358,1378 394,1322 C 432,1268 468,1208 492,1148 Z"
      );
      const right = new Path2D(
        "M 596,912 C 702,822 882,768 996,806 C 1048,826 1050,894 1000,952 C 930,1030 838,1084 774,1124 " +
        "C 838,1154 882,1198 878,1250 C 874,1296 818,1318 794,1362 C 776,1404 844,1492 876,1586 " +
        "C 864,1606 840,1594 814,1544 C 770,1468 722,1378 686,1322 C 648,1268 612,1208 588,1148 Z"
      );
      for (const [side, pathObj] of [[-1, left], [1, right]]) {
        ctx.fillStyle = P.ink;
        ctx.fill(pathObj);
        fillWithFlowingBlobs(pathObj, 785, 820, wingBlobs, loopU, boilStep, side);
        if (dna.morph.hasEyeSpots) {
          ctx.save();
          ctx.clip(pathObj);
          for (const [ox, oy, r] of [[288, 938, 34], [214, 1218, 24]]) {
            const px = CX + side * ox + (hash1(oy + boilStep * 4.1) - 0.5) * 1.8;
            ctx.fillStyle = P.ink;
            drawOrganicBlob(ctx, px, oy, r * 1.18, r, side * 0.25, 800 + oy);
            ctx.fillStyle = P.blobAccent;
            drawOrganicBlob(ctx, px, oy, r * 0.78, r * 0.68, side * 0.25, 810 + oy);
            ctx.fillStyle = P.blobSecondary;
            drawOrganicBlob(ctx, px, oy, r * 0.34, r * 0.3, 0, 820 + oy);
          }
          ctx.restore();
        }
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 6.5;
        ctx.stroke(pathObj);
      }
    } else if (a === "owl_pinions") {
      const left = new Path2D(
        "M 468,850 C 310,802 142,846 68,978 C 52,1022 68,1102 102,1152 C 138,1148 164,1216 196,1268 " +
        "C 228,1252 252,1318 286,1362 C 334,1322 394,1274 468,1208 Z"
      );
      const right = new Path2D(
        "M 612,850 C 770,802 938,846 1012,978 C 1028,1022 1012,1102 978,1152 C 942,1148 916,1216 884,1268 " +
        "C 852,1252 828,1318 794,1362 C 746,1322 686,1274 612,1208 Z"
      );
      for (const [side, pathObj] of [[-1, left], [1, right]]) {
        ctx.fillStyle = P.ink;
        ctx.fill(pathObj);
        fillWithFlowingBlobs(pathObj, 810, 560, wingBlobs, loopU, boilStep, side);
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 6.5;
        ctx.stroke(pathObj);
      }
    } else if (a === "cloak_sleeves") {
      // Iconic shaggy Taking Tiger Mountain wide cloak silhouette
      const cloak = new Path2D(
        "M 412,796 C 282,812 162,882 94,1040 C 122,1198 156,1312 188,1398 " +
        "C 268,1388 308,1360 332,1316 L 318,1492 C 420,1512 660,1512 762,1492 L 748,1316 " +
        "C 772,1360 812,1388 892,1398 C 924,1312 958,1198 986,1040 C 918,882 798,812 668,796 Z"
      );
      ctx.fillStyle = P.ink;
      ctx.fill(cloak);
      fillWithFlowingBlobs(cloak, 790, 730, headBlobs, loopU, boilStep, 0);
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 6.5;
      ctx.stroke(cloak);
    } else if (a === "twin_serpent_tails") {
      for (const side of [-1, 1]) {
        const tail = new Path2D(
          `M ${CX + side * 66},1140 ` +
          `C ${CX + side * 260},1220 ${CX + side * 430},1060 ${CX + side * 372},840 ` +
          `C ${CX + side * 340},730 ${CX + side * 240},690 ${CX + side * 266},768 ` +
          `C ${CX + side * 296},858 ${CX + side * 252},1038 ${CX + side * 116},1090 Z`
        );
        ctx.fillStyle = P.ink;
        ctx.fill(tail);
        fillWithFlowingBlobs(tail, 710, 500, wingBlobs, loopU, boilStep, side);
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 6.5;
        ctx.stroke(tail);
      }
    } else if (a === "medusa_ribbons") {
      for (let k = -3; k <= 3; k++) {
        if (k === 0) continue;
        const side = Math.sign(k);
        const spread = Math.abs(k) * 124;
        const sway = Math.sin(loopU * TAU * 2 + k) * 28;
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 44;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(CX + side * 52, 860);
        ctx.bezierCurveTo(
          CX + side * (spread * 0.8) + sway, 1080,
          CX + side * spread - sway, 1290,
          CX + side * (spread * 0.92) + sway * 0.6, 1525 + Math.abs(k) * 24
        );
        ctx.stroke();

        // Living organic particle dots running down each ribbon
        for (let s = 0; s < 12; s++) {
          const u = ((s / 12) + loopU * 2) % 1;
          const px = evalCubic(
            CX + side * 52,
            CX + side * (spread * 0.8) + sway,
            CX + side * spread - sway,
            CX + side * (spread * 0.92) + sway * 0.6,
            u
          );
          const py = evalCubic(860, 1080, 1290, 1525 + Math.abs(k) * 24, u);
          ctx.fillStyle = (s + Math.abs(k)) % 2 === 0 ? P.blobPrimary : P.blobSecondary;
          drawOrganicBlob(ctx, px, py, 12, 10, 0.3, 1400 + k * 20 + s);
        }
      }
    } else {
      // beetle_elytra — sleek domed spread wing-cases
      const left = new Path2D(
        "M 476,826 C 282,780 128,926 118,1180 C 110,1368 184,1510 296,1546 C 368,1420 442,1268 486,1120 Z"
      );
      const right = new Path2D(
        "M 604,826 C 798,780 952,926 962,1180 C 970,1368 896,1510 784,1546 C 712,1420 638,1268 594,1120 Z"
      );
      for (const [side, pathObj] of [[-1, left], [1, right]]) {
        ctx.fillStyle = P.ink;
        ctx.fill(pathObj);
        fillWithFlowingBlobs(pathObj, 790, 760, wingBlobs, loopU, boilStep, side);
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 7;
        ctx.stroke(pathObj);
      }
    }

    ctx.restore();
  }

  /* ================================================================
     GENE 4: SOLID SPINE BRIDGE + COLLAR & BOILING KNITTED TORSO
     ================================================================ */
  function drawCollarAndTorso(loopU, boilStep) {
    // Guaranteed solid neck/spine bridge connecting head -> collar -> thorax -> base
    const bridge = new Path2D("M 456,640 L 624,640 L 632,1140 L 448,1140 Z");
    ctx.fillStyle = P.ink;
    ctx.fill(bridge);
    ctx.save();
    ctx.clip(bridge);
    for (let y = 650; y < 1140; y += 26) {
      for (let x = 456; x < 624; x += 26) {
        if (((Math.floor(y / 26) + Math.floor(x / 26)) & 1) === 0) {
          ctx.fillStyle = P.checker;
          ctx.fillRect(x, y, 24, 24);
        }
      }
    }
    ctx.restore();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 6;
    ctx.stroke(bridge);

    const t = dna.genes.torso;
    let bodyPath;
    if (t === "plush_scarf") {
      // Iconic Taking Tiger Mountain knitted scarf cowl + twin ragged hanging tails
      const tailL = new Path2D("M 464,840 C 446,960 442,1072 440,1184 C 464,1212 496,1210 516,1182 C 522,1070 526,952 528,842 Z");
      const tailR = new Path2D("M 562,844 C 558,960 564,1076 574,1194 C 598,1216 626,1208 640,1180 C 636,1066 632,950 626,842 Z");
      for (const tp of [tailL, tailR]) {
        ctx.fillStyle = P.scarf;
        ctx.fill(tp);
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 5;
        ctx.stroke(tp);
      }
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (const st of scarfTailStitches) {
        const bx = CX + st.side * 66 + st.xOff;
        const by = 860 + st.yOff;
        const jx = (hash1(st.seed + boilStep * 5.3) - 0.5) * (CFG.motion.scarfBoilAmp || 2.8);
        const jy = (hash1(st.seed + boilStep * 8.1) - 0.5) * (CFG.motion.scarfBoilAmp || 2.8);
        ctx.moveTo(bx + jx, by + jy);
        ctx.lineTo(bx + jx + Math.cos(st.ang) * st.len, by + jy + Math.sin(st.ang) * st.len);
      }
      ctx.stroke();

      bodyPath = new Path2D("M 414,724 C 402,808 446,892 540,900 C 634,892 678,808 666,724 C 638,684 442,684 414,724 Z");
    } else if (t === "ruffled_skirt") {
      bodyPath = new Path2D(
        "M 464,668 C 446,712 420,768 410,832 C 442,852 470,828 498,844 C 526,858 554,858 582,844 " +
        "C 610,828 638,852 670,832 C 660,768 634,712 616,668 Z"
      );
      const thorax = new Path2D("M 540,836 C 594,836 618,892 608,972 C 598,1056 574,1136 540,1208 C 506,1136 482,1056 472,972 C 462,892 486,836 540,836 Z");
      drawBoilStitchedShape(thorax, 840, 360, P.scarf, boilStep, loopU);
    } else if (t === "chevron_plumage") {
      bodyPath = new Path2D("M 426,710 C 402,840 416,1020 540,1190 C 664,1020 678,840 654,710 Z");
    } else if (t === "segmented_abdomen") {
      bodyPath = new Path2D("M 540,700 C 618,700 638,820 618,950 C 598,1080 578,1170 540,1212 C 502,1170 482,1080 462,950 C 442,820 462,700 540,700 Z");
    } else {
      // ribbed_lantern
      bodyPath = new Path2D("M 454,708 C 392,832 396,1030 472,1164 L 608,1164 C 684,1030 688,832 626,708 Z");
    }

    drawBoilStitchedShape(bodyPath, 700, 480, t === "segmented_abdomen" ? P.scarfAlt : P.scarf, boilStep, loopU);

    if (t === "segmented_abdomen" || t === "ribbed_lantern") {
      ctx.save();
      ctx.clip(bodyPath);
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 7;
      for (let ry = 760; ry < 1180; ry += 62) {
        ctx.beginPath();
        ctx.moveTo(390, ry);
        ctx.quadraticCurveTo(CX, ry + 26, 690, ry);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawBoilStitchedShape(pathObj, topY, spanY, fillCol, boilStep, loopU) {
    ctx.fillStyle = fillCol;
    ctx.fill(pathObj);
    ctx.save();
    ctx.clip(pathObj);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < torsoStitches.length; i++) {
      const st = torsoStitches[i];
      const sx = CX + st.rx;
      const sy = topY + (st.ry / 440) * spanY;
      const jx = (hash1(st.seed + boilStep * 5.9) - 0.5) * (CFG.motion.scarfBoilAmp || 2.8);
      const jy = (hash1(st.seed + boilStep * 8.3) - 0.5) * (CFG.motion.scarfBoilAmp || 2.8);
      const a = st.ang + Math.sin(loopU * TAU * 2 + st.seed * 0.25) * 0.14;
      ctx.moveTo(sx + jx, sy + jy);
      ctx.lineTo(sx + jx + Math.cos(a) * st.len, sy + jy + Math.sin(a) * st.len);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 6;
    ctx.stroke(pathObj);
  }

  /* ================================================================
     GENE 2: HEAD / DOME SILHOUETTE + GENE 3: BLINKING FACE EYES
     ================================================================ */
  function drawHead(loopU, boilStep) {
    const h = dna.genes.head;
    ctx.save();
    ctx.translate(CX, 460);
    ctx.scale(dna.morph.headScaleX, dna.morph.headScaleY);
    ctx.translate(-CX, -460);

    let headPath;
    if (h === "mushroom_cap") {
      // Under-cap radial boiling gill arch
      const gillArch = new Path2D("M 118,548 C 188,472 346,438 540,438 C 734,438 892,472 962,548 C 938,656 768,718 540,718 C 312,718 142,656 118,548 Z");
      ctx.fillStyle = P.ink;
      ctx.fill(gillArch);
      ctx.save();
      ctx.clip(gillArch);
      ctx.lineCap = "round";
      for (const gs of gillStrokes) {
        const a = gs.angle + (hash1(gs.seed + boilStep * 5.1) - 0.5) * 0.015;
        ctx.strokeStyle = gs.warm ? P.blobSecondary : P.blobPrimary;
        ctx.lineWidth = gs.w;
        ctx.beginPath();
        ctx.moveTo(CX + Math.cos(a) * gs.innerR, 512 + Math.sin(a) * gs.innerR * 0.64);
        ctx.lineTo(CX + Math.cos(a) * gs.outerR, 512 + Math.sin(a) * gs.outerR * 0.56);
        ctx.stroke();
      }
      ctx.restore();

      headPath = new Path2D(
        "M 86,522 C 118,348 292,232 540,232 C 788,232 962,348 994,522 C 1004,578 964,616 914,614 " +
        "C 854,612 818,554 756,554 C 684,554 632,576 540,576 C 448,576 396,554 324,554 " +
        "C 262,554 226,612 166,614 C 116,616 76,578 86,522 Z"
      );
    } else if (h === "horned_owl") {
      headPath = new Path2D(
        "M 260,300 L 348,372 C 414,328 666,328 732,372 L 820,300 " +
        "C 838,448 806,620 698,690 C 620,730 460,730 382,690 C 274,620 242,448 260,300 Z"
      );
    } else if (h === "feline_oracle") {
      headPath = new Path2D(
        "M 310,256 L 444,368 C 492,350 588,350 636,368 L 770,256 " +
        "C 806,408 796,578 696,680 C 618,730 462,730 384,680 C 284,578 274,408 310,256 Z"
      );
    } else if (h === "nautilus_dome") {
      headPath = new Path2D(
        "M 212,506 C 212,300 370,218 540,218 C 736,218 880,356 868,530 " +
        "C 856,676 704,724 540,724 C 350,724 212,648 212,506 Z"
      );
    } else if (h === "jellyfish_bell") {
      headPath = new Path2D(
        "M 140,564 C 156,316 322,226 540,226 C 758,226 924,316 940,564 " +
        "C 896,612 818,566 756,612 C 694,656 618,576 540,618 C 462,576 386,656 324,612 " +
        "C 262,566 184,612 140,564 Z"
      );
    } else {
      // scarab_crest
      headPath = new Path2D(
        "M 358,314 C 446,242 634,242 722,314 L 844,448 L 800,656 " +
        "C 700,728 380,728 280,656 L 236,448 Z"
      );
    }

    ctx.fillStyle = P.ink;
    ctx.fill(headPath);
    fillWithFlowingBlobs(headPath, 215, 520, headBlobs, loopU, boilStep, 0);

    // Nautilus spiral chamber ink line accent
    if (h === "nautilus_dome") {
      ctx.save();
      ctx.clip(headPath);
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      for (let t = 0; t < 26; t++) {
        const ang = t * 0.42 + loopU * TAU * 0.2;
        const rad = 14 + t * 13;
        const sx = CX + Math.cos(ang) * rad;
        const sy = 468 + Math.sin(ang) * rad * 0.78;
        if (t === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 6.5;
    ctx.stroke(headPath);

    // Deep Midnight Indigo face void housing the blinking eyes
    const faceVoid = new Path2D("M 378,528 C 430,494 650,494 702,528 C 722,618 682,692 540,700 C 398,692 358,618 378,528 Z");
    ctx.fillStyle = P.ink;
    ctx.fill(faceVoid);

    // Optional small owl/bird beak
    if (h === "horned_owl") {
      ctx.fillStyle = P.blobSecondary;
      ctx.beginPath();
      ctx.moveTo(CX - 22, 622);
      ctx.lineTo(CX + 22, 622);
      ctx.lineTo(CX, 668);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawFaceEyes(loopU, blinkScale) {
    const e = dna.genes.eyes;
    const sc = dna.morph.eyeScale;
    const gazeX = Math.sin(loopU * TAU) * (CFG.motion.staffEyeDriftPx || 3.4);
    const gazeY = Math.cos(loopU * TAU * 2) * 1.8;

    if (e === "twin_round") {
      drawBlinkingEye(484, 594, 24 * sc, 24 * sc, blinkScale, gazeX, gazeY, "round");
      drawBlinkingEye(596, 594, 24 * sc, 24 * sc, blinkScale, gazeX, gazeY, "round");
    } else if (e === "twin_almond_slit") {
      drawBlinkingEye(464, 592, 54 * sc, 28 * sc, blinkScale, gazeX * 1.6, gazeY, "slit");
      drawBlinkingEye(616, 592, 54 * sc, 28 * sc, blinkScale, gazeX * 1.6, gazeY, "slit");
    } else if (e === "cyclops_giant") {
      drawBlinkingEye(CX, 594, 78 * sc, 40 * sc, blinkScale, gazeX * 2.1, gazeY, "almond");
    } else if (e === "quad_spider") {
      drawBlinkingEye(476, 574, 24 * sc, 24 * sc, blinkScale, gazeX, gazeY, "round");
      drawBlinkingEye(604, 574, 24 * sc, 24 * sc, blinkScale, gazeX, gazeY, "round");
      drawBlinkingEye(446, 622, 16 * sc, 16 * sc, blinkScale, gazeX * 0.7, gazeY, "round");
      drawBlinkingEye(634, 622, 16 * sc, 16 * sc, blinkScale, gazeX * 0.7, gazeY, "round");
    } else {
      // triple_triangle
      drawBlinkingEye(474, 616, 22 * sc, 22 * sc, blinkScale, gazeX, gazeY, "round");
      drawBlinkingEye(606, 616, 22 * sc, 22 * sc, blinkScale, gazeX, gazeY, "round");
      drawBlinkingEye(CX, 558, 30 * sc, 18 * sc, blinkScale, gazeX * 1.3, gazeY, "almond");
    }
  }

  /* ================================================================
     GENE 1: CROWN / HALO / OCCULT EYE
     ================================================================ */
  function drawCrown(loopU, boilStep, blinkScale) {
    const c = dna.genes.crown;
    const cx = CX;
    const cy = 288;
    const drift = Math.sin(loopU * TAU) * (CFG.motion.staffEyeDriftPx || 5.5);

    // Guaranteed solid stem anchoring every crown flush into the top of the head silhouette
    ctx.fillStyle = P.ink;
    ctx.fillRect(cx - 18, cy + 16, 36, 128);

    if (c === "lotus_eye" || c === "triple_eye_fan") {
      const petals = [
        { ang: -1.16, len: 122, w: 40 },
        { ang: -0.74, len: 146, w: 44 },
        { ang: -0.34, len: 128, w: 38 },
        { ang: 0.34, len: 128, w: 38 },
        { ang: 0.74, len: 146, w: 44 },
        { ang: 1.16, len: 122, w: 40 },
        { ang: Math.PI - 0.56, len: 104, w: 34 },
        { ang: Math.PI + 0.56, len: 104, w: 34 },
        { ang: -1.57, len: 108, w: 44 },
      ];
      for (let i = 0; i < petals.length; i++) {
        const lp = petals[i];
        const jAng = (hash1(i * 19 + boilStep * 3.7) - 0.5) * 0.025;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(lp.ang + jAng);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-lp.w, -lp.len * 0.52, 0, -lp.len);
        ctx.quadraticCurveTo(lp.w, -lp.len * 0.52, 0, 0);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? P.petalA : P.petalB;
        ctx.fill();
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.restore();
      }
      if (c === "triple_eye_fan") {
        drawBlinkingEye(cx - 122, cy + 16, 42, 22, blinkScale, drift * 0.5, 0, "almond");
        drawBlinkingEye(cx + 122, cy + 16, 42, 22, blinkScale, drift * 0.5, 0, "almond");
      }
      drawBlinkingEye(cx, cy, 96, 44, blinkScale, drift, Math.sin(loopU * TAU * 2) * 2, "almond");
    } else if (c === "crescent_orb") {
      // Upward-opening crescent horns inspired by Taking Tiger Mountain staff
      ctx.strokeStyle = P.ink;
      ctx.lineCap = "round";
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.moveTo(cx - 140, cy - 88);
      ctx.bezierCurveTo(cx - 210, cy + 6, cx - 150, cy + 122, cx, cy + 128);
      ctx.bezierCurveTo(cx + 150, cy + 122, cx + 210, cy + 6, cx + 140, cy - 88);
      ctx.stroke();
      drawBlinkingEye(cx, cy - 8, 92, 42, blinkScale, drift, 0, "almond");
    } else if (c === "antler_halo") {
      ctx.strokeStyle = P.ink;
      ctx.lineCap = "round";
      ctx.lineWidth = 14;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 44, cy + 32);
        ctx.bezierCurveTo(cx + side * 120, cy - 30, cx + side * 170, cy - 90, cx + side * 188, cy - 170);
        ctx.moveTo(cx + side * 112, cy - 36);
        ctx.lineTo(cx + side * 98, cy - 134);
        ctx.moveTo(cx + side * 150, cy - 88);
        ctx.lineTo(cx + side * 238, cy - 120);
        ctx.stroke();
        ctx.fillStyle = P.blobSecondary;
        drawOrganicBlob(ctx, cx + side * 188, cy - 170, 14, 14, 0, 2100 + side);
      }
      drawBlinkingEye(cx, cy - 18, 72, 34, blinkScale, drift, 0, "almond");
    } else if (c === "mushroom_spire") {
      const spire = new Path2D(`M ${cx - 88},${cy + 40} C ${cx - 72},${cy - 80} ${cx - 28},${cy - 170} ${cx},${cy - 196} C ${cx + 28},${cy - 170} ${cx + 72},${cy - 80} ${cx + 88},${cy + 40} Z`);
      ctx.fillStyle = P.ink;
      ctx.fill(spire);
      fillWithFlowingBlobs(spire, cy - 196, 236, headBlobs.slice(0, 70), loopU, boilStep, 0);
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 6;
      ctx.stroke(spire);
      drawBlinkingEye(cx, cy - 28, 62, 30, blinkScale, drift * 0.7, 0, "almond");
    } else {
      // beetle_horns
      for (const side of [-1, 1]) {
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 24;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx + side * 42, cy + 44);
        ctx.quadraticCurveTo(cx + side * 172, cy - 18, cx + side * 86, cy - 166);
        ctx.stroke();
        ctx.fillStyle = P.blobPrimary;
        drawOrganicBlob(ctx, cx + side * 86, cy - 166, 16, 16, 0, 2200 + side);
      }
      drawBlinkingEye(cx, cy - 14, 78, 36, blinkScale, drift, 0, "almond");
    }
  }

  /* ================================================================
     EXACT TAKING TIGER MOUNTAIN 4-PATTERN RENDERER (Zero raster pixels!)
     1. Coat blotches flowing downward (80% peach / 20% peachShadow on ink) + shaggy fringe
     2. Optional warped lower-garment checkerboard (NEVER a floor!)
     3. Boiling knitted scarf/collar (solid peach + ink hatch boil)
     4. Inverted speckled hat/crown (solid peach + boiling ink flecks)
     ================================================================ */
  function drawTtmCheckerOverlay(clipPath, bounds, loopU) {
    ctx.save();
    ctx.clip(clipPath, "evenodd");
    const bx = bounds ? bounds.minX - 80 : 0;
    const by = bounds ? bounds.maxY - 420 : 1480;
    const bw = bounds ? (bounds.maxX - bounds.minX) + 160 : W;
    ctx.fillStyle = P.ink;
    ctx.fillRect(bx, by - 40, bw, 520);

    const cellW = 74;
    const cellH = 62;
    // Exact seamless 15s diagonal down-left slide (-2*cellW X, +6*cellH Y)
    const offX = ((loopU * -cellW * 2) % (cellW * 2) + cellW * 2) % (cellW * 2);
    const offY = ((loopU * cellH * 6) % (cellH * 2) + cellH * 2) % (cellH * 2);
    const cols = Math.ceil(bw / cellW) + 5;

    ctx.fillStyle = P.peach;
    for (let row = -2; row < 10; row++) {
      const yBase = by + row * cellH + offY - cellH * 2;
      const rowSkew = Math.sin(loopU * TAU * 2 + row * 0.9) * (CFG.motion.pantsWaveAmp || 8);
      for (let col = -2; col < cols; col++) {
        if ((row + col) % 2 !== 0) continue;
        const xBase = bx + col * cellW + offX - cellW * 2 + rowSkew - row * 10;
        const tilt = 6 + Math.sin(col * 1.1 + row) * 3;
        ctx.beginPath();
        ctx.moveTo(xBase + tilt, yBase);
        ctx.lineTo(xBase + cellW - 4 + tilt, yBase + 2);
        ctx.lineTo(xBase + cellW - 6, yBase + cellH - 3);
        ctx.lineTo(xBase - 2, yBase + cellH - 1);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTtmKnitOverlay(clipPath, bounds, loopU, boilStep) {
    ctx.save();
    ctx.clip(clipPath, "evenodd");
    const bx = bounds ? bounds.minX - 20 : 0;
    const by = bounds ? bounds.minY - 20 : 0;
    const bw = bounds ? (bounds.maxX - bounds.minX) + 40 : W;
    const bh = bounds ? (bounds.maxY - bounds.minY) + 40 : H;
    ctx.fillStyle = P.peach;
    ctx.fillRect(bx, by, bw, bh);

    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    const stepX = CFG.density.stitchStepX || 30;
    const stepY = CFG.density.stitchStepY || 22;
    const boilAmp = CFG.motion.scarfBoilAmp || 2.8;
    let si = 0;
    for (let y = by; y < by + bh; y += stepY) {
      for (let x = bx; x < bx + bw; x += stepX) {
        si++;
        const jx = (hash1(si * 6.1 + boilStep * 6.1) - 0.5) * boilAmp;
        const jy = (hash1(si * 8.9 + boilStep * 8.9) - 0.5) * boilAmp;
        const a = Math.sin(y * 0.015 + si * 0.37) * 0.72 + Math.sin(loopU * TAU * 2 + si * 0.4) * 0.15;
        const len = 11 + (si % 4) * 3.5;
        ctx.moveTo(x + jx, y + jy);
        ctx.lineTo(x + jx + Math.cos(a) * len, y + jy + Math.sin(a) * len);
      }
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "round";
    ctx.stroke(clipPath);
  }

  function drawTtmHatOverlay(clipPath, loopU, boilStep) {
    ctx.fillStyle = P.peach;
    ctx.fill(clipPath, "evenodd");
    ctx.save();
    ctx.clip(clipPath, "evenodd");
    ctx.fillStyle = P.ink;
    const boilAmp = CFG.motion.hatDotBoilAmp || 2.0;
    for (let i = 0; i < hatSpeckDots.length; i++) {
      const d = hatSpeckDots[i];
      const jx = (hash1(d.seed + boilStep * 3.7) - 0.5) * boilAmp;
      const jy = (hash1(d.seed + boilStep * 6.3) - 0.5) * boilAmp;
      const driftY = Math.sin(loopU * TAU + d.ph) * 2.2;
      drawOrganicBlob(ctx, d.x + jx, d.y + jy + driftY, d.rx, d.ry, d.rot, d.seed);
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.74;
    ctx.stroke(clipPath);
    ctx.restore();
  }

  function drawTtmAlmondEye(ex, ey, w, h, blinkScale, driftX, driftY) {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(1, blinkScale);
    ctx.translate(-ex, -ey);
    drawAlmond(ex, ey, w, h);
    ctx.fillStyle = P.eyeSclera;
    ctx.fill();
    ctx.save();
    drawAlmond(ex, ey, w, h);
    ctx.clip();
    const ir = h * 0.55;
    ctx.fillStyle = P.eyeIris;
    ctx.beginPath();
    ctx.arc(ex + driftX, ey + driftY, ir, 0, TAU);
    ctx.fill();
    ctx.fillStyle = P.ink;
    drawOrganicBlob(ctx, ex + driftX, ey + driftY, ir * 0.76, ir * 0.73, 0.2, 512);
    ctx.restore();
    drawAlmond(ex, ey, w, h);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }

  function drawCustomContourCreature(loopU, boilStep, blinkScale) {
    const bounds = customContour.bounds || { minX: 40, maxX: 1040, minY: 40, maxY: 1920 };
    const bodyP2d = new Path2D(customContour.svgPath);

    // 1. Solid ink cloak/body/staff + downward-flowing tonal blotches (80% peach / 20% peachShadow)
    ctx.fillStyle = P.ink;
    ctx.fill(bodyP2d, "evenodd");
    ctx.save();
    ctx.clip(bodyP2d, "evenodd");
    const spanY = H + 120;
    const flowY = loopU * LOOP * (CFG.motion.coatFlowSpeedY || 42); // exact 630px = 21 * 30px
    for (let i = 0; i < coatColBlobs.length; i++) {
      const d = coatColBlobs[i];
      const yWrap = (d.y0 + flowY) % spanY;
      const y = -60 + yWrap;
      const drapeX = d.baseX + (yWrap / spanY) * 90 * d.fan;
      const waveX = Math.sin(loopU * TAU * 2 + y * (CFG.motion.coatWaveFreq || 0.011) + d.ph) * (CFG.motion.coatWaveAmpX || 5.5);
      const boilX = (hash1(d.seed + boilStep * 7.1) - 0.5) * 2.2;
      const boilY = (hash1(d.seed + boilStep * 11.3) - 0.5) * 2.2;
      const pulse = 1 + 0.1 * Math.sin(loopU * TAU * 3 + d.ph);
      ctx.fillStyle = d.warm > 0.8 ? P.peachShadow : P.peach;
      drawOrganicBlob(ctx, drapeX + waveX + boilX, y + boilY, d.rx * pulse, d.ry * pulse, d.rot, d.seed);
    }
    ctx.restore();

    // Shaggy hand-inked fringe strokes around dark cloak perimeter
    const fringe = customContour.fringeEdges || [];
    if (fringe.length > 0) {
      ctx.strokeStyle = P.ink;
      ctx.lineCap = "round";
      for (let i = 0; i < fringe.length; i++) {
        const f = fringe[i];
        const len = 10 + (i % 4) * 3.5;
        const sway = Math.sin(loopU * TAU * 2 + i * 0.7) * 2.0;
        ctx.lineWidth = 2.8 + (i % 3) * 0.9;
        ctx.beginPath();
        ctx.moveTo(f.x - f.nx * 2, f.y - f.ny * 2);
        ctx.lineTo(f.x + f.nx * len + sway, f.y + f.ny * len);
        ctx.stroke();
      }
    }

    // 2. Optional warped lower-garment/trousers checkerboard INSIDE figure ONLY (never a floor!)
    if (customContour.checkerPath && customContour.checkerPath.length > 10) {
      const chkP2d = new Path2D(customContour.checkerPath);
      drawTtmCheckerOverlay(chkP2d, bounds, loopU);
    }

    // 3. Boiling knitted scarf/collar/gloves OR fallback curved scarf sash if model emitted no red/yellow
    const hasKnit = customContour.knitPath && customContour.knitPath.length > 10;
    const hasHat = customContour.hatPath && customContour.hatPath.length > 10;
    if (hasKnit) {
      drawTtmKnitOverlay(new Path2D(customContour.knitPath), bounds, loopU, boilStep);
    } else if (!hasHat) {
      const sy = bounds.minY + (bounds.maxY - bounds.minY) * 0.34;
      const sash = new Path2D(`M ${bounds.minX - 20},${sy - 28} Q ${CX},${sy + 68} ${bounds.maxX + 20},${sy - 28} L ${bounds.maxX + 20},${sy + 72} Q ${CX},${sy + 148} ${bounds.minX - 20},${sy + 72} Z`);
      ctx.save();
      ctx.clip(bodyP2d, "evenodd");
      drawTtmKnitOverlay(sash, bounds, loopU, boilStep);
      ctx.restore();
    }

    // 4. Inverted speckled witch hat / folk mask / crown (exact peach + boiling ink flecks)
    if (hasHat) {
      drawTtmHatOverlay(new Path2D(customContour.hatPath), loopU, boilStep);
      ctx.save();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      ctx.stroke(new Path2D(customContour.hatPath));
      ctx.restore();
    }

    // 5. Crisp dark hood void & peeking face eyes (under yellow hat brim) + focal occult almond eye
    const driftX = Math.sin(loopU * TAU) * (CFG.motion.staffEyeDriftPx || 5.5);
    const driftY = Math.cos(loopU * TAU) * 2.0;

    if (customContour.hoodEyes && customContour.hoodEyes.length === 2) {
      const mx = (customContour.hoodEyes[0].x + customContour.hoodEyes[1].x) * 0.5;
      const my = (customContour.hoodEyes[0].y + customContour.hoodEyes[1].y) * 0.5;
      ctx.fillStyle = P.ink;
      ctx.beginPath();
      ctx.ellipse(mx, my + 8, 86, 62, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = P.faceEyes;
      const eh = Math.max(0.9, 5.2 * blinkScale);
      for (const he of customContour.hoodEyes) {
        ctx.beginPath();
        ctx.ellipse(he.x, he.y, 9.5, eh, 0.04, 0, TAU);
        ctx.fill();
      }
    }

    const eyes = customContour.eyes || [];
    if (eyes.length === 1) {
      drawTtmAlmondEye(eyes[0].x, eyes[0].y, 124, 54, blinkScale, driftX, driftY);
    } else if (eyes.length >= 2) {
      const mx = (eyes[0].x + eyes[1].x) * 0.5;
      const my = (eyes[0].y + eyes[1].y) * 0.5;
      ctx.fillStyle = P.ink;
      ctx.beginPath();
      ctx.ellipse(mx, my, 88, 56, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = P.faceEyes;
      const eh = Math.max(1.2, 6.2 * blinkScale);
      for (const e of eyes.slice(0, 2)) {
        ctx.beginPath();
        ctx.ellipse(e.x, e.y, 11.5, eh, 0.04, 0, TAU);
        ctx.fill();
      }
    }
  }

  /* ---------- Master render frame ---------- */
  function renderAtSec(rawSec) {
    const T = (((Number(rawSec) || 0) * speed) % LOOP + LOOP) % LOOP;
    const loopU = T / LOOP;
    const boilStep = Math.floor(T * CFG.timing.boilFps);

    const breathWave = Math.sin(loopU * TAU * (LOOP / CFG.timing.figureBreatheSec));
    const sway = easeInOutSine((breathWave + 1) * 0.5) * 2 - 1;

    const blinkCycle = T % CFG.timing.blinkIntervalSec;
    let blinkScale = 1.0;
    if (blinkCycle > CFG.timing.blinkIntervalSec - CFG.timing.blinkDurationSec) {
      const b = (blinkCycle - (CFG.timing.blinkIntervalSec - CFG.timing.blinkDurationSec)) / CFG.timing.blinkDurationSec;
      blinkScale = Math.max(0.1, Math.abs(Math.cos(b * Math.PI)));
    }

    // 1. Clean edge-to-edge Taking Tiger Mountain risograph paper backdrop ONLY
    ctx.drawImage(bgCanvas, 0, 0);

    // 2. Full-bleed surreal figure with near-imperceptible breathing sway (NO floor, NO sky dots, NO ferns!)
    if (customContour && customContour.svgPath) {
      ctx.save();
      ctx.translate(CX, H);
      ctx.rotate(sway * CFG.motion.figureSwayRad);
      ctx.translate(-CX, -H);
      ctx.translate(sway * CFG.motion.figureSwayPx, Math.sin(loopU * TAU * 2) * 1.5);
      drawCustomContourCreature(loopU, boilStep, blinkScale);
      ctx.restore();
    } else {
      // Procedural fallback strictly in Taking Tiger Mountain palette (no floor bar!)
      ctx.save();
      ctx.translate(CX, H);
      ctx.rotate(sway * CFG.motion.figureSwayRad);
      ctx.translate(-CX, -H);
      ctx.translate(sway * CFG.motion.figureSwayPx, Math.sin(loopU * TAU * 2) * 1.5);
      drawAppendages(loopU, boilStep);
      drawCollarAndTorso(loopU, boilStep);
      drawHead(loopU, boilStep);
      drawFaceEyes(loopU, blinkScale);
      drawCrown(loopU, boilStep, blinkScale);
      ctx.restore();
    }
  }

  /* ---------- Controls & Animation Loop ---------- */
  let rafId = null;
  let paused = stillMode || isHeadless;
  let startTime = performance.now();
  let lastElapsed = stillMode ? 4200 : 0;

  const btnPlay = document.getElementById("btn-play");
  const btnNew = document.getElementById("btn-new");
  const btnPalette = document.getElementById("btn-palette");
  const dnaBadge = document.getElementById("dna-badge");

  function syncHud() {
    if (btnPlay) {
      btnPlay.textContent = paused ? "Play" : "Pause";
      btnPlay.setAttribute("aria-pressed", String(paused));
    }
    if (btnPalette) btnPalette.textContent = `Palette: ${P.name}`;
    if (dnaBadge) dnaBadge.textContent = `${dna.archetypeName || dna.dnaCode} · ${dna.musicStyle}`;
    const stageEl = document.querySelector(".stage");
    if (stageEl) stageEl.style.background = P.bg;
  }

  function applySeed(nextSeed, explicitPalette = undefined, explicitMusic = undefined) {
    customContour = null;
    dna = window.buildCreatureDNA(nextSeed, { palette: explicitPalette, music: explicitMusic });
    P = getPalette(dna.paletteKey);
    rebuildBackgroundCache();
    rebuildProceduralTextures();
    syncHud();
    renderAtSec(lastElapsed / 1000);
    return dna;
  }

  function cyclePalette() {
    const order = Object.keys(CFG.palettes);
    const nextKey = order[(order.indexOf(dna.paletteKey) + 1) % order.length];
    dna.paletteKey = nextKey;
    P = getPalette(nextKey);
    rebuildBackgroundCache();
    syncHud();
    renderAtSec(lastElapsed / 1000);
  }

  function tick(now) {
    if (paused) return;
    lastElapsed = now - startTime;
    renderAtSec(lastElapsed / 1000);
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    paused = false;
    startTime = performance.now() - lastElapsed;
    syncHud();
    rafId = requestAnimationFrame(tick);
  }

  function pause() {
    paused = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    syncHud();
  }

  if (btnPlay) btnPlay.addEventListener("click", () => (paused ? start() : pause()));
  if (btnNew) btnNew.addEventListener("click", () => applySeed(dna.seed + 7919));
  if (btnPalette) btnPalette.addEventListener("click", cyclePalette);
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      paused ? start() : pause();
    } else if (e.key === "n" || e.key === "N") {
      applySeed(dna.seed + 7919);
    } else if (e.key === "p" || e.key === "P") {
      cyclePalette();
    }
  });

  // Expose deterministic headless stepper for export_reel.mjs & optional CF contour hook
  window.__SCENE__ = {
    isReady: true,
    duration: LOOP,
    seek: (timeSec) => {
      pause();
      lastElapsed = (Number(timeSec) || 0) * 1000;
      renderAtSec(timeSec);
      return Number(timeSec) || 0;
    },
    setSeed: (s, pal = undefined, mus = undefined) => applySeed(s, pal, mus),
    setPalette: (key) => {
      if (!CFG.palettes[key]) return;
      dna.paletteKey = key;
      P = getPalette(key);
      rebuildBackgroundCache();
      syncHud();
      renderAtSec(lastElapsed / 1000);
    },
    setCustomContour: (svgOrObj, eyes = []) => {
      if (svgOrObj && typeof svgOrObj === "object") {
        customContour = svgOrObj;
      } else {
        customContour = { svgPath: svgOrObj, eyes };
      }
      renderAtSec(lastElapsed / 1000);
    },
    getMeta: () => ({ ...dna }),
  };

  rebuildBackgroundCache();
  rebuildProceduralTextures();
  syncHud();
  renderAtSec(lastElapsed / 1000);
  if (!stillMode && !isHeadless) rafId = requestAnimationFrame(tick);
})();
