/**
 * Deterministic Headless MP4 Exporter for @monolith_signal Risograph Creature Engine
 * Supports:
 *   --seed <int> --palette <id|auto> --music <style|auto> --duration <sec> --fps <int>
 *   --use-cf-ref (optional Cloudflare contour-only hook; falls back gracefully)
 *   --gallery <path.jpg> (renders 6 consecutive daily seeds to stress-test DNA diversity)
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { synthesizeTrackWav } from './music_synth.mjs';
import { fetchCloudflareContour } from './cf_silhouette.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    const fallbackPkg = path.resolve(__dirname, '..', 'creative-motion-lab', 'package.json');
    const req = createRequire(fallbackPkg);
    return req('playwright');
  }
}

function locateFFmpeg() {
  const candidates = [
    process.env.FFMPEG_BIN,
    '/Users/ganeshgovalkar/miniforge3/envs/reels/bin/ffmpeg',
    '/opt/homebrew/bin/ffmpeg',
    '/usr/local/bin/ffmpeg',
    '/usr/bin/ffmpeg',
  ].filter(Boolean);
  try {
    const fromPath = execFileSync('which', ['ffmpeg'], { encoding: 'utf8' }).trim();
    if (fromPath) candidates.unshift(fromPath);
  } catch { /* ignore */ }
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('FFmpeg not found. Set FFMPEG_BIN or install ffmpeg.');
  return found;
}

function locateChromium(chromium) {
  try {
    const p = chromium.executablePath();
    if (p && fs.existsSync(p)) return p;
  } catch { /* ignore */ }
  const home = os.homedir();
  for (const root of [path.join(home, 'Library', 'Caches', 'ms-playwright'), path.join(home, '.cache', 'ms-playwright')]) {
    if (!fs.existsSync(root)) continue;
    const dirs = fs.readdirSync(root).filter((d) => d.startsWith('chromium-')).sort().reverse();
    for (const d of dirs) {
      for (const rel of [
        'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
        'chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
        'chrome-linux/chrome',
      ]) {
        const bin = path.join(root, d, rel);
        if (fs.existsSync(bin)) return bin;
      }
    }
  }
  return undefined;
}

function parseArgs(argv) {
  const opts = {
    seed: 20261230,
    palette: 'auto',
    music: 'auto',
    duration: 15,
    fps: 30,
    useCfRef: ['1', 'true', 'yes', 'on'].includes(String(process.env.USE_CLOUDFLARE_REF || '').trim().toLowerCase()),
    out: null,
    cover: null,
    qaStrip: null,
    regionProof: null,
    manifest: null,
    gallery: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--seed') opts.seed = Number(next()) || 20261230;
    else if (a === '--palette') opts.palette = next() || 'auto';
    else if (a === '--music') opts.music = next() || 'auto';
    else if (a === '--duration') opts.duration = Number(next()) || 15;
    else if (a === '--fps') opts.fps = Number(next()) || 30;
    else if (a === '--use-cf-ref') opts.useCfRef = true;
    else if (a === '--out') opts.out = next();
    else if (a === '--cover') opts.cover = next();
    else if (a === '--qa-strip') opts.qaStrip = next();
    else if (a === '--region-proof') opts.regionProof = next();
    else if (a === '--manifest') opts.manifest = next();
    else if (a === '--gallery') opts.gallery = next();
  }
  return opts;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function startServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      let rel = decodeURIComponent(u.pathname);
      if (rel === '/') rel = '/index.html';
      const full = path.join(rootDir, rel);
      if (!full.startsWith(rootDir) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function writeChunk(stream, chunk) {
  return new Promise((resolve, reject) => {
    if (stream.write(chunk, (e) => e && reject(e))) resolve();
    else stream.once('drain', resolve);
  });
}

async function buildContactSheet(page, items, outPath, cols = items.length) {
  const rows = Math.ceil(items.length / cols);
  const b64 = await page.evaluate(async ({ frames, nCols, nRows }) => {
    const tw = 360;
    const th = 640;
    const c = document.createElement('canvas');
    c.width = tw * nCols;
    c.height = th * nRows;
    const g = c.getContext('2d');
    g.fillStyle = '#0E153A';
    g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < frames.length; i++) {
      const im = new Image();
      await new Promise((r) => { im.onload = r; im.src = `data:image/png;base64,${frames[i].b64}`; });
      const x = (i % nCols) * tw;
      const y = Math.floor(i / nCols) * th;
      g.drawImage(im, x, y, tw, th);
      g.fillStyle = 'rgba(14, 21, 58, 0.90)';
      g.fillRect(x + 10, y + 10, tw - 20, 34);
      g.fillStyle = '#FFD426';
      g.font = '600 13px monospace';
      g.fillText(frames[i].label, x + 18, y + 32);
    }
    return c.toDataURL('image/jpeg', 0.92).split(',')[1];
  }, { frames: items, nCols: cols, nRows: rows });
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { chromium } = await loadPlaywright();
  const exePath = locateChromium(chromium);
  const { server, port } = await startServer(__dirname);
  const browser = await chromium.launch({
    headless: true,
    ...(exePath ? { executablePath: exePath } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const wavPath = path.join(os.tmpdir(), `riso_audio_${opts.seed}_${Date.now()}.wav`);

  try {
    const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.error('[PageError]', e.message));

    const query = new URLSearchParams({ headless: '1', seed: String(opts.seed) });
    if (opts.palette !== 'auto') query.set('palette', opts.palette);
    if (opts.music !== 'auto') query.set('music', opts.music);

    await page.goto(`http://127.0.0.1:${port}/index.html?${query.toString()}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__SCENE__ && window.__SCENE__.isReady), null, { timeout: 15000 });

    if (opts.gallery) {
      const seeds = [20261230, 20261231, 20270101, 20270102, 20270103, 20270104];
      const frames = [];
      for (const sd of seeds) {
        const meta = await page.evaluate((s) => {
          const m = window.__SCENE__.setSeed(s);
          window.__SCENE__.seek(2.4);
          return m;
        }, sd);
        let srcTag = 'DNA';
        if (opts.useCfRef) {
          const cfContour = await fetchCloudflareContour(page, meta.cfPrompt, meta.seed);
          if (cfContour) {
            await page.evaluate((c) => {
              window.__SCENE__.setCustomContour(c);
              window.__SCENE__.seek(2.4);
            }, cfContour);
            srcTag = 'CF';
          }
        }
        const png = await page.screenshot({ type: 'png', omitBackground: false });
        frames.push({ b64: png.toString('base64'), label: `${meta.archetypeName} · ${meta.musicStyle}` });
        console.log(`Gallery seed ${sd} [${srcTag}]: ${meta.archetypeName} [${meta.paletteKey}] (${meta.musicStyle})`);
      }
      const galleryOut = path.resolve(process.cwd(), opts.gallery);
      await buildContactSheet(page, frames, galleryOut, 3);
      console.log(`GALLERY SAVED: ${galleryOut}`);
      return;
    }

    let meta = await page.evaluate(() => window.__SCENE__.getMeta());
    let contourSource = 'procedural-dna';

    if (opts.useCfRef) {
      const cfContour = await fetchCloudflareContour(page, meta.cfPrompt, meta.seed);
      if (cfContour) {
        contourSource = 'cloudflare-contour';
        await page.evaluate((c) => window.__SCENE__.setCustomContour(c), cfContour);
      }
    }

    if (opts.regionProof) {
      const regions = await page.evaluate(() => window.__SCENE__.getRegionsSummary());
      const proofFrames = [];
      await page.evaluate(() => window.__SCENE__.seek(2.4));
      for (const r of regions) {
        await page.evaluate((rid) => window.__SCENE__.setSoloRegion(rid), r.id);
        const png = await page.screenshot({ type: 'png', omitBackground: false });
        proofFrames.push({ b64: png.toString('base64'), label: `${r.label} · ${r.pattern} (${r.physicsMode})` });
      }
      await page.evaluate(() => window.__SCENE__.setSoloRegion(null));
      const fullPng = await page.screenshot({ type: 'png', omitBackground: false });
      proofFrames.push({ b64: fullPng.toString('base64'), label: `Full Composite (${regions.length} regions)` });
      await buildContactSheet(page, proofFrames, path.resolve(process.cwd(), opts.regionProof), 4);
      console.log(`REGION PROOF SAVED: ${path.resolve(process.cwd(), opts.regionProof)}`);
    }

    const ffmpegBin = locateFFmpeg();
    const outPath = path.resolve(process.cwd(), opts.out || path.join(__dirname, 'exports', `riso_${meta.seed}_1080x1920.mp4`));
    fs.mkdirSync(path.dirname(outPath), { recursive: true });

    const audioStats = synthesizeTrackWav(wavPath, {
      style: opts.music !== 'auto' ? opts.music : meta.musicStyle,
      seed: meta.seed,
      durationSec: opts.duration,
      bpm: meta.bpm,
    });

    const totalFrames = Math.round(opts.duration * opts.fps);
    const ffProc = spawn(ffmpegBin, [
      '-y',
      '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(opts.fps), '-i', '-',
      '-i', wavPath,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(opts.fps),
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
      outPath,
    ], { stdio: ['pipe', 'ignore', 'pipe'] });

    let ffErr = '';
    ffProc.stderr.on('data', (c) => { ffErr += c.toString(); });

    const qaIdx = new Set([0.04, 0.325, 0.62, 0.90].map((f) => Math.min(totalFrames - 1, Math.floor(f * totalFrames))));
    const coverIdx = Math.min(totalFrames - 1, Math.floor(0.22 * totalFrames));
    const qaFrames = [];
    const t0 = Date.now();

    for (let f = 0; f < totalFrames; f++) {
      const ts = f / opts.fps;
      await page.evaluate((t) => window.__SCENE__.seek(t), ts);
      const png = await page.screenshot({ type: 'png', omitBackground: false });
      await writeChunk(ffProc.stdin, png);

      if (opts.cover && f === coverIdx) {
        fs.mkdirSync(path.dirname(path.resolve(process.cwd(), opts.cover)), { recursive: true });
        fs.writeFileSync(path.resolve(process.cwd(), opts.cover), png);
      }
      if (opts.qaStrip && qaIdx.has(f)) {
        qaFrames.push({ b64: png.toString('base64'), label: `t=${ts.toFixed(2)}s · ${meta.dnaCode}` });
      }
      if ((f + 1) % 90 === 0 || f === totalFrames - 1) {
        console.log(`Frame ${f + 1}/${totalFrames} (t=${ts.toFixed(2)}s) [${((Date.now() - t0) / 1000).toFixed(1)}s]`);
      }
    }

    ffProc.stdin.end();
    const code = await new Promise((res) => ffProc.on('close', res));
    if (code !== 0) throw new Error(`FFmpeg failed (${code}):\n${ffErr.slice(-600)}`);

    if (opts.qaStrip && qaFrames.length > 0) {
      await buildContactSheet(page, qaFrames, path.resolve(process.cwd(), opts.qaStrip), qaFrames.length);
    }

    const sizeMb = +(fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
    const regionsSummary = await page.evaluate(() => window.__SCENE__.getRegionsSummary());
    const patternConflicts = await page.evaluate(() => (window.__SCENE__.getPatternConflicts ? window.__SCENE__.getPatternConflicts() : []));
    if (patternConflicts.length > 0) {
      console.warn(`[PATTERN CONFLICT WARNING] ${patternConflicts.length} conflict(s):`, JSON.stringify(patternConflicts));
    }
    const result = {
      generator: 'risograph-region-engine',
      archetype: meta.archetype,
      archetypeName: meta.archetypeName,
      contourSource,
      patternConflictsCount: patternConflicts.length,
      regionsSummary,
      seed: meta.seed,
      dnaCode: meta.dnaCode,
      genes: meta.genes,
      palette: meta.paletteKey,
      musicStyle: audioStats.style,
      bpm: audioStats.bpm,
      audioRootHz: audioStats.rootHz,
      audioRmsDb: audioStats.rmsDb,
      audioPeakDb: audioStats.peakDb,
      duration_s: opts.duration,
      fps: opts.fps,
      caption: meta.caption,
      ai_label: 'OFF',
      mp4_path: outPath,
      cover_path: opts.cover ? path.resolve(process.cwd(), opts.cover) : null,
      qa_path: opts.qaStrip ? path.resolve(process.cwd(), opts.qaStrip) : null,
      size_mb: sizeMb,
    };

    if (opts.manifest) {
      const mOut = path.resolve(process.cwd(), opts.manifest);
      fs.mkdirSync(path.dirname(mOut), { recursive: true });
      fs.writeFileSync(mOut, JSON.stringify(result, null, 2));
    }

    console.log(JSON.stringify(result, null, 2));
  } finally {
    if (fs.existsSync(wavPath)) try { fs.unlinkSync(wavPath); } catch { /* ignore */ }
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[RISO EXPORT FAILED]', err);
  process.exit(1);
});
