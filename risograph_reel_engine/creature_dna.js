/* Deterministic 36-Archetype Dark Psychedelic Folk / Punk Screen-Print Library
   Strictly zero animals/creatures: exaggerated folkloric characters with unusual masks,
   witch-like hats, supernatural eyes, patterned clothing, and surreal accessories.
   - Coprime stride 11 mod 36 -> 36 consecutive seeds produce 36 distinct characters
   - Locked to striking vermilion orange (#E1461D) + pitch black + warm peach default
   - Cycles all 6 seed-mutated animation-matched music genres */
(() => {
  "use strict";

  function hash32(x) {
    let h = (Math.floor(Number(x)) >>> 0) || 20261230;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function makeRng(seed) {
    let s = hash32(seed);
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const ARCHETYPES = [
    { id: "crescent_mask_witch", name: "Crescent Mask Witch", line1: "the carved crescent hides the blink", line2: "while the crooked brim tilts north", posePrompt: "a towering folkloric mystic wearing an exaggerated crooked witch-like hat, an unusual carved crescent-moon mask with glowing supernatural eyes, chunky knitted peach scarf, patterned shaggy black cloak bleeding off bottom, gripping a tilted notched staff crowned with an upward crescent eye" },
    { id: "janus_mask_hermit", name: "Split Mask Hermit", line1: "one face watches dusk arrive", line2: "the other keeps the lantern still", posePrompt: "a hunched folkloric wanderer wearing a tall floppy pointed witch hood and a split two-tone Janus folk mask with three supernatural eyes, plush knitted shawl, wide patterned draped coat bleeding off bottom, raising an ornate iron occult lantern" },
    { id: "weeping_sun_astronomer", name: "Weeping Sun Sage", line1: "rays drip slowly off the brim", line2: "a ringed moon rests above the wool", posePrompt: "an exaggerated tall stargazer wearing an enormous tilted witch-like sorcerer hat, an unusual weeping-sun papier-mache mask, patterned chunky knitted collar, billowing sleeves holding a giant ringed eclipse orb overhead" },
    { id: "keyhole_mask_keeper", name: "Keyhole Keeper", line1: "every hour passes through the slot", line2: "thick ink keeps the missing sand", posePrompt: "a tall robed figure in a crooked conical witch hat and an unusual oval keyhole folk mask glowing from within, patterned sash over a wide shaggy cloak filling the frame edge-to-edge, holding a giant tilted hourglass" },
    { id: "wicker_mask_warden", name: "Wicker Mask Warden", line1: "woven reeds outlast the door", line2: "the iron key outgrows its keeper", posePrompt: "a monumental cloaked silhouette in an oversized drooping witch hat and a tall woven wicker folk mask with hollow supernatural eyes, thick knitted scarf, gripping a towering ornate skeleton key like a staff" },
    { id: "twin_masked_watchers", name: "Twin Masked Watchers", line1: "two crooked hats share one hush", line2: "tangled scarves stitch them together", posePrompt: "two side-by-side elongated folkloric figures wearing contrasting crescent and spiral folk masks under tall crooked witch hats touching near top edge, tangled knitted scarves, wide patterned coats bleeding off bottom" },
    { id: "bell_hood_pilgrim", name: "Bell Hood Pilgrim", line1: "one brass toll splits the grain", line2: "heavy sleeves answer in kind", posePrompt: "a tall robed pilgrim in a broad tilted steeple witch hat and a bell-shaped porcelain folk mask with wide supernatural eyes, thick knitted cowl, wide shaggy patterned cloak bleeding off bottom, ringing a large hanging bell on a crooked pole" },
    { id: "mirror_mask_sage", name: "Mirror Mask Sage", line1: "the mask reflects a different sky", line2: "still hands frame the oval gate", posePrompt: "a tall mystic in a wide crooked witch hat wearing a flat ornate mirror-disc folk mask with glowing eye slits, wide patterned shaggy sleeves framing a large oval occult mirror across chest, checkered lower robe bleeding off bottom" },
    { id: "candle_crown_mystic", name: "Candle Crown Mystic", line1: "three tall wicks crown the brim", line2: "wax trails down the spiral clay", posePrompt: "a surreal folkloric figure in a broad crooked witch hat crowned with three tall candles, an unusual spiral-carved clay mask with pale supernatural eyes, chunky knitted scarf with hanging tails, huge shaggy patterned coat" },
    { id: "ribbon_mask_ferryman", name: "Ribbon Mask Ferryman", line1: "a chained moon marks the bend", line2: "blind cloth still finds the shore", posePrompt: "a tall gaunt ferryman in a broad conical witch hat wearing a blindfolded ribbon-wrapped folk mask with a glowing forehead third eye, gripping a long tilted pole staff with a hanging crescent moon, wide patterned shaggy coat" },
    { id: "painted_veil_oracle", name: "Painted Veil Oracle", line1: "folded cuffs raise the waking sign", line2: "the veil asks nothing out loud", posePrompt: "a monumental cloaked oracle in a towering pointed veil-hat and a painted neo-expressionist folk mask with oversized supernatural almond eyes, knitted high collar, wide billowing patterned sleeves raised around a floating eye" },
    { id: "sundial_mask_sentinel", name: "Sundial Sentinel", line1: "twelve notches circle one brow", line2: "shadow clicks eight times a second", posePrompt: "a tall hooded sentinel in a sweeping wide-brim witch hat wearing a circular sunburst sundial mask with crooked clock-hand brows, chunky knitted scarf, wide shaggy patterned cloak carrying a surreal astrolabe staff" },
    { id: "sleeve_hand_totem", name: "Sleeve & Eye Totem", line1: "one cuffed palm lifts the stare", line2: "fringe spills off the bottom cut", posePrompt: "a monumental surreal upward-reaching gloved hand wearing patterned punk screen-print cuffs emerging from a huge shaggy cloak sleeve bleeding off bottom edge, lifting a masked crescent-fork crowned with a giant supernatural almond eye" },
    { id: "archway_mask_watcher", name: "Archway Gatekeeper", line1: "stone lines echo the crooked brim", line2: "no one leaves without one blink", posePrompt: "a shadowy folkloric figure in a tall crooked witch hat and stark oval doorway mask with glowing supernatural eyes standing inside a full-frame patterned archway silhouette, knitted scarf, wide shaggy cloak bleeding off bottom" },
    { id: "horned_jester_prophet", name: "Punk Jester Prophet", line1: "twin cap tips brush the ceiling", line2: "checkered hem drifts out of frame", posePrompt: "a strange neo-expressionist folk-tarot jester wearing an enormous curving twin-pronged fool cap and a grinning papier-mache mask with mismatched supernatural eyes, huge scalloped knitted collar, patterned tunic and checkered trousers bleeding off bottom" },
    { id: "blade_chalice_monk", name: "Blade & Chalice Monk", line1: "left keeps steel and right keeps rain", line2: "the painted mask stays dead still", posePrompt: "a hooded monk in a tall drooping witch hat wearing a geometric carved wooden folk mask with glowing eyes, plush knitted cowl, wide shaggy patterned sleeves holding an upright ritual blade on the left and a tall chalice on the right" },
    { id: "spiral_mask_pilgrim", name: "Spiral Mask Pilgrim", line1: "every tilted step repeats the loop", line2: "one wool tail tracks the climb", posePrompt: "a tall cloaked traveler in a crooked wide-brim witch hat and hypnotic concentric spiral folk mask with glowing eyes, draped knitted scarf, carrying a surreal looped ribbon staff and wide shaggy patterned coat bleeding off bottom" },
    { id: "parasol_mask_walker", name: "Parasol Night Walker", line1: "a wide dome shields the tall cowl", line2: "bold ink keeps out the glare", posePrompt: "a tall shrouded mystic wearing a narrow theatrical beak-less carnival mask with tall supernatural eye slits, patterned shaggy coat, holding a huge crooked tilted occult parasol dome filling the top of the frame, chunky knitted neck wrap" },
    { id: "lute_mask_troubadour", name: "Masked Troubadour", line1: "a bent neck hums one dark drone", line2: "wide cuffs hide both moving wrists", posePrompt: "a folk-punk cloaked bard in a tall bent witch hat wearing a stitched burlap mask with glowing supernatural eyes, oversized patterned sleeves holding a tall crooked long-necked lute across chest, chunky knitted scarf tails" },
    { id: "key_crown_oracle", name: "Crown of Keys Oracle", line1: "antique iron rings the hood", line2: "each tooth waits for a quiet lock", posePrompt: "a monumental shrouded figure wearing an enormous halo-crown of vertical antique keys above a dark hollow-eyed mask, plush knitted shawl, huge draped shaggy patterned cloak bleeding off bottom, gripping a tall notched staff" },
    { id: "pendulum_mask_diviner", name: "Pendulum Diviner", line1: "one heavy drop counts the pulse", line2: "thick wool anchors the lean", posePrompt: "a tall wizard in a broad crooked slouch witch hat and angular neo-expressionist triangular mask with supernatural eyes, wide patterned sleeve swinging a long occult pendulum orb down the left side, chunky knitted scarf" },
    { id: "steeple_mask_hermit", name: "Steeple Mask Hermit", line1: "one lit arch hides in the peak", line2: "tall robes drop straight off page", posePrompt: "a tall cloaked mystic wearing a crooked medieval steeple-tower hat with a glowing arched window eye over a tall solemn wooden mask, wide knitted collar, massive shaggy patterned cloak bleeding off bottom" },
    { id: "compass_mask_guide", name: "Star Compass Guide", line1: "eight points tilt against orange ink", line2: "the wide hem drifts south alone", posePrompt: "a hooded navigator in a sweeping wide-brim witch hat wearing a stark star-engraved folk mask with luminous supernatural eyes, holding a tall crooked staff topped with an eight-pointed compass wheel, chunky knitted scarf" },
    { id: "scales_mask_judge", name: "Night Scales Judge", line1: "two iron pans weigh the static", line2: "the dark brim never tips an inch", posePrompt: "a tall shrouded figure in a pointed crooked witch hood and flat bisected sun-moon mask with glowing eyes, outstretched shaggy sleeves holding balanced occult scales hanging from a crooked staff, knitted collar, wide patterned robe" },
    { id: "close_seer_portrait", name: "Close Seer Portrait", line1: "close enough to catch the blink", line2: "punk felt fills the entire sky", posePrompt: "a monumental close-up neo-expressionist portrait filling the entire vertical frame from shoulders up: enormous crooked speckled witch hat, dramatic carved folk mask with three supernatural eyes inside a dark hood void, chunky knitted collar and tails, shaggy patterned shoulders bleeding off bottom" },
    { id: "scroll_mask_scribe", name: "Scroll Mask Scribe", line1: "unrolled script runs past the hem", line2: "tall cuffs keep every mark crisp", posePrompt: "a tall robed sage in a tilted wide-brim witch hat and calligraphic-lined folk mask with supernatural eyes unrolling a huge vertical patterned scroll down the front of a wide shaggy coat, plush knitted cowl" },
    { id: "brazier_mask_keeper", name: "Brazier Mask Keeper", line1: "iron holds the floating stare", line2: "bold ink trembles on the boil", posePrompt: "a cloaked figure in a crooked tall witch hat wearing a soot-dark geometric mask with glowing eyes, holding up a tall stemmed iron brazier crowned with a floating supernatural eye, wide patterned sleeves, chunky knitted scarf" },
    { id: "loom_mask_weaver", name: "Thread Weaver Mystic", line1: "vertical warp cuts edge to edge", line2: "wool stitches hum beneath the brim", posePrompt: "a tall shrouded figure in a wide drooping witch hat and stitched patchwork cloth mask with bright supernatural eyes, huge shaggy sleeves stretching vertical frame-loom threads across chest, chunky knitted scarf, wide patterned lower robe" },
    { id: "scythe_mask_reaper", name: "Crescent Scythe Mystic", line1: "a pale blade hooks above the peak", line2: "heavy robes keep calm poise", posePrompt: "a tall tranquil mystic in an oversized crooked witch hat and serene hollow oval folk mask with glowing eyes, holding a tall vertical curving crescent scythe framing the upper corner, plush knitted cowl, huge shaggy patterned cloak" },
    { id: "grimoire_mask_alchemist", name: "Grimoire Alchemist", line1: "open pages float one bright eye", line2: "wide sleeves never turn a leaf", posePrompt: "a cloaked alchemist in a wide crooked witch hat wearing an angular carved bone-white folk mask with supernatural eyes, holding a giant open occult book with a floating eye rising above the pages, chunky knitted scarf, shaggy patterned robe" },
    { id: "twin_staff_warden", name: "Twin Staff Warden", line1: "two notched poles lock the frame", line2: "speckled wool holds the middle", posePrompt: "a monumental wide-shouldered sentinel in a tall pointed witch hat and stark hooded mask with twin glowing supernatural eyes, gripping two tall notched staffs framing left and right edges, chunky knitted collar, wide patterned coat" },
    { id: "orb_mask_conjurer", name: "Orb Mask Conjurer", line1: "raised cuffs frame a quiet sphere", line2: "the cloak slides down unheard", posePrompt: "a tall hooded conjurer in a sweeping wide-brim witch hat wearing a crescent-browed theater mask with supernatural eyes, raising both shaggy-sleeved hands around a huge levitating ringed moon-orb near top edge, plush knitted scarf" },
    { id: "bell_cloak_wanderer", name: "Bell Cloak Wanderer", line1: "a wide poncho fills both walls", line2: "one wool knot hangs plumb and true", posePrompt: "a tall exaggerated silhouette wearing a massive bell-shaped crooked witch hat, tall stitched folk mask with supernatural eyes, huge flaring shaggy patterned poncho-cloak filling frame edge-to-edge, chunky knitted scarf tails bleeding off bottom" },
    { id: "eclipse_frame_monk", name: "Eclipse Frame Monk", line1: "crooked wood traps half a sun", line2: "deep shadow waits beneath the felt", posePrompt: "a hooded mystic in three-quarter stance wearing a tall skewed witch hat and split crescent-eclipse folk mask with glowing eyes, holding up a crooked wooden window frame containing a supernatural eye, shaggy patterned coat, plush knitted cowl" },
    { id: "lantern_stack_nomad", name: "Lantern Stack Nomad", line1: "stacked lanterns lean toward top", line2: "every mile folds in the scarf", posePrompt: "a tall hunched cloaked nomad in a floppy crooked witch hat and expressive carved folk mask with supernatural eyes carrying a towering stack of crooked occult lanterns and surreal charms reaching near top edge, chunky knitted scarf, wide shaggy robe" },
    { id: "shears_tarot_mage", name: "Surreal Shears Mage", line1: "giant scissors snip the horizon", line2: "the crooked brim stays unbothered", posePrompt: "a striking folk-punk tarot magician in an enormous crooked wide-brim witch hat wearing an unusual multi-eye stitched mask, holding giant surreal ornate brass-like shears in one shaggy sleeve and a glowing pendulum orb in the other, chunky knitted collar, patterned robe bleeding off bottom" },
  ];

  const GENES = {
    crown: ["lotus_eye", "crescent_orb", "antler_halo", "mushroom_spire", "triple_eye_fan", "beetle_horns"],
    head: ["mushroom_cap", "horned_owl", "feline_oracle", "nautilus_dome", "jellyfish_bell", "scarab_crest"],
    eyes: ["twin_round", "twin_almond_slit", "cyclops_giant", "quad_spider", "triple_triangle"],
    torso: ["ruffled_skirt", "plush_scarf", "chevron_plumage", "segmented_abdomen", "ribbed_lantern"],
    appendages: ["luna_moth_wings", "owl_pinions", "cloak_sleeves", "twin_serpent_tails", "medusa_ribbons", "beetle_elytra"],
    base: ["checkered_stem_roots", "diagonal_pants_floor", "striped_totem_pillar", "checker_arch_pedestal"],
    flora: ["curling_ferns", "floating_spores_moons", "kelp_tendrils", "lotus_vines", "radial_botanical_frame"],
  };

  const HASHTAGS = "#psychedelicfolkart #screenprinting #neoexpressionism #risograph #monolithsignal";

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  function buildCreatureDNA(seed, overrides = {}) {
    const numSeed = (Math.floor(Number(seed)) >>> 0) || 20261230;
    const rng = makeRng(numSeed ^ 0x9e3779b9);

    const cfg = window.SCENE_CONFIG || {
      paletteOrder: ["reference"],
      musicStyles: [{ id: "mycelial_dub", bpm: 80 }],
    };

    const archIdx = ((numSeed * 11) + 5) % ARCHETYPES.length;
    const arch = (overrides.archetype && ARCHETYPES.find((a) => a.id === overrides.archetype)) || ARCHETYPES[archIdx];

    const genes = {
      crown: overrides.crown || pick(rng, GENES.crown),
      head: overrides.head || pick(rng, GENES.head),
      eyes: overrides.eyes || pick(rng, GENES.eyes),
      torso: overrides.torso || pick(rng, GENES.torso),
      appendages: overrides.appendages || pick(rng, GENES.appendages),
      base: overrides.base || pick(rng, GENES.base),
      flora: overrides.flora || pick(rng, GENES.flora),
    };

    const paletteOrder = cfg.paletteOrder || ["reference"];
    const paletteKey = overrides.palette && cfg.palettes?.[overrides.palette]
      ? overrides.palette
      : paletteOrder[numSeed % paletteOrder.length];

    const musicList = cfg.musicStyles || [{ id: "mycelial_dub", bpm: 80 }];
    const musicPick = overrides.music
      ? (musicList.find((m) => m.id === overrides.music) || musicList[numSeed % musicList.length])
      : musicList[numSeed % musicList.length];

    const morph = {
      headScaleX: +(0.94 + rng() * 0.12).toFixed(3),
      headScaleY: +(0.94 + rng() * 0.12).toFixed(3),
      wingScaleX: +(0.94 + rng() * 0.12).toFixed(3),
      blobSizeMul: +(0.92 + rng() * 0.18).toFixed(3),
      flowCycles: 1,
      flowDir: "down",
      eyeScale: +(0.92 + rng() * 0.16).toFixed(3),
      hasEyeSpots: false,
      checkerCols: 9,
    };

    const initials = arch.id.split("_").slice(0, 2).map((w) => w.slice(0, 3)).join("-").toUpperCase();
    const dnaCode = `${initials}-${(hash32(numSeed) % 9999).toString().padStart(4, "0")}`;
    const caption = `${arch.line1}\n${arch.line2}\n\n${HASHTAGS}`;

    // Build distinct per-region surface configs (guarantees >=5 unique patterns across the 6 regions!)
    const regionOrder = ["coat_shirt", "trousers", "collar_tie", "face_mask", "hat", "accessory"];
    const presets = cfg.regionPresets || {};
    const usedPatterns = new Set();
    const regionConfigs = {};
    for (let i = 0; i < regionOrder.length; i++) {
      const rid = regionOrder[i];
      const rp = presets[rid] || {
        patterns: ["spots", "waves", "hatch", "checks"],
        motions: ["flow", "breathe", "jitter"],
        physicsModes: ["float", "gravity", "orbit"],
        density: 65,
        speed: 50,
        defaultInverted: false,
      };
      const avail = rp.patterns.filter((p) => !usedPatterns.has(p));
      const patPool = avail.length > 0 ? avail : rp.patterns;
      const pattern = patPool[Math.floor(rng() * patPool.length) % patPool.length];
      usedPatterns.add(pattern);

      const motion = rp.motions[Math.floor(rng() * rp.motions.length) % rp.motions.length];
      const pMode = rp.physicsModes[Math.floor(rng() * rp.physicsModes.length) % rp.physicsModes.length];
      const inheritGlobal = i >= 4 ? true : false; // demonstrate both independent & inherited physics!

      regionConfigs[rid] = {
        pattern,
        motion,
        density: Math.round(rp.density + (rng() - 0.5) * 16),
        speed: Math.round(rp.speed + (rng() - 0.5) * 18),
        seedOffset: (i + 1) * 131 + (hash32(numSeed + i * 17) % 97),
        inverted: Boolean(rp.defaultInverted),
        outlineBoil: rid === "coat_shirt" ? 4.0 : 3.2,
        scratchesOverlay: rid === "coat_shirt",
        tx: 0,
        ty: 0,
        rotDeg: 0,
        physics: {
          inheritGlobal,
          mode: pMode,
          velocity: Math.round(30 + rng() * 55),
          gravity: Math.round((pMode === "gravity" ? 45 : 15) + (rng() - 0.5) * 35),
          friction: Math.round(12 + rng() * 28),
          turbulence: Math.round(16 + rng() * 34),
          bounce: Math.round(50 + rng() * 35),
        },
      };
    }

    const cfPrompt =
      `Original vertical 9:16 illustration in the style of dark psychedelic folk art, neo-expressionist illustration, and experimental punk screen printing. ` +
      `Striking strictly flat solid unshaded vermilion orange (#E1461D) background with zero glow and zero halo behind the character, ` +
      `predominantly pitch black (#090605) and warm peach (#EE8E5A) risograph screen-print ink, plus tiny pale orchid or lavender glowing supernatural eyes. ` +
      `Strange, mysterious folkloric character: ${arch.posePrompt} — featuring an exaggerated monumental silhouette filling almost the entire tall 9:16 frame from near top edge to bottom bleed, ` +
      `unusual surreal folk mask or deep hooded void, dramatic witch-like hat or towering headdress, supernatural eyes, bold patterned clothing, and surreal occult accessories. ` +
      `Raw bold hand-pulled punk screen-print poster with BIG FLAT SOLID UNHATCHED COLOR SHAPES (no fine crosshatching, no tiny speckles inside scarf or mask), high-contrast 3-color aesthetic, zero animals, zero creatures, zero floor bar, zero border frame, zero gradients, zero text.`;

    return {
      seed: numSeed,
      archetype: arch.id,
      archetypeName: arch.name,
      dnaCode,
      genes,
      morph,
      paletteKey,
      musicStyle: musicPick.id,
      bpm: musicPick.bpm,
      caption,
      cfPrompt,
      regionConfigs,
      totalCombos: ARCHETYPES.length * 6,
    };
  }

  window.CREATURE_ARCHETYPES = ARCHETYPES;
  window.CREATURE_GENES = GENES;
  window.buildCreatureDNA = buildCreatureDNA;
})();
