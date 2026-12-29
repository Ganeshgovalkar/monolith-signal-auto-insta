/**
 * Optional Zero-Dependency Cloudflare Workers AI Contour Extractor
 * Strictly opt-in: runs ONLY when CF_ACCOUNT_ID, CF_API_TOKEN, and --use-cf-ref are set.
 * Fetches a flat black-on-white silhouette reference and extracts ONLY the simplified
 * outer contour polygon into an SVG path string (raster image is discarded immediately).
 * On any error, timeout, or missing key, returns null so pure 7-Gene DNA runs uninterrupted.
 */

export async function fetchCloudflareContour(page, promptText) {
  const accountId = process.env.CF_ACCOUNT_ID?.trim();
  const apiToken = process.env.CF_API_TOKEN?.trim();
  if (!accountId || !apiToken) {
    console.log('[cf-ref] Skipped (CF_ACCOUNT_ID / CF_API_TOKEN not configured); using pure procedural DNA.');
    return null;
  }

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 18000);

  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt: promptText, num_steps: 4 }),
      signal: ctrl.signal,
    });
    if (!resp.ok) {
      console.warn(`[cf-ref] Cloudflare AI HTTP ${resp.status}; falling back to procedural DNA.`);
      return null;
    }

    const json = await resp.json();
    const b64 = json?.result?.image;
    if (!b64) return null;

    // Trace ONLY horizontal silhouette spans into a pure vector SVG Path2D string in-memory
    const contour = await page.evaluate(async (imgB64) => {
      const im = new Image();
      await new Promise((res, rej) => {
        im.onload = res;
        im.onerror = rej;
        im.src = `data:image/jpeg;base64,${imgB64}`;
      });
      const sw = 180;
      const sh = 320;
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, sw, sh);
      const drawW = sw * 0.92;
      const drawH = Math.min(sh * 0.88, (im.height / im.width) * drawW);
      g.drawImage(im, (sw - drawW) / 2, (sh - drawH) * 0.42, drawW, drawH);

      const d = g.getImageData(0, 0, sw, sh).data;
      const sx = 1080 / sw;
      const sy = 1920 / sh;
      const leftPts = [];
      const rightPts = [];
      let minY = sh;
      let maxY = 0;

      for (let y = 12; y < sh - 24; y += 4) {
        let lx = -1;
        let rx = -1;
        for (let x = 4; x < sw - 4; x++) {
          const idx = (y * sw + x) * 4;
          const lum = 0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
          if (lum < 120) {
            if (lx === -1) lx = x;
            rx = x;
          }
        }
        if (lx !== -1 && rx - lx > 6) {
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          leftPts.push(`${(lx * sx).toFixed(1)},${(y * sy).toFixed(1)}`);
          rightPts.unshift(`${(rx * sx).toFixed(1)},${(y * sy).toFixed(1)}`);
        }
      }
      if (leftPts.length < 10) return null;
      const svgPath = `M ${leftPts[0]} L ${leftPts.slice(1).join(' L ')} L ${rightPts.join(' L ')} Z`;
      const eyeY = (minY + (maxY - minY) * 0.28) * sy;
      return { svgPath, eyes: [{ x: 484, y: eyeY }, { x: 596, y: eyeY }] };
    }, b64);

    if (contour) {
      console.log('[cf-ref] Extracted pure vector contour from Cloudflare reference (raster discarded).');
    }
    return contour;
  } catch (err) {
    console.warn(`[cf-ref] Fallback to procedural DNA: ${err.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
