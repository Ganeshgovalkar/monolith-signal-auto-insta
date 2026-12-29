/**
 * Zero-Dependency Cloudflare Workers AI 3-Ink Punk-Folk Vector Tracer
 * Uses native 9:16 portrait @cf/black-forest-labs/flux-2-klein-4b (multipart/form-data)
 * with automatic fallback to @cf/black-forest-labs/flux-1-schnell if needed.
 * Segments vermilion-background / pitch-black / warm-peach / supernatural-eye prints
 * into pure mathematical SVG polygons via Marching Squares + 2-pass Chaikin smoothing
 * (zero raster pixels ever rendered):
 *   - bodyPath (pitch black cloak/robe/outlines/staff -> flowing peach blotches on ink + fringe)
 *   - hatPath (upper peach connected components <= 42% height -> inverted peach + boiling ink flecks)
 *   - knitPath (lower peach connected components > 42% height -> peach + boiling ink knit/punk hatch)
 *   - checkerPath (optional lower trouser/hem inside robe on even seeds; NEVER a floor!)
 *   - fringeEdges (outer darkMask samples + outward normals for shaggy hand-inked edges)
 *   - eyes (supernatural glowing eye anchors)
 */

const PORTRAIT_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
const FALLBACK_MODEL = '@cf/black-forest-labs/flux-1-schnell';

async function callPortraitFlux(accountId, apiToken, promptText, model) {
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 32000);
  try {
    const form = new FormData();
    form.append('prompt', promptText);
    form.append('width', '576');
    form.append('height', '1024');
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}` },
      body: form,
      signal: ctrl.signal,
    });
    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    if (!resp.ok) {
      let detail = '';
      try { detail = (await resp.text()).slice(0, 200).replace(/\s+/g, ' '); } catch { /* ignore */ }
      console.warn(`[cf-ref] ${model} HTTP ${resp.status}: ${detail}`);
      return null;
    }
    if (ct.startsWith('image/')) {
      return { b64: Buffer.from(await resp.arrayBuffer()).toString('base64'), mime: ct.split(';')[0] };
    }
    const json = await resp.json();
    const b64 = json?.result?.image;
    if (!b64) return null;
    return { b64, mime: b64.startsWith('iVBOR') ? 'image/png' : 'image/jpeg' };
  } catch (err) {
    console.warn(`[cf-ref] ${model} error: ${err.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callFallbackSchnell(accountId, apiToken, promptText) {
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${FALLBACK_MODEL}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt: promptText, steps: 4 }),
      signal: ctrl.signal,
    });
    if (!resp.ok) {
      console.warn(`[cf-ref] ${FALLBACK_MODEL} HTTP ${resp.status}`);
      return null;
    }
    const json = await resp.json();
    const b64 = json?.result?.image;
    if (!b64) return null;
    return { b64, mime: b64.startsWith('iVBOR') ? 'image/png' : 'image/jpeg' };
  } catch (err) {
    console.warn(`[cf-ref] ${FALLBACK_MODEL} error: ${err.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchCloudflareContour(page, promptText, seed = 20261230) {
  const accountId = process.env.CF_ACCOUNT_ID?.trim();
  const apiToken = process.env.CF_API_TOKEN?.trim();
  const preferredModel = process.env.CF_IMAGE_MODEL?.trim() || PORTRAIT_MODEL;

  if (!accountId || !apiToken) {
    console.log('[cf-ref] Skipped (CF_ACCOUNT_ID / CF_API_TOKEN not configured); using pure procedural fallback.');
    return null;
  }

  let payload = preferredModel.includes('schnell')
    ? await callFallbackSchnell(accountId, apiToken, promptText)
    : await callPortraitFlux(accountId, apiToken, promptText, preferredModel);
  if (!payload && !preferredModel.includes('schnell')) {
    payload = await callFallbackSchnell(accountId, apiToken, promptText);
  }
  if (!payload) return null;

  try {
    const contour = await page.evaluate(async ({ imgB64, imgMime, sd }) => {
      const im = new Image();
      await new Promise((res, rej) => {
        im.onload = res;
        im.onerror = rej;
        im.src = `data:${imgMime};base64,${imgB64}`;
      });

      const maxDim = 280;
      const sc = maxDim / Math.max(im.width || 1, im.height || 1);
      const sw = Math.max(72, Math.round((im.width || 1) * sc));
      const sh = Math.max(72, Math.round((im.height || 1) * sc));

      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#E1461D';
      g.fillRect(0, 0, sw, sh);
      g.drawImage(im, 0, 0, sw, sh);
      const px = g.getImageData(0, 0, sw, sh).data;

      // Compute median background color (bgR, bgG, bgB) from top + upper-left + upper-right borders
      const rs = [], gs = [], bs = [];
      const pushPx = (x, y) => {
        const i = (y * sw + x) * 4;
        rs.push(px[i]); gs.push(px[i + 1]); bs.push(px[i + 2]);
      };
      for (let y = 4; y < Math.min(10, sh - 4); y++) {
        for (let x = 4; x < sw - 4; x++) pushPx(x, y);
      }
      const maxSideY = Math.round(sh * 0.75);
      for (let y = 10; y < maxSideY; y++) {
        for (let x = 4; x < 10; x++) pushPx(x, y);
        for (let x = sw - 11; x < sw - 4; x++) pushPx(x, y);
      }
      const median = (arr) => {
        const s = arr.slice().sort((a, b) => a - b);
        return s[Math.floor(s.length * 0.5)] || 0;
      };
      const bgR = median(rs);
      const bgG = median(gs);
      const bgB = median(bs);
      const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
      const isWhiteBg = bgLum > 218;

      // 1-pixel 0-border padding guarantees every Marching Squares loop closes cleanly
      const pw = sw + 2;
      const ph = sh + 2;
      const darkRaw = new Uint8Array(pw * ph);
      const peachRaw = new Uint8Array(pw * ph);
      const eyeRaw = new Uint8Array(pw * ph);
      const allRaw = new Uint8Array(pw * ph);

      for (let y = 3; y < sh - 3; y++) {
        for (let x = 3; x < sw - 3; x++) {
          const i = (y * sw + x) * 4;
          const r = px[i], gr = px[i + 1], b = px[i + 2];
          const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
          const sat = Math.max(r, gr, b) - Math.min(r, gr, b);
          const bgDist = Math.hypot(r - bgR, gr - bgG, b - bgB);

          // Skip solid vermilion background (and optional soft vermilion-to-pink glow behind hat)
          const isVermilionBg = !isWhiteBg && (
            bgDist < 54 ||
            (r > 195 && (r - b) > 70 && (r - gr) > 72 && lum < 190 && !(b > 140 && gr > 148))
          );
          const isBg = isWhiteBg ? (lum > 205 && sat < 30) : isVermilionBg;
          if (isBg) continue;

          const pi = (y + 1) * pw + (x + 1);
          allRaw[pi] = 1;
          if (lum < 92) {
            darkRaw[pi] = 1;
          } else if (
            (b > 145 && b >= r - 25 && lum > 130) ||
            (lum > 224 && sat < 28)
          ) {
            eyeRaw[pi] = 1;
          } else {
            peachRaw[pi] = 1;
          }
        }
      }

      const despeckle = (src, keepMin = 2) => {
        const out = new Uint8Array(pw * ph);
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            let n = 0;
            n += src[idx - pw - 1] + src[idx - pw] + src[idx - pw + 1];
            n += src[idx - 1] + src[idx + 1];
            n += src[idx + pw - 1] + src[idx + pw] + src[idx + pw + 1];
            out[idx] = src[idx] ? (n >= keepMin ? 1 : 0) : (n >= 6 ? 1 : 0);
          }
        }
        return out;
      };

      const closeMask = (src) => {
        // Morphological close (3x3 dilate then erode) bridges thin hatching cracks into solid print blocks
        const dil = new Uint8Array(pw * ph);
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            dil[idx] = (
              src[idx] || src[idx - 1] || src[idx + 1] ||
              src[idx - pw] || src[idx + pw] ||
              src[idx - pw - 1] || src[idx - pw + 1] || src[idx + pw - 1] || src[idx + pw + 1]
            ) ? 1 : 0;
          }
        }
        const ero = new Uint8Array(pw * ph);
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            ero[idx] = (
              dil[idx] && dil[idx - 1] && dil[idx + 1] &&
              dil[idx - pw] && dil[idx + pw]
            ) ? 1 : 0;
          }
        }
        return ero;
      };

      const darkMask = despeckle(darkRaw, 2);
      const peachMask = closeMask(despeckle(peachRaw, 2));
      const allMask = closeMask(despeckle(allRaw, 2));

      // Compute tight combined bounding box
      let minX = pw, maxX = -1, minY = ph, maxY = -1, allArea = 0;
      for (let y = 1; y < ph - 1; y++) {
        for (let x = 1; x < pw - 1; x++) {
          const idx = y * pw + x;
          if (allMask[idx]) {
            allArea++;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (allArea < 120 || maxX <= minX || maxY <= minY) return null;

      // Split peachMask by connected-component vertical centroid:
      // upper <= 42% height -> hatMask (speckled hat/mask/crown/moon)
      // lower >  42% height -> knitMask (boiling knitted scarf/sleeves/patterned cloth/props)
      const srcW = maxX - minX + 1;
      const srcH = maxY - minY + 1;
      const splitY = minY + srcH * 0.42;
      const hatMask = new Uint8Array(pw * ph);
      const knitMask = new Uint8Array(pw * ph);
      let hatArea = 0, knitArea = 0;
      {
        const seen = new Uint8Array(pw * ph);
        const q = [];
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            if (!peachMask[idx] || seen[idx]) continue;
            const members = [];
            let sumY = 0;
            q.length = 0; q.push(idx); seen[idx] = 1;
            while (q.length) {
              const cur = q.pop();
              const cy = Math.floor(cur / pw);
              members.push(cur);
              sumY += cy;
              for (const n of [cur - 1, cur + 1, cur - pw, cur + pw]) {
                if (n >= 0 && n < pw * ph && peachMask[n] && !seen[n]) {
                  seen[n] = 1; q.push(n);
                }
              }
            }
            if (members.length < 4) continue;
            const avgY = sumY / members.length;
            const target = avgY <= splitY ? hatMask : knitMask;
            for (let k = 0; k < members.length; k++) target[members[k]] = 1;
            if (avgY <= splitY) hatArea += members.length;
            else knitArea += members.length;
          }
        }
      }

      // Full-bleed 9:16 uniform fit (figure fills 94-99% height, bleeding cleanly off bottom edge)
      const targetW = 1040;
      const targetH = 1860;
      const fitMin = Math.min(targetW / srcW, targetH / srcH);
      const fitMax = Math.max(targetW / srcW, targetH / srcH);
      const fit = Math.min(fitMax, fitMin * 1.16);
      const outW = srcW * fit;
      const outH = srcH * fit;
      const offX = 540 - outW * 0.5;
      const offY = Math.max(24, 1920 - outH);
      const mapPt = (gx, gy) => [offX + (gx - minX) * fit, offY + (gy - minY) * fit];

      const chaikin = (pts, passes = 2) => {
        let cur = pts;
        for (let p = 0; p < passes; p++) {
          const next = [];
          const len = cur.length;
          for (let i = 0; i < len; i++) {
            const a = cur[i];
            const b = cur[(i + 1) % len];
            next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
            next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
          }
          cur = next;
        }
        return cur;
      };

      const traceRawLoops = (mask, minVerts) => {
        const ptKey = (x, y) => `${Math.round(x * 2)},${Math.round(y * 2)}`;
        const adj = new Map();
        const addSeg = (ax, ay, bx, by) => {
          const ka = ptKey(ax, ay);
          if (!adj.has(ka)) adj.set(ka, []);
          adj.get(ka).push({ ax, ay, bx, by, kb: ptKey(bx, by), used: false });
        };

        for (let y = 0; y < ph - 1; y++) {
          for (let x = 0; x < pw - 1; x++) {
            const tl = mask[y * pw + x];
            const tr = mask[y * pw + x + 1];
            const br = mask[(y + 1) * pw + x + 1];
            const bl = mask[(y + 1) * pw + x];
            const code = (tl << 3) | (tr << 2) | (br << 1) | bl;
            if (code === 0 || code === 15) continue;
            const top = [x + 0.5, y];
            const right = [x + 1, y + 0.5];
            const bottom = [x + 0.5, y + 1];
            const left = [x, y + 0.5];
            switch (code) {
              case 1:  addSeg(bottom[0], bottom[1], left[0], left[1]); break;
              case 2:  addSeg(right[0], right[1], bottom[0], bottom[1]); break;
              case 3:  addSeg(right[0], right[1], left[0], left[1]); break;
              case 4:  addSeg(top[0], top[1], right[0], right[1]); break;
              case 5:  addSeg(top[0], top[1], left[0], left[1]); addSeg(bottom[0], bottom[1], right[0], right[1]); break;
              case 6:  addSeg(top[0], top[1], bottom[0], bottom[1]); break;
              case 7:  addSeg(top[0], top[1], left[0], left[1]); break;
              case 8:  addSeg(left[0], left[1], top[0], top[1]); break;
              case 9:  addSeg(bottom[0], bottom[1], top[0], top[1]); break;
              case 10: addSeg(left[0], left[1], bottom[0], bottom[1]); addSeg(right[0], right[1], top[0], top[1]); break;
              case 11: addSeg(right[0], right[1], top[0], top[1]); break;
              case 12: addSeg(left[0], left[1], right[0], right[1]); break;
              case 13: addSeg(bottom[0], bottom[1], right[0], right[1]); break;
              case 14: addSeg(left[0], left[1], bottom[0], bottom[1]); break;
            }
          }
        }

        const rawLoops = [];
        const pathParts = [];
        for (const list of adj.values()) {
          for (const startSeg of list) {
            if (startSeg.used) continue;
            const loop = [];
            let cur = startSeg;
            let guard = 0;
            while (cur && !cur.used && guard++ < 28000) {
              cur.used = true;
              loop.push([cur.ax, cur.ay]);
              const nextList = adj.get(cur.kb);
              if (!nextList) break;
              cur = nextList.find((s) => !s.used) || null;
            }
            if (loop.length < minVerts) continue;
            const decimated = loop.length > 220 ? loop.filter((_, idx) => idx % 2 === 0) : loop;
            const smooth = chaikin(decimated, 2);
            const mapped = smooth.map((pt) => mapPt(pt[0], pt[1]));
            rawLoops.push(mapped);
            let dStr = `M ${mapped[0][0].toFixed(1)},${mapped[0][1].toFixed(1)}`;
            for (let k = 1; k < mapped.length; k++) {
              dStr += ` L ${mapped[k][0].toFixed(1)},${mapped[k][1].toFixed(1)}`;
            }
            pathParts.push(dStr + ' Z');
          }
        }
        return { d: pathParts.join(' '), loops: rawLoops };
      };

      const bodyRes = traceRawLoops(darkMask, 14);
      if (!bodyRes.d) return null;

      const hatPath = hatArea >= allArea * 0.01 ? traceRawLoops(hatMask, 8).d : '';
      const knitPath = knitArea >= allArea * 0.01 ? traceRawLoops(knitMask, 8).d : '';

      // Optional warped lower-garment/trousers checkerboard INSIDE robe ONLY on even seeds (NO floor!)
      let checkerPath = '';
      if ((sd % 2) === 0) {
        const cutY = Math.round(minY + srcH * 0.87);
        const lowerMask = new Uint8Array(pw * ph);
        let lowerCnt = 0;
        for (let y = cutY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            const idx = y * pw + x;
            if (darkMask[idx]) { lowerMask[idx] = 1; lowerCnt++; }
          }
        }
        if (lowerCnt >= 60) {
          checkerPath = traceRawLoops(lowerMask, 12).d;
        }
      }

      // Shaggy hand-inked fringe samples along outer darkMask contours
      const fringeEdges = [];
      const sortedLoops = [...bodyRes.loops].sort((a, b) => b.length - a.length);
      const totalPts = sortedLoops.reduce((s, lp) => s + lp.length, 0);
      const stride = Math.max(1, Math.floor(totalPts / 150));
      for (const lp of sortedLoops) {
        if (lp.length < 24) continue;
        for (let i = 0; i < lp.length; i += stride) {
          const prev = lp[(i - 2 + lp.length) % lp.length];
          const cur = lp[i];
          const next = lp[(i + 2) % lp.length];
          if (cur[1] > 1898) continue;
          const tx = next[0] - prev[0];
          const ty = next[1] - prev[1];
          const len = Math.hypot(tx, ty) || 1;
          let nx = ty / len;
          let ny = -tx / len;
          const gx = Math.round(((cur[0] + nx * 16 - offX) / fit) + minX);
          const gy = Math.round(((cur[1] + ny * 16 - offY) / fit) + minY);
          if (gx >= 0 && gx < pw && gy >= 0 && gy < ph && darkMask[gy * pw + gx]) {
            nx = -nx; ny = -ny;
          }
          fringeEdges.push({
            x: +cur[0].toFixed(1),
            y: +cur[1].toFixed(1),
            nx: +nx.toFixed(3),
            ny: +ny.toFixed(3),
          });
          if (fringeEdges.length >= 165) break;
        }
        if (fringeEdges.length >= 165) break;
      }

      // Connected components helper for supernatural eye discovery
      const findBlobs = (mask, maxYLimit, minA, maxA) => {
        const seen = new Uint8Array(pw * ph);
        const blobs = [];
        const q = [];
        for (let y = 1; y < Math.min(ph - 1, maxYLimit); y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            if (!mask[idx] || seen[idx]) continue;
            let sx = 0, sy = 0, cnt = 0, bMinX = pw, bMaxX = -1, bMinY = ph, bMaxY = -1;
            q.length = 0; q.push(idx); seen[idx] = 1;
            while (q.length) {
              const cur = q.pop();
              const cy = Math.floor(cur / pw);
              const cx = cur - cy * pw;
              sx += cx; sy += cy; cnt++;
              if (cx < bMinX) bMinX = cx; if (cx > bMaxX) bMaxX = cx;
              if (cy < bMinY) bMinY = cy; if (cy > bMaxY) bMaxY = cy;
              for (const n of [cur - 1, cur + 1, cur - pw, cur + pw]) {
                if (n >= 0 && n < pw * ph && mask[n] && !seen[n]) {
                  seen[n] = 1; q.push(n);
                }
              }
            }
            if (cnt >= minA && cnt <= maxA) {
              const bw = Math.max(1, bMaxX - bMinX + 1);
              const bh = Math.max(1, bMaxY - bMinY + 1);
              if (Math.max(bw / bh, bh / bw) <= 2.6) {
                blobs.push({ cx: sx / cnt, cy: sy / cnt, area: cnt });
              }
            }
          }
        }
        return blobs.sort((a, b) => b.area - a.area);
      };

      const pickEyePair = (candidates) => {
        if (candidates.length === 0) return [];
        const first = candidates[0];
        const chosen = [first];
        for (let i = 1; i < candidates.length; i++) {
          const c2 = candidates[i];
          if (Math.abs(c2.cy - first.cy) <= srcH * 0.08 && Math.abs(c2.cx - first.cx) >= 5 && Math.abs(c2.cx - first.cx) <= srcW * 0.28) {
            chosen.push(c2); break;
          }
        }
        return chosen.map((b) => {
          const [ex, ey] = mapPt(b.cx, b.cy);
          return { x: +ex.toFixed(1), y: +ey.toFixed(1) };
        });
      };

      // Priority A: supernatural orchid/lavender/white eye dots in upper 56%
      let eyes = pickEyePair(findBlobs(eyeRaw, Math.round(minY + srcH * 0.56), 3, 180));

      // Priority B: small enclosed white/bg holes inside upper 48% of darkMask
      if (eyes.length === 0) {
        const bgOutside = new Uint8Array(pw * ph);
        const q = [0]; bgOutside[0] = 1;
        while (q.length) {
          const cur = q.pop();
          const cy = Math.floor(cur / pw);
          const cx = cur - cy * pw;
          if (cx > 0 && !darkMask[cur - 1] && !bgOutside[cur - 1]) { bgOutside[cur - 1] = 1; q.push(cur - 1); }
          if (cx < pw - 1 && !darkMask[cur + 1] && !bgOutside[cur + 1]) { bgOutside[cur + 1] = 1; q.push(cur + 1); }
          if (cy > 0 && !darkMask[cur - pw] && !bgOutside[cur - pw]) { bgOutside[cur - pw] = 1; q.push(cur - pw); }
          if (cy < ph - 1 && !darkMask[cur + pw] && !bgOutside[cur + pw]) { bgOutside[cur + pw] = 1; q.push(cur + pw); }
        }
        const holes = new Uint8Array(pw * ph);
        for (let i = 0; i < pw * ph; i++) if (!darkMask[i] && !bgOutside[i]) holes[i] = 1;
        eyes = pickEyePair(findBlobs(holes, Math.round(minY + srcH * 0.48), 6, 200));
      }

      // Priority C: dark mask/hood centroid in top 22%-34% of darkMask
      if (eyes.length === 0) {
        const y0 = Math.round(minY + srcH * 0.22);
        const y1 = Math.max(y0 + 1, Math.round(minY + srcH * 0.34));
        let sumX = 0, cnt = 0;
        for (let y = y0; y <= Math.min(maxY, y1); y++) {
          for (let x = minX; x <= maxX; x++) {
            if (darkMask[y * pw + x]) { sumX += x; cnt++; }
          }
        }
        const [mx, my] = mapPt(cnt > 0 ? sumX / cnt : (minX + maxX) * 0.5, minY + srcH * 0.27);
        eyes = [
          { x: +(mx - 26).toFixed(1), y: +my.toFixed(1) },
          { x: +(mx + 26).toFixed(1), y: +my.toFixed(1) },
        ];
      }

      const [bx0, by0] = mapPt(minX, minY);
      const [bx1, by1] = mapPt(maxX, maxY);

      return {
        svgPath: bodyRes.d,
        hatPath,
        knitPath,
        checkerPath,
        fringeEdges,
        eyes,
        hoodEyes: null,
        bounds: {
          minX: +bx0.toFixed(1),
          maxX: +bx1.toFixed(1),
          minY: +by0.toFixed(1),
          maxY: +by1.toFixed(1),
        },
        bgSample: [Math.round(bgR), Math.round(bgG), Math.round(bgB)],
      };
    }, { imgB64: payload.b64, imgMime: payload.mime, sd: Number(seed) || 20261230 });

    if (contour) {
      console.log(
        `[cf-ref] Traced punk-folk vector (bg:${contour.bgSample.join(',')} body:${contour.svgPath.length}c ` +
        `hat:${contour.hatPath.length}c knit:${contour.knitPath.length}c chk:${contour.checkerPath.length}c ` +
        `fringe:${contour.fringeEdges.length} eyes:${contour.eyes.length}); raster discarded.`
      );
    }
    return contour;
  } catch (err) {
    console.warn(`[cf-ref] Trace fallback: ${err.message}`);
    return null;
  }
}
