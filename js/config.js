// Shared settings for every flower page. Each page then loads its own file
// (lily-config.js, tulip-config.js, cherry-config.js) that sets its photo and flowers.
// (The global is still called `Lily` because the engine started as the lily page.)
window.Lily = {};

Lily.config = {
  // Centre of the flower inside the photo (pixels), and how far the petal tips reach.
  // Set by each page's own config file.
  flowerCenter: { x: 0, y: 0 },
  maxRadius: 1,
  meshDetail: 120,         // how finely the photo is cut into triangles for bending (max 254)

  // Fuzzy edge hairs
  hairDensity: 1.6,        // hairs per edge pixel
  hairLength: [3, 18],     // min/max length in photo pixels
  hairWidth: 0.75,         // thickness in screen pixels
  hairWhiteness: [0.65, 0.95],
  hairAlpha: [0.35, 0.85],

  // Pale glowing rim just inside the petal edges
  rimWidth: 8,             // photo pixels
  rimStrength: 0.6,
  rimColor: [235, 205, 250],

  // Colour grade (the lily's; other pages adjust it in their own config)
  grade: {
    saturation: 1.35,      // 1 = unchanged
    darken: 0.9,           // multiplies lightness
    contrast: 1.12,
    pinkHue: 328,          // pinks are pulled toward this hue (each flower can shift it with `hue`)
    yellowHue: 68,         // yellows are pulled toward this lime-yellow
    grain: 0.05            // painterly texture
  },

  // Movement
  flutter: 0.055,          // main petal wave strength
  ripple: 0.018,           // small fast wave on top
  breathing: 0.02,         // petals grow/shrink slightly
  windStrength: 0.12,      // how much wind bends petals

  // Streaks: the flowers' own colours smeared sideways behind them
  streaks: {
    strength: 1.1,
    length: 0.22,          // how far each streak reaches, as a fraction of screen width
    density: 0.55,         // 0..1, share of rows that have a streak
    bandTop: 0.15,         // streaks only appear between these heights (fraction of screen)
    bandBottom: 0.82,
    rise: 1.2,             // how fast the streaks drift upward (rows per second, 0 = still)
    windLean: 0.04,        // how far the wind drags them sideways
    pulseSpeed: 1          // how fast they brighten and fade
  },

  // Glow
  bloom: { strength: 0.6, threshold: 0.28 },

  // Lighting: a 3D shape is worked out from the photo, so light and sheen slide across the petals
  light: {
    bumpiness: 6,          // how curved the petals look
    shading: 0.45,         // light/dark contrast across the petals
    sheen: 0.15            // shiny highlight
  },

  // Opening animation when the page loads (double-click / double-tap replays it)
  intro: { stemTime: 1.3, openTime: 2.6 },

  // Depth
  backBlur: 1.6,           // blur on flowers with depth < 1
  camera: { drift: 10, tilt: 28 },   // slow camera sway, and how much the mouse/finger tilts the view

  // Petals bend away from your finger / mouse
  touch: { radius: 90, strength: 1 },

  // Floating pollen. fall: true drifts down instead of up; petal: true draws little petals; color: rgb 0..1
  pollen: { count: 140, size: [2, 6] },

  // Slight colour fringe toward the screen edges, like a real lens
  chromatic: 0.0025,

  background: [5, 3, 8],

  // Sharpness. Starts at maxPixelRatio; if the device can't keep up, the page steps down
  // through these levels by itself (lower pixel ratio, fewer streak samples).
  maxPixelRatio: 2,
  autoQuality: true,
  qualityLevels: [
    { ratio: 2, streakSamples: 24 },
    { ratio: 1.5, streakSamples: 16 },
    { ratio: 1, streakSamples: 12 }
  ],

  // People who ask their system for reduced motion get calmer movement and no opening animation
  reducedMotion: { movement: 0.3 },

  // Where the flowers sit. The stage is a portrait box (height 1, width `aspect`) that is
  // sized so all flowers fit on screen with `margin` (fraction of the smaller screen side) to spare.
  stage: { aspect: 0.8, flowerSize: 0.6, margin: 0.035, centerY: 0.47 },

  // The flowers on the page: set by each page's own config file (see lily-config.js for what each setting means)
  flowers: []
};
