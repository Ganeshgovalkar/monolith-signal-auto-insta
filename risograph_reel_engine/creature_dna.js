/* Deterministic 36-Archetype + 7-Gene Biomimetic Creature DNA Generator
   Guarantees zero consecutive repeats across species, poses, palettes, and music:
   - 36 distinct species/posture archetypes (coprime stride 11 -> 36 unique days in a row)
   - 4 locked STYLE_GUIDE.md palettes (rotating every seed)
   - 6 seed-mutated animation-matched music genres (rotating every seed)
   - 7-gene procedural fallback (108,000+ combos) when Cloudflare contour ref is off */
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
    // Avian (6)
    { id: "standing_heron_profile", name: "Standing Heron", habitat: "grounded", line1: "one leg holds the water still", line2: "while reed shadows climb the neck", posePrompt: "a tall slender heron standing calmly on one thin leg in clean side profile facing right, long curved S-neck and pointed beak, layered swept-back wing plumage" },
    { id: "hunched_raven_branch", name: "Perched Raven", habitat: "grounded", line1: "the raven measures every pause", line2: "on a crooked perch of night ink", posePrompt: "a bold hunched raven perched sideways on a short gnarled horizontal branch, angled head in profile, thick curved beak, fanned drooping tail feathers" },
    { id: "diving_kingfisher", name: "Diving Kingfisher", habitat: "floating", line1: "it drops before the ripple forms", line2: "wings folded into a quiet spear", posePrompt: "a dynamic kingfisher diving steeply downward at a diagonal angle, tucked swept wings, crisp long spear beak, flared tiny tail" },
    { id: "dancing_crane", name: "Dancing Crane", habitat: "grounded", line1: "two wings greet the rising grain", line2: "before the floor begins to turn", posePrompt: "a graceful red-crowned crane mid-dance with arched raised wings stretched asymmetrically, long curved neck dipping forward, one leg lifted high" },
    { id: "spread_barn_owl", name: "Spread Barn Owl", habitat: "floating", line1: "heart-faced silence clears the sky", line2: "feathers humming on the low bass", posePrompt: "a dramatic barn owl swooping diagonally in flight with wide asymmetric spread wings, fanned rounded tail, distinct heart-shaped facial disc" },
    { id: "secretary_bird_stride", name: "Secretary Bird", habitat: "grounded", line1: "crowned in quills it walks the grid", line2: "patient steps across the static", posePrompt: "a stately secretary bird striding proudly in side profile, dramatic fanned crest feathers behind its head, long stilt legs, arched feathered tail" },

    // Aquatic (6)
    { id: "drifting_jellyfish", name: "Drifting Jellyfish", habitat: "floating", line1: "no bone remembers where the tide goes", line2: "only scalloped bells and trailing thread", posePrompt: "a towering deep-sea jellyfish drifting vertically with a scalloped domed bell slightly tilted and long flowing undulating ribbons and curled tentacles trailing far below" },
    { id: "coiled_sea_serpent", name: "Sea Serpent", habitat: "floating", line1: "the ocean writes a figure eight", line2: "with dorsal fins that boil in place", posePrompt: "a sinuous sea serpent coiling in an S-shaped vertical spiral with spiky dorsal fin crest, snarling dragon-like head in profile, tapering forked tail" },
    { id: "rising_octopus", name: "Rising Octopus", habitat: "floating", line1: "eight arms agree on one direction", line2: "curling upward through the violet drift", posePrompt: "an asymmetric octopus ascending upward with bulbous tilted mantle head and eight curling twisting tentacles fanned out with wide negative space between them" },
    { id: "curving_seahorse", name: "Crowned Seahorse", habitat: "floating", line1: "a tiny knight suspended in ink", line2: "holding nothing with a spiral tail", posePrompt: "an ornate seahorse in clean side profile facing left with spiky dorsal fin, trumpet snout, armored segmented belly plates, tightly curled spiral tail" },
    { id: "gliding_manta_ray", name: "Gliding Manta Ray", habitat: "floating", line1: "wide wings slice the heavy frequency", line2: "trailing one long needle behind", posePrompt: "a sleek giant manta ray gliding diagonally in three-quarter overhead view, wide sweeping curved wingtips, curled cephalic horns, long curving whip tail" },
    { id: "twin_koi_spiral", name: "Twin Koi", habitat: "floating", line1: "two bright currents chase one loop", line2: "never meeting at the same bend", posePrompt: "two graceful koi fish curving head-to-tail in a balanced yin-yang spiral circle, flowing ribbon fins and wide sweeping forked tails with clear center gap" },

    // Quadruped / Feline (6)
    { id: "crouching_forest_lynx", name: "Crouching Lynx", habitat: "grounded", line1: "ear tufts catch the static hum", line2: "paused mid-step along the bough", posePrompt: "a wild forest lynx crouching low in side profile facing right, tufted pointed ears, muscular arched back, thick ruff collar, bobbed tail, paw poised to step" },
    { id: "leaping_nine_tail_fox", name: "Leaping Nine-Tail Fox", habitat: "floating", line1: "nine curved flames outrun the beat", line2: "suspended over checkered ground", posePrompt: "a mythic fox leaping gracefully in a high diagonal arc in side profile with multiple dramatic sweeping curved tails fanning out behind it like ribbons" },
    { id: "seated_black_panther", name: "Seated Panther", habitat: "grounded", line1: "the guardian watches from the side", line2: "tail curled neat around its calm", posePrompt: "a sleek majestic panther sitting upright in clean side profile facing left, elongated arched neck, taut muscular haunches, long sweeping S-curved tail" },
    { id: "antlered_stag_profile", name: "Antlered Stag", habitat: "grounded", line1: "branches grow from quiet bone", line2: "holding moons between the tines", posePrompt: "a noble stag standing tall in crisp side profile facing right with huge branching symmetrical-yet-organic crown antlers, arched chest, slender braced legs" },
    { id: "curled_sleeping_fox", name: "Curled Fox", habitat: "grounded", line1: "it folds the horizon into a ring", line2: "breathing slowly under thick ink", posePrompt: "a curled sleeping fox resting in a compact crescent snail-like spiral viewed from slightly above, fluffy curved tail wrapping neatly past its pointed snout and perked ears" },
    { id: "striding_jackal_profile", name: "Striding Jackal", habitat: "grounded", line1: "tall ears listen past the loop", line2: "sharp paws crossing midnight grain", posePrompt: "a lean regal Egyptian-style jackal striding forward in sharp side profile, tall pointed erect ears, slender snout, broad arched chest, low sweeping tail" },

    // Reptile / Amphibian (6)
    { id: "meditating_toad_monk", name: "Toad Monk", habitat: "grounded", line1: "wide shoulders rest upon the cap", line2: "two slow blinks outlast the room", posePrompt: "a squat mystical meditating toad seated cross-legged on a stout spotted toadstool mushroom, wide flat grin, calm broad belly, webbed hands resting on knees" },
    { id: "coiled_chameleon_vine", name: "Coiled Chameleon", habitat: "floating", line1: "a spiral tail locks to the stem", line2: "color shifting frame by frame", posePrompt: "a distinctive chameleon clinging horizontally to a curving diagonal vine in crisp side profile, pointed casque helmet crest, grasping feet, tightly coiled spiral tail" },
    { id: "climbing_horned_gecko", name: "Horned Gecko", habitat: "floating", line1: "four splayed palms defy the drop", line2: "climbing upward through the noise", posePrompt: "a lively horned gecko climbing vertically in top-down sinuous S-curve pose, four widely splayed star-toed feet, ridged spine, wavy curling tapered tail" },
    { id: "hooded_cobra_coil", name: "Hooded Cobra", habitat: "grounded", line1: "the hood flares wide to frame the stare", line2: "coils unwinding in slow bass", posePrompt: "a regal hooded cobra rising tall from a tight mound of rounded coils, flared dramatic oval hood framing the neck, bold geometric spectacle bands, flicking tongue" },
    { id: "swimming_sea_turtle", name: "Sea Turtle", habitat: "floating", line1: "ancient geometry paddles slow", line2: "carrying a mosaic on its back", posePrompt: "an ancient sea turtle gliding diagonally upward in overhead three-quarter view, oversized sweeping front flippers, sculpted hexagonal-patterned oval shell, small reaching head" },
    { id: "crowned_salamander", name: "Crowned Salamander", habitat: "grounded", line1: "frilled gills bloom beside the throat", line2: "tail drifting over checkered tiles", posePrompt: "an ornate axolotl-like crowned salamander in dynamic curved three-quarter view, three pairs of feathery branching external gill fronds, wide smiling head, long crested ribbon tail" },

    // Insect / Botanical (6)
    { id: "praying_mantis_stance", name: "Praying Mantis", habitat: "grounded", line1: "folded blades await the pulse", line2: "triangular gaze locked on the room", posePrompt: "a striking praying mantis rearing upright in three-quarter side profile, raised folded serrated forelegs, tilted triangular head, sweeping curved antennae, slim arched abdomen" },
    { id: "horned_rhino_beetle", name: "Rhino Beetle", habitat: "grounded", line1: "curved armor cuts the bright sky", line2: "six jointed hooks anchored deep", posePrompt: "a dramatic horned rhinoceros beetle in bold diagonal three-quarter view showing its large sweeping curved snout horn, glossy domed shell plates, six spiked splayed legs" },
    { id: "emerging_luna_moth", name: "Luna Moth", habitat: "floating", line1: "long twisted tails trail every beat", line2: "eyes on wings that never shut", posePrompt: "a sculptural luna moth banked slightly at an angle with broad scalloped forewings, huge ornate eye-spot discs, and two dramatically long curling ribbon hindwing tails" },
    { id: "cicada_spirit", name: "Cicada Spirit", habitat: "floating", line1: "seventeen seasons under grain", line2: "one loud chorus splits the plate", posePrompt: "an iconic symmetrical cicada viewed from above with wide veined triangular spread wings, thick segmented bell thorax, prominent side-mounted bead eyes" },
    { id: "walking_amanita_sprite", name: "Walking Mushroom", habitat: "grounded", line1: "a spotted roof takes two small steps", line2: "roots lifting off the sliding floor", posePrompt: "a whimsical surreal walking amanita mushroom creature with a wide lopsided domed cap, drooping skirt ring, stubby expressive marching legs and small waving branch arms" },
    { id: "orchid_mantis_dancer", name: "Orchid Mantis", habitat: "grounded", line1: "petals pretend to be a blade", line2: "swaying gently on the eight-frame boil", posePrompt: "an ornate orchid mantis dancing upright with broad petal-shaped scalloped leg lobes, dainty raised forelimbs, sweeping curved back arc, slender crown antennae" },

    // Mythic (6)
    { id: "winged_sphinx_profile", name: "Winged Sphinx", habitat: "grounded", line1: "stone paws hold a quiet riddle", line2: "feathered arcs frame the eclipse", posePrompt: "a regal winged sphinx couched in crisp side profile facing left, dramatic swept-up curved eagle wings, serene feline face, broad collared chest, curled lion tail" },
    { id: "two_headed_serpent_arch", name: "Twin Serpent Arch", habitat: "floating", line1: "left looks back and right looks on", line2: "one braided loop holds both awake", posePrompt: "a surreal double-headed serpent arching into an ornate braided infinity arch with two facing dragon-like heads in profile, spiky spine fins, bold geometric scales" },
    { id: "abyssal_lanternfish", name: "Abyssal Angler", habitat: "floating", line1: "one bright bulb outshines the trench", line2: "fins pulsing in the indigo dark", posePrompt: "a dramatic deep-sea anglerfish in crisp side profile facing right, curving overhead glowing lure stalk dangling a round orb before wide jagged curved jaws, torn fan fins" },
    { id: "pangolin_pilgrim", name: "Pangolin Pilgrim", habitat: "grounded", line1: "overlapping scales hum like tiles", line2: "walking softly with a heavy tail", posePrompt: "an armored pangolin walking in bold side profile facing right with a long curving thick scaled tail balancing its hunched back, pointed snout, distinct overlapping diamond scale plates" },
    { id: "peacock_fan_oracle", name: "Peacock Oracle", habitat: "grounded", line1: "a dozen eyes fan open wide", line2: "neck curving through the static glow", posePrompt: "a majestic peacock standing slightly off-center with an enormous asymmetric sweeping semicircular tail fan filled with bold geometric ocelli feather bands, slender S-curved neck, spiky crown crest" },
    { id: "hare_leaping_moon", name: "Moon Hare", habitat: "floating", line1: "long ears cut across the arc", line2: "caught halfway between two floors", posePrompt: "a wild lean moon hare leaping high across a tilted vertical oval arc in crisp side profile, long swept-back ears, stretched hind legs, dynamic floating posture" },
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

  const HASHTAGS = "#generativeart #biomimicry #risograph #creativecoding #monolithsignal";

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  function buildCreatureDNA(seed, overrides = {}) {
    const numSeed = (Math.floor(Number(seed)) >>> 0) || 20261230;
    const rng = makeRng(numSeed ^ 0x9e3779b9);

    const cfg = window.SCENE_CONFIG || {
      paletteOrder: ["turquoise", "electric", "cobalt", "solar"],
      musicStyles: [{ id: "mycelial_dub", bpm: 80 }],
    };

    // Coprime stride 11 mod 36 guarantees 36 consecutive seeds hit 36 completely distinct species/poses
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

    const paletteOrder = cfg.paletteOrder || ["turquoise", "electric", "cobalt", "solar"];
    const paletteKey = overrides.palette && cfg.palettes?.[overrides.palette]
      ? overrides.palette
      : paletteOrder[numSeed % paletteOrder.length];

    const musicList = cfg.musicStyles || [{ id: "mycelial_dub", bpm: 80 }];
    const musicPick = overrides.music
      ? (musicList.find((m) => m.id === overrides.music) || musicList[numSeed % musicList.length])
      : musicList[numSeed % musicList.length];

    const flowDirs = ["down", "outward", "diagonal"];
    const morph = {
      headScaleX: +(0.90 + rng() * 0.16).toFixed(3),
      headScaleY: +(0.92 + rng() * 0.14).toFixed(3),
      wingScaleX: +(0.90 + rng() * 0.16).toFixed(3),
      blobSizeMul: +(0.82 + rng() * 0.42).toFixed(3),
      flowCycles: [2, 3, 4][Math.floor(rng() * 3)],
      flowDir: pick(rng, flowDirs),
      eyeScale: +(0.88 + rng() * 0.24).toFixed(3),
      hasEyeSpots: rng() > 0.32,
      checkerCols: [9, 11, 13][Math.floor(rng() * 3)],
    };

    const initials = arch.id.split("_").slice(0, 2).map((w) => w.slice(0, 3)).join("-").toUpperCase();
    const dnaCode = `${initials}-${(hash32(numSeed) % 9999).toString().padStart(4, "0")}`;
    const caption = `${arch.line1}\n${arch.line2}\n\n${HASHTAGS}`;

    const cfPrompt =
      `Flat bold 2-ink linocut woodblock print of ${arch.posePrompt}, isolated on a pure solid snow-white (#FFFFFF) background. ` +
      `Main silhouette in solid stark pitch black ink, with distinct decorative geometric markings or collar/belly/wing bands in solid vivid crimson red ink, ` +
      `and clear glowing cyan-blue eye dot(s). Crisp sharp vector edges, iconic unmistakable silhouette with clear negative space, ` +
      `centered full creature with generous white margin around all edges, zero shading, zero gradients, zero paper texture, zero border frame, zero text.`;

    return {
      seed: numSeed,
      archetype: arch.id,
      archetypeName: arch.name,
      habitat: arch.habitat,
      dnaCode,
      genes,
      morph,
      paletteKey,
      musicStyle: musicPick.id,
      bpm: musicPick.bpm,
      caption,
      cfPrompt,
      totalCombos: ARCHETYPES.length * 6 * 6 * 5 * 5 * 6 * 4 * 5,
    };
  }

  window.CREATURE_ARCHETYPES = ARCHETYPES;
  window.CREATURE_GENES = GENES;
  window.buildCreatureDNA = buildCreatureDNA;
})();
