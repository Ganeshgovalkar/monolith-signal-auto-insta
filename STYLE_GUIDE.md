# `@monolith_signal` Locked Visual & Audio Style Guide

Pure-code HTML5 Canvas 2D *Taking Tiger Mountain* (`ref_recreation` / `localhost:8777`) risograph engine for daily automated `1080×1920` Instagram Reels (`30 FPS`, `15s` seamless loop, zero raster pixels drawn, zero blurry glow, zero forced floor).

## 1. Locked 2 Palettes (Exact `ref_recreation/config.js` Values)
- **`reference` (Reference Risograph):**
  - Backdrop: `#e1461d` (grain light `255,198,152`, dark `120,22,5`)
  - Primary Ink: `#090605`
  - Print Accent: `#ee8e5a` (shadow `#d97542`)
  - Occult Eye: `#d984c0` sclera / `#4a273d` iris
  - Peeking Face Eyes: `#bab2f2`
- **`vibrant` (Monolith Vibrant):**
  - Backdrop: `#16235c` (grain light `255,212,38`, dark `10,14,42`)
  - Primary Ink: `#0a0f29`
  - Print Accent: `#00c9c0` (shadow `#1b8ef2`)
  - Occult Eye: `#ff3e8a` sclera / `#4b1d7f` iris
  - Peeking Face Eyes: `#ffd426`

## 2. Exact 4 Print Patterns (Zero Neon Confetti, Zero Side-Ferns, Zero Forced Floor)
1. **Flowing Draped Coat Blotches (`bodyPath`):** Vertical columns (`33px` col, `30px` row, 80% `peach` / 20% `peachShadow` on `ink`) flowing downward at `42 px/s` seamlessly over `15s`, plus shaggy hand-inked `ink` perimeter fringe strokes.
2. **Inverted Speckled Hat/Crown (`hatPath`):** Solid `peach` fill with boiling `ink` organic flecks (`8 FPS`, `±2px` boil) and crisp thin woodblock edge.
3. **Boiling Knitted Scarf/Collar (`knitPath`):** Solid `peach` fill with dense short `ink` hatch lines boiling in place (`8 FPS`, `±2.8px`).
4. **Optional Warped Trouser/Lower-Hem Checkerboard (`checkerPath`):** Shown inside the lower garment on even seeds only (never a horizontal floor bar), sliding diagonally down-left seamlessly over `15s`.

## 3. Subject & Framing Rules
- **36 non-creature surreal folk-occult figures** (hooded wizards, lantern hermits, twin watchers, tarot sages, key wardens, etc. — zero animals/creatures).
- Generated via Cloudflare Workers AI `@cf/black-forest-labs/flux-2-klein-4b` (`576×1024` native 9:16), traced into pure vector polygons (Marching Squares + 2-pass Chaikin smoothing), and immediately discarded (zero raster pixels drawn).
- **Full-bleed 9:16 frame fill:** Figures fill ~94–99% vertical frame height with lower robes bleeding cleanly off the bottom edge.
- **No forced floor**, no sky confetti dots, no side-ferns.

## 4. Audio (6 Seed-Mutated Animation-Matched Genres)
`mycelial_dub` (80 BPM) · `nocturne_kalimba` (88 BPM) · `velvet_acid_arp` (96 BPM) · `abyssal_handpan` (72 BPM) · `ritual_poly` (84 BPM) · `lofi_organ_trance` (76 BPM) — 48 kHz stereo, mastered `-14.5 dB` RMS / `< -1.5 dB` peak.
