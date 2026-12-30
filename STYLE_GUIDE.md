# `@monolith_signal` Locked Visual, Region-Mask & Audio Style Guide

Pure-code modular HTML5 Canvas 2D *Taking Tiger Mountain* (`DhY2tJgBmhI` / `localhost:8777`) engine in the style of **dark psychedelic folk art, neo-expressionist illustration, and experimental punk screen printing** (`1080×1920`, `30 FPS`, `15s` seamless loop, zero raster pixels drawn, zero animals/creatures, zero forced floor).

## 1. Per-Region Surface Architecture (Zero Spillover!)
Every character is partitioned into **6 separately addressable, non-overlapping masked surfaces**:
1. `hat` (Hat / Crown — default peach base + dark marks)
2. `face_mask` (Face / Mask — independent oval/hood surface)
3. `collar_tie` (Collar / Scarf / Tie — default peach base + dark marks)
4. `coat_shirt` (Coat / Shirt / Sleeves — primary garment + drypoint scratches + shaggy fringe)
5. `trousers` (Trousers / Lower Hem — bleeds off bottom edge, never a floor bar)
6. `accessory` (Staff / Lantern / Key / Blade / Prop)

Each surface clips strictly with `"evenodd"`, transforms in local surface coordinates around its pivot, runs its own pattern + animation behaviour + physics (or inherits global physics), and strokes its own `10 FPS` boiling outline.

## 2. Reusable Modules (`risograph_reel_engine/modules/`)
- `rng.js` — deterministic seeded PRNG & organic hand-inked polygons
- `physics.js` — 7 per-surface physics modes (`float`, `gravity`, `orbit`, `repel`, `attract`, `bounce`, `vortex`) + global inheritance & exact seamless loop wrapping
- `animationBehaviours.js` — 6 behaviours (`breathe`, `flow`, `reveal`, `jitter`, `rotate`, `morph`) + independent clocks (`8 FPS` boil, `6 FPS` scratch, `10 FPS` outline)
- `patterns.js` — all 16 handmade folk patterns (`spots`, `cells`, `waves`, `hatch`, `grain`, `checks`, `eyes`, `fringe`, `scales`, `spirals`, `sunbursts`, `zigzag`, `rosettes`, `rings`, `stripes`, `leaves`)
- `masking.js` — reusable clipped `renderRegionSurface` renderer
- `proceduralCharacter.js` — standalone 6-region offline/preview character

## 3. Locked Palette & Audio
- Default **`reference`**: `#e1461d` vermilion orange, `#090605` pitch black, `#ee8e5a` / `#d97542` warm peach, `#d984c0` / `#4a273d` occult eye, `#bab2f2` hood eyes. Manual toggle **`vibrant`** via `P` or `?palette=vibrant`.
- 6 seed-mutated stereo music genres (`mycelial_dub`, `nocturne_kalimba`, `velvet_acid_arp`, `abyssal_handpan`, `ritual_poly`, `lofi_organ_trance`), mastered `-14.5 dB` RMS / `< -1.5 dB` peak.
