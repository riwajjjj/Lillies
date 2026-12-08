// Tulip page settings. Loaded right after js/config.js on tulips.html:
// everything not changed here stays the same as the lilies.
// Look: a small, soft, dreamy field of pastel tulips.
Object.assign(Lily.config, {
  photo: 'assets/tulip.webp',       // the tulip cutout (slightly softened)
  photoData: 'js/tulip-data.js',    // same image embedded as text, for double-click use

  flowerCenter: { x: 198, y: 449 }, // bottom of the cup, where the stem joins
  maxRadius: 421,                   // cup base to the furthest petal tip

  hairDensity: 1.2,
  hairLength: [2, 9],
  rimStrength: 0.4,                 // pale glowing edge, like the lilies

  flutter: 0.04,
  ripple: 0.014,
  breathing: 0.02,

  bloom: { strength: 0.5, threshold: 0.42 },   // glow (only the brightest bits)
  light: { bumpiness: 6, shading: 0.55, sheen: 0.12 },   // shading shows each petal
  pollen: { count: 200, size: [2, 6] },
  backBlur: 2,

  stage: { aspect: 0.8, flowerSize: 0.6, margin: 0.06, centerY: 0.44 }
});
// On tall screens (phones) sit the bouquet lower, so the stems aren't long and bare
Object.defineProperty(Lily.config.stage, 'centerY', {
  get: () => (innerHeight / innerWidth > 1.3 ? 0.56 : 0.44)
});

// Pastel colours: lighter and softer than the lilies' deep pink
Lily.config.grade = Object.assign({}, Lily.config.grade, {
  pinkHue: 338, saturation: 1.2, darken: 0.9, contrast: 1.1, grain: 0.03
});

// A bouquet, back to front. The photo is a pink tulip; these turn each one a different colour:
//   hue: shifts the colour (0 pink, 27 red, 87 orange, 147 yellow, -145 purple; going further than about -150 breaks the colour)
//   sat: how colourful (low = white),  light: brightness
// depth < 1 = further back and blurred.
// Thick tulip stems that drop down under each flower (leaning a little toward the middle),
// with broad leaves near the bottom.
const stem = (endX, leaf) => ({ width: 13, endX, endY: 1.15, leaf: leaf || null });
const leaf = (angle, length, at) => ({ at: at || 0.7, angle, length });
const C = {
  pink:   { hue: 0 },
  red:    { hue: 27,   light: 0.56, sat: 0.72 },
  orange: { hue: 87,   light: 0.68, sat: 0.9 },
  yellow: { hue: 147,  light: 0.66, sat: 0.6 },
  white:  { hue: 0,    light: 0.78, sat: 0.2 },
  purple: { hue: -145, light: 0.68, sat: 1.3 }
};
Lily.config.flowers = [
  // back (blurred)
  { fx: 0.32, fy: 0.30, sc: 0.5,  rot: -0.25, flip: 1,  ...C.purple, dim: 0.6,  ph: 5.1, flex: 0.8, depth: 0.45, delay: 0.9, stem: stem(0.36, leaf(-2.2, 230)) },
  { fx: 0.52, fy: 0.24, sc: 0.52, rot: 0.05,  flip: -1, ...C.yellow, dim: 0.6,  ph: 1.2, flex: 0.8, depth: 0.45, delay: 0.7, stem: stem(0.52) },
  { fx: 0.70, fy: 0.31, sc: 0.5,  rot: 0.3,   flip: -1, ...C.red,    dim: 0.6,  ph: 3.3, flex: 0.8, depth: 0.45, delay: 1.0, stem: stem(0.66, leaf(-0.95, 230)) },
  // middle
  { fx: 0.30, fy: 0.42, sc: 0.56, rot: -0.35, flip: 1,  ...C.pink,   dim: 1,    ph: 3.9, flex: 1,   depth: 1,    delay: 0.35, stem: stem(0.37, leaf(-2.05, 250, 0.72)) },
  { fx: 0.50, fy: 0.37, sc: 0.6,  rot: 0.02,  flip: -1, ...C.white,  dim: 1,    ph: 0,   flex: 0.9, depth: 1,    delay: 0.15, stem: stem(0.5) },
  { fx: 0.70, fy: 0.43, sc: 0.56, rot: 0.35,  flip: -1, ...C.orange, dim: 1,    ph: 2.6, flex: 0.8, depth: 1,    delay: 0.5, stem: stem(0.63, leaf(-1.1, 250, 0.72)) },
  // front
  { fx: 0.38, fy: 0.55, sc: 0.56, rot: -0.2,  flip: 1,  ...C.yellow, dim: 1,    ph: 4.4, flex: 0.9, depth: 1,    delay: 0.6, stem: stem(0.43, leaf(-1.75, 210, 0.62)) },
  { fx: 0.62, fy: 0.55, sc: 0.56, rot: 0.2,   flip: -1, ...C.purple, dim: 1,    ph: 5.6, flex: 0.9, depth: 1,    delay: 0.25, stem: stem(0.57, leaf(-1.35, 210, 0.62)) },
  { fx: 0.50, fy: 0.64, sc: 0.54, rot: -0.04, flip: 1,  ...C.red,    dim: 1,    ph: 1.9, flex: 1,   depth: 1,    delay: 0,   stem: stem(0.5) }
];
