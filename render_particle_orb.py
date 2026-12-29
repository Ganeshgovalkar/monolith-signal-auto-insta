# -*- coding: utf-8 -*-
"""
Monolith Signal — 3D Particle Orb Engine (Chrome-Sass math port).

Faithful mathematical port of the smooth 300-particle CSS-3D Sass orb:
  rotateY(360t) rotateX(360t) on .wrap with perspective 1000px,
  each particle at rotateZ(-z) rotateY(y) translateX(r) rotateZ(z),
  r = 0 -> orb -> 3*orb with staggered 0.01s delays.

Uses @monolith_signal locked palette, deterministic seed, 2x temporal
supersampling for silky motion, and the shared hypnotic ambient bass audio.

Usage:
  python render_particle_orb.py --seed 20261229 --duration 30 --prefix daily-reel-20261229-am
"""

import argparse
import json
import math
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw

from daily_generator import FFMPEG, FFPROBE, W, H, FPS, SR, generate_hypnotic_audio

STUDIO_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_ROOT = os.path.join(STUDIO_DIR, "exports")

PALETTES = {
    "electric":  ["#1B8EF2", "#00C9C0", "#FF3E8A", "#FFD426"],
    "turquoise": ["#00C9C0", "#FF6B35", "#4B1D7F", "#F6E7C1"],
    "cobalt":    ["#1B8EF2", "#FF3E8A", "#F6E7C1", "#4B1D7F"],
    "solar":     ["#FFD426", "#00C9C0", "#FF3E8A", "#FF6B35"],
}

CAPTIONS = [
    "three hundred sparks remember the same orbit, drifting outward before they return.\nwatch long enough and the center starts to breathe.",
    "a quiet sphere built from nothing but distance and delay.\nevery particle leaves, every particle comes back.",
    "light learns the shape of a circle one stray degree at a time.\nslow motion is just another name for attention.",
    "the pattern never repeats, yet the orbit never changes.\nsomewhere in the drift, the noise becomes a horizon.",
    "small bright things keep falling away from the same invisible center.\nwhat looks like an explosion is only a slower kind of return.",
    "a constellation held together by a single rotating axis.\nblur your eyes and the geometry begins to hum.",
]
HASHTAGS = "#generativeart #particleart #hypnoticart #creativecoding #monolithsignal"


def palette_rgb(name):
    return np.array(
        [[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in PALETTES[name]],
        dtype=np.float32,
    ) / 255.0


def ease(x):
    """CSS default cubic-bezier(0.25, 0.1, 0.25, 1) approximation (smoothstep)."""
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def make_background(cx, cy):
    """Clean near-black field with a whisper of Midnight Indigo depth (never flat #000)."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d2 = ((xx - cx) ** 2 + (yy - cy) ** 2) / (max(W, H) * 0.62) ** 2
    haze = np.exp(-d2 * 1.8)
    indigo = np.array([14, 21, 58], dtype=np.float32) / 255.0
    base = np.array([3, 3, 10], dtype=np.float32) / 255.0
    return base + haze[..., None] * indigo * 0.72


def particle_state(t, delays, cos_z, sin_z, cos_y, sin_y, orb, time_s):
    """Vectorized exact CSS-3D transform chain + perspective projection."""
    u = np.mod((t - delays) / time_s, 1.0)
    r = np.zeros_like(u)
    m1 = (u >= 0.20) & (u < 0.30)
    m2 = (u >= 0.30) & (u < 0.80)
    m3 = u >= 0.80
    r[m1] = orb * ease((u[m1] - 0.20) / 0.10)
    r[m2] = orb
    r[m3] = orb * (1.0 + 2.0 * ease((u[m3] - 0.80) / 0.20))

    alpha = np.clip(u / 0.20, 0.0, 1.0)
    alpha = np.where(u >= 0.94, np.clip((1.0 - u) / 0.06, 0.0, 1.0), alpha)

    # rotateZ(-z) * rotateY(y) * translateX(r)  (applied to origin)
    x0 = r * cos_y * cos_z
    y0 = -r * cos_y * sin_z
    z0 = -r * sin_y

    # .wrap animation: rotateY(phi) * rotateX(phi)
    phi = 2.0 * math.pi * (t / time_s)
    c, s = math.cos(phi), math.sin(phi)
    y1 = y0 * c - z0 * s
    z1 = y0 * s + z0 * c
    x2 = x0 * c + z1 * s
    z2 = -x0 * s + z1 * c

    return x2, y1, z2, alpha


def render_reel(seed, palette_name, duration, prefix, total, css_orb, css_size, scale):
    rng = np.random.default_rng(seed)
    orb = css_orb * scale
    size = css_size * scale
    perspective = 1000.0 * scale
    cx, cy = W * 0.5, H * 0.5

    z_deg = rng.uniform(0.0, 360.0, total)
    y_deg = rng.uniform(0.0, 360.0, total)
    delays = np.arange(total, dtype=np.float64) * 0.01  # exact Sass stagger
    colors = palette_rgb(palette_name)
    u_idx = rng.random(total) * (len(colors) - 1)
    lo = np.floor(u_idx).astype(int)
    hi = np.minimum(lo + 1, len(colors) - 1)
    f = (u_idx - lo)[:, None]
    f = f * f * (3.0 - 2.0 * f)
    rgb = colors[lo] * (1.0 - f) + colors[hi] * f

    cos_z, sin_z = np.cos(np.deg2rad(z_deg)), np.sin(np.deg2rad(z_deg))
    cos_y, sin_y = np.cos(np.deg2rad(y_deg)), np.sin(np.deg2rad(y_deg))

    bg = make_background(cx, cy)
    run_dir = os.path.join(OUT_ROOT, prefix)
    os.makedirs(run_dir, exist_ok=True)
    mp4_path = os.path.join(run_dir, f"{prefix}_1080x1920.mp4")
    cover_path = os.path.join(run_dir, f"{prefix}_Cover_1080x1920.png")
    qa_path = os.path.join(run_dir, f"{prefix}_QA.jpg")
    audio_path = os.path.join(run_dir, f"{prefix}_audio.m4a")

    bpm = generate_hypnotic_audio(audio_path, seed=seed, duration=duration)

    # Kernel offsets for soft halo + crisp core
    K = int(math.ceil(size * 1.15 + 4))
    offs = np.arange(-K, K + 1, dtype=np.int32)
    dy, dx = np.meshgrid(offs, offs, indexing="ij")
    dy = dy.ravel().astype(np.float32)
    dx = dx.ravel().astype(np.float32)
    d2 = dx * dx + dy * dy

    cmd = [
        FFMPEG, "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest",
        mp4_path,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    substeps = 2
    frames = int(round(duration * FPS))
    qa_indices = [0, frames // 2, frames - 1]
    qa_frames = []

    try:
        for k in range(frames):
            buf = bg.copy()
            for sub in range(substeps):
                t = (k + (sub + 0.5) / substeps) / FPS
                x2, y1, z2, alpha = particle_state(
                    t, delays, cos_z, sin_z, cos_y, sin_y, orb, duration
                )
                depth = perspective / np.maximum(perspective - z2, 200.0)
                px = cx + x2 * depth
                py = cy + y1 * depth
                depth_fade = 0.55 + 0.45 * np.clip((z2 + orb * 1.5) / (3.0 * orb), 0.0, 1.0)
                alpha = alpha * depth_fade / substeps

                valid = (px > -K - 4) & (px < W + K + 4) & (py > -K - 4) & (py < H + K + 4)
                px, py, alpha, rgb_v = px[valid], py[valid], alpha[valid], rgb[valid]
                if px.size == 0:
                    continue
                depth_v = perspective / np.maximum(perspective - z2[valid], 200.0)
                core_r2 = (size * 0.5 * depth_v) ** 2
                sigma2 = np.maximum((size * 0.95 * depth_v) ** 2, 4.0)
                halo = np.exp(-d2[None, :] / sigma2[:, None]) * (0.34 * alpha[:, None])
                core = (d2[None, :] <= core_r2[:, None]).astype(np.float32) * (0.95 * alpha[:, None])
                weight = (halo + core).astype(np.float32)

                xi = np.rint(px).astype(np.int32)[:, None] + dx[None, :].astype(np.int32)
                yi = np.rint(py).astype(np.int32)[:, None] + dy[None, :].astype(np.int32)
                ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
                flat = (yi * W + xi)[ok]
                w = weight[ok]
                c_rep = np.broadcast_to(rgb_v[:, None, :], (rgb_v.shape[0], dx.size, 3))[ok]
                add = w[:, None] * c_rep
                flat_rgb = buf.reshape(-1, 3)
                for ch in range(3):
                    np.add.at(flat_rgb[:, ch], flat, add[:, ch])

            # Gentle highlight rolloff + near-black floor
            img = np.clip(buf / (1.0 + 0.25 * buf), 0.0, 1.0)
            arr = (np.power(img, 0.92) * 255.0).astype(np.uint8)
            pil = Image.fromarray(arr)
            draw = ImageDraw.Draw(pil)
            draw.text(
                (W - 290, H - 48),
                f"MONOLITH SIGNAL  /  SIGNAL {seed % 1000:03d}",
                fill=(118, 126, 162),
            )
            proc.stdin.write(pil.tobytes())
            if k == 0:
                pil.save(cover_path)
            if k in qa_indices:
                qa_frames.append(pil.copy())
            if k % 150 == 0:
                print(f"[render] frame {k + 1}/{frames}", flush=True)
    finally:
        proc.stdin.close()
        err = proc.stderr.read().decode("utf-8", "replace")
        code = proc.wait()
        if code != 0:
            raise RuntimeError(f"FFmpeg exited {code}: {err}")

    sheet = Image.new("RGB", (360 * 3, 640), (3, 3, 10))
    for i, im in enumerate(qa_frames):
        sheet.paste(im.resize((360, 640), Image.LANCZOS), (i * 360, 0))
    sheet.save(qa_path, quality=90)

    vol = subprocess.run(
        [FFMPEG, "-i", mp4_path, "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    mean_v = next((l.strip() for l in vol.splitlines() if "mean_volume" in l), "")
    max_v = next((l.strip() for l in vol.splitlines() if "max_volume" in l), "")

    caption = CAPTIONS[seed % len(CAPTIONS)] + "\n\n" + HASHTAGS
    meta = {
        "seed": seed,
        "engine": "particle_orb_3d",
        "palette": palette_name,
        "particles": total,
        "duration_s": duration,
        "bpm": bpm,
        "caption": caption,
        "ai_label": "OFF",
        "mp4_path": mp4_path,
        "cover_path": cover_path,
        "qa_path": qa_path,
        "mean_volume": mean_v,
        "max_volume": max_v,
        "size_mb": round(os.path.getsize(mp4_path) / (1024 * 1024), 2),
    }
    meta_path = os.path.join(run_dir, f"{prefix}_manifest.json")
    with open(meta_path, "w", encoding="utf-8") as mf:
        json.dump(meta, mf, indent=2)

    print(f"[render] DONE: {mp4_path} ({meta['size_mb']} MB)", flush=True)
    return meta


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=20261229)
    ap.add_argument("--palette", choices=list(PALETTES.keys()), default=None)
    ap.add_argument("--duration", type=float, default=30.0)
    ap.add_argument("--prefix", type=str, default=None)
    ap.add_argument("--total", type=int, default=300)
    ap.add_argument("--orb", type=float, default=100.0, help="Orb radius in CSS px (Sass default 100)")
    ap.add_argument("--size", type=float, default=2.0, help="Particle size in CSS px (Sass default 2)")
    ap.add_argument("--scale", type=float, default=3.2, help="CSS px -> 1080x1920 output px scale")
    args = ap.parse_args()

    pal_names = list(PALETTES.keys())
    palette = args.palette or pal_names[args.seed % len(pal_names)]
    tag = args.prefix or f"orb-{args.seed}-{palette}"
    render_reel(args.seed, palette, args.duration, tag, args.total, args.orb, args.size, args.scale)
