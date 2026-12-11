// Lily of the valley page settings. Loaded right after js/config.js on valley.html:
// everything not changed here stays the same as the lilies.
// Look: plump little blushing bells hanging in rows from arching stems, a soft blurred
// crowd of more stems behind, broad leaves, and tiny petals drifting down.
const tall = () => innerHeight / innerWidth > 1.3;   // phones held upright

Object.assign(Lily.config, {
    photo: 'assets/valley.webp',      // one hanging bell, cut out (pink speckled top, curled white tips)
    photoData: 'js/valley-data.js',   // same image embedded as text, for double-click use

    flowerCenter: { x: 266, y: 38 },  // the top of the bell, where its little stalk joins
    maxRadius: 600,                   // from there to the furthest curled petal tip

    hairDensity: 0.7,
    hairLength: [6, 22],              // a soft glowing fuzz around each bell
    hairWhiteness: [0.8, 1],
    rimStrength: 0.22,
    hairAlpha: [0.25, 0.6],
    rimColor: [255, 238, 246],        // pale pink-white glowing rim

    flutter: 0.025,                   // bells are firm: they swing more than they flutter
    ripple: 0.008,
    breathing: 0.015,

    light: { bumpiness: 5, shading: 0.38, sheen: 0.2 },
    bloom: { strength: 0.5, threshold: 0.66 },
    intro: { stemTime: 0.8, openTime: 1.4 },
    // tiny pink-white petals tumbling down (smaller and fewer on phones, where the bells are smaller)
    pollen: { count: tall() ? 70 : 110, size: tall() ? [7, 13] : [12, 22], fall: true, petal: true, color: [1.0, 0.8, 0.9] },
    streaks: Object.assign({}, Lily.config.streaks, { strength: 0.4, density: 0.35 }),

    background: [4, 7, 6],            // very dark green instead of dark purple
    meshDetail: 44,                   // bells are small on screen: a light mesh keeps phones smooth
    backBlur: 2.4,
    touch: { radius: 70, strength: 1 },

    stage: { aspect: 0.9, flowerSize: 0.158, margin: 0.03, centerY: 0.5 }
});
// On tall screens (phones) zoom in a bit so the bells aren't tiny
Object.defineProperty(Lily.config.stage, 'zoom', { get: () => (tall() ? 1.3 : 1) });
Object.defineProperty(Lily.config.stage, 'centerY', { get: () => (tall() ? 0.44 : 0.5) });

// Keep the photo's soft pink speckle; each bell then gets a bit more or less of it (sat)
Lily.config.grade = Object.assign({}, Lily.config.grade, {
    pinkHue: 334, saturation: 1.05, darken: 0.84, contrast: 1.12, grain: 0.02
});

// Fresh greens for the stems and leaves: [shadow side, lit side]
Lily.config.stemColors = {
    stem: [[0.07, 0.22, 0.07], [0.4, 0.7, 0.28]],
    leaf: [[0.02, 0.1, 0.04], [0.16, 0.44, 0.17]]
};

// ---------------------------------------------------------------------------------------------
// The plants. Each spray is an arching stem (points in the same fx/fy fractions as the flowers,
// from off the bottom of the screen up to the drooping tip). Bells are hung along it automatically:
//   bells: how many,  from/to: where along the stem the first and last bell hang (0 = base, 1 = tip),
//   size: [first bell, last bell] (the ones near the tip are small buds),
//   drop: how far each bell hangs below the stem (stage units),  side: 1 / -1 which way the stalks lean,
//   blush: how pink (1 = like the photo, 0.3 = almost white),
//   depth < 1 = further back and blurred,  delay: seconds before the stem starts growing.
// Leaves are drawn as broad pointed leaves: width: [widest, tip], in the same units as branch widths.
// ---------------------------------------------------------------------------------------------
const sprays = [
    // far, blurred: a soft crowd behind
    { points: [[0.2, 1.9], [0.18, 1.0], [0.14, 0.6], [0.07, 0.34], [-0.03, 0.26], [-0.1, 0.32]],
        width: [20, 8], bells: 6, from: 0.55, to: 0.97, size: [1.05, 0.55], drop: 0.04, side: -1,
        blush: 1.2, depth: 0.45, delay: 0.5, dim: 0.7, sway: 3 },
    { points: [[0.74, 1.9], [0.78, 1.0], [0.86, 0.7], [0.97, 0.5], [1.07, 0.46], [1.12, 0.54]],
        width: [20, 8], bells: 6, from: 0.55, to: 0.97, size: [1.05, 0.55], drop: 0.04, side: 1,
        blush: 1.1, depth: 0.45, delay: 0.6, dim: 0.7, sway: 3 },
    { points: [[0.3, 1.9], [0.3, 1.0], [0.28, 0.6], [0.33, 0.33], [0.42, 0.22], [0.5, 0.26]],
        width: [20, 8], bells: 6, from: 0.6, to: 0.98, size: [0.95, 0.5], drop: 0.035, side: 1,
        blush: 0.7, depth: 0.45, delay: 0.3, dim: 0.65, sway: 3 },
    { points: [[0.66, 1.9], [0.66, 1.0], [0.68, 0.72], [0.62, 0.5], [0.54, 0.42], [0.47, 0.46]],
        width: [20, 8], bells: 5, from: 0.6, to: 0.97, size: [0.95, 0.55], drop: 0.035, side: -1,
        blush: 1.3, depth: 0.45, delay: 0.8, dim: 0.65, sway: 3 },

    // near, sharp: the big main spray in the middle, arching right
    { points: [[0.46, 1.9], [0.46, 1.0], [0.47, 0.66], [0.5, 0.42], [0.58, 0.25], [0.7, 0.18], [0.82, 0.22], [0.88, 0.32]],
        width: [28, 10], bells: 8, from: 0.57, to: 0.98, size: [1.15, 0.5], drop: 0.045, side: 1,
        blush: 0.9, depth: 1, delay: 0, sway: 4 },
    // one arching left
    { points: [[0.38, 1.9], [0.37, 1.0], [0.35, 0.74], [0.28, 0.54], [0.17, 0.44], [0.07, 0.46], [0.02, 0.55]],
        width: [26, 10], bells: 7, from: 0.58, to: 0.97, size: [1.1, 0.5], drop: 0.04, side: -1,
        blush: 0.35, depth: 1, delay: 0.3, sway: 4 },
    // a short one in front, low on the right
    { points: [[0.6, 1.9], [0.6, 1.1], [0.63, 0.86], [0.7, 0.68], [0.8, 0.6], [0.9, 0.62], [0.95, 0.7]],
        width: [24, 9], bells: 5, from: 0.55, to: 0.97, size: [1.0, 0.55], drop: 0.04, side: 1,
        blush: 1.15, depth: 1, delay: 0.55, sway: 4 }
];

const leaves = [
    // far, blurred
    { points: [[0.62, 1.9], [0.7, 1.0], [0.84, 0.72], [0.98, 0.62]], width: [170, 3], depth: 0.45, delay: 0.1, sway: 2 },
    { points: [[0.3, 1.9], [0.22, 1.0], [0.1, 0.8], [-0.04, 0.74]], width: [170, 3], depth: 0.45, delay: 0.2, sway: 2 },
    { points: [[0.5, 1.9], [0.51, 1.0], [0.5, 0.74], [0.44, 0.54]], width: [150, 3], depth: 0.45, delay: 0.4, sway: 2 },
    // near: broad leaves wrapping the stems at the bottom
    { points: [[0.5, 1.9], [0.55, 1.0], [0.62, 0.78], [0.72, 0.64], [0.84, 0.6]], width: [200, 3], depth: 1, delay: 0.15, sway: 2.5 },
    { points: [[0.4, 1.9], [0.31, 1.0], [0.22, 0.82], [0.1, 0.72], [0.0, 0.7]], width: [190, 3], depth: 1, delay: 0.25, sway: 2.5 },
    { points: [[0.44, 1.9], [0.43, 1.05], [0.41, 0.86], [0.36, 0.72]], width: [130, 3], depth: 1, delay: 0.35, sway: 2 }
];

// Same smooth curve the page draws through the points (fx/fy space)
function sprayPoint(P, u) {
    const t = u * (P.length - 1), j = Math.min(Math.floor(t), P.length - 2), v = t - j;
    const a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(P.length - 1, j + 2)];
    const cr = k => 0.5 * (2 * b[k] + (-a[k] + c[k]) * v + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * v * v + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * v * v * v);
    return [cr(0), cr(1)];
}

Lily.config.branches = [];
Lily.config.flowers = [];
const growTime = 1.6;
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

for (const l of leaves) Lily.config.branches.push({ ...l, leaf: true, growTime: 1.8 });

sprays.forEach((s, si) => {
    const index = Lily.config.branches.length;
    Lily.config.branches.push({ points: s.points, width: s.width, depth: s.depth, delay: s.delay, sway: s.sway, ph: si * 1.7, growTime });
    for (let i = 0; i < s.bells; i++) {
        const k = i / (s.bells - 1);
        const at = s.from + (s.to - s.from) * k;
        const [x, y] = sprayPoint(s.points, at);
        const sc = (s.size[0] + (s.size[1] - s.size[0]) * Math.pow(k, 0.8)) * (0.92 + 0.16 * rnd());
        const drop = s.drop * (0.6 + 0.4 * sc) * (0.85 + 0.3 * rnd());
        const lean = s.side * (0.006 + 0.01 * rnd()) / Lily.config.stage.aspect;
        // the bell opens just after the growing stem reaches its stalk
        const reach = s.delay + growTime * (1 - Math.cbrt(1 - at));
        const bud = k > 0.85;   // the last ones are buds: rounder, pinker
        Lily.config.flowers.push({
            fx: x + lean, fy: y + drop, sc,
            rot: (rnd() - 0.5) * 0.3, flip: rnd() < 0.5 ? 1 : -1,
            hue: (rnd() - 0.5) * 8, sat: s.blush * (bud ? 1.25 : 0.75 + rnd() * 0.5), light: 0.84 + rnd() * 0.06,
            dim: s.dim || 1, ph: rnd() * 6.28, flex: 0.35, swing: 7, hang: true,
            depth: s.depth, delay: reach + 0.1, keepInView: s.depth < 1 ? 0.3 : 0.8,
            noHair: s.depth < 1, stem: null,
            stalk: { on: index, at, width: 6, arch: 0.4 }
        });
    }
});
// far flowers first, then near (each list is drawn in order)
Lily.config.flowers.sort((a, b) => a.depth - b.depth);