/* Deterministic 7-Gene Combinatoric Biomimetic Creature DNA Generator
   Produces 6 × 6 × 5 × 5 × 6 × 4 × 5 = 108,000+ unique structural creatures,
   further mutated per seed across proportions, blob density, flow speed,
   4 official STYLE_GUIDE.md palettes, and 6 seed-mutated music genres. */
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

  const GENES = {
    crown: [
      "lotus_eye",
      "crescent_orb",
      "antler_halo",
      "mushroom_spire",
      "triple_eye_fan",
      "beetle_horns",
    ],
    head: [
      "mushroom_cap",
      "horned_owl",
      "feline_oracle",
      "nautilus_dome",
      "jellyfish_bell",
      "scarab_crest",
    ],
    eyes: [
      "twin_round",
      "twin_almond_slit",
      "cyclops_giant",
      "quad_spider",
      "triple_triangle",
    ],
    torso: [
      "ruffled_skirt",
      "plush_scarf",
      "chevron_plumage",
      "segmented_abdomen",
      "ribbed_lantern",
    ],
    appendages: [
      "luna_moth_wings",
      "owl_pinions",
      "cloak_sleeves",
      "twin_serpent_tails",
      "medusa_ribbons",
      "beetle_elytra",
    ],
    base: [
      "checkered_stem_roots",
      "diagonal_pants_floor",
      "striped_totem_pillar",
      "checker_arch_pedestal",
    ],
    flora: [
      "curling_ferns",
      "floating_spores_moons",
      "kelp_tendrils",
      "lotus_vines",
      "radial_botanical_frame",
    ],
  };

  const HEAD_WORDS = {
    mushroom_cap: "the spore-cap listens",
    horned_owl: "the night-owl remembers",
    feline_oracle: "the hooded cat waits",
    nautilus_dome: "the spiral shell counts",
    jellyfish_bell: "the quiet bell drifts",
    scarab_crest: "the gilded beetle guards",
  };

  const MOTION_WORDS = {
    luna_moth_wings: "while silk wings ripple outward in silence",
    owl_pinions: "while feather ink pours toward the horizon",
    cloak_sleeves: "while shaggy drapery carries the static down",
    twin_serpent_tails: "while twin tails coil around the breath",
    medusa_ribbons: "while stitched tendrils trace the low pulse",
    beetle_elytra: "while armored shells bloom with living spots",
  };

  const CROWN_NOUN = {
    lotus_eye: "lotus eye",
    crescent_orb: "crescent moon",
    antler_halo: "branching antler halo",
    mushroom_spire: "spore spire",
    triple_eye_fan: "three-eyed fan",
    beetle_horns: "curved beetle horns",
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
      : musicList[Math.floor(rng() * musicList.length) % musicList.length];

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

    const dnaCode = `${genes.head.slice(0, 3)}-${genes.appendages.slice(0, 3)}-${genes.crown.slice(0, 3)}-${(hash32(numSeed) % 9999).toString().padStart(4, "0")}`.toUpperCase();
    const line1 = HEAD_WORDS[genes.head] || "the spirit holds the frame";
    const line2 = MOTION_WORDS[genes.appendages] || "while living grain drifts below";
    const caption = `${line1}\n${line2}\n\n${HASHTAGS}`;

    // Rich flat-silhouette prompt for optional Cloudflare Workers AI contour reference
    const cfPrompt = `Flat stark black silhouette woodblock stamp of a symmetrical surreal ${genes.head.replace(/_/g, " ")} spirit creature with ${genes.appendages.replace(/_/g, " ")} and a ${CROWN_NOUN[genes.crown] || "crown"} on a pure solid white background, centered full body portrait, crisp solid black vector ink shape, no shading, no gradients, no text, no frame.`;

    return {
      seed: numSeed,
      dnaCode,
      genes,
      morph,
      paletteKey,
      musicStyle: musicPick.id,
      bpm: musicPick.bpm,
      caption,
      cfPrompt,
      totalCombos: 6 * 6 * 5 * 5 * 6 * 4 * 5,
    };
  }

  window.CREATURE_GENES = GENES;
  window.buildCreatureDNA = buildCreatureDNA;
})();
