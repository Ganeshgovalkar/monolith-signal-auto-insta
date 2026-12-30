/* Modular Region-Aware Canvas 2D Engine for @monolith_signal
   Every character surface (Hat, Face/Mask, Collar/Tie, Coat/Shirt, Trousers, Accessory)
   has its own:
   - Shape mask ("evenodd" clip — zero spillover across neighbouring surfaces)
   - Assigned pattern from 16 handmade families (modules/patterns.js)
   - Local animation behaviour from 6 behaviours (modules/animationBehaviours.js)
   - Independent physics settings with global inheritance (modules/physics.js)
   - Separate 10 FPS boiling outline & fringe animation */

import { hash1, drawAlmond, drawOrganicPoly, TAU } from './modules/rng.js';
import { DEFAULT_GLOBAL_PHYSICS, PHYSICS_MODES } from './modules/physics.js';
import { ANIMATION_BEHAVIOURS, computeClocks } from './modules/animationBehaviours.js';
import { PATTERN_FAMILIES } from './modules/patterns.js';
import { renderRegionSurface } from './modules/masking.js';
import { buildProceduralCharacter } from './modules/proceduralCharacter.js';

const CFG = window.SCENE_CONFIG;
if (!CFG || !window.buildCreatureDNA) {
  throw new Error('Missing SCENE_CONFIG or buildCreatureDNA.');
}

const params = new URLSearchParams(window.location.search);
const seedInit = (parseInt(params.get('seed') || '20261230', 10) || 20261230) >>> 0;
const palOverride = CFG.palettes[params.get('palette')] ? params.get('palette') : undefined;
const musicOverride = params.get('music') || undefined;
const speedMul = Math.min(3, Math.max(0.1, parseFloat(params.get('speed') || '1') || 1));
const isHeadless = params.get('headless') === '1' || params.get('headless') === 'true';
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const stillMode = params.get('still') === '1' || (reducedMotion && !isHeadless);
const hideHud = params.get('hud') === '0' || isHeadless;

if (isHeadless) document.body.classList.add('headless');
if (hideHud) document.body.classList.add('no-hud');

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d', { alpha: false });
const W = CFG.canvas.width;
const H = CFG.canvas.height;
const LOOP = CFG.timing.loopDurationSec || 15;

/* ---------- State ---------- */
let dna = window.buildCreatureDNA(seedInit, { palette: palOverride, music: musicOverride });
let P = CFG.palettes[dna.paletteKey] || CFG.palettes[CFG.defaultPalette];
let activeCharacter = buildProceduralCharacter();
let regionConfigs = structuredClone(dna.regionConfigs);
let globalPhysics = { ...DEFAULT_GLOBAL_PHYSICS, ...(CFG.defaultGlobalPhysics || {}) };
let soloRegionId = null;
let selectedRegionId = 'coat_shirt';
let contourSource = 'procedural-6region';

const bgCanvas = document.createElement('canvas');
bgCanvas.width = W;
bgCanvas.height = H;
const bgCtx = bgCanvas.getContext('2d', { alpha: false });

function rebuildBackgroundCache() {
  let s = (dna.seed + 101) >>> 0;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  bgCtx.fillStyle = P.bg;
  bgCtx.fillRect(0, 0, W, H);
  for (let i = 0; i < (CFG.density.bgGrainCount || 12000); i++) {
    const x = r() * W;
    const y = r() * H;
    const rad = 0.55 + r() * 1.45;
    bgCtx.fillStyle = r() > 0.42
      ? `rgba(${P.bgGrainLight}, ${(0.03 + r() * 0.08).toFixed(3)})`
      : `rgba(${P.bgGrainDark}, ${(0.03 + r() * 0.07).toFixed(3)})`;
    bgCtx.fillRect(x, y, rad, rad);
  }
}

function drawSupernaturalEyes(clocks) {
  const blinkCycle = clocks.t % (CFG.timing.blinkIntervalSec || 5.0);
  const bStart = (CFG.timing.blinkIntervalSec || 5.0) - (CFG.timing.blinkDurationSec || 0.22);
  const blinkScale = blinkCycle > bStart
    ? Math.max(0.1, Math.abs(Math.cos(((blinkCycle - bStart) / (CFG.timing.blinkDurationSec || 0.22)) * Math.PI)))
    : 1.0;

  if (activeCharacter.staffEye) {
    const { x: ex, y: ey } = activeCharacter.staffEye;
    const gx = Math.sin(clocks.loopU * TAU) * 5.5;
    const gy = Math.cos(clocks.loopU * TAU) * 2.0;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(1, blinkScale);
    ctx.translate(-ex, -ey);
    drawAlmond(ctx, ex, ey, 118, 52);
    ctx.fillStyle = P.eyeSclera;
    ctx.fill();
    ctx.save();
    drawAlmond(ctx, ex, ey, 118, 52);
    ctx.clip();
    ctx.fillStyle = P.eyeIris;
    ctx.beginPath();
    ctx.arc(ex + gx, ey + gy, 28, 0, TAU);
    ctx.fill();
    ctx.fillStyle = P.ink;
    drawOrganicPoly(ctx, ex + gx, ey + gy, 21, 20, 0.2, 512, 7);
    ctx.fill();
    ctx.restore();
    drawAlmond(ctx, ex, ey, 118, 52);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.restore();
  }

  const eyes = activeCharacter.eyes || [];
  if (eyes.length >= 2) {
    const mx = (eyes[0].x + eyes[1].x) * 0.5;
    const my = (eyes[0].y + eyes[1].y) * 0.5;
    ctx.fillStyle = P.ink;
    ctx.beginPath();
    ctx.ellipse(mx, my, 82, 48, 0, 0, TAU);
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

function renderAtSec(rawSec) {
  const clocks = computeClocks(rawSec * speedMul, LOOP, CFG.timing);
  ctx.drawImage(bgCanvas, 0, 0);

  const regions = activeCharacter.regions || [];
  for (let i = 0; i < regions.length; i++) {
    const reg = regions[i];
    if (soloRegionId && reg.id !== soloRegionId) continue;
    const rCfg = regionConfigs[reg.id] || {
      pattern: 'spots',
      motion: 'breathe',
      density: 65,
      speed: 50,
      inverted: Boolean(reg.defaultInverted),
      outlineBoil: 3.4,
      seedOffset: i * 111,
      physics: { inheritGlobal: true },
    };
    renderRegionSurface(ctx, reg, rCfg, globalPhysics, clocks, P, {
      seed: dna.seed,
      loopSec: LOOP,
      loopSeamless: isHeadless,
    });
  }

  if (!soloRegionId || soloRegionId === 'face_mask') {
    drawSupernaturalEyes(clocks);
  }
}

/* ---------- Animation Loop ---------- */
let rafId = null;
let paused = stillMode || isHeadless;
let startTime = performance.now();
let lastElapsed = stillMode ? 2400 : 0;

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
  if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  syncHud();
}

/* ---------- Character / Seed / Region API ---------- */
function applySeed(nextSeed, explicitPalette = undefined, explicitMusic = undefined) {
  dna = window.buildCreatureDNA(nextSeed, { palette: explicitPalette, music: explicitMusic });
  P = CFG.palettes[dna.paletteKey] || CFG.palettes[CFG.defaultPalette];
  regionConfigs = structuredClone(dna.regionConfigs);
  activeCharacter = buildProceduralCharacter();
  contourSource = 'procedural-6region';
  soloRegionId = null;
  rebuildBackgroundCache();
  syncHud();
  renderAtSec(lastElapsed / 1000);
  return dna;
}

function setCustomContour(contourObj) {
  if (!contourObj || !Array.isArray(contourObj.regions) || contourObj.regions.length === 0) return;
  activeCharacter = contourObj;
  contourSource = 'cloudflare-contour';
  // Apply Cloudflare-detected inversion hints so peach/black folk contrast pops naturally
  for (const reg of contourObj.regions) {
    if (regionConfigs[reg.id] && typeof reg.defaultInverted === 'boolean') {
      regionConfigs[reg.id].inverted = reg.defaultInverted;
    }
  }
  syncHud();
  renderAtSec(lastElapsed / 1000);
}

function randomizeAllPatterns() {
  const nextSeed = dna.seed + 7919;
  const fresh = window.buildCreatureDNA(nextSeed, { palette: dna.paletteKey, music: dna.musicStyle });
  regionConfigs = structuredClone(fresh.regionConfigs);
  syncHud();
  renderAtSec(lastElapsed / 1000);
}

function cyclePalette() {
  const order = Object.keys(CFG.palettes);
  const nextKey = order[(order.indexOf(dna.paletteKey) + 1) % order.length];
  dna.paletteKey = nextKey;
  P = CFG.palettes[nextKey];
  rebuildBackgroundCache();
  syncHud();
  renderAtSec(lastElapsed / 1000);
}

function getRegionsSummary() {
  return (activeCharacter.regions || []).map((r) => {
    const rc = regionConfigs[r.id] || {};
    return {
      id: r.id,
      label: r.label,
      areaRatio: r.areaRatio,
      pattern: rc.pattern,
      motion: rc.motion,
      inverted: Boolean(rc.inverted),
      physicsMode: rc.physics?.inheritGlobal ? `global:${globalPhysics.mode}` : rc.physics?.mode,
    };
  });
}

/* ---------- Interactive Region Surface Inspector HUD ---------- */
const els = {
  btnPlay: document.getElementById('btn-play'),
  btnNew: document.getElementById('btn-new'),
  btnRandPat: document.getElementById('btn-rand-patterns'),
  btnPalette: document.getElementById('btn-palette'),
  dnaBadge: document.getElementById('dna-badge'),
  regionTabs: document.getElementById('region-tabs'),
  chkSolo: document.getElementById('chk-solo'),
  selPattern: document.getElementById('sel-pattern'),
  selMotion: document.getElementById('sel-motion'),
  rngDensity: document.getElementById('rng-density'),
  rngSpeed: document.getElementById('rng-speed'),
  chkInvert: document.getElementById('chk-invert'),
  chkInherit: document.getElementById('chk-inherit'),
  selPhysics: document.getElementById('sel-physics'),
  rngVel: document.getElementById('rng-vel'),
  rngGrav: document.getElementById('rng-grav'),
  rngFric: document.getElementById('rng-fric'),
  rngTurb: document.getElementById('rng-turb'),
  rngBounce: document.getElementById('rng-bounce'),
  valDensity: document.getElementById('val-density'),
  valSpeed: document.getElementById('val-speed'),
  valVel: document.getElementById('val-vel'),
  valGrav: document.getElementById('val-grav'),
  valFric: document.getElementById('val-fric'),
  valTurb: document.getElementById('val-turb'),
  valBounce: document.getElementById('val-bounce'),
};

function populateSelects() {
  if (els.selPattern && els.selPattern.options.length === 0) {
    for (const pf of PATTERN_FAMILIES) {
      const opt = document.createElement('option');
      opt.value = pf.id; opt.textContent = pf.label;
      els.selPattern.appendChild(opt);
    }
  }
  if (els.selMotion && els.selMotion.options.length === 0) {
    for (const m of ANIMATION_BEHAVIOURS) {
      const opt = document.createElement('option');
      opt.value = m.id; opt.textContent = m.label;
      els.selMotion.appendChild(opt);
    }
  }
  if (els.selPhysics && els.selPhysics.options.length === 0) {
    for (const pm of PHYSICS_MODES) {
      const opt = document.createElement('option');
      opt.value = pm.id; opt.textContent = pm.label;
      els.selPhysics.appendChild(opt);
    }
  }
}

function syncHud() {
  populateSelects();
  if (els.btnPlay) {
    els.btnPlay.textContent = paused ? 'Play' : 'Pause';
    els.btnPlay.setAttribute('aria-pressed', String(paused));
  }
  if (els.btnPalette) els.btnPalette.textContent = `Palette: ${P.name}`;
  if (els.dnaBadge) els.dnaBadge.textContent = `${dna.archetypeName || dna.dnaCode} · ${dna.musicStyle}`;
  const stageEl = document.querySelector('.stage');
  if (stageEl) stageEl.style.background = P.bg;

  if (els.regionTabs) {
    els.regionTabs.innerHTML = '';
    for (const reg of (activeCharacter.regions || [])) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tab-btn${reg.id === selectedRegionId ? ' active' : ''}`;
      b.textContent = reg.label;
      b.addEventListener('click', () => {
        selectedRegionId = reg.id;
        if (soloRegionId) soloRegionId = reg.id;
        syncHud();
        renderAtSec(lastElapsed / 1000);
      });
      els.regionTabs.appendChild(b);
    }
  }

  const rc = regionConfigs[selectedRegionId];
  if (!rc) return;
  const pSrc = rc.physics?.inheritGlobal ? globalPhysics : rc.physics;
  if (els.chkSolo) els.chkSolo.checked = soloRegionId === selectedRegionId;
  if (els.selPattern) els.selPattern.value = rc.pattern;
  if (els.selMotion) els.selMotion.value = rc.motion;
  if (els.rngDensity) { els.rngDensity.value = rc.density; els.valDensity.textContent = `${rc.density}%`; }
  if (els.rngSpeed) { els.rngSpeed.value = rc.speed; els.valSpeed.textContent = `${rc.speed}%`; }
  if (els.chkInvert) els.chkInvert.checked = Boolean(rc.inverted);
  if (els.chkInherit) els.chkInherit.checked = Boolean(rc.physics?.inheritGlobal);
  if (els.selPhysics) els.selPhysics.value = pSrc.mode;
  if (els.rngVel) { els.rngVel.value = pSrc.velocity; els.valVel.textContent = `${pSrc.velocity}`; }
  if (els.rngGrav) { els.rngGrav.value = pSrc.gravity; els.valGrav.textContent = `${pSrc.gravity}%`; }
  if (els.rngFric) { els.rngFric.value = pSrc.friction; els.valFric.textContent = `${pSrc.friction}%`; }
  if (els.rngTurb) { els.rngTurb.value = pSrc.turbulence; els.valTurb.textContent = `${pSrc.turbulence}%`; }
  if (els.rngBounce) { els.rngBounce.value = pSrc.bounce; els.valBounce.textContent = `${pSrc.bounce}%`; }
}

function updateSelectedRegion(mutator) {
  const rc = regionConfigs[selectedRegionId];
  if (!rc) return;
  mutator(rc);
  syncHud();
  renderAtSec(lastElapsed / 1000);
}

function updatePhysicsField(key, val) {
  const rc = regionConfigs[selectedRegionId];
  if (!rc) return;
  if (rc.physics.inheritGlobal) globalPhysics[key] = val;
  else rc.physics[key] = val;
  syncHud();
  renderAtSec(lastElapsed / 1000);
}

function wireControls() {
  els.btnPlay?.addEventListener('click', () => (paused ? start() : pause()));
  els.btnNew?.addEventListener('click', () => applySeed(dna.seed + 7919));
  els.btnRandPat?.addEventListener('click', randomizeAllPatterns);
  els.btnPalette?.addEventListener('click', cyclePalette);

  els.chkSolo?.addEventListener('change', (e) => {
    soloRegionId = e.target.checked ? selectedRegionId : null;
    renderAtSec(lastElapsed / 1000);
  });
  els.selPattern?.addEventListener('change', (e) => updateSelectedRegion((rc) => { rc.pattern = e.target.value; }));
  els.selMotion?.addEventListener('change', (e) => updateSelectedRegion((rc) => { rc.motion = e.target.value; }));
  els.rngDensity?.addEventListener('input', (e) => updateSelectedRegion((rc) => { rc.density = Number(e.target.value); }));
  els.rngSpeed?.addEventListener('input', (e) => updateSelectedRegion((rc) => { rc.speed = Number(e.target.value); }));
  els.chkInvert?.addEventListener('change', (e) => updateSelectedRegion((rc) => { rc.inverted = e.target.checked; }));
  els.chkInherit?.addEventListener('change', (e) => updateSelectedRegion((rc) => { rc.physics.inheritGlobal = e.target.checked; }));
  els.selPhysics?.addEventListener('change', (e) => updatePhysicsField('mode', e.target.value));
  els.rngVel?.addEventListener('input', (e) => updatePhysicsField('velocity', Number(e.target.value)));
  els.rngGrav?.addEventListener('input', (e) => updatePhysicsField('gravity', Number(e.target.value)));
  els.rngFric?.addEventListener('input', (e) => updatePhysicsField('friction', Number(e.target.value)));
  els.rngTurb?.addEventListener('input', (e) => updatePhysicsField('turbulence', Number(e.target.value)));
  els.rngBounce?.addEventListener('input', (e) => updatePhysicsField('bounce', Number(e.target.value)));

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.code === 'Space') { e.preventDefault(); paused ? start() : pause(); }
    else if (e.key === 'n' || e.key === 'N') applySeed(dna.seed + 7919);
    else if (e.key === 'r' || e.key === 'R') randomizeAllPatterns();
    else if (e.key === 'p' || e.key === 'P') cyclePalette();
  });
}

/* ---------- Public deterministic API for headless MP4 exporter & tests ---------- */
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
    P = CFG.palettes[key];
    rebuildBackgroundCache();
    syncHud();
    renderAtSec(lastElapsed / 1000);
  },
  setCustomContour,
  setRegionConfig: (regionId, patch = {}) => {
    if (!regionConfigs[regionId]) return;
    regionConfigs[regionId] = {
      ...regionConfigs[regionId],
      ...patch,
      physics: patch.physics ? { ...regionConfigs[regionId].physics, ...patch.physics } : regionConfigs[regionId].physics,
    };
    syncHud();
    renderAtSec(lastElapsed / 1000);
  },
  setGlobalPhysics: (patch = {}) => {
    globalPhysics = { ...globalPhysics, ...patch };
    syncHud();
    renderAtSec(lastElapsed / 1000);
  },
  setSoloRegion: (regionIdOrNull) => {
    soloRegionId = regionIdOrNull || null;
    syncHud();
    renderAtSec(lastElapsed / 1000);
  },
  randomizePatterns: randomizeAllPatterns,
  getRegionsSummary,
  getMeta: () => ({ ...dna, contourSource, regionsSummary: getRegionsSummary() }),
};

wireControls();
rebuildBackgroundCache();
syncHud();
renderAtSec(lastElapsed / 1000);
if (!stillMode && !isHeadless) rafId = requestAnimationFrame(tick);
