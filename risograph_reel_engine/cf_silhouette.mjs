/**
 * Zero-Dependency Cloudflare Workers AI Pure-Vector Contour Extractor
 * Runs ONLY when CF_ACCOUNT_ID, CF_API_TOKEN, and --use-cf-ref (or USE_CLOUDFLARE_REF) are set.
 * Traces returned 2-ink woodblock references into pure mathematical SVG polygons using
 * Marching Squares + 2-pass Chaikin corner-cutting smoothing (zero raster pixels ever rendered).
 * Preserves interior holes/negative space, secondary crimson accent regions, and dynamic eyes.
 * Falls back cleanly to null on any missing key, error, or timeout so daily cron never breaks.
 */

const DEFAULT_MODEL = '@cf/black-forest-labs/flux-1-schnell';

async function fetchCfImageBase64(accountId, apiToken, promptText, model) {
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;
  let lastErr = null;

  for (let attempt = 0; attempt < 2; attempt++) {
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

      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      if (!resp.ok) {
        let detail = '';
        try {
          const txt = await resp.text();
          detail = txt.slice(0, 220).replace(/\s+/g, ' ');
        } catch { /* ignore */ }
        console.warn(`[cf-ref] HTTP ${resp.status} (attempt ${attempt + 1}): ${detail}`);
        if (resp.status >= 500 && attempt === 0) continue;
        return null;
      }

      if (ct.startsWith('image/')) {
        const buf = Buffer.from(await resp.arrayBuffer());
        return { b64: buf.toString('base64'), mime: ct.split(';')[0] };
      }

      const json = await resp.json();
      const b64 = json?.result?.image;
      if (!b64) {
        console.warn(`[cf-ref] Missing result.image in JSON response.`);
        return null;
      }
      const mime = b64.startsWith('iVBOR') ? 'image/png' : 'image/jpeg';
      return { b64, mime };
    } catch (err) {
      lastErr = err;
      console.warn(`[cf-ref] Attempt ${attempt + 1} error: ${err.message}`);
      if (attempt === 0) continue;
    } finally {
      clearTimeout(timer);
    }
  }
  if (lastErr) console.warn(`[cf-ref] Fallback to procedural DNA after retry: ${lastErr.message}`);
  return null;
}

export async function fetchCloudflareContour(page, promptText, habitat = 'grounded') {
  const accountId = process.env.CF_ACCOUNT_ID?.trim();
  const apiToken = process.env.CF_API_TOKEN?.trim();
  const model = process.env.CF_IMAGE_MODEL?.trim() || DEFAULT_MODEL;

  if (!accountId || !apiToken) {
    console.log('[cf-ref] Skipped (CF_ACCOUNT_ID / CF_API_TOKEN not configured); using pure procedural DNA.');
    return null;
  }

  const payload = await fetchCfImageBase64(accountId, apiToken, promptText, model);
  if (!payload) return null;

  try {
    const contour = await page.evaluate(async ({ imgB64, imgMime, hab }) => {
      const im = new Image();
      await new Promise((res, rej) => {
        im.onload = res;
        im.onerror = rej;
        im.src = `data:${imgMime};base64,${imgB64}`;
      });

      // Preserve natural aspect ratio at crisp tracing resolution (max 220px)
      const maxDim = 220;
      const scaleImg = maxDim / Math.max(im.width || 1, im.height || 1);
      const sw = Math.max(64, Math.round((im.width || 1) * scaleImg));
      const sh = Math.max(64, Math.round((im.height || 1) * scaleImg));

      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, sw, sh);
      g.drawImage(im, 0, 0, sw, sh);
      const px = g.getImageData(0, 0, sw, sh).data;

      // Sample 4 corners (8px inset) for adaptive background luminance
      const sampleLum = (x, y) => {
        const i = (Math.min(sh - 1, Math.max(0, y)) * sw + Math.min(sw - 1, Math.max(0, x))) * 4;
        return 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      };
      const inset = Math.min(8, Math.floor(Math.min(sw, sh) * 0.08));
      const bgLum = (
        sampleLum(inset, inset) +
        sampleLum(sw - 1 - inset, inset) +
        sampleLum(inset, sh - 1 - inset) +
        sampleLum(sw - 1 - inset, sh - 1 - inset)
      ) * 0.25;
      const darkThresh = Math.min(185, Math.max(90, bgLum - 38));

      // Pad binary masks with a 1-pixel 0 border on all 4 sides -> every contour loop closes cleanly
      const pw = sw + 2;
      const ph = sh + 2;
      const inkRaw = new Uint8Array(pw * ph);
      const redRaw = new Uint8Array(pw * ph);
      const cyanMask = new Uint8Array(pw * ph);

      for (let y = 4; y < sh - 4; y++) {
        for (let x = 4; x < sw - 4; x++) {
          const i = (y * sw + x) * 4;
          const r = px[i], gr = px[i + 1], b = px[i + 2];
          const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
          const sat = Math.max(r, gr, b) - Math.min(r, gr, b);
          const pi = (y + 1) * pw + (x + 1);
          const isInk = lum < darkThresh || sat > 48;
          if (isInk) {
            inkRaw[pi] = 1;
            if (r > 135 && r - Math.max(gr, b) > 42) redRaw[pi] = 1;
            if (b > 110 && gr > 100 && Math.min(gr, b) - r > 35) cyanMask[pi] = 1;
          }
        }
      }

      // 1-pass majority despeckle (remove isolated 1px speckles, preserve thin limbs)
      const despeckle = (src) => {
        const out = new Uint8Array(pw * ph);
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            let n = 0;
            n += src[idx - pw - 1] + src[idx - pw] + src[idx - pw + 1];
            n += src[idx - 1] + src[idx + 1];
            n += src[idx + pw - 1] + src[idx + pw] + src[idx + pw + 1];
            out[idx] = src[idx] ? (n >= 2 ? 1 : 0) : (n >= 6 ? 1 : 0);
          }
        }
        return out;
      };

      const inkMask = despeckle(inkRaw);
      const redMask = despeckle(redRaw);

      // Compute tight bounding box of inkMask
      let minX = pw, maxX = -1, minY = ph, maxY = -1, inkArea = 0, redArea = 0;
      for (let y = 1; y < ph - 1; y++) {
        for (let x = 1; x < pw - 1; x++) {
          const idx = y * pw + x;
          if (inkMask[idx]) {
            inkArea++;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
          if (redMask[idx]) redArea++;
        }
      }
      if (inkArea < 80 || maxX <= minX || maxY <= minY) return null;

      // Uniform aspect-preserving fit into 1080x1920 safe poster frame
      const srcW = maxX - minX + 1;
      const srcH = maxY - minY + 1;
      const targetW = 900;
      const targetH = hab === 'floating' ? 1420 : 1460;
      const fit = Math.min(targetW / srcW, targetH / srcH);
      const outW = srcW * fit;
      const outH = srcH * fit;
      const offX = 540 - outW * 0.5;
      const offY = hab === 'floating'
        ? 900 - outH * 0.5
        : Math.max(170, 1656 - outH); // feet rest cleanly onto the sliding checkered floor horizon (y=1632..1656)

      const mapPt = (gx, gy) => [offX + (gx - minX) * fit, offY + (gy - minY) * fit];

      // Zero-dependency Marching Squares -> closed loops -> 2-pass Chaikin smoothing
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

      const traceLoops = (mask, minVerts) => {
        // Store directed half-segments along cell edges keyed by quantized vertex coordinate
        const ptKey = (x, y) => `${Math.round(x * 2)},${Math.round(y * 2)}`;
        const adj = new Map();
        const addSeg = (ax, ay, bx, by) => {
          const ka = ptKey(ax, ay);
          if (!adj.has(ka)) adj.set(ka, []);
          adj.get(ka).push({ ax, ay, bx, by, kb: ptKey(bx, by), used: false });
        };

        // Edge midpoints for cell (x,y) where TL=(x,y), TR=(x+1,y), BR=(x+1,y+1), BL=(x,y+1)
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

            // Consistent CW winding around filled region (keeps outer & hole loops oriented properly)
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

        const paths = [];
        for (const list of adj.values()) {
          for (const startSeg of list) {
            if (startSeg.used) continue;
            const loop = [];
            let cur = startSeg;
            let guard = 0;
            while (cur && !cur.used && guard++ < 20000) {
              cur.used = true;
              loop.push([cur.ax, cur.ay]);
              const nextList = adj.get(cur.kb);
              if (!nextList) break;
              cur = nextList.find((s) => !s.used) || null;
            }
            if (loop.length < minVerts) continue;
            // Subsample very dense straight chains gently (stride 2 if > 160 verts) before Chaikin
            const decimated = loop.length > 180 ? loop.filter((_, idx) => idx % 2 === 0) : loop;
            const smooth = chaikin(decimated, 2);
            const mapped = smooth.map((pt) => mapPt(pt[0], pt[1]));
            let dStr = `M ${mapped[0][0].toFixed(1)},${mapped[0][1].toFixed(1)}`;
            for (let k = 1; k < mapped.length; k++) {
              dStr += ` L ${mapped[k][0].toFixed(1)},${mapped[k][1].toFixed(1)}`;
            }
            paths.push(dStr + ' Z');
          }
        }
        return paths.join(' ');
      };

      const bodyPath = traceLoops(inkMask, 14);
      if (!bodyPath) return null;

      const accentPath = redArea >= inkArea * 0.015 ? traceLoops(redMask, 10) : '';

      // Connected components helper for eye discovery (with compactness & ink-context metadata)
      const findBlobs = (mask, maxYLimit, minA, maxA) => {
        const seen = new Uint8Array(pw * ph);
        const blobs = [];
        const q = [];
        for (let y = 1; y < Math.min(ph - 1, maxYLimit); y++) {
          for (let x = 1; x < pw - 1; x++) {
            const idx = y * pw + x;
            if (!mask[idx] || seen[idx]) continue;
            let sx = 0, sy = 0, cnt = 0, bMinX = pw, bMaxX = -1, bMinY = ph, bMaxY = -1;
            q.length = 0;
            q.push(idx);
            seen[idx] = 1;
            while (q.length) {
              const cur = q.pop();
              const cy = Math.floor(cur / pw);
              const cx = cur - cy * pw;
              sx += cx; sy += cy; cnt++;
              if (cx < bMinX) bMinX = cx; if (cx > bMaxX) bMaxX = cx;
              if (cy < bMinY) bMinY = cy; if (cy > bMaxY) bMaxY = cy;
              const nb = [cur - 1, cur + 1, cur - pw, cur + pw];
              for (const n of nb) {
                if (n >= 0 && n < pw * ph && mask[n] && !seen[n]) {
                  seen[n] = 1;
                  q.push(n);
                }
              }
            }
            if (cnt >= minA && cnt <= maxA) {
              const bw = Math.max(1, bMaxX - bMinX + 1);
              const bh = Math.max(1, bMaxY - bMinY + 1);
              const ratio = Math.max(bw / bh, bh / bw);
              const mcx = sx / cnt;
              const mcy = sy / cnt;
              // Require substantial surrounding ink mass (rules out thin antler/twig tips)
              let inkSupport = 0;
              for (let dy = -6; dy <= 6; dy += 2) {
                const ry = Math.round(mcy) + dy;
                if (ry < 0 || ry >= ph) continue;
                for (let dx = -6; dx <= 6; dx += 2) {
                  const rx = Math.round(mcx) + dx;
                  if (rx >= 0 && rx < pw && inkMask[ry * pw + rx]) inkSupport++;
                }
              }
              if (ratio <= 2.4 && inkSupport >= 18) {
                blobs.push({ cx: mcx, cy: mcy, area: cnt, inkSupport });
              }
            }
          }
        }
        return blobs.sort((a, b) => (b.area * 0.7 + b.inkSupport * 0.6) - (a.area * 0.7 + a.inkSupport * 0.6));
      };

      // Keep either 1 primary eye or a plausible close-set pair at similar height
      const pickEyePair = (candidates) => {
        if (candidates.length === 0) return [];
        const first = candidates[0];
        const chosen = [first];
        for (let i = 1; i < candidates.length; i++) {
          const c = candidates[i];
          const dy = Math.abs(c.cy - first.cy);
          const dx = Math.abs(c.cx - first.cx);
          if (dy <= srcH * 0.08 && dx >= 6 && dx <= srcW * 0.24) {
            chosen.push(c);
            break;
          }
        }
        return chosen.map((b) => {
          const [ex, ey] = mapPt(b.cx, b.cy);
          return { x: +ex.toFixed(1), y: +ey.toFixed(1) };
        });
      };

      // Priority A: compact cyan/blue eye marker blobs inside upper 55% of creature
      const upper55 = Math.round(minY + srcH * (hab === 'floating' ? 0.60 : 0.55));
      let eyes = pickEyePair(findBlobs(cyanMask, upper55, 4, 180));

      // Priority B: small enclosed white eye holes inside upper 48% of inkMask
      if (eyes.length === 0) {
        const bgOutside = new Uint8Array(pw * ph);
        const q = [0];
        bgOutside[0] = 1;
        while (q.length) {
          const cur = q.pop();
          const cy = Math.floor(cur / pw);
          const cx = cur - cy * pw;
          if (cx > 0 && !inkMask[cur - 1] && !bgOutside[cur - 1]) { bgOutside[cur - 1] = 1; q.push(cur - 1); }
          if (cx < pw - 1 && !inkMask[cur + 1] && !bgOutside[cur + 1]) { bgOutside[cur + 1] = 1; q.push(cur + 1); }
          if (cy > 0 && !inkMask[cur - pw] && !bgOutside[cur - pw]) { bgOutside[cur - pw] = 1; q.push(cur - pw); }
          if (cy < ph - 1 && !inkMask[cur + pw] && !bgOutside[cur + pw]) { bgOutside[cur + pw] = 1; q.push(cur + pw); }
        }
        const holes = new Uint8Array(pw * ph);
        for (let i = 0; i < pw * ph; i++) if (!inkMask[i] && !bgOutside[i]) holes[i] = 1;
        eyes = pickEyePair(findBlobs(holes, Math.round(minY + srcH * 0.48), 6, 160));
      }

      // Priority C: actual horizontal ink centroid in top 16%-26% slice of silhouette
      if (eyes.length === 0) {
        const y0 = Math.round(minY + srcH * 0.16);
        const y1 = Math.max(y0 + 1, Math.round(minY + srcH * 0.26));
        let sumX = 0, cnt = 0, sMinX = pw, sMaxX = -1;
        for (let y = y0; y <= Math.min(maxY, y1); y++) {
          for (let x = minX; x <= maxX; x++) {
            if (inkMask[y * pw + x]) {
              sumX += x; cnt++;
              if (x < sMinX) sMinX = x;
              if (x > sMaxX) sMaxX = x;
            }
          }
        }
        const midGX = cnt > 0 ? sumX / cnt : (minX + maxX) * 0.5;
        const midGY = minY + srcH * 0.21;
        const sliceW = Math.max(0, (sMaxX - sMinX) * fit);
        const [mx, my] = mapPt(midGX, midGY);
        if (sliceW < 220) {
          eyes = [{ x: +mx.toFixed(1), y: +my.toFixed(1) }];
        } else {
          const gap = Math.min(68, sliceW * 0.24);
          eyes = [
            { x: +(mx - gap).toFixed(1), y: +my.toFixed(1) },
            { x: +(mx + gap).toFixed(1), y: +my.toFixed(1) },
          ];
        }
      }

      const [bx0, by0] = mapPt(minX, minY);
      const [bx1, by1] = mapPt(maxX, maxY);

      return {
        svgPath: bodyPath,
        accentPath,
        eyes,
        bounds: {
          minX: +bx0.toFixed(1),
          maxX: +bx1.toFixed(1),
          minY: +by0.toFixed(1),
          maxY: +by1.toFixed(1),
        },
        habitat: hab,
      };
    }, { imgB64: payload.b64, imgMime: payload.mime, hab: habitat });

    if (contour) {
      console.log(
        `[cf-ref] Traced pure Marching-Squares vector (${contour.svgPath.length} chars body, ` +
        `${contour.accentPath ? contour.accentPath.length : 0} chars accent, ${contour.eyes.length} eye(s)); raster discarded.`
      );
    }
    return contour;
  } catch (err) {
    console.warn(`[cf-ref] Vector trace fallback to procedural DNA: ${err.message}`);
    return null;
  }
}
