// All the settings you'd want to tweak live here.
window.Lily = {};

Lily.config = {
  // Centre of the flower inside the photo (pixels). Petals bend around this point.
  flowerCenter: { x: 274, y: 269 },
  maxRadius: 270,          // roughly how far petal tips are from the centre, in photo pixels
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

  // Colour grade: turns the pale photo into a stargazer-pink lily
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

  // Floating pollen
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

  // The three flowers, listed back to front.
  // fx/fy: position on the stage, sc: size, rot: rotation (radians), flip: -1 mirrors it,
  // hue: shifts the pink (degrees), dim: brightness, ph: timing offset so they don't sway in sync,
  // depth: below 1 = further back (blurred, moves less), delay: seconds before it starts to bloom,
  // keepInView: share of the flower that must fit on screen (1 = all of it),
  // stem: {width, endX, endY, leaf: {at, angle, length}} or null, flex: how much the wind moves it.
  flowers: [
    { fx: 0.86, fy: 0.42, sc: 1.0,  rot: 2.1,  flip: -1, hue: -10, dim: 0.72, ph: 1.7, flex: 0.8, depth: 0.45, delay: 0.7,
      keepInView: 0.45,
      stem: { width: 8, endX: 0.62, endY: 1.2, leaf: { at: 0.45, angle: -0.5, length: 190 } } },
    { fx: 0.30, fy: 0.24, sc: 0.9,  rot: -0.55, flip: 1, hue: 8,  dim: 0.96, ph: 3.9, flex: 1,   depth: 1,    delay: 0,
      stem: { width: 8, endX: 0.5,  endY: 1.2, leaf: null } },
    { fx: 0.32, fy: 0.70, sc: 1.0,  rot: 0.9,  flip: -1, hue: 0,  dim: 1,    ph: 0,   flex: 0.7, depth: 1,    delay: 0.35,
      stem: { width: 9, endX: 0.42, endY: 1.2, leaf: { at: 0.55, angle: -2.5, length: 170 } } }
  ]
};
