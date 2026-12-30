# `@monolith_signal` Locked Visual, Region-Mask & Audio Style Guide

Pure-code modular HTML5 Canvas 2D *Taking Tiger Mountain* (`DhY2tJgBmhI` / `localhost:8777`) engine in the style of **dark psychedelic folk art, neo-expressionist illustration, and experimental punk screen printing** (`1080×1920`, `30 FPS`, `15s` seamless loop, zero raster pixels drawn, zero animals/creatures, zero forced floor).

## 1. Per-Region Surface Architecture (Zero Spillover!)
Every character is partitioned into **6 separately addressable, non-overlapping masked surfaces**:
1. `hat` (Hat / Crown — default peach base + dark marks, flow `-90°`)
2. `face_mask` (Face / Mask — independent oval/hood surface, flow `-35°`)
3. `collar_tie` (Collar / Scarf / Tie — default peach base + dark marks, flow `0°`)
4. `coat_shirt` (Coat / Shirt / Sleeves — primary garment + smooth drifting drypoint scratches + shaggy fringe, flow `90°`)
5. `trousers` (Trousers / Lower Hem — bleeds off bottom edge, never a floor bar, flow `128°`)
6. `accessory` (Staff / Lantern / Key / Blade / Prop, flow `-75°`)

Each surface clips strictly with `"evenodd"`, transforms in local surface coordinates around its pivot, runs its own visually distinct pattern + smooth directional animation behaviour + smooth physics (or inherits global physics), and strokes its own smoothly rippling hand-inked outline.

## 2. Smooth Directional Motion Rules
- **Continuous eased velocity:** Every pattern flows along its region's `flowAngleDeg` unit vector using `smoothEasedProgress` (`accelStrength = 0.14`, strictly positive derivative so motion never reverses or snaps).
- **Exact seamless `15s` loop:** Tiled patterns repeat on exact periodic tile counts shifted by integer tile periods; scatter patterns wrap by exact integer multiples of padded bounding spans (`[-pad, w+pad] × [-pad, h+pad]`). Frame 450 (`t=15.0s`) matches Frame 0 (`t=0.0s`) pixel-for-pixel.
- **Zero chaotic jumping:** Legacy discrete `6/8/10 FPS` `boilStep`/`scratchStep`/`outlineStep` random snaps are replaced by smooth periodic harmonic noise (`smoothPeriodicNoise`) and cubic Hermite interpolated noise (`smoothInterpolatedNoise`).

## 3. Neighbour Pattern Distinctness Rules (`modules/patternDistinctness.js`)
- Adjacent regions (`hat↔face_mask↔collar_tie↔coat_shirt↔trousers`, plus `accessory↔hat/face_mask/coat_shirt`) never receive similar-looking patterns (`CONFLICT_THRESHOLD = 0.58`).
- Explicitly forbidden neighbour pairs include `waves|scales`, `waves|zigzag`, `scales|zigzag`, `hatch|fringe`, `spots|cells`, `spots|grain`, `spirals|rings`, `sunbursts|rosettes`, `stripes|fringe`, and `stripes|waves`.
- Every character receives **6 unique pattern families** across its 6 regions.
- Manual overrides in the studio trigger `#conflict-banner` with a concrete replacement suggestion and one-click **Apply distinct suggestion** button.

## 4. Reusable Modules (`risograph_reel_engine/modules/`)
- `rng.js` — deterministic seeded PRNG, easing, `smoothEasedProgress`, `smoothPeriodicNoise`, `smoothInterpolatedNoise`
- `patternDistinctness.js` — 5-axis taxonomy, adjacency graph, similarity scorer, conflict detector & backtracking resolver
- `physics.js` — 7 smooth directional physics modes (`float`, `gravity`, `orbit`, `repel`, `attract`, `bounce`, `vortex`) + global inheritance
- `animationBehaviours.js` — 6 smooth behaviours (`breathe`, `flow`, `reveal`, `jitter`, `rotate`, `morph`) + continuous periodic phases
- `patterns.js` — all 16 clearly differentiated handmade folk patterns
- `masking.js` — reusable clipped `renderRegionSurface` renderer with smooth contour ripple & drifting scratches
- `proceduralCharacter.js` — standalone 6-region offline/preview character

## 5. Locked Palette & Audio
- Default **`reference`**: `#e1461d` vermilion orange, `#090605` pitch black, `#ee8e5a` / `#d97542` warm peach, `#d984c0` / `#4a273d` occult eye, `#bab2f2` hood eyes. Manual toggle **`vibrant`** via `P` or `?palette=vibrant`.
- 6 seed-mutated stereo music genres (`mycelial_dub`, `nocturne_kalimba`, `velvet_acid_arp`, `abyssal_handpan`, `ritual_poly`, `lofi_organ_trance`), mastered `-14.5 dB` RMS / `< -1.5 dB` peak.
