# -*- coding: utf-8 -*-
"""
Daily Automated Generative Reel Engine — 2-Color Reaction-Diffusion & Surreal Monoliths
Zero API cost ($0/Reel). 100% original procedural Gray-Scott PDE + surreal architectural
motifs + crisp woodblock/risograph ink thresholding + seed-driven hypnotic bass audio.

Usage (daily routine or prototype):
  python daily_generator.py --seed 20261229 --motif obelisk --palette vermilion --duration 30
"""

import argparse
import json
import math
import os
import shutil
import subprocess
import wave
from datetime import datetime
import numpy as np
from PIL import Image, ImageDraw

STUDIO_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_ROOT = os.path.join(STUDIO_DIR, "exports")
os.makedirs(OUT_ROOT, exist_ok=True)

FFMPEG = os.environ.get("FFMPEG_BIN") or shutil.which("ffmpeg") or "/Users/ganeshgovalkar/miniforge3/envs/reels/bin/ffmpeg"
FFPROBE = os.environ.get("FFPROBE_BIN") or shutil.which("ffprobe") or "/Users/ganeshgovalkar/miniforge3/envs/reels/bin/ffprobe"

W, H = 1080, 1920
SIM_W, SIM_H = 270, 480  # Exact 1:4 ratio to 1080x1920
FPS = 30
SR = 48000

# Iconic 2-Color Cult Palettes (Primary Ink on Deep Obsidian + Subtle Highlight Accent)
PALETTES = {
    "vermilion": {
        "ink": np.array([236, 94, 46], dtype=np.float32),      # Burnt Vermilion Orange
        "ink_hi": np.array([255, 138, 84], dtype=np.float32),  # Warm Amber Glow
        "dark": np.array([8, 8, 10], dtype=np.float32),        # Obsidian Ink
        "eye": np.array([255, 226, 178], dtype=np.float32),    # Warm Core
    },
    "cobalt": {
        "ink": np.array([56, 114, 246], dtype=np.float32),     # Electric Cobalt
        "ink_hi": np.array([124, 172, 255], dtype=np.float32), # Ice Blue Glow
        "dark": np.array([7, 8, 13], dtype=np.float32),
        "eye": np.array([255, 86, 68], dtype=np.float32),      # Crimson Ember Eye
    },
    "ochre": {
        "ink": np.array([232, 166, 56], dtype=np.float32),     # Phosphor Ochre
        "ink_hi": np.array([255, 212, 122], dtype=np.float32),
        "dark": np.array([9, 9, 8], dtype=np.float32),
        "eye": np.array([255, 244, 214], dtype=np.float32),
    },
    "crimson": {
        "ink": np.array([224, 54, 68], dtype=np.float32),      # Deep Vermilion Crimson
        "ink_hi": np.array([255, 112, 118], dtype=np.float32),
        "dark": np.array([9, 7, 9], dtype=np.float32),
        "eye": np.array([255, 224, 188], dtype=np.float32),
    },
}

POETIC_CAPTIONS = [
    "the signal remembers the shape",
    "quiet structures in loud static",
    "a small thought becomes a monument",
    "stand still and watch the static breathe",
    "built from two equations and a horizon",
    "the monolith listens in low frequency",
    "nothing repeats the same way twice",
    "turn toward the fracture",
    "patterns before language",
    "between the horizon and the noise",
]

MOTIFS = ["obelisk", "portal", "pyramid", "towers"]


# ============================================================
# 1. PROCEDURAL HYPNOTIC DEEP-ELECTRONIC / BASS AUDIO ENGINE
# ============================================================

def fft_filter(x, lo=None, hi=None):
    n = len(x)
    freqs = np.fft.rfftfreq(n, d=1.0 / SR)
    spec = np.fft.rfft(x)
    mask = np.ones_like(freqs)
    if lo is not None:
        mask *= 1.0 / (1.0 + (lo / np.maximum(freqs, 1e-3)) ** 4)
    if hi is not None:
        mask *= 1.0 / (1.0 + (freqs / max(hi, 1e-3)) ** 4)
    return np.fft.irfft(spec * mask, n=n)


def add_stereo(bl, br, start_s, sig, gain=1.0, pan=0.0):
    n_total = len(bl)
    i0 = int(start_s * SR)
    if i0 < 0 or i0 >= n_total:
        return
    i1 = min(n_total, i0 + len(sig))
    seg = sig[: i1 - i0] * gain
    gl = math.cos((pan + 1.0) * math.pi / 4.0)
    gr = math.sin((pan + 1.0) * math.pi / 4.0)
    bl[i0:i1] += seg * gl
    br[i0:i1] += seg * gr


def generate_hypnotic_audio(out_m4a, seed=20261229, duration=30.0):
    rng = np.random.default_rng(seed + 777)
    n = int(SR * duration)
    bl = np.zeros(n, dtype=np.float64)
    br = np.zeros(n, dtype=np.float64)

    # Pick deep minor root frequency (D1, Eb1, F1, G1) & halftime dub/bass BPM (84-92)
    roots = [36.71, 38.89, 43.65, 49.00]
    root = roots[seed % len(roots)]
    bpm = 84.0 + (seed % 5) * 2.0
    beat = 60.0 / bpm
    bar = beat * 4.0

    # 1. Deep evolving analog drone & hypnotic minor-9th pad
    t_all = np.arange(n) / SR
    lfo = 0.5 + 0.5 * np.sin(2.0 * np.pi * (0.125 / beat) * t_all)
    # Slowly breathing harmonic cluster
    ratios = [2.0, 3.0, 2.0 * (2 ** (3 / 12)), 2.0 * (2 ** (7 / 12)), 4.0 * (2 ** (2 / 12))]
    pad_l = np.zeros(n, dtype=np.float64)
    pad_r = np.zeros(n, dtype=np.float64)
    for idx, r in enumerate(ratios):
        f = root * r
        det = 1.0 + (idx - 2) * 0.0022
        w1 = np.sin(2.0 * np.pi * f * det * t_all + 0.25 * np.sin(2.0 * np.pi * 0.18 * t_all + idx))
        w2 = np.sin(2.0 * np.pi * f * (2.0 - det) * t_all + 0.25 * np.cos(2.0 * np.pi * 0.15 * t_all + idx))
        amp = 0.14 / (1.0 + 0.35 * idx)
        pad_l += w1 * amp
        pad_r += w2 * amp

    # Sweeping dark filter swell across 30 seconds
    swell = 0.55 + 0.45 * np.sin(2.0 * np.pi * (t_all / duration) * 2.0 - math.pi / 2)
    pad_l = fft_filter(pad_l, lo=90, hi=1400) * (0.65 + 0.35 * lfo) * swell
    pad_r = fft_filter(pad_r, lo=90, hi=1400) * (0.65 + 0.35 * (1.0 - lfo)) * swell
    bl += pad_l
    br += pad_r

    # 2. Rolling halftime analog sub-bass (Of The Trees / Chmura vibe!)
    bass_notes = [1.0, 1.0, 2 ** (3 / 12), 2 ** (-2 / 12)]  # i - i - III - bVII
    t_cur = 0.0
    bar_idx = 0
    while t_cur < duration - 0.5:
        f_b = root * bass_notes[bar_idx % len(bass_notes)]
        dur_b = min(bar * 0.92, duration - t_cur)
        tb = np.arange(int(SR * dur_b)) / SR
        # Wobble LFO modulation on warm saturated sub + 2nd harmonic
        wob = 0.68 + 0.32 * np.sin(2.0 * np.pi * (1.0 / (beat * 1.5)) * tb)
        sub = np.sin(2.0 * np.pi * f_b * tb) * 0.55
        grit = np.tanh(np.sin(2.0 * np.pi * f_b * 2.0 * tb) * 2.2) * 0.18 * wob
        env = (1.0 - np.exp(-tb * 24.0)) * np.clip((dur_b - tb) / 0.18, 0.0, 1.0)
        sig = (sub + grit) * env
        add_stereo(bl, br, t_cur, sig, gain=0.88, pan=0.0)
        t_cur += bar
        bar_idx += 1

    # 3. Deep punchy halftime kick + hypnotic rim/shaker percussion
    tk = np.arange(int(SR * 0.30)) / SR
    kf = 38.0 + 105.0 * np.exp(-tk * 34.0)
    kick = np.tanh(np.sin(2.0 * np.pi * np.cumsum(kf) / SR) * np.exp(-tk * 10.5) * 1.35) * 0.62

    tr = np.arange(int(SR * 0.09)) / SR
    rim = (
        fft_filter(rng.standard_normal(len(tr)), lo=1200, hi=4400) * 0.55
        + np.sin(2.0 * np.pi * 620.0 * tr) * 0.35
    ) * np.exp(-tr * 48.0) * 0.34

    # Hypnotic modular arpeggio plucks (sparse, haunting, stereo delayed)
    arp_scale = [1.0, 2 ** (3 / 12), 2 ** (7 / 12), 2 ** (10 / 12), 2.0, 2.0 * 2 ** (2 / 12)]
    t_step = 0.0
    step = 0
    while t_step < duration - 0.25:
        beat_in_bar = step % 8  # eighth notes
        if beat_in_bar == 0 or (beat_in_bar == 5 and (step // 8) % 2 == 1):
            add_stereo(bl, br, t_step, kick, gain=0.72, pan=0.0)
        if beat_in_bar == 4:
            add_stereo(bl, br, t_step, rim, gain=0.62, pan=-0.12)
        if beat_in_bar in (2, 6, 7):
            th = np.arange(int(SR * 0.045)) / SR
            hat = fft_filter(rng.standard_normal(len(th)), lo=7400) * np.exp(-th * 90.0) * 0.085
            add_stereo(bl, br, t_step, hat, gain=0.75, pan=0.22 if beat_in_bar == 2 else -0.22)
        # Sparse glassy modular pluck with dotted-eighth echo
        if beat_in_bar in (0, 3, 6) and rng.random() > 0.28:
            f_p = root * 8.0 * arp_scale[int(rng.integers(0, len(arp_scale)))]
            tp = np.arange(int(SR * 0.42)) / SR
            pluck = (np.sin(2.0 * np.pi * f_p * tp) + 0.28 * np.sin(2.0 * np.pi * f_p * 2.0 * tp) * np.exp(-tp * 14.0))
            pluck *= (1.0 - np.exp(-tp * 160.0)) * np.exp(-tp * 7.5) * 0.14
            pan_p = float(rng.uniform(-0.45, 0.45))
            add_stereo(bl, br, t_step, pluck, gain=0.9, pan=pan_p)
            add_stereo(bl, br, t_step + beat * 0.75, pluck * 0.42, gain=0.8, pan=-pan_p)
        t_step += beat * 0.5
        step += 1

    # 4. Subtle analog tape hiss / warm vinyl floor
    hiss_l = fft_filter(rng.standard_normal(n), lo=2200, hi=9500) * 0.008
    hiss_r = fft_filter(rng.standard_normal(n), lo=2200, hi=9500) * 0.008
    bl += hiss_l
    br += hiss_r

    # Smooth fade in/out for seamless loop feel
    fi, fo = int(0.12 * SR), int(0.45 * SR)
    bl[:fi] *= np.linspace(0, 1, fi)
    br[:fi] *= np.linspace(0, 1, fi)
    bl[-fo:] *= np.linspace(1, 0, fo)
    br[-fo:] *= np.linspace(1, 0, fo)

    # Master to -14.5 dB RMS, -1.8 dB peak
    stereo = np.stack([bl, br], axis=1)
    rms = float(np.sqrt(np.mean(stereo ** 2))) + 1e-9
    stereo *= (10.0 ** (-14.5 / 20.0)) / rms
    stereo = np.tanh(stereo * 1.12) / 1.12
    peak = float(np.max(np.abs(stereo))) + 1e-9
    max_pk = 10.0 ** (-1.8 / 20.0)
    if peak > max_pk:
        stereo *= max_pk / peak

    wav_tmp = out_m4a.replace(".m4a", "_raw.wav")
    pcm = np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16)
    with wave.open(wav_tmp, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    subprocess.run(
        [FFMPEG, "-y", "-i", wav_tmp, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", out_m4a],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    os.remove(wav_tmp)
    return bpm


# ============================================================
# 2. SURREAL MONOLITH & ARCHITECTURAL DISTANCE FIELDS
# ============================================================

def build_motif_layers(motif, w=W, h=H):
    """
    Returns crisp float32 [0..1] masks at full resolution (1080x1920):
      - silhouette: solid dark obsidian architectural structure + lone foreground watcher
      - glow_core: luminous inner fracture / floating halo orb / portal eye
      - horizon_mask: perspective ground plane vs sky (for dual reaction-diffusion regimes!)
    """
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx - w * 0.5) / (w * 0.5)   # [-1, 1]
    ny = (yy - h * 0.5) / (h * 0.5)   # [-1, 1]

    horizon_y = 0.34
    horizon_mask = np.clip((ny - horizon_y) / 0.04, 0.0, 1.0)

    sil = np.zeros((h, w), dtype=np.float32)
    glow = np.zeros((h, w), dtype=np.float32)

    if motif == "obelisk":
        # Colossal split obsidian monolith rising slightly off-axis from the horizon
        # Tapered obelisk body with a glowing vertical central fracture!
        in_y = (ny > -0.44) & (ny < 0.42)
        half_w = 0.24 + 0.08 * np.clip((ny + 0.44) / 0.86, 0.0, 1.0)
        # Beveled pyramidion peak at top (-0.56 -> -0.44)
        in_peak = (ny >= -0.56) & (ny <= -0.44)
        peak_w = 0.24 * np.clip((ny + 0.56) / 0.12, 0.0, 1.0)
        monolith = (in_y & (np.abs(nx) < half_w)) | (in_peak & (np.abs(nx) < peak_w))
        # Split fracture running down center of monolith
        fracture_x = 0.012 * np.sin(ny * 14.0)
        fracture = monolith & (np.abs(nx - fracture_x) < (0.018 + 0.010 * np.clip((0.42 - ny) / 0.9, 0, 1)))
        sil = np.where(monolith & (~fracture), 1.0, sil)
        glow = np.where(fracture, 1.0, glow)

        # Hovering concentric halo orb above the monolith peak
        orb_d = np.sqrt((nx * 1.0) ** 2 + ((ny + 0.67) * (h / w)) ** 2)
        orb_ring = np.exp(-((orb_d - 0.24) / 0.022) ** 2)
        orb_core = np.clip((0.085 - orb_d) / 0.012, 0.0, 1.0)
        glow = np.maximum(glow, np.clip(orb_ring * 0.95 + orb_core, 0.0, 1.0))

        # Lone minimalist cloaked watcher silhouette in lower foreground looking up
        wx, wy = 0.0, 0.62
        head_d = np.sqrt((nx - wx) ** 2 + ((ny - (wy - 0.055)) * (h / w)) ** 2)
        head = head_d < 0.036
        body_y = (ny >= wy - 0.03) & (ny <= wy + 0.16)
        body_w = 0.034 + 0.048 * np.clip((ny - (wy - 0.03)) / 0.19, 0.0, 1.0)
        body = body_y & (np.abs(nx - wx) < body_w)
        # Subtle shadow cast toward monolith
        watcher = head | body
        sil = np.where(watcher, 1.0, sil)

    elif motif == "portal":
        # Floating brutalist archway portal with luminous inner doorway
        outer = (ny > -0.46) & (ny < 0.40) & (np.abs(nx) < 0.36)
        arch_d = np.sqrt(nx ** 2 + ((ny + 0.16) * (h / w)) ** 2)
        inner = ((ny > -0.16) & (ny < 0.40) & (np.abs(nx) < 0.19)) | ((ny <= -0.16) & (arch_d < 0.19))
        sil = np.where(outer & (~inner), 1.0, sil)
        # Glowing thin rim around inner arch
        rim = np.exp(-((np.abs(arch_d - 0.195)) / 0.014) ** 2) * (ny <= -0.14)
        glow = np.maximum(glow, rim)

    elif motif == "pyramid":
        # Stepped obsidian ziggurat crowned by a floating eclipse disc
        for step_i in range(6):
            y0 = 0.40 - (step_i + 1) * 0.115
            y1 = 0.40 - step_i * 0.115
            hw = 0.56 - step_i * 0.075
            sil = np.where((ny >= y0) & (ny <= y1) & (np.abs(nx) < hw), 1.0, sil)
        orb_d = np.sqrt(nx ** 2 + ((ny + 0.45) * (h / w)) ** 2)
        glow = np.maximum(glow, np.exp(-((orb_d - 0.22) / 0.025) ** 2))
        sil = np.where(orb_d < 0.16, 1.0, sil)

    else:  # towers
        t1 = (ny > -0.50) & (ny < 0.40) & (nx > -0.48) & (nx < -0.14)
        t2 = (ny > -0.36) & (ny < 0.40) & (nx > 0.14) & (nx < 0.46)
        bridge = (ny > -0.06) & (ny < -0.02) & (nx >= -0.15) & (nx <= 0.15)
        sil = np.where(t1 | t2 | bridge, 1.0, sil)
        orb_d = np.sqrt(nx ** 2 + ((ny + 0.16) * (h / w)) ** 2)
        glow = np.maximum(glow, np.clip((0.065 - orb_d) / 0.012, 0.0, 1.0))

    return sil, glow, horizon_mask


# ============================================================
# 3. REAL GRAY-SCOTT REACTION-DIFFUSION PDE SIMULATION
# ============================================================

def laplacian(Z):
    return (
        0.20 * (np.roll(Z, 1, axis=0) + np.roll(Z, -1, axis=0) + np.roll(Z, 1, axis=1) + np.roll(Z, -1, axis=1))
        + 0.05 * (
            np.roll(np.roll(Z, 1, axis=0), 1, axis=1)
            + np.roll(np.roll(Z, 1, axis=0), -1, axis=1)
            + np.roll(np.roll(Z, -1, axis=0), 1, axis=1)
            + np.roll(np.roll(Z, -1, axis=0), -1, axis=1)
        )
        - Z
    )


def init_reaction_diffusion(seed, horizon_sim, sil_sim):
    rng = np.random.default_rng(seed)
    U = np.ones((SIM_H, SIM_W), dtype=np.float32)
    V = np.zeros((SIM_H, SIM_W), dtype=np.float32)

    # Seed rich organic coral nuclei along monolith boundary, horizon, and scattered sky spots
    # 1) Horizon line ripples
    h_row = int(SIM_H * 0.67)
    V[h_row - 6 : h_row + 6, :] = 0.25 + 0.15 * rng.random((12, SIM_W), dtype=np.float32)
    U[h_row - 6 : h_row + 6, :] = 0.50

    # 2) Monolith perimeter aura seeds so patterns radiate organically off the structure!
    grad_y = np.abs(np.diff(sil_sim, axis=0, prepend=0))
    grad_x = np.abs(np.diff(sil_sim, axis=1, prepend=0))
    edge = (grad_y + grad_x) > 0.15
    V[edge] = 0.35
    U[edge] = 0.45

    # 3) 42 organic nuclei across sky & ground
    for _ in range(42):
        cy = int(rng.integers(14, SIM_H - 14))
        cx = int(rng.integers(14, SIM_W - 14))
        rad = int(rng.integers(3, 8))
        V[cy - rad : cy + rad, cx - rad : cx + rad] = 0.28 + 0.12 * rng.random()
        U[cy - rad : cy + rad, cx - rad : cx + rad] = 0.50

    # Spatially varying F & k fields:
    # Sky = organic coral/labyrinth tendrils (F=0.036, k=0.059)
    # Ground = bold woodblock zebra waves (F=0.044, k=0.061)
    F_map = (0.0365 * (1.0 - horizon_sim) + 0.0445 * horizon_sim).astype(np.float32)
    k_map = (0.0592 * (1.0 - horizon_sim) + 0.0615 * horizon_sim).astype(np.float32)

    # Warm-up 1,100 PDE iterations so Frame 0 ALREADY opens mid-bloom (instant 0.2s visual hook!)
    Du, Dv = 0.16, 0.08
    for _ in range(1100):
        uvv = U * V * V
        U += (Du * laplacian(U) - uvv + F_map * (1.0 - U))
        V += (Dv * laplacian(V) + uvv - (F_map + k_map) * V)
        np.clip(U, 0.0, 1.0, out=U)
        np.clip(V, 0.0, 1.0, out=V)

    return U, V, F_map, k_map


def render_daily_reel(seed, motif, palette_name, duration=30.0, out_prefix=None):
    pal = PALETTES[palette_name]
    date_str = datetime.now().strftime("%Y-%m-%d")
    tag = out_prefix or f"{date_str}_monolith-signal_{motif}_{palette_name}_s{seed}"
    run_dir = os.path.join(OUT_ROOT, tag)
    os.makedirs(run_dir, exist_ok=True)

    audio_path = os.path.join(run_dir, f"{tag}_audio.m4a")
    mp4_path = os.path.join(run_dir, f"{tag}_1080x1920.mp4")
    cover_path = os.path.join(run_dir, f"{tag}_Cover_1080x1920.png")
    qa_path = os.path.join(run_dir, f"{tag}_QA_sheet.jpg")

    print(f"[1/4] Synthesizing {duration:.0f}s hypnotic bass soundtrack...", flush=True)
    bpm = generate_hypnotic_audio(audio_path, seed=seed, duration=duration)
    beat_s = 60.0 / bpm

    print(f"[2/4] Building '{motif}' surreal monolith masks & warming up Gray-Scott PDE...", flush=True)
    sil_hi, glow_hi, hor_hi = build_motif_layers(motif, W, H)
    sil_sim = np.asarray(Image.fromarray((sil_hi * 255).astype(np.uint8)).resize((SIM_W, SIM_H), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
    hor_sim = np.asarray(Image.fromarray((hor_hi * 255).astype(np.uint8)).resize((SIM_W, SIM_H), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0

    U, V, F_map, k_map = init_reaction_diffusion(seed, hor_sim, sil_sim)

    # Pre-build subtle organic risograph grain & internal monolith star-speckles (locked in screen space)
    rng_g = np.random.default_rng(seed + 42)
    grain = (rng_g.standard_normal((H, W)).astype(np.float32) * 0.042)
    # Subtle star-dust speckles inside obsidian monolith (like carved basalt ink!)
    speckle = (rng_g.random((H, W), dtype=np.float32) > 0.9965).astype(np.float32) * 0.55

    # Precompute radial vignette for deep framing
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    vign = 1.0 - 0.28 * (((xx - W * 0.5) / (W * 0.62)) ** 2 + ((yy - H * 0.48) / (H * 0.62)) ** 2)
    vign = np.clip(vign, 0.58, 1.06)[:, :, None]

    total_frames = int(duration * FPS)
    Du, Dv = 0.16, 0.08
    qa_indices = {int(total_frames * p) for p in [0.02, 0.20, 0.40, 0.60, 0.80, 0.96]}
    cover_idx = int(total_frames * 0.48)
    qa_thumbs = []

    print(f"[3/4] Simulating & encoding {total_frames} frames ({duration:.1f}s @ {FPS}fps) -> H.264 MP4...", flush=True)
    ffmpeg_cmd = [
        FFMPEG, "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "pipe:0",
        "-i", audio_path,
        "-vf", "scale=in_range=full:out_range=tv,format=yuv420p",
        "-color_range", "tv",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "medium",
        "-r", str(FPS),
        "-c:a", "copy",
        "-shortest", "-movflags", "+faststart",
        mp4_path,
    ]
    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

    try:
        for f in range(total_frames):
            t = f / float(FPS)
            # Advance Gray-Scott PDE 7 steps per frame -> organic, hypnotic, non-jittery evolution!
            # Gently oscillate F_map slightly with the bass bar so patterns pulse & branch organically
            bar_wave = 0.0018 * math.sin(2.0 * math.pi * t / (beat_s * 4.0))
            F_t = F_map + bar_wave
            for _ in range(7):
                uvv = U * V * V
                U += (Du * laplacian(U) - uvv + F_t * (1.0 - U))
                V += (Dv * laplacian(V) + uvv - (F_t + k_map) * V)
                np.clip(U, 0.0, 1.0, out=U)
                np.clip(V, 0.0, 1.0, out=V)

            # Upscale continuous scalar field V smoothly to 1080x1920 BEFORE crisp 2-color thresholding
            v_hi = np.asarray(
                Image.fromarray(np.clip(V * 255.0, 0, 255).astype(np.uint8)).resize((W, H), Image.Resampling.BICUBIC),
                dtype=np.float32,
            ) / 255.0

            # Subtle beat-reactive contour threshold breathing
            beat_pulse = 0.5 + 0.5 * math.sin(2.0 * math.pi * t / (beat_s * 2.0))
            thresh = 0.215 - 0.014 * beat_pulse
            # Crisp woodblock / risograph ink ramp (razor-sharp organic edges!)
            ink_field = np.clip((v_hi + grain - thresh) / 0.042, 0.0, 1.0)
            # Subtle inner highlight ridge along pattern cores
            ridge = np.clip((v_hi - (thresh + 0.11)) / 0.14, 0.0, 1.0)

            # Compose base 2-color living Turing canvas
            rgb = (
                pal["dark"][None, None, :] * (1.0 - ink_field[:, :, None])
                + pal["ink"][None, None, :] * ink_field[:, :, None]
                + (pal["ink_hi"] - pal["ink"])[None, None, :] * (ridge[:, :, None] * 0.48)
            )

            # Composite obsidian monolith silhouette + delicate basalt speckles + living edge bleed
            sil_alpha = sil_hi[:, :, None]
            monolith_col = pal["dark"][None, None, :] + pal["ink"][None, None, :] * (speckle[:, :, None] * (0.4 + 0.3 * beat_pulse))
            rgb = rgb * (1.0 - sil_alpha) + monolith_col * sil_alpha

            # Add glowing fracture & floating halo orb pulsing in time with the bass
            glow_boost = (0.78 + 0.26 * beat_pulse) * glow_hi[:, :, None]
            rgb = rgb * (1.0 - np.clip(glow_boost * 0.85, 0.0, 0.92)) + pal["eye"][None, None, :] * np.clip(glow_boost, 0.0, 1.0)

            # Apply subtle architectural vignette
            rgb = np.clip(rgb * vign, 0, 255).astype(np.uint8)

            proc.stdin.write(rgb.tobytes())

            if f == cover_idx:
                Image.fromarray(rgb, mode="RGB").save(cover_path, optimize=True)
            if f in qa_indices:
                th = Image.fromarray(rgb, mode="RGB").resize((360, 640), Image.Resampling.LANCZOS)
                d = ImageDraw.Draw(th)
                d.rectangle([8, 8, 128, 36], fill=(8, 8, 10))
                d.text((16, 14), f"t={t:.1f}s", fill=(255, 204, 156))
                qa_thumbs.append(th)

            if f % 180 == 0 or f == total_frames - 1:
                print(f"      frame {f+1}/{total_frames} (t={t:.1f}s)", flush=True)

        proc.stdin.close()
    except Exception:
        proc.kill()
        raise

    err = proc.stderr.read().decode("utf-8", errors="ignore")
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"FFmpeg failed:\n{err[-800:]}")

    # Build 3x2 QA contact sheet
    sheet = Image.new("RGB", (360 * 3, 640 * 2), (8, 8, 10))
    for i, th in enumerate(qa_thumbs[:6]):
        sheet.paste(th, ((i % 3) * 360, (i // 3) * 640))
    sheet.save(qa_path, quality=90)

    # Verify media & loudness
    vol = subprocess.run(
        [FFMPEG, "-i", mp4_path, "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True,
        text=True,
    ).stderr
    mean_v = next((l.strip() for l in vol.splitlines() if "mean_volume" in l), "")
    max_v = next((l.strip() for l in vol.splitlines() if "max_volume" in l), "")

    caption = POETIC_CAPTIONS[seed % len(POETIC_CAPTIONS)]
    meta = {
        "seed": seed,
        "motif": motif,
        "palette": palette_name,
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
    meta_path = os.path.join(run_dir, f"{tag}_manifest.json")
    with open(meta_path, "w", encoding="utf-8") as mf:
        json.dump(meta, mf, indent=2)

    print(f"[4/4] DONE: {mp4_path} ({meta['size_mb']} MB) | {mean_v} | {max_v}", flush=True)
    return meta


def render_riso_reel(seed, palette="auto", music="auto", duration=15, out_prefix=None, use_cf_ref=False):
    node_bin = shutil.which("node") or "/usr/local/bin/node"
    riso_dir = os.path.join(STUDIO_DIR, "risograph_reel_engine")
    export_mjs = os.path.join(riso_dir, "export_reel.mjs")
    if not os.path.isfile(export_mjs) or not os.path.exists(node_bin):
        print("[riso] Node or risograph_reel_engine/export_reel.mjs missing; falling back to pure-Python RD renderer.", flush=True)
        pal_fallback = "vermilion" if palette in (None, "auto") or palette not in PALETTES else palette
        return render_daily_reel(seed, MOTIFS[seed % len(MOTIFS)], pal_fallback, float(duration), out_prefix)

    tag = out_prefix or f"riso_signal_{seed}"
    run_dir = os.path.join(OUT_ROOT, tag)
    os.makedirs(run_dir, exist_ok=True)
    mp4_path = os.path.join(run_dir, f"{tag}_1080x1920.mp4")
    cover_path = os.path.join(run_dir, f"{tag}_Cover_1080x1920.png")
    qa_path = os.path.join(run_dir, f"{tag}_QA_sheet.jpg")
    manifest_path = os.path.join(run_dir, f"{tag}_manifest.json")

    cmd = [
        node_bin, export_mjs,
        "--seed", str(seed),
        "--palette", palette or "auto",
        "--music", music or "auto",
        "--duration", str(int(round(duration))),
        "--fps", str(FPS),
        "--out", mp4_path,
        "--cover", cover_path,
        "--qa-strip", qa_path,
        "--manifest", manifest_path,
    ]
    if use_cf_ref or str(os.environ.get("USE_CLOUDFLARE_REF", "")).strip().lower() in ("1", "true", "yes", "on"):
        cmd.append("--use-cf-ref")

    env = os.environ.copy()
    env["PATH"] = f"/usr/local/bin:/opt/homebrew/bin:/Users/ganeshgovalkar/miniforge3/envs/reels/bin:{env.get('PATH', '')}"
    try:
        subprocess.run(cmd, cwd=riso_dir, env=env, check=True)
    except Exception as exc:
        print(f"[riso] Exporter failed ({exc}); falling back to pure-Python RD renderer so daily slot never breaks.", flush=True)
        pal_fallback = "vermilion" if palette in (None, "auto") or palette not in PALETTES else palette
        return render_daily_reel(seed, MOTIFS[seed % len(MOTIFS)], pal_fallback, float(duration), out_prefix)

    with open(manifest_path, "r", encoding="utf-8") as mf:
        return json.load(mf)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=int(datetime.now().strftime("%Y%m%d")))
    ap.add_argument("--motif", choices=MOTIFS, default=None)
    ap.add_argument("--palette", type=str, default="auto")
    ap.add_argument("--duration", type=float, default=15.0)
    ap.add_argument("--prefix", type=str, default=None)
    ap.add_argument("--renderer", choices=["riso", "cml", "rd"], default=os.environ.get("MONOLITH_RENDERER", "riso"))
    ap.add_argument("--music", type=str, default="auto")
    ap.add_argument("--use-cf-ref", action="store_true")
    ap.add_argument("--cml-preset", type=str, default=None)
    ap.add_argument("--cml-prompt", type=str, default=None)
    ap.add_argument("--auto", action="store_true", help="Auto-generate unique creature, palette & music from date seed")
    args = ap.parse_args()

    if args.renderer == "riso":
        meta = render_riso_reel(
            seed=args.seed,
            palette="auto" if args.auto and args.palette == "auto" else args.palette,
            music="auto" if args.auto and args.music == "auto" else args.music,
            duration=int(round(args.duration)),
            out_prefix=args.prefix,
            use_cf_ref=args.use_cf_ref,
        )
        print(json.dumps(meta, indent=2))
    elif args.renderer == "cml":
        import sys
        cml_scripts = os.path.join(STUDIO_DIR, "creative-motion-lab", "scripts")
        if cml_scripts not in sys.path:
            sys.path.insert(0, cml_scripts)
        from cml_daily_bridge import render_cml_daily_reel
        meta = render_cml_daily_reel(
            seed=args.seed,
            preset=args.cml_preset,
            prompt=args.cml_prompt,
            duration=int(round(args.duration)),
            fps=FPS,
            out_prefix=args.prefix,
        )
        print(json.dumps(meta, indent=2))
    else:
        pal_keys = list(PALETTES.keys())
        day_index = datetime.now().timetuple().tm_yday
        motif = args.motif or (MOTIFS[day_index % len(MOTIFS)] if args.auto else "obelisk")
        palette = args.palette if args.palette in PALETTES else (pal_keys[day_index % len(pal_keys)] if args.auto else "vermilion")
        render_daily_reel(args.seed, motif, palette, args.duration, args.prefix)
