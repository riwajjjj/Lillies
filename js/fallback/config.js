// Settings for the simpler dot-based version.
// Only runs when WebGL isn't available (see main.js).
(Lily.fallbacks = Lily.fallbacks || []).push(function () {
// All the settings you'd want to tweak live here.

Lily.config = {  // settings for the no-WebGL version
  // Centre of the flower inside the photo (pixels). Petals bend around this point.
  flowerCenter: { x: 274, y: 269 },

  // Particles
  particleStep: 1.55,      // gap between particles in photo pixels (smaller = smoother but slower)
  maxRadius: 270,          // roughly how far petal tips are from the centre, in photo pixels

  // Fuzzy edge hairs
  hairChance: 0.9,         // fraction of edge pixels that get a hair
  hairLength: [3, 17],     // min/max length in photo pixels
  hairWhiteness: [0.7, 0.95],
  rimWidth: 7,             // glowing pale rim just inside the edge (photo pixels)
  rimStrength: 0.6, 

  // Colour grade: turns the pale photo into a deep magenta stargazer
  grade: {
    saturation: 1.35,      // 1 = unchanged
    darken: 0.9,           // multiplies lightness
    contrast: 1.12,
    pinkHue: 328,          // pinks are pulled toward this hue
    yellowHue: 68          // yellows are pulled toward this lime-yellow
  },

  // Movement
  flutter: 0.055,          // main petal wave strength
  ripple: 0.018,           // small fast wave on top
  breathing: 0.02,         // petals grow/shrink slightly
  windStrength: 0.12,      // how much wind bends petals

  // Glow (soft bloom over everything)
  glowNear: 0.3,
  glowFar: 0.2, 

  // Background streaks
  streakCount: 260,

  // Max render resolution multiplier (higher = sharper but slower)
  maxPixelRatio: 1.5,

  // The three flowers on screen.
  // fx/fy: position as a fraction of the screen, sc: size, rot: rotation (radians),
  // flip: -1 mirrors it, stride: 2 draws every 2nd particle (faster, for small ones),
  // dim: brightness, ph: timing offset so they don't sway in sync,
  // stem: {width, endX, endY} or null, flex: how much the wind moves it.
  flowers: [
    { fx: 0.80, fy: 0.40, sc: 1.05, rot: 2.1,  flip: -1, stride: 1, dim: 0.92, ph: 1.7, stem: { width: 8, endX: 0.55, endY: 1.2 }, flex: 0.8 },
    { fx: 0.26, fy: 0.19, sc: 1.0,  rot: -0.55, flip: 1, stride: 1, dim: 1,    ph: 3.9, stem: { width: 8, endX: 0.5,  endY: 1.2 }, flex: 1 },
    { fx: 0.30, fy: 0.66, sc: 1.0,  rot: 0.9,  flip: 1,  stride: 1, dim: 1,    ph: 0,   stem: { width: 9, endX: 0.42, endY: 1.2 }, flex: 0.7 }
  ]
};

});
