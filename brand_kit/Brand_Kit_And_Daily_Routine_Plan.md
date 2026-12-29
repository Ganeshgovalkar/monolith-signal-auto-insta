# Automated Generative-Art Instagram Brand Kit & Daily Routine Blueprint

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

---

## 5. Zero-OpenBot 100% Cloud-Automated Architecture (Runs Even With Your Mac Off)

Instagram’s official **Meta Graph API (Instagram Content Publishing API)** publishes Reels directly from any **public HTTPS `.mp4` URL** — zero browser, zero CAPTCHA, zero OpenBot required:

```text
GitHub Actions Cron (30 14 * * * UTC = 8:00 PM IST daily — FREE)
   ↓ runs daily_generator.py (30s H.264 MP4 + Cover PNG)
Public HTTPS Video Host (Cloudflare R2 Free / Vercel Blob / GitHub Releases)
   ↓ passes public https://.../reel.mp4 URL
Publish to Instagram Reels:
   • Option A (Direct, $0/mo): Official Meta Graph API (2 POST calls: create REELS container → publish)
   • Option B (No-Code Third-Party): Make.com / n8n / Metricool / Buffer / Upload-Post webhook
```

### One-Time 5-Minute Setup (Only Needed Once)
1. Create the new Instagram account and switch it to a free **Professional (Creator or Business)** account.
2. Link a free Facebook Page in Meta Business Suite (required by Meta’s API).
3. Either generate a **Meta Graph API token** (for direct `$0` GitHub Actions publishing) **or** connect the IG account once inside **Make.com / n8n / Metricool / Buffer** and paste the webhook/API key into GitHub Secrets.
4. After that, 1 original 30s Reel renders and publishes automatically every day at **8:00 PM IST** in the cloud with zero human intervention.
