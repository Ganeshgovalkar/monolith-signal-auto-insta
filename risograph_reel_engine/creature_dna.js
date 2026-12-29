/* Deterministic 36-Archetype Folk-Occult Subject Library (Strictly Zero Animals/Creatures)
   Every daily seed produces a distinct Taking Tiger Mountain-style hooded wizard,
   cloaked wanderer, tarot mystic, or surreal robed figure filling the full 9:16 frame.
   - Coprime stride 11 mod 36 -> 36 consecutive days with zero repeats
   - Alternates exact Reference Risograph & Monolith Vibrant palettes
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
    { id: "crescent_staff_wizard", name: "Crescent Staff Wizard", line1: "the crooked brim remembers", line2: "what the notched staff already saw", posePrompt: "a tall hooded wizard in a crooked wide-brim hat, huge shaggy robe bleeding off bottom, chunky knitted scarf with hanging tails, gripping a tilted notched staff crowned with an upward crescent eye on the left" },
    { id: "lantern_hermit", name: "Lantern Hermit", line1: "one small wick tilts toward dusk", line2: "while heavy sleeves hold the night", posePrompt: "a hooded traveler in a tall pointed floppy cloak-hood, huge draped shaggy coat bleeding off bottom, plush knitted shawl, raising an ornate iron occult lantern on the left" },
    { id: "eclipse_astronomer", name: "Eclipse Astronomer", line1: "a ringed moon hangs by the collar", line2: "steady hands count out the dark", posePrompt: "a tall cloaked stargazer in an enormous tilted wide-brim sorcerer hat, chunky knitted collar, billowing sleeves holding a giant ringed crescent eclipse overhead" },
    { id: "hourglass_keeper", name: "Hourglass Keeper", line1: "sand falls slower inside thick ink", line2: "the hood keeps every missing hour", posePrompt: "a robed hooded figure in a tall crooked conical hat, wide shaggy cloak filling the frame edge-to-edge, knitted sash, holding a giant tall tilted hourglass across chest" },
    { id: "skeleton_key_warden", name: "Key Warden", line1: "every locked door bends the brim", line2: "the iron key outgrows its keeper", posePrompt: "a cloaked silhouette in an oversized drooping brimmed hat, heavy draped mantle bleeding off bottom, knitted scarf, gripping a towering ornate skeleton key like a staff" },
    { id: "twin_hooded_watchers", name: "Twin Watchers", line1: "two hats lean into one silence", line2: "tangled wool shares the slow breath", posePrompt: "two side-by-side cloaked figures standing close together filling the entire vertical frame, tall crooked conical hats touching near top edge, tangled knitted scarves, wide shaggy coats bleeding off bottom" },
    { id: "bell_ringer_pilgrim", name: "Bell Pilgrim", line1: "a bronze ring shakes the paper grain", line2: "before the cloak begins to sway", posePrompt: "a tall robed figure in a broad tilted steeple hat, thick knitted cowl, huge draped cloak reaching bottom edge, ringing a large hanging occult bell on a crooked pole" },
    { id: "mirror_portal_sage", name: "Mirror Sage", line1: "the cloak opens into another sky", line2: "still sleeves frame the oval gate", posePrompt: "a hooded mystic in a wide crooked hat standing full-height, wide shaggy sleeves framing a large glowing oval portal mirror across chest, wide draped lower robe bleeding off bottom" },
    { id: "three_candle_mystic", name: "Three Candle Mystic", line1: "three tall wicks crown the silence", line2: "wax drips softly down the brim", posePrompt: "a tall cloaked figure in a broad-brimmed crooked hat crowned with three tall upright candles, chunky knitted scarf with hanging tails, huge shaggy coat filling frame" },
    { id: "hanging_moon_ferryman", name: "Moon Ferryman", line1: "a chained crescent marks the crossing", line2: "one tilted pole measures the tide", posePrompt: "a tall robed ferryman in a broad tilted conical hat gripping a long tilted pole staff with a large crescent moon dangling from a chain, wide shaggy coat bleeding off bottom" },
    { id: "blindfolded_tarot_oracle", name: "Tarot Oracle", line1: "folded sleeves lift the waking sign", line2: "the high hood asks nothing aloud", posePrompt: "a monumental cloaked oracle in a tall pointed hooded veil, knitted high collar, wide billowing sleeves raised around a giant floating almond eye above head" },
    { id: "clock_face_sentinel", name: "Sundial Sentinel", line1: "twelve notches rest across one shoulder", line2: "the shadow moves at eight frames flat", posePrompt: "a tall hooded silhouette in a wide-brim hat, wide shaggy cloak filling frame, carrying a huge circular astronomical sundial clock dial over one shoulder" },
    { id: "giant_sleeve_hand", name: "Sleeve & Crescent Hand", line1: "one gloved palm lifts the quiet eye", line2: "drapery pours off the bottom edge", posePrompt: "a monumental surreal upward-reaching gloved hand emerging from a huge draped cloak sleeve bleeding off bottom edge, holding an enormous floating almond eye inside a crooked crescent fork" },
    { id: "archway_doorway_watcher", name: "Portal Gatekeeper", line1: "an archway frames the hooded coat", line2: "nothing passes without blinking once", posePrompt: "a tall shadowy cloaked figure in a crooked pointed hat standing centered inside a huge full-frame stone archway portal silhouette, knitted scarf, wide lower robe bleeding off bottom" },
    { id: "jester_bell_prophet", name: "Fool's Cap Prophet", line1: "twin prongs curl past the top margin", line2: "striped cloth slides quietly below", posePrompt: "a tall folk-tarot jester in an enormous curving twin-pronged fool cap touching near top edge, huge scalloped knitted collar, wide tunic and robe bleeding off bottom" },
    { id: "sword_and_chalice_monk", name: "Sword & Chalice Monk", line1: "left keeps steel and right keeps rain", line2: "the crooked brim stays perfectly still", posePrompt: "a hooded robed monk in a tall drooping wizard hat, plush knitted cowl, wide shaggy sleeves holding an upright sword on the left and a tall chalice on the right" },
    { id: "winding_staircase_pilgrim", name: "Staircase Pilgrim", line1: "each tilted step repeats the last", line2: "a scarf tail trails the slow climb", posePrompt: "a tall cloaked traveler in a crooked wide-brim hat ascending a steep surreal looping ribbon staircase silhouette filling the frame, knitted scarf, wide shaggy coat bleeding off bottom" },
    { id: "umbrella_night_walker", name: "Parasol Walker", line1: "a wide dome tilts above the cowl", line2: "steady lines keep out the noise", posePrompt: "a tall shrouded mystic in a wide shaggy coat holding a huge crooked tilted occult parasol dome filling the top of the frame, chunky knitted neck wrap, lower robe bleeding off bottom" },
    { id: "lute_player_troubadour", name: "Cloaked Troubadour", line1: "a bent neck hums one low chord", line2: "wide cuffs hide both moving hands", posePrompt: "a cloaked folk-bard in a tall bent pointed hat with oversized shaggy sleeves holding a tall crooked long-necked lute across chest, chunky knitted scarf tails, wide robe bleeding off bottom" },
    { id: "crown_of_keys_oracle", name: "Crown of Keys", line1: "antique iron rings the hood", line2: "every notch awaits a lock", posePrompt: "a monumental hooded figure wearing an enormous tall halo-crown of vertical antique keys touching near top edge, plush knitted shawl, huge draped shaggy cloak bleeding off bottom" },
    { id: "pendulum_diviner", name: "Pendulum Diviner", line1: "one brass drop tracks the low pulse", line2: "heavy wool anchors the stance", posePrompt: "a tall wizard in a broad crooked slouch hat leaning slightly forward, wide draped sleeve holding a long swinging occult pendulum orb descending down the left side, knitted scarf" },
    { id: "tower_window_hermit", name: "Steeple Hermit", line1: "a lit window hides beneath the peak", line2: "tall robes drop straight out of view", posePrompt: "a tall cloaked mystic wearing a crooked medieval steeple-tower hat with a glowing arched window eye, wide knitted collar, massive shaggy cloak bleeding off bottom edge" },
    { id: "compass_rose_navigator", name: "Star Compass Guide", line1: "eight points tilt against the sky", line2: "the cloak drifts southward on its own", posePrompt: "a hooded robed navigator in a sweeping wide-brim hat holding a tall crooked staff topped with an eight-pointed star compass wheel, chunky knitted scarf, wide shaggy coat" },
    { id: "scales_of_night_judge", name: "Night Scales Judge", line1: "two iron pans balance the grain", line2: "the dark brim never tips an inch", posePrompt: "a tall shrouded figure in a pointed crooked hood with wide outstretched shaggy sleeves holding a tall balanced occult scale hanging from a crooked staff, knitted collar, wide lower robe" },
    { id: "three_eyed_seer", name: "Hooded Seer Portrait", line1: "close enough to catch the blink", line2: "speckled felt fills the entire sky", posePrompt: "a monumental close-up portrait of a hooded mystic filling the entire vertical frame from shoulders up, enormous crooked wizard hat at top, deep dark hood face void, chunky knitted collar and tails, wide shaggy shoulders bleeding off bottom" },
    { id: "scroll_bearer_scribe", name: "Scroll Scribe", line1: "unrolled ink reaches past the hem", line2: "tall sleeves hold the quiet script", posePrompt: "a tall robed sage in a tilted wide-brim hat unrolling a huge vertical ribbon scroll stretching down the front of a wide shaggy coat, plush knitted cowl, lower hem bleeding off bottom" },
    { id: "brazier_fire_keeper", name: "Brazier Keeper", line1: "an iron bowl cradles the stare", line2: "heat lines tremble at eight frames", posePrompt: "a cloaked silhouette in a crooked tall wizard hat holding up a tall stemmed iron brazier bowl crowned with a floating crescent eye, wide draped sleeves, chunky knitted scarf" },
    { id: "hooded_weaver_loom", name: "Thread Weaver", line1: "vertical warp stretches edge to edge", line2: "wool stitches hum beneath the brim", posePrompt: "a tall shrouded figure in a wide drooping conical hat with huge shaggy sleeves stretching vertical frame loom threads across chest, chunky knitted scarf, wide lower robe bleeding off bottom" },
    { id: "crescent_scythe_reaper", name: "Crescent Scythe Mystic", line1: "a pale arc curves above the peak", line2: "heavy robes keep perfect poise", posePrompt: "a tall tranquil robed mystic in an oversized crooked hat holding a tall vertical curving crescent scythe framing the upper corner, plush knitted cowl, huge shaggy cloak bleeding off bottom" },
    { id: "open_book_alchemist", name: "Grimoire Alchemist", line1: "an open spine holds one loud eye", line2: "the wide sleeve never turns the page", posePrompt: "a cloaked figure in a wide crooked brimmed hat holding a giant open occult grimoire book with a floating eye rising above the pages, chunky knitted scarf, wide shaggy robe bleeding off bottom" },
    { id: "twin_staff_gatekeeper", name: "Twin Staff Warden", line1: "two notched poles hold up the dark", line2: "between them falls a silent rain", posePrompt: "a monumental wide-shouldered cloaked sentinel in a tall pointed hat gripping two tall notched staffs framing left and right edges, chunky knitted collar, wide robe bleeding off bottom" },
    { id: "floating_orb_conjurer", name: "Orb Conjurer", line1: "raised cuffs frame a quiet sphere", line2: "the cloak slides down without a sound", posePrompt: "a tall hooded conjurer in a sweeping wide-brim hat raising both shaggy-sleeved hands around a huge levitating moon-orb near top edge, plush knitted scarf, wide cloak bleeding off bottom" },
    { id: "bell_cloak_wanderer", name: "Bell Cloak Wanderer", line1: "a flaring poncho fills both edges", line2: "one wool scarf hangs plumb and true", posePrompt: "a tall silhouette wearing a massive bell-shaped crooked sorcerer hat and huge flaring shaggy poncho-cloak filling the frame edge-to-edge, chunky knitted scarf tails bleeding off bottom" },
    { id: "eclipse_window_monk", name: "Eclipse Frame Monk", line1: "a crooked frame traps half the sun", line2: "deep shadow waits inside the hood", posePrompt: "a hooded mystic in a three-quarter stance holding up a tall crooked wooden frame containing a glowing crescent eclipse eye, wide shaggy coat, plush knitted cowl bleeding off bottom" },
    { id: "lantern_stack_nomad", name: "Lantern Nomad", line1: "stacked lanterns lean toward the peak", line2: "every mile folds into the scarf", posePrompt: "a tall hunched cloaked nomad carrying a towering stack of crooked occult lanterns and scrolls on their back reaching near top edge, floppy wizard hat, knitted scarf, wide shaggy robe bleeding off bottom" },
    { id: "sun_moon_tarot_mage", name: "Sun & Moon Mage", line1: "crescent left and star orb right", line2: "the crooked brim crowns both at once", posePrompt: "a tall robed magician in an enormous crooked wide-brim hat raising a notched crescent staff in one hand and holding a ringed star orb in the other, chunky knitted collar, huge shaggy coat bleeding off bottom" },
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

  const HASHTAGS = "#generativeart #risograph #creativecoding #surrealart #monolithsignal";

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  function buildCreatureDNA(seed, overrides = {}) {
    const numSeed = (Math.floor(Number(seed)) >>> 0) || 20261230;
    const rng = makeRng(numSeed ^ 0x9e3779b9);

    const cfg = window.SCENE_CONFIG || {
      paletteOrder: ["reference", "vibrant"],
      musicStyles: [{ id: "mycelial_dub", bpm: 80 }],
    };

    // Coprime stride 11 mod 36 -> 36 consecutive seeds produce 36 distinct figures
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

    const paletteOrder = cfg.paletteOrder || ["reference", "vibrant"];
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

    const cfPrompt =
      `Full-bleed vertical 9:16 vintage folk-occult woodblock print poster of ${arch.posePrompt}, ` +
      `filling almost the entire tall frame from top edge to bottom edge (lower robe/cloak bleeding cleanly off the bottom edge), ` +
      `on a pure solid snow-white (#FFFFFF) empty background. Strictly 3 flat unshaded solid color zones with crisp sharp ink edges: ` +
      `(1) SOLID PITCH BLACK for the main wide cloak, sleeves, body, and staff; ` +
      `(2) SOLID BRIGHT YELLOW (#FFD400) for the tall hat, hood-crown, moon, or upper silhouette cap; ` +
      `(3) SOLID VIVID CRIMSON RED (#E01020) for the chunky knitted collar, scarf, hanging tails, sash, or lower trousers; ` +
      `plus 1-2 tiny bright CYAN-BLUE (#00C8FF) eye spots inside the dark hood or staff crescent. ` +
      `Minimalist indie risograph tarot silhouette, zero animals, zero creatures, zero shading, zero gradients, zero crosshatching, zero paper texture, zero border frame, zero floor, zero text.`;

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
      totalCombos: ARCHETYPES.length * 2 * 6,
    };
  }

  window.CREATURE_ARCHETYPES = ARCHETYPES;
  window.CREATURE_GENES = GENES;
  window.buildCreatureDNA = buildCreatureDNA;
})();
