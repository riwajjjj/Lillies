// Settings for the simpler dot-based version.
// Only runs when WebGL isn't available (see main.js).
// Everything shared with the full version (flower centre, colour grade, movement, flower
// positions...) comes from js/config.js, so the two can't drift apart. Only the extra
// settings this version needs are listed here.
(Lily.fallbacks = Lily.fallbacks || []).push(function () {

Lily.config = Object.assign({}, Lily.config, {
  // Particles
  particleStep: 1.55,      // gap between particles in photo pixels (smaller = smoother but slower)
  hairChance: 0.9,         // fraction of edge pixels that get a hair

  // Glow (soft bloom over everything)
  glowNear: 0.3,
  glowFar: 0.2,

  // Background streaks
  streakCount: 260,

  // Drawing is done on the CPU here, so keep the resolution lower
  maxPixelRatio: 1.5
});

});
