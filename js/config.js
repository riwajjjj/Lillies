// All the settings you'd want to tweak live here.
window.Lily = {};

Lily.config = {
  // Centre of the flower inside the photo (pixels). Petals bend around this point.
  flowerCenter: { x: 274, y: 269 },

  // Particles
  particleStep: 1.15,      // gap between particles in photo pixels (smaller = smoother but slower)
  maxRadius: 270,          // roughly how far petal tips are from the centre, in photo pixels

  // Fuzzy edge hairs
  hairChance: 0.55,        // fraction of edge pixels that get a hair
  hairLength: [2, 11],     // min/max length in photo pixels
  hairWhiteness: [0.45, 0.75],

  // Movement
  flutter: 0.055,          // main petal wave strength
  ripple: 0.018,           // small fast wave on top
  breathing: 0.02,         // petals grow/shrink slightly
  windStrength: 0.12,      // how much wind bends petals

  // Glow (soft bloom over everything)
  glowNear: 0.2,
  glowFar: 0.16,

  // Background streaks
  streakCount: 170,

  // Max render resolution multiplier (higher = sharper but slower)
  maxPixelRatio: 1.5,

  // The three flowers on screen.
  // fx/fy: position as a fraction of the screen, sc: size, rot: rotation (radians),
  // flip: -1 mirrors it, stride: 2 draws every 2nd particle (faster, for small ones),
  // dim: brightness, ph: timing offset so they don't sway in sync,
  // stem: {width, endX, endY} or null, flex: how much the wind moves it.
  flowers: [
    { fx: 0.86, fy: 0.10, sc: 0.62, rot: 2.5,  flip: -1, stride: 2, dim: 0.8,  ph: 1.7, stem: null, flex: 0.8 },
    { fx: 0.16, fy: 0.83, sc: 0.72, rot: -1.1, flip: 1,  stride: 2, dim: 0.88, ph: 3.9, stem: { width: 7, endX: 0.3,  endY: 1.25 }, flex: 0.7 },
    { fx: 0.50, fy: 0.42, sc: 1.0,  rot: 0.08, flip: 1,  stride: 1, dim: 1,    ph: 0,   stem: { width: 9, endX: 0.62, endY: 1.2 },  flex: 1 }
  ]
};
