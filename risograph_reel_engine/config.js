/* Locked @monolith_signal Configuration — Exact Taking Tiger Mountain (DhY2tJgBmhI)
   Modular 6-Region Surface Engine:
   - 16 handmade pattern families (modules/patterns.js)
   - Smooth directional animation behaviours (modules/animationBehaviours.js)
   - 7 smooth per-surface physics modes with global inheritance (modules/physics.js)
   - Neighbour pattern distinctness enforcement (modules/patternDistinctness.js)
   - Strict vermilion-black-peach default (vibrant cobalt/turquoise toggle via P) */
window.SCENE_CONFIG = {
  canvas: {
    width: 1080,
    height: 1920,
    aspectRatio: "9 / 16",
  },

  defaultPalette: "reference",
  paletteOrder: ["reference"],

  palettes: {
    reference: {
      name: "Reference Risograph",
      label: "Vermilion × Peach × Ink × Orchid",
      bg: "#e1461d",
      bgGrainLight: "255, 198, 152",
      bgGrainDark: "120, 22, 5",
      peach: "#ee8e5a",
      peachShadow: "#d97542",
      ink: "#090605",
      eyeSclera: "#d984c0",
      eyeIris: "#4a273d",
      faceEyes: "#bab2f2",
      handLine: "#ee8e5a",
    },
    vibrant: {
      name: "Monolith Vibrant",
      label: "Cobalt × Turquoise × Ink × Magenta",
      bg: "#16235c",
      bgGrainLight: "255, 212, 38",
      bgGrainDark: "10, 14, 42",
      peach: "#00c9c0",
      peachShadow: "#1b8ef2",
      ink: "#0a0f29",
      eyeSclera: "#ff3e8a",
      eyeIris: "#4b1d7f",
      faceEyes: "#ffd426",
      handLine: "#00c9c0",
    },
  },

  timing: {
    loopDurationSec: 15,
    boilFps: 8,
    scratchFps: 6,
    outlineFps: 10,
    blinkIntervalSec: 5.0,
    blinkDurationSec: 0.32,
  },

  density: {
    bgGrainCount: 12000,
  },

  defaultGlobalPhysics: {
    mode: "float",
    velocity: 42,
    gravity: 25,
    friction: 20,
    turbulence: 22,
    bounce: 65,
  },

  // Curated harmonious pattern/behaviour/physics/flow pools per body surface
  regionPresets: {
    hat: {
      label: "Hat / Crown",
      patterns: ["spots", "grain", "rings", "sunbursts", "spirals"],
      motions: ["breathe", "morph", "rotate", "jitter"],
      physicsModes: ["float", "orbit", "vortex"],
      flowAngleDeg: -90,
      density: 62,
      speed: 45,
      defaultInverted: true,
    },
    face_mask: {
      label: "Face / Mask",
      patterns: ["cells", "grain", "spirals", "rings", "eyes"],
      motions: ["breathe", "morph", "flow"],
      physicsModes: ["float", "attract", "orbit"],
      flowAngleDeg: -35,
      density: 54,
      speed: 40,
      defaultInverted: false,
    },
    collar_tie: {
      label: "Collar / Tie",
      patterns: ["fringe", "zigzag", "rosettes", "hatch", "scales"],
      motions: ["flow", "breathe", "morph", "jitter"],
      physicsModes: ["float", "bounce", "repel"],
      flowAngleDeg: 0,
      density: 74,
      speed: 55,
      defaultInverted: true,
    },
    coat_shirt: {
      label: "Coat / Shirt",
      patterns: ["spots", "waves", "stripes", "scales", "eyes", "cells"],
      motions: ["flow", "breathe", "morph"],
      physicsModes: ["gravity", "float", "vortex", "bounce"],
      flowAngleDeg: 90,
      density: 70,
      speed: 52,
      defaultInverted: false,
    },
    trousers: {
      label: "Trousers",
      patterns: ["checks", "hatch", "stripes", "zigzag"],
      motions: ["flow", "morph", "breathe"],
      physicsModes: ["gravity", "bounce", "float"],
      flowAngleDeg: 128,
      density: 66,
      speed: 56,
      defaultInverted: false,
    },
    accessory: {
      label: "Accessory",
      patterns: ["spirals", "sunbursts", "leaves", "rings", "hatch", "scales"],
      motions: ["rotate", "morph", "flow", "breathe"],
      physicsModes: ["orbit", "vortex", "repel", "float"],
      flowAngleDeg: -75,
      density: 68,
      speed: 58,
      defaultInverted: false,
    },
  },

  musicStyles: [
    { id: "mycelial_dub", bpm: 80, mood: "warm halftime dub sub-bass" },
    { id: "nocturne_kalimba", bpm: 88, mood: "wooden kalimba ostinato & bowed drone" },
    { id: "velvet_acid_arp", bpm: 96, mood: "resonant filter analog arpeggio" },
    { id: "abyssal_handpan", bpm: 72, mood: "metallic handpan harmonics & tide swell" },
    { id: "ritual_poly", bpm: 84, mood: "3-against-4 glass bells & hand drums" },
    { id: "lofi_organ_trance", bpm: 76, mood: "warm rotary organ & upright bass" },
  ],
};
