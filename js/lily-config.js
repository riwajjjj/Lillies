// Lily page settings (index.html). Loaded right after js/config.js:
// everything not changed here stays as in config.js.
Object.assign(Lily.config, {
    photo: 'assets/lily.webp',        // the lily cutout
    photoData: 'js/lily-data.js',     // same image embedded as text, for double-click use

    // Centre of the flower inside the photo (pixels). Petals bend around this point.
    flowerCenter: { x: 274, y: 269 },
    maxRadius: 270           // roughly how far petal tips are from the centre, in photo pixels
});

// The three lilies, listed back to front.
// fx/fy: position on the stage, sc: size, rot: rotation (radians), flip: -1 mirrors it,
// hue: shifts the pink (degrees), dim: brightness, ph: timing offset so they don't sway in sync,
// depth: below 1 = further back (blurred, moves less), delay: seconds before it starts to bloom,
// keepInView: share of the flower that must fit on screen (1 = all of it),
// stem: {width, endX, endY, leaf: {at, angle, length}} or null, flex: how much the wind moves it.
Lily.config.flowers = [
    { fx: 0.86, fy: 0.42, sc: 1.0,  rot: 2.1,  flip: -1, hue: -10, dim: 0.72, ph: 1.7, flex: 0.8, depth: 0.45, delay: 0.7,
        keepInView: 0.45,
        stem: { width: 8, endX: 0.62, endY: 1.2, leaf: { at: 0.45, angle: -0.5, length: 190 } } },
    { fx: 0.30, fy: 0.24, sc: 0.9,  rot: -0.55, flip: 1, hue: 8,  dim: 0.96, ph: 3.9, flex: 1,   depth: 1,    delay: 0,
        stem: { width: 8, endX: 0.5,  endY: 1.2, leaf: null } },
    { fx: 0.32, fy: 0.70, sc: 1.0,  rot: 0.9,  flip: -1, hue: 0,  dim: 1,    ph: 0,   flex: 0.7, depth: 1,    delay: 0.35,
        stem: { width: 9, endX: 0.42, endY: 1.2, leaf: { at: 0.55, angle: -2.5, length: 170 } } }
];