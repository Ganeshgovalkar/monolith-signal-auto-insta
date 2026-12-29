# -*- coding: utf-8 -*-
"""
Generate the Brand Kit + matching 1080x1080 2-color procedural Profile Avatar PNG
for our new fully automated generative-art Instagram account.
"""

import os
import numpy as np
from PIL import Image

from daily_generator import PALETTES, laplacian

STUDIO_DIR = os.path.dirname(os.path.abspath(__file__))
BRAND_DIR = os.path.join(STUDIO_DIR, "brand_kit")
os.makedirs(BRAND_DIR, exist_ok=True)


def build_avatar():
    pal = PALETTES["vermilion"]
    sim_n = 270
    rng = np.random.default_rng(202601)
    U = np.ones((sim_n, sim_n), dtype=np.float32)
    V = np.zeros((sim_n, sim_n), dtype=np.float32)

    yy, xx = np.mgrid[0:sim_n, 0:sim_n].astype(np.float32)
    nx = (xx - sim_n * 0.5) / (sim_n * 0.5)
    ny = (yy - sim_n * 0.5) / (sim_n * 0.5)
    r = np.sqrt(nx ** 2 + ny ** 2)

    # Seed dense chaotic nuclei across the entire canvas so Turing labyrinths fill 100% of the circle!
    for _ in range(240):
        cy = int(rng.integers(4, sim_n - 4))
        cx = int(rng.integers(4, sim_n - 4))
        rad = int(rng.integers(2, 5))
        V[cy - rad : cy + rad, cx - rad : cx + rad] = 0.28 + 0.14 * rng.random()
        U[cy - rad : cy + rad, cx - rad : cx + rad] = 0.48

    # Classic lush woodblock Turing labyrinth regime
    F, k = 0.042, 0.060
    for _ in range(2200):
        uvv = U * V * V
        U += (0.16 * laplacian(U) - uvv + F * (1.0 - U))
        V += (0.08 * laplacian(V) + uvv - (F + k) * V)
        np.clip(U, 0.0, 1.0, out=U)
        np.clip(V, 0.0, 1.0, out=V)

    # Upscale to 1080x1080 and apply crisp 2-color woodblock threshold
    S = 1080
    v_hi = np.asarray(
        Image.fromarray(np.clip(V * 255.0, 0, 255).astype(np.uint8)).resize((S, S), Image.Resampling.BICUBIC),
        dtype=np.float32,
    ) / 255.0

    yyh, xxh = np.mgrid[0:S, 0:S].astype(np.float32)
    nxh = (xxh - S * 0.5) / (S * 0.5)
    nyh = (yyh - S * 0.5) / (S * 0.5)
    rh = np.sqrt(nxh ** 2 + nyh ** 2)

    ink = np.clip((v_hi - 0.205) / 0.04, 0.0, 1.0)
    rgb = pal["dark"][None, None, :] * (1.0 - ink[:, :, None]) + pal["ink"][None, None, :] * ink[:, :, None]

    # Iconic circular avatar centerpiece: obsidian split obelisk + glowing halo orb
    in_obelisk = (nyh > -0.32) & (nyh < 0.95) & (np.abs(nxh) < (0.20 + 0.08 * np.clip((nyh + 0.32) / 1.2, 0, 1)))
    in_peak = (nyh >= -0.46) & (nyh <= -0.32) & (np.abs(nxh) < (0.20 * np.clip((nyh + 0.46) / 0.14, 0, 1)))
    mono = in_obelisk | in_peak
    fracture = mono & (np.abs(nxh) < 0.022)
    rgb[mono & (~fracture)] = pal["dark"]
    rgb[fracture] = pal["eye"]

    # Glowing halo orb above peak
    od = np.sqrt(nxh ** 2 + (nyh + 0.62) ** 2)
    ring_g = np.exp(-((od - 0.14) / 0.022) ** 2)
    core_g = np.clip((0.055 - od) / 0.012, 0.0, 1.0)
    glow = np.clip(ring_g + core_g, 0.0, 1.0)[:, :, None]
    rgb = rgb * (1.0 - glow * 0.85) + pal["eye"][None, None, :] * glow

    # Subtle outer dark circular vignette for Instagram's circular avatar crop
    vig = np.clip(1.0 - 0.35 * np.clip((rh - 0.72) / 0.35, 0, 1), 0.55, 1.0)[:, :, None]
    rgb = np.clip(rgb * vig, 0, 255).astype(np.uint8)

    out_png = os.path.join(BRAND_DIR, "monolith_signal_profile_avatar_1080x1080.png")
    Image.fromarray(rgb, mode="RGB").save(out_png, optimize=True)
    print(f"[brand] Saved avatar: {out_png}")
    return out_png


def write_brand_kit():
    md = """# Automated Generative-Art Instagram Brand Kit & Daily Routine Blueprint

**Concept:** 100% original, fully automated daily hypnotic **2-Color Reaction-Diffusion & Surreal Monolith** Instagram account (completely separate from `@aanya.design.updates`).  
**Cost per Daily Reel:** `$0 / ₹0` (pure local Python/NumPy Gray-Scott PDE simulation + procedural modular bass audio).  
**AI Label (2026 Meta Rule):** **`OFF`** on every Reel (100% mathematical procedural code — zero generative AI imagery or faces).

---

## 1. Handle & Name Ideas (Pick One When Creating the Account)

| Option | Handle Idea | Display Name | Vibe |
| :--- | :--- | :--- | :--- |
| **1 (Recommended)** | `@monolith.signal` | `monolith signal` | Cryptic, cult generative-art brand |
| **2** | `@turing.monolith` | `turing monolith` | Explicit nod to Alan Turing's reaction-diffusion math |
| **3** | `@static.obelisk` | `static obelisk` | Minimalist Brutalist + analog static aesthetic |
| **4** | `@shader.monolith` | `shader monolith` | Creative-coding & shader-art discovery |
| **5** | `@ink.diffusion` | `ink diffusion` | Tactile woodblock / printmaking feel |

---

## 2. Profile Bio & Setup (Zero Clutter — Cult Artist Positioning)

- **Category:** `Artist` or `Digital Creator`
- **Profile Avatar:** `monolith_signal_profile_avatar_1080x1080.png` (attached — 2-color vermilion/obsidian reaction-diffusion + split obelisk + halo orb, designed specifically for Instagram's circular crop)
- **Bio (3 short lines):**
  ```text
  generative artist + code
  two equations, one horizon
  daily reaction-diffusion studies
  ```
- **Highlight #1 (after Week 1):** `math` — 2–3 Stories showing the Gray-Scott equations + raw simulation steps to satisfy commenters asking *"how do you make this?"*

---

## 3. Daily Rotation Matrix (No Two Days Look Identical)

Every evening at **8:00 PM IST**, the automated generator rotates **Seed (`YYYYMMDD`) × Motif × 2-Color Palette × Bass Key/BPM**:
- **4 Surreal Architectural Motifs:** `obelisk` (split monolith + halo + lone watcher) · `portal` (floating brutalist arch) · `pyramid` (stepped ziggurat + eclipse ring) · `towers` (twin brutalist towers + bridge)
- **4 Cohesive 2-Color Palettes:** `vermilion` (burnt orange on obsidian) · `cobalt` (electric blue on obsidian) · `ochre` (phosphor gold on obsidian) · `crimson` (deep red on obsidian)
- **Caption Style:** Strictly 3–7 word poetic micro-caption (e.g., *"the signal remembers the shape"*) with **zero hashtags** (or max 3 ultra-niche tags like `#generativeart #reactiondiffusion #creativecoding` — pure watch-time + DM-share optimization).

---

## 4. Automated Daily OpenBot Routine (Ready to Activate Once You Create the IG Account)

- **Schedule:** Every day at **8:00 PM IST (`20:00 Asia/Kolkata`)**
- **Step 1 (Local Generator — ~45s):** Runs `daily_generator.py` with today's date seed (`YYYYMMDD`) + rotating motif/palette → outputs `1080×1920`, `30.0s`, `30 fps`, `h264/yuv420p/tv`, `-14.5 dB` stereo AAC MP4 + matching Cover PNG + manifest JSON.
- **Step 2 (Automated QA Gate):** Verifies file size, `1080×1920` dimensions, `30.0s` duration, non-clipping audio (`max_volume < 0 dB`).
- **Step 3 (Direct Publish — No Daily Approval):** Uploads directly to the new Instagram account in **true 9:16 (`Original` crop)**, applies Cover PNG, `Share to feed: ON`, `AI label: OFF`, posts poetic micro-caption, and logs the live URL.
- **Safety Stop:** If Instagram ever logs out or presents a CAPTCHA/2FA challenge during an unattended run, the routine pauses cleanly and notifies you to re-verify once.
"""
    out_md = os.path.join(BRAND_DIR, "Brand_Kit_And_Daily_Routine_Plan.md")
    with open(out_md, "w", encoding="utf-8") as f:
        f.write(md)
    print(f"[brand] Saved Brand Kit: {out_md}")
    return out_md


if __name__ == "__main__":
    build_avatar()
    write_brand_kit()
