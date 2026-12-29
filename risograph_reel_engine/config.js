/* Locked @monolith_signal Configuration — Exact Taking Tiger Mountain (localhost:8777)
   Strictly 2 palettes (Reference Risograph & Monolith Vibrant), zero neon confetti,
   zero forced floor, full-bleed 9:16 portrait fill, 15s seamless loop. */
window.SCENE_CONFIG = {
  canvas: {
    width: 1080,
    height: 1920,
    aspectRatio: "9 / 16",
  },

  defaultPalette: "reference",
  paletteOrder: ["reference", "vibrant"],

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
    figureBreatheSec: 15,
    blinkIntervalSec: 5.0,
    blinkDurationSec: 0.22,
    eyeTrackPeriodSec: 15,
  },

  motion: {
    coatFlowSpeedY: 42,           // px/sec downward drift (15s * 42 = 630 = 21 * 30 rowStep -> exact seamless loop!)
    coatWaveAmpX: 5.5,
    coatWaveFreq: 0.011,
    pantsWaveAmp: 8,
    scarfBoilAmp: 2.8,
    hatDotBoilAmp: 2.0,
    figureSwayRad: 0.0022,
    figureSwayPx: 2.2,
    staffEyeDriftPx: 5.5,
  },

  density: {
    bgGrainCount: 12000,
    coatColStep: 33,
    coatRowStep: 30,
    hatDotCount: 240,
    stitchStepX: 30,
    stitchStepY: 22,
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
