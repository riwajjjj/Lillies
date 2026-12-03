// All the settings you'd want to tweak live here.
window.Lily = {};

Lily.config = {
  // Centre of the flower inside the photo (pixels). Petals bend around this point.
  flowerCenter: { x: 274, y: 269 },
  maxRadius: 270,          // roughly how far petal tips are from the centre, in photo pixels
  meshDetail: 120,         // how finely the photo is cut into triangles for bending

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
    pinkHue: 328,          // pinks are pulled toward this hue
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
    bandBottom: 0.82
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
  maxPixelRatio: 2,

  // The three flowers, listed back to front.
  // fx/fy: position (fx is across a centred portrait "stage"), sc: size, rot: rotation (radians),
  // flip: -1 mirrors it, dim: brightness, ph: timing offset so they don't sway in sync,
  // depth: below 1 = further back (blurred, moves less), delay: seconds before it starts to bloom,
  // stem: {width, endX, endY, leaf: {at, angle, length}} or null, flex: how much the wind moves it.
  flowers: [
    { fx: 0.80, fy: 0.40, sc: 1.05, rot: 2.1,  flip: -1, dim: 0.72, ph: 1.7, flex: 0.8, depth: 0.45, delay: 0.7,
      stem: { width: 8, endX: 0.55, endY: 1.2, leaf: { at: 0.45, angle: -0.5, length: 190 } } },
    { fx: 0.26, fy: 0.19, sc: 1.0,  rot: -0.55, flip: 1, dim: 1,    ph: 3.9, flex: 1,   depth: 1,    delay: 0,
      stem: { width: 8, endX: 0.5,  endY: 1.2, leaf: null } },
    { fx: 0.30, fy: 0.66, sc: 1.0,  rot: 0.9,  flip: 1,  dim: 1,    ph: 0,   flex: 0.7, depth: 1,    delay: 0.35,
      stem: { width: 9, endX: 0.42, endY: 1.2, leaf: { at: 0.55, angle: -2.5, length: 170 } } }
  ]
};
