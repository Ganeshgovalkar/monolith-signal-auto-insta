# -*- coding: utf-8 -*-
"""
Monolith Signal — Flow-Field Scene Particle Engine.

The attached CodePen flow-field particle system (Simplex-noise advection, fading
trails, wrap/respawn) is the MOTION ENGINE. Scene masks supply the IMAGERY:
a standing human figure, wind-swept grass, hills, sky and focal orb are built
entirely out of particles, with per-region palettes from STYLE_GUIDE.md.

Particles advect along a smooth seeded flow field but are tethered to their
region's home positions, so the scene stays instantly recognizable while every
surface crawls and breathes in slow-motion trance.

Usage:
  python scene_particle_engine.py --seed 20261229 --duration 15 --prefix scene_sample_15s
"""

import argparse
import json
import math
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw

from daily_generator import FFMPEG, W, H, FPS, generate_hypnotic_audio

STUDIO_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_ROOT = os.path.join(STUDIO_DIR, "exports")

# Locked @monolith_signal chapter palettes (STYLE_GUIDE.md)
CHAPTERS = {
    "electric": {
        "sky":    ["#0E153A", "#1B8EF2", "#4B1D7F"],
        "figure": ["#F6E7C1", "#FF3E8A", "#FFD426"],
        "grass":  ["#00C9C0", "#1B8EF2", "#FF6B35"],
        "sun":    ["#FFD426", "#FF6B35"],
    },
    "turquoise": {
        "sky":    ["#0E153A", "#00C9C0", "#4B1D7F"],
        "figure": ["#F6E7C1", "#FF6B35", "#FFD426"],
        "grass":  ["#00C9C0", "#F6E7C1", "#FF3E8A"],
        "sun":    ["#FF6B35", "#F6E7C1"],
    },
    "cobalt": {
        "sky":    ["#4B1D7F", "#1B8EF2", "#0E153A"],
        "figure": ["#F6E7C1", "#FF3E8A", "#00C9C0"],
        "grass":  ["#1B8EF2", "#00C9C0", "#FF3E8A"],
        "sun":    ["#FF3E8A", "#FFD426"],
    },
    "solar": {
        "sky":    ["#0E153A", "#4B1D7F", "#1B8EF2"],
        "figure": ["#F6E7C1", "#FFD426", "#FF3E8A"],
        "grass":  ["#FFD426", "#FF6B35", "#00C9C0"],
        "sun":    ["#FFD426", "#F6E7C1"],
    },
}

CAPTIONS = [
    "a body made of weather, standing where the field forgets its edges.\nlook closer and the grass begins to remember your name.",
    "nothing here is solid; the figure only holds still long enough to be seen.\nevery blade of light is running in the same quiet direction.",
    "the horizon is an agreement between wind and gravity.\nstand in it long enough and you start to dissolve into the weather.",
    "a thousand small currents borrow the shape of a person.\nwhat we call a body is just a slower kind of field.",
    "the sky drifts, the grass leans, the silhouette refuses to leave.\nsomewhere between the three, a thought takes root.",
]
HASHTAGS = "#generativeart #flowfield #particleart #creativecoding #monolithsignal"


def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32) / 255.0


def make_scene(seed, chapter):
    """Build procedural masks and home positions for a person standing in grass."""
    rng = np.random.default_rng(seed)
    pal = CHAPTERS[chapter]
    horizon = int(H * rng.uniform(0.64, 0.70))
    fig_cx = int(W * rng.uniform(0.42, 0.58))
    fig_h = int(H * rng.uniform(0.44, 0.52))
    foot_y = horizon + int(H * rng.uniform(0.06, 0.11))
    head_y = foot_y - fig_h
    shoulder_y = head_y + int(fig_h * 0.20)
    hip_y = head_y + int(fig_h * 0.56)
    shoulder_w = int(fig_h * 0.20)
    hip_w = int(fig_h * 0.13)

    # Figure mask (crisp vector silhouette)
    fig_mask = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(fig_mask)
    hr = int(fig_h * 0.052)
    d.ellipse((fig_cx - hr, head_y - hr, fig_cx + hr, head_y + hr), fill=255)
    d.rectangle((fig_cx - hr // 3, head_y + hr, fig_cx + hr // 3, shoulder_y + 8), fill=255)
    d.polygon([
        (fig_cx - shoulder_w, shoulder_y),
        (fig_cx + shoulder_w, shoulder_y),
        (fig_cx + hip_w, hip_y),
        (fig_cx - hip_w, hip_y),
    ], fill=255)
    # Arms (slightly randomized stance)
    arm_out = rng.uniform(0.10, 0.22)
    for side in (-1, 1):
        sx = fig_cx + side * shoulder_w * 0.9
        ex = fig_cx + side * (shoulder_w + fig_h * arm_out)
        ey = hip_y + int(fig_h * rng.uniform(0.02, 0.10))
        d.line((sx, shoulder_y + 10, ex, ey), fill=255, width=int(fig_h * 0.058))
    # Legs
    stance = rng.uniform(0.06, 0.13)
    for side in (-1, 1):
        hx = fig_cx + side * hip_w * 0.55
        fx = fig_cx + side * (hip_w * 0.8 + fig_h * stance)
        d.line((hx, hip_y - 8, fx, foot_y), fill=255, width=int(fig_h * 0.075))

    # Grass blades (parametric curves, not flat fill)
    blade_paths = []
    n_blades = 1250
    for _ in range(n_blades):
        bx = rng.uniform(-40, W + 40)
        by = rng.uniform(horizon + int(H * 0.01), H + 40)
        bh = rng.uniform(H * 0.05, H * 0.24) * ((by - horizon) / max(1, H - horizon) + 0.35)
        lean = rng.uniform(-0.45, 0.45) * bh
        steps = 12
        pts = []
        for s in range(steps):
            u = s / (steps - 1)
            px = bx + lean * u * u
            py = by - bh * u
            pts.append((px, py))
        blade_paths.append(pts)
    grass_mask = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(grass_mask)
    for pts in blade_paths:
        gd.line(pts, fill=255, width=int(rng.integers(2, 6)))

    # Sky mask (everything above the rolling hill)
    hill_mask = Image.new("L", (W, H), 0)
    hd = ImageDraw.Draw(hill_mask)
    p1, p2, p3 = rng.uniform(0, 6.28), rng.uniform(0, 6.28), rng.uniform(10, 30)
    top = [
        (x, horizon + int(26 * math.sin(x / p3 + p1) + 14 * math.sin(x / 60 + p2)))
        for x in range(0, W + 20, 20)
    ]
    hd.polygon(top + [(W, H), (0, H)], fill=255)
    sky_mask = Image.fromarray(255 - np.array(hill_mask))

    fig_arr = np.array(fig_mask) > 128
    grass_arr = np.array(grass_mask) > 128
    sky_arr = np.array(sky_mask) > 128
    hill_arr = np.array(hill_mask) > 128

    homes, kinds, cols = [], [], []

    def sample_mask(mask, count, region, palette, exclude=None):
        valid = mask & (~exclude if exclude is not None else True)
        ys, xs = np.nonzero(valid)
        if len(xs) == 0:
            return
        pick = rng.integers(0, len(xs), count)
        p = np.array([hexrgb(c) for c in CHAPTERS[chapter][palette]], dtype=np.float32)
        idx = rng.integers(0, len(p), count)
        jitter = rng.normal(0, 0.035, (count, 3)).astype(np.float32)
        c = np.clip(p[idx] + jitter, 0.0, 1.0)
        homes.append(np.column_stack([xs[pick], ys[pick]]).astype(np.float32))
        kinds.append(np.full(count, region, dtype=np.int8))
        cols.append(c)

    # Figure first (highest density, crisp readable silhouette)
    sample_mask(fig_arr, 6200, 1, "figure")
    # Grass blades: sample directly along blade curves for clean bladed structure
    grass_homes = []
    grass_colors = np.array([hexrgb(c) for c in CHAPTERS[chapter]["grass"]], dtype=np.float32)
    for pts in blade_paths:
        k = int(rng.integers(3, 8))
        arr = np.array(pts, dtype=np.float32)
        pick = rng.integers(0, len(arr), k)
        grass_homes.append(arr[pick])
    gh = np.vstack(grass_homes)
    gcols = grass_colors[rng.integers(0, len(grass_colors), len(gh))]
    gcols = np.clip(gcols + rng.normal(0, 0.03, gcols.shape), 0.0, 1.0).astype(np.float32)
    homes.append(gh)
    kinds.append(np.full(len(gh), 2, dtype=np.int8))
    cols.append(gcols)
    # Sky motes + hill glow particles
    sample_mask(sky_arr & ~fig_arr, 3200, 0, "sky", exclude=fig_arr)
    sample_mask(hill_arr & ~fig_arr & ~grass_arr, 2600, 3, "grass", exclude=fig_arr)

    # Focal orb / sun above the horizon (darren.computer-style gaze anchor)
    sun_x = fig_cx + rng.choice([-1, 1]) * int(W * rng.uniform(0.16, 0.30))
    sun_y = horizon - int(H * rng.uniform(0.12, 0.22))
    sun_r = int(W * rng.uniform(0.055, 0.085))
    ang = rng.uniform(0, 2 * math.pi, 800)
    rad = sun_r * np.sqrt(rng.uniform(0.0, 1.0, 800))
    sh = np.column_stack([sun_x + rad * np.cos(ang), sun_y + rad * np.sin(ang)]).astype(np.float32)
    sun_cols = np.array([hexrgb(c) for c in CHAPTERS[chapter]["sun"]], dtype=np.float32)
    homes.append(sh)
    kinds.append(np.full(len(sh), 4, dtype=np.int8))
    cols.append(sun_cols[rng.integers(0, len(sun_cols), len(sh))])

    return np.vstack(homes), np.concatenate(kinds), np.vstack(cols), fig_mask, (horizon, fig_cx, fig_h)


def flow_angle(x, y, t, ph):
    """Smooth multi-octave pseudo-simplex flow field (no external noise dependency)."""
    return (
        1.35 * np.sin(x * 0.0042 + ph[0] + t * 0.22)
        + 1.10 * np.cos(y * 0.0051 + ph[1] - t * 0.17)
        + 0.55 * np.sin((x + y) * 0.0029 + ph[2] + t * 0.11)
    )


def render_reel(seed, chapter, duration, prefix, trail_keep=0.78):
    rng = np.random.default_rng(seed + 31)
    homes, kinds, colors, fig_mask, scene_info = make_scene(seed, chapter)
    n = len(homes)
    pos = homes + rng.normal(0, 1.5, homes.shape).astype(np.float32)
    vel = np.zeros((n, 2), dtype=np.float32)
    ph = rng.uniform(0, 2 * math.pi, 3).astype(np.float32)

    # Per-region motion character: figure = slow vertical shimmer, grass = wind sway,
    # sky = broad drift, sun = slow orbit.
    strength = np.select(
        [kinds == 1, kinds == 2, kinds == 3, kinds == 4],
        [0.55, 1.05, 0.75, 0.40],
        default=0.85,
    ).astype(np.float32)
    spring = np.select(
        [kinds == 1, kinds == 2, kinds == 3, kinds == 4],
        [0.020, 0.014, 0.016, 0.018],
        default=0.015,
    ).astype(np.float32)

    run_dir = os.path.join(OUT_ROOT, prefix)
    os.makedirs(run_dir, exist_ok=True)
    mp4_path = os.path.join(run_dir, f"{prefix}_1080x1920.mp4")
    cover_path = os.path.join(run_dir, f"{prefix}_Cover_1080x1920.png")
    qa_path = os.path.join(run_dir, f"{prefix}_QA.jpg")
    audio_path = os.path.join(run_dir, f"{prefix}_audio.m4a")
    bpm = generate_hypnotic_audio(audio_path, seed=seed, duration=duration)

    cmd = [
        FFMPEG, "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-maxrate", "12M", "-bufsize", "24M", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest",
        mp4_path,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    K = 2
    offs = np.arange(-K, K + 1, dtype=np.int32)
    dy, dx = np.meshgrid(offs, offs, indexing="ij")
    dy, dx = dy.ravel().astype(np.int32), dx.ravel().astype(np.int32)
    d2 = (dx * dx + dy * dy).astype(np.float32)
    kernel = np.exp(-d2 / 2.2).astype(np.float32)
    kernel[(K * (2 * K + 1) + K)] = 1.0  # crisp bright core

    # Deep vibrant ground haze (never flat #000000)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    horizon_y = scene_info[0]
    hz = np.exp(-((yy - horizon_y) / (H * 0.34)) ** 2)
    bg = (np.array([14, 21, 58], dtype=np.float32) / 255.0) * (0.09 + 0.16 * hz[..., None])
    bg += (np.array([27, 142, 242], dtype=np.float32) / 255.0) * (0.05 * hz[..., None])
    buf = bg.copy()
    frames = int(round(duration * FPS))
    qa_indices = [0, frames // 3, 2 * frames // 3, frames - 1]
    qa_frames = []

    try:
        for k in range(frames):
            t = k / FPS
            angle = flow_angle(pos[:, 0], pos[:, 1], t, ph)
            # Flow-field acceleration + spring tether to scene home
            ax = np.cos(angle) * strength + (homes[:, 0] - pos[:, 0]) * spring
            ay = np.sin(angle) * strength + (homes[:, 1] - pos[:, 1]) * spring
            # Wind sway on grass
            wind = (kinds == 2).astype(np.float32) * 0.35 * np.sin(t * 0.9 + pos[:, 0] * 0.008)
            vel[:, 0] = (vel[:, 0] + ax + wind) * 0.86
            vel[:, 1] = (vel[:, 1] + ay) * 0.86
            speed = np.hypot(vel[:, 0], vel[:, 1])
            cap = 3.2
            scale_v = np.minimum(1.0, cap / np.maximum(speed, 1e-5))
            vel *= scale_v[:, None]
            pos += vel
            # Respawn escapees so silhouettes stay razor-clean
            far = np.hypot(pos[:, 0] - homes[:, 0], pos[:, 1] - homes[:, 1]) > 26.0
            if np.any(far):
                pos[far] = homes[far] + rng.normal(0, 1.0, (int(far.sum()), 2)).astype(np.float32)
                vel[far] *= 0.2

            buf *= trail_keep
            buf += bg * (1.0 - trail_keep)
            xi = np.rint(pos[:, 0]).astype(np.int32)[:, None] + dx[None, :]
            yi = np.rint(pos[:, 1]).astype(np.int32)[:, None] + dy[None, :]
            ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
            flat = (yi * W + xi)[ok]
            w = np.broadcast_to(kernel[None, :], (n, dx.size))[ok]
            c_rep = np.broadcast_to(colors[:, None, :], (n, dx.size, 3))[ok]
            add = w[:, None] * c_rep * 0.85
            flat_rgb = buf.reshape(-1, 3)
            for ch in range(3):
                np.add.at(flat_rgb[:, ch], flat, add[:, ch])

            img = np.clip(buf / (1.0 + 0.22 * buf), 0.0, 1.0)
            arr = (np.power(img, 0.90) * 255.0).astype(np.uint8)
            pil = Image.fromarray(arr)
            if k == 0:
                pil.save(cover_path)
            if k in qa_indices:
                qa_frames.append(pil.copy())
            proc.stdin.write(pil.tobytes())
            if k % 150 == 0:
                print(f"[render] frame {k + 1}/{frames}", flush=True)
    finally:
        proc.stdin.close()
        err = proc.stderr.read().decode("utf-8", "replace")
        code = proc.wait()
        if code != 0:
            raise RuntimeError(f"FFmpeg exited {code}: {err}")

    sheet = Image.new("RGB", (360 * 4, 640), (3, 3, 10))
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
        "engine": "flowfield_scene_particles",
        "scene": "figure_in_grass",
        "chapter": chapter,
        "particles": int(n),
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

    print(f"[render] DONE: {mp4_path} ({meta['size_mb']} MB, {n} particles)", flush=True)
    return meta


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=20261229)
    ap.add_argument("--chapter", choices=list(CHAPTERS.keys()), default=None)
    ap.add_argument("--duration", type=float, default=15.0)
    ap.add_argument("--prefix", type=str, default=None)
    ap.add_argument("--trail", type=float, default=0.78)
    args = ap.parse_args()

    ch = args.chapter or list(CHAPTERS.keys())[args.seed % len(CHAPTERS)]
    tag = args.prefix or f"scene-{args.seed}-{ch}"
    render_reel(args.seed, ch, args.duration, tag, args.trail)
