/**
 * Zero-Dependency Cloudflare Workers AI 6-Region Non-Overlapping Vector Segmenter
 * Uses native 9:16 portrait @cf/black-forest-labs/flux-2-klein-4b (multipart/form-data)
 * with fallback to @cf/black-forest-labs/flux-1-schnell.
 * Partitions every foreground pixel into EXACTLY ONE region ID (1..6) so patterns stay
 * strictly clipped to their own surface with pixel-tight seams and zero spillover:
 *   1 = hat, 2 = face_mask, 3 = collar_tie, 4 = coat_shirt, 5 = trousers, 6 = accessory
 * Traces each region with padded Marching Squares + 2-pass Chaikin smoothing into pure SVG
 * polygons + compact outlineLoops + fringeEdges. Zero raster pixels ever reach the Reel.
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
      headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: promptText, steps: 4 }),
      signal: ctrl.signal,
    });
    if (!resp.ok) return null;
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
    console.log('[cf-ref] Skipped (Cloudflare keys not configured); using procedural 6-region character.');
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
    const result = await page.evaluate(async ({ imgB64, imgMime, sd }) => {
      const im = new Image();
      await new Promise((res, rej) => {
        im.onload = res;
        im.onerror = rej;
        im.src = `data:${imgMime};base64,${imgB64}`;
      });

      const maxDim = 260;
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

      // Median vermilion background from top + upper-left + upper-right borders
      const rs = [], gs = [], bs = [];
      const pushPx = (x, y) => {
        const i = (y * sw + x) * 4;
        rs.push(px[i]); gs.push(px[i + 1]); bs.push(px[i + 2]);
      };
      for (let y = 4; y < Math.min(10, sh - 4); y++) for (let x = 4; x < sw - 4; x++) pushPx(x, y);
      const maxSideY = Math.round(sh * 0.72);
      for (let y = 10; y < maxSideY; y++) {
        for (let x = 4; x < 10; x++) pushPx(x, y);
        for (let x = sw - 11; x < sw - 4; x++) pushPx(x, y);
      }
      const med = (arr) => { const s = arr.slice().sort((a, b) => a - b); return s[Math.floor(s.length * 0.5)] || 0; };
      const bgR = med(rs), bgG = med(gs), bgB = med(bs);
      const isWhiteBg = (0.299 * bgR + 0.587 * bgG + 0.114 * bgB) > 218;

      const pw = sw + 2, ph = sh + 2;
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
          const isVermilionBg = !isWhiteBg && (
            bgDist < 54 ||
            (r > 195 && (r - b) > 70 && (r - gr) > 72 && lum < 190 && !(b > 140 && gr > 148))
          );
          if (isWhiteBg ? (lum > 205 && sat < 30) : isVermilionBg) continue;
          const pi = (y + 1) * pw + (x + 1);
          allRaw[pi] = 1;
          if (lum < 92) darkRaw[pi] = 1;
          else if ((b > 145 && b >= r - 25 && lum > 130) || (lum > 224 && sat < 28)) eyeRaw[pi] = 1;
          else peachRaw[pi] = 1;
        }
      }

      const despeckle = (src, keepMin = 2) => {
        const out = new Uint8Array(pw * ph);
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            let n = src[idx - pw - 1] + src[idx - pw] + src[idx - pw + 1] + src[idx - 1] + src[idx + 1] + src[idx + pw - 1] + src[idx + pw] + src[idx + pw + 1];
            out[idx] = src[idx] ? (n >= keepMin ? 1 : 0) : (n >= 6 ? 1 : 0);
          }
        }
        return out;
      };

      const closeMask = (src) => {
        const dil = new Uint8Array(pw * ph);
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            dil[idx] = (src[idx] || src[idx - 1] || src[idx + 1] || src[idx - pw] || src[idx + pw] || src[idx - pw - 1] || src[idx - pw + 1] || src[idx + pw - 1] || src[idx + pw + 1]) ? 1 : 0;
          }
        }
        const ero = new Uint8Array(pw * ph);
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            ero[idx] = (dil[idx] && dil[idx - 1] && dil[idx + 1] && dil[idx - pw] && dil[idx + pw]) ? 1 : 0;
          }
        }
        return ero;
      };

      const darkMask = despeckle(darkRaw, 2);
      const peachMask = closeMask(despeckle(peachRaw, 2));
      const allMask = closeMask(despeckle(allRaw, 2));

      let minX = pw, maxX = -1, minY = ph, maxY = -1, allArea = 0;
      for (let y = 1; y < ph - 1; y++) {
        for (let x = 1; x < pw - 1; x++) {
          const idx = y * pw + x;
          if (allMask[idx]) {
            allArea++;
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
        }
      }
      if (allArea < 120 || maxX <= minX || maxY <= minY) return null;

      const srcW = maxX - minX + 1;
      const srcH = maxY - minY + 1;

      // Full-bleed 9:16 uniform fit
      const fitMin = Math.min(1040 / srcW, 1860 / srcH);
      const fitMax = Math.max(1040 / srcW, 1860 / srcH);
      const fit = Math.min(fitMax, fitMin * 1.16);
      const outW = srcW * fit, outH = srcH * fit;
      const offX = 540 - outW * 0.5;
      const offY = Math.max(24, 1920 - outH);
      const mapPt = (gx, gy) => [offX + (gx - minX) * fit, offY + (gy - minY) * fit];

      // Measure torso core center X & head center X
      const torsoY0 = Math.round(minY + srcH * 0.45);
      const torsoY1 = Math.round(minY + srcH * 0.78);
      let torsoXs = [];
      for (let y = torsoY0; y <= torsoY1; y++) {
        for (let x = minX; x <= maxX; x++) if (allMask[y * pw + x]) torsoXs.push(x);
      }
      torsoXs.sort((a, b) => a - b);
      const torsoCx = torsoXs.length > 0 ? torsoXs[Math.floor(torsoXs.length * 0.5)] : (minX + maxX) * 0.5;
      const tP15 = torsoXs.length > 20 ? torsoXs[Math.floor(torsoXs.length * 0.14)] : minX + srcW * 0.2;
      const tP85 = torsoXs.length > 20 ? torsoXs[Math.floor(torsoXs.length * 0.86)] : maxX - srcW * 0.2;
      const torsoHalfW = Math.max(srcW * 0.28, (tP85 - tP15) * 0.48);

      let headXs = [];
      for (let y = Math.round(minY + srcH * 0.22); y <= Math.round(minY + srcH * 0.34); y++) {
        for (let x = minX; x <= maxX; x++) if (allMask[y * pw + x]) headXs.push(x);
      }
      headXs.sort((a, b) => a - b);
      const headCx = headXs.length > 0 ? headXs[Math.floor(headXs.length * 0.5)] : torsoCx;

      // Label peach connected components for smart hat/collar separation
      const peachCompY = new Float32Array(pw * ph);
      const peachCompX = new Float32Array(pw * ph);
      const peachCompSize = new Int32Array(pw * ph);
      {
        const seen = new Uint8Array(pw * ph);
        const q = [];
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            if (!peachMask[idx] || seen[idx]) continue;
            const mem = []; let sx = 0, sy = 0;
            q.length = 0; q.push(idx); seen[idx] = 1;
            while (q.length) {
              const cur = q.pop();
              const cy = Math.floor(cur / pw), cx = cur - cy * pw;
              mem.push(cur); sx += cx; sy += cy;
              for (const n of [cur - 1, cur + 1, cur - pw, cur + pw]) {
                if (n >= 0 && n < pw * ph && peachMask[n] && !seen[n]) { seen[n] = 1; q.push(n); }
              }
            }
            const ax = sx / mem.length, ay = sy / mem.length;
            for (const m of mem) { peachCompX[m] = ax; peachCompY[m] = ay; peachCompSize[m] = mem.length; }
          }
        }
      }

      // Label main connected component of allMask so detached props (staff/lantern/orb) go to accessory
      const mainComp = new Uint8Array(pw * ph);
      {
        const seen = new Uint8Array(pw * ph);
        let bestMem = [];
        const q = [];
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            if (!allMask[idx] || seen[idx]) continue;
            const mem = [];
            q.length = 0; q.push(idx); seen[idx] = 1;
            while (q.length) {
              const cur = q.pop();
              mem.push(cur);
              for (const n of [cur - 1, cur + 1, cur - pw, cur + pw]) {
                if (n >= 0 && n < pw * ph && allMask[n] && !seen[n]) { seen[n] = 1; q.push(n); }
              }
            }
            if (mem.length > bestMem.length) bestMem = mem;
          }
        }
        for (const m of bestMem) mainComp[m] = 1;
      }

      // 6-Region Non-Overlapping Partition (1=hat, 2=face_mask, 3=collar_tie, 4=coat_shirt, 5=trousers, 6=accessory)
      const regionMap = new Uint8Array(pw * ph);
      let collarCount = 0;
      const yHatMax = minY + srcH * 0.235;
      const yFaceMin = minY + srcH * 0.205;
      const yFaceMax = minY + srcH * 0.365;
      const yCollarMin = minY + srcH * 0.31;
      const yCollarMax = minY + srcH * 0.65;
      const yTrouserMin = minY + srcH * 0.80;
      const faceRx = srcW * 0.175;
      const faceRy = (yFaceMax - yFaceMin) * 0.54;
      const faceCy = (yFaceMin + yFaceMax) * 0.5;

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const idx = y * pw + x;
          if (!allMask[idx]) continue;

          // 6: Lateral detached props or far-side staffs/weapons/lanterns
          const farLateral = Math.abs(x - torsoCx) > torsoHalfW && y > minY + srcH * 0.14;
          const detachedProp = !mainComp[idx] && y > minY + srcH * 0.10;
          if (detachedProp || (farLateral && Math.abs(x - headCx) > srcW * 0.28 && y > minY + srcH * 0.25)) {
            regionMap[idx] = 6;
            continue;
          }

          // 1: Hat / Crown (top zone + upper peach components)
          const isUpperPeach = peachMask[idx] && peachCompY[idx] <= minY + srcH * 0.25 && peachCompSize[idx] >= 6;
          if (y <= yHatMax || isUpperPeach) {
            regionMap[idx] = 1;
            continue;
          }

          // 2: Face / Mask (clean oval centered on headCx right under hat brim)
          const fnx = (x - headCx) / Math.max(1, faceRx);
          const fny = (y - faceCy) / Math.max(1, faceRy);
          if (y >= yFaceMin && y <= yFaceMax && (fnx * fnx + fny * fny) <= 1.0) {
            regionMap[idx] = 2;
            continue;
          }

          // 3: Collar / Scarf / Tie (peach components in mid-upper band near center)
          if (
            peachMask[idx] &&
            peachCompY[idx] >= yCollarMin &&
            peachCompY[idx] <= yCollarMax &&
            peachCompSize[idx] >= 12 &&
            Math.abs(peachCompX[idx] - torsoCx) <= torsoHalfW * 0.72
          ) {
            regionMap[idx] = 3;
            collarCount++;
            continue;
          }

          // 5: Trousers / Lower robe hem (bleeds cleanly off bottom edge; never a floor!)
          if (y >= yTrouserMin) {
            regionMap[idx] = 5;
            continue;
          }

          // 4: Coat / Shirt (central torso & sleeves)
          regionMap[idx] = 4;
        }
      }

      // If no peach scarf was found in collar band, carve a crisp non-overlapping collar/tie arch
      if (collarCount < allArea * 0.015) {
        const cy0 = minY + srcH * 0.36;
        const cy1 = minY + srcH * 0.44;
        for (let y = Math.round(cy0); y <= Math.round(cy1); y++) {
          for (let x = minX; x <= maxX; x++) {
            const idx = y * pw + x;
            if (regionMap[idx] === 4 && Math.abs(x - headCx) <= srcW * 0.17) {
              regionMap[idx] = 3;
              collarCount++;
            }
          }
        }
        // Plus a slender tie tab descending down chest
        for (let y = Math.round(cy1); y <= Math.round(minY + srcH * 0.56); y++) {
          const halfW = srcW * (0.045 - 0.015 * ((y - cy1) / (srcH * 0.12)));
          for (let x = Math.round(headCx - halfW); x <= Math.round(headCx + halfW); x++) {
            const idx = y * pw + x;
            if (regionMap[idx] === 4) regionMap[idx] = 3;
          }
        }
      }

      // Pure Marching Squares + 2-pass Chaikin smoothing helper
      const chaikin = (pts, passes = 2) => {
        let cur = pts;
        for (let p = 0; p < passes; p++) {
          const next = [];
          const len = cur.length;
          for (let i = 0; i < len; i++) {
            const a = cur[i], b = cur[(i + 1) % len];
            next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
            next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
          }
          cur = next;
        }
        return cur;
      };

      const traceMask = (mask, minVerts) => {
        const ptKey = (x, y) => `${Math.round(x * 2)},${Math.round(y * 2)}`;
        const adj = new Map();
        const addSeg = (ax, ay, bx, by) => {
          const ka = ptKey(ax, ay);
          if (!adj.has(ka)) adj.set(ka, []);
          adj.get(ka).push({ ax, ay, bx, by, kb: ptKey(bx, by), used: false });
        };
        for (let y = 0; y < ph - 1; y++) {
          for (let x = 0; x < pw - 1; x++) {
            const tl = mask[y * pw + x], tr = mask[y * pw + x + 1], br = mask[(y + 1) * pw + x + 1], bl = mask[(y + 1) * pw + x];
            const code = (tl << 3) | (tr << 2) | (br << 1) | bl;
            if (code === 0 || code === 15) continue;
            const top = [x + 0.5, y], right = [x + 1, y + 0.5], bottom = [x + 0.5, y + 1], left = [x, y + 0.5];
            switch (code) {
              case 1: addSeg(bottom[0], bottom[1], left[0], left[1]); break;
              case 2: addSeg(right[0], right[1], bottom[0], bottom[1]); break;
              case 3: addSeg(right[0], right[1], left[0], left[1]); break;
              case 4: addSeg(top[0], top[1], right[0], right[1]); break;
              case 5: addSeg(top[0], top[1], left[0], left[1]); addSeg(bottom[0], bottom[1], right[0], right[1]); break;
              case 6: addSeg(top[0], top[1], bottom[0], bottom[1]); break;
              case 7: addSeg(top[0], top[1], left[0], left[1]); break;
              case 8: addSeg(left[0], left[1], top[0], top[1]); break;
              case 9: addSeg(bottom[0], bottom[1], top[0], top[1]); break;
              case 10: addSeg(left[0], left[1], bottom[0], bottom[1]); addSeg(right[0], right[1], top[0], top[1]); break;
              case 11: addSeg(right[0], right[1], top[0], top[1]); break;
              case 12: addSeg(left[0], left[1], right[0], right[1]); break;
              case 13: addSeg(bottom[0], bottom[1], right[0], right[1]); break;
              case 14: addSeg(left[0], left[1], bottom[0], bottom[1]); break;
            }
          }
        }
        const loops = [], parts = [];
        for (const list of adj.values()) {
          for (const startSeg of list) {
            if (startSeg.used) continue;
            const lp = [];
            let cur = startSeg, guard = 0;
            while (cur && !cur.used && guard++ < 28000) {
              cur.used = true;
              lp.push([cur.ax, cur.ay]);
              const nl = adj.get(cur.kb);
              cur = nl ? nl.find((s) => !s.used) || null : null;
            }
            if (lp.length < minVerts) continue;
            const dec = lp.length > 200 ? lp.filter((_, idx) => idx % 2 === 0) : lp;
            const mapped = chaikin(dec, 2).map((pt) => mapPt(pt[0], pt[1]));
            loops.push(mapped);
            let d = `M ${mapped[0][0].toFixed(1)},${mapped[0][1].toFixed(1)}`;
            for (let k = 1; k < mapped.length; k++) d += ` L ${mapped[k][0].toFixed(1)},${mapped[k][1].toFixed(1)}`;
            parts.push(d + ' Z');
          }
        }
        return { d: parts.join(' '), loops };
      };

      const packOutlineLoops = (loops, maxTotalPts = 260) => {
        const usable = [...loops].filter((l) => l.length >= 16).sort((a, b) => b.length - a.length).slice(0, 14);
        const total = usable.reduce((s, l) => s + l.length, 0);
        const step = Math.max(1, Math.ceil(total / maxTotalPts));
        return usable.map((l) => {
          const out = [];
          for (let i = 0; i < l.length; i += step) out.push([+l[i][0].toFixed(1), +l[i][1].toFixed(1)]);
          return out;
        });
      };

      const REGION_META = [
        { code: 6, id: 'accessory', label: 'Accessory', inv: false, maxPts: 200 },
        { code: 5, id: 'trousers', label: 'Trousers', inv: false, maxPts: 180 },
        { code: 4, id: 'coat_shirt', label: 'Coat / Shirt', inv: false, maxPts: 360 },
        { code: 3, id: 'collar_tie', label: 'Collar / Tie', inv: true, maxPts: 220 },
        { code: 2, id: 'face_mask', label: 'Face / Mask', inv: null, maxPts: 160 },
        { code: 1, id: 'hat', label: 'Hat / Crown', inv: true, maxPts: 220 },
      ];

      const regions = [];
      for (const rm of REGION_META) {
        const rMask = new Uint8Array(pw * ph);
        let cnt = 0, peachCnt = 0;
        let rx0 = pw, rx1 = -1, ry0 = ph, ry1 = -1;
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            const idx = y * pw + x;
            if (regionMap[idx] === rm.code) {
              rMask[idx] = 1; cnt++;
              if (peachMask[idx]) peachCnt++;
              if (x < rx0) rx0 = x; if (x > rx1) rx1 = x;
              if (y < ry0) ry0 = y; if (y > ry1) ry1 = y;
            }
          }
        }
        if (cnt < 24) continue;
        const tr = traceMask(rMask, rm.code === 6 ? 8 : 10);
        if (!tr.d) continue;
        const [bx0, by0] = mapPt(rx0, ry0);
        const [bx1, by1] = mapPt(rx1, ry1);

        // Shaggy perimeter fringe strokes on coat_shirt only
        const fringeEdges = [];
        if (rm.code === 4) {
          const sorted = [...tr.loops].sort((a, b) => b.length - a.length);
          const totalPts = sorted.reduce((s, lp) => s + lp.length, 0);
          const stride = Math.max(1, Math.floor(totalPts / 120));
          for (const lp of sorted) {
            if (lp.length < 24) continue;
            for (let i = 0; i < lp.length; i += stride) {
              const prev = lp[(i - 2 + lp.length) % lp.length];
              const cur = lp[i];
              const next = lp[(i + 2) % lp.length];
              if (cur[1] > 1885) continue;
              const tx = next[0] - prev[0], ty = next[1] - prev[1];
              const len = Math.hypot(tx, ty) || 1;
              let nx = ty / len, ny = -tx / len;
              const gx = Math.round(((cur[0] + nx * 14 - offX) / fit) + minX);
              const gy = Math.round(((cur[1] + ny * 14 - offY) / fit) + minY);
              if (gx >= 0 && gx < pw && gy >= 0 && gy < ph && allMask[gy * pw + gx]) {
                // Only draw fringe into open background (not across internal region seams!)
                continue;
              }
              fringeEdges.push({ x: +cur[0].toFixed(1), y: +cur[1].toFixed(1), nx: +nx.toFixed(3), ny: +ny.toFixed(3) });
              if (fringeEdges.length >= 120) break;
            }
            if (fringeEdges.length >= 120) break;
          }
        }

        const defaultInverted = rm.inv === null ? (peachCnt / cnt > 0.45) : rm.inv;
        regions.push({
          id: rm.id,
          label: rm.label,
          svgPath: tr.d,
          outlineLoops: packOutlineLoops(tr.loops, rm.maxPts),
          fringeEdges,
          bounds: { minX: +bx0.toFixed(1), maxX: +bx1.toFixed(1), minY: +by0.toFixed(1), maxY: +by1.toFixed(1) },
          pivot: { x: +((bx0 + bx1) * 0.5).toFixed(1), y: +((by0 + by1) * 0.5).toFixed(1) },
          areaRatio: +(cnt / allArea).toFixed(3),
          defaultInverted,
        });
      }

      // Supernatural eye placement anchored inside face_mask region centroid (clean & anatomically sane)
      const faceReg = regions.find((r) => r.id === 'face_mask');
      let eyes = [];
      if (faceReg) {
        const fx = (faceReg.bounds.minX + faceReg.bounds.maxX) * 0.5;
        const fy = faceReg.bounds.minY + (faceReg.bounds.maxY - faceReg.bounds.minY) * 0.46;
        const gap = Math.min(48, Math.max(24, (faceReg.bounds.maxX - faceReg.bounds.minX) * 0.19));
        eyes = [
          { x: +(fx - gap).toFixed(1), y: +fy.toFixed(1) },
          { x: +(fx + gap).toFixed(1), y: +fy.toFixed(1) },
        ];
      }

      const [bx0, by0] = mapPt(minX, minY);
      const [bx1, by1] = mapPt(maxX, maxY);
      return {
        regions,
        eyes,
        bounds: { minX: +bx0.toFixed(1), maxX: +bx1.toFixed(1), minY: +by0.toFixed(1), maxY: +by1.toFixed(1) },
        bgSample: [Math.round(bgR), Math.round(bgG), Math.round(bgB)],
      };
    }, { imgB64: payload.b64, imgMime: payload.mime, sd: Number(seed) || 20261230 });

    if (result) {
      const summary = result.regions.map((r) => `${r.id}:${Math.round(r.areaRatio * 100)}%`).join(' ');
      console.log(`[cf-ref] 6-Region vector partition (bg:${result.bgSample.join(',')} ${summary}); raster discarded.`);
    }
    return result;
  } catch (err) {
    console.warn(`[cf-ref] 6-Region trace fallback: ${err.message}`);
    return null;
  }
}
