# `@monolith_signal` Locked Visual & Audio Style Guide

Pure-code HTML5 Canvas 2D *Taking Tiger Mountain* (`ref_recreation` / `localhost:8777`) risograph engine in the style of **dark psychedelic folk art, neo-expressionist illustration, and experimental punk screen printing** (`1080×1920`, `30 FPS`, `15s` seamless loop, zero raster pixels drawn, zero forced floor).

## 1. Locked Palette (Default Vermilion Orange + Black + Peach)
- **`reference` (Default — Daily Automated Runs):**
  - Backdrop: `#e1461d` (striking vermilion orange; grain light `255,198,152`, dark `120,22,5`)
  - Primary Ink: `#090605` (pitch black)
  - Print Accent: `#ee8e5a` (warm peach, shadow `#d97542`)
  - Supernatural Occult Eye: `#d984c0` sclera / `#4a273d` iris
  - Peeking Face Eyes: `#bab2f2` (pale orchid/periwinkle)
- **`vibrant` (Manual Toggle via `P` or `?palette=vibrant`):**
  - Backdrop: `#16235c`, ink `#0a0f29`, accent `#00c9c0` / `#1b8ef2`, eye `#ff3e8a` / `#4b1d7f`, face eyes `#ffd426`.

## 2. Exact 4 Print Patterns (Zero Neon Confetti, Zero Side-Ferns, Zero Forced Floor)
1. **Flowing Draped Coat Blotches (`bodyPath`):** Vertical columns (`33px` col, `30px` row, 80% `peach` / 20% `peachShadow` on `ink`) flowing downward at `42 px/s` seamlessly over `15s`, plus shaggy hand-inked `ink` perimeter fringe strokes.
2. **Inverted Speckled Witch Hat / Mask / Crown (`hatPath`):** Upper peach components (`<= 42%` height) filled `peach` with boiling `ink` flecks (`8 FPS`, `±2px`) and crisp `2.6px` `ink` outline.
3. **Boiling Knitted Scarf / Patterned Clothing / Props (`knitPath`):** Lower peach components (`> 42%` height) filled `peach` with dense short `ink` hatch lines boiling in place (`8 FPS`, `±2.8px`).
4. **Optional Warped Trouser/Lower-Hem Checkerboard (`checkerPath`):** Shown inside the lower robe on even seeds only (never a horizontal floor bar), sliding diagonally down-left seamlessly over `15s`.

## 3. Subject & Cloudflare Tracing Direction
- **36 distinct strange, mysterious folkloric characters** featuring exaggerated silhouettes, unusual masks, witch-like hats, supernatural eyes, patterned clothing, and surreal accessories (zero animals/creatures).
- Generated via Cloudflare Workers AI `@cf/black-forest-labs/flux-2-klein-4b` (`576×1024` native 9:16), segmented directly from vermilion orange background (`bgDist`), pitch black (`lum < 92`), warm peach (split into upper `hatMask` / lower `knitMask`), and supernatural eyes, traced into pure SVG polygons (Marching Squares + 2-pass Chaikin smoothing), and immediately discarded.
- **Full-bleed 9:16 frame fill:** Figures span ~94–99% vertical height with lower robes bleeding off the bottom edge.

## 4. Audio (6 Seed-Mutated Animation-Matched Genres)
`mycelial_dub` (80 BPM) · `nocturne_kalimba` (88 BPM) · `velvet_acid_arp` (96 BPM) · `abyssal_handpan` (72 BPM) · `ritual_poly` (84 BPM) · `lofi_organ_trance` (76 BPM) — 48 kHz stereo, mastered `-14.5 dB` RMS / `< -1.5 dB` peak.
