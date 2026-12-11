// Lily of the valley page settings. Loaded right after js/config.js on valley.html:
// everything not changed here stays the same as the lilies.
// Look: a few arching green stems, each with a row of little white bells hanging underneath,
// in front of broad leaves, with soft glowing specks drifting up.
Object.assign(Lily.config, {
    photo: 'assets/valley.webp',      // one hanging bell, cut out (faint pink blush, turned white below)
    photoData: 'js/valley-data.js',   // same image embedded as text, for double-click use

    flowerCenter: { x: 187, y: 18 },  // the top of the bell, where its little stalk joins
    maxRadius: 353,                   // from there to the furthest curled petal tip

    hairDensity: 0.8,
    hairLength: [6, 26],              // bells are tiny on screen: longer hairs so the glowing fuzz shows
    hairWhiteness: [0.8, 1],
    rimStrength: 0.3,
    rimColor: [246, 250, 240],        // pale greenish-white rim instead of the lily's lilac

    flutter: 0.03,                    // bells are firm: they swing more than they flutter
    ripple: 0.01,
    breathing: 0.015,

    light: { bumpiness: 6, shading: 0.6, sheen: 0.2 },
    bloom: { strength: 0.5, threshold: 0.62 },
    intro: { stemTime: 0.8, openTime: 1.5 },
    // tiny pale-green glowing specks floating up
    pollen: { count: 160, size: [2, 5], color: [0.86, 1.0, 0.78] },
    streaks: Object.assign({}, Lily.config.streaks, { strength: 0.6, density: 0.4 }),

    background: [3, 7, 5],            // very dark green instead of dark purple
    meshDetail: 40,                   // bells are small on screen: a light mesh keeps phones smooth
    backBlur: 2.4,
    touch: { radius: 70, strength: 1 },

    stage: { aspect: 0.9, flowerSize: 0.12, margin: 0.04, centerY: 0.5 }
});
// On tall screens (phones) zoom in so the bells aren't tiny (the outer stem tips go off the sides)
const tall = () => innerHeight / innerWidth > 1.3;
Object.defineProperty(Lily.config.stage, 'zoom', { get: () => (tall() ? 1.5 : 1) });
Object.defineProperty(Lily.config.stage, 'centerY', { get: () => (tall() ? 0.4 : 0.5) });

// White bells: keep only a hint of the photo's pink
Lily.config.grade = Object.assign({}, Lily.config.grade, {
    pinkHue: 340, saturation: 0.45, darken: 0.86, contrast: 1.22, grain: 0.03
});

// Fresh greens for the stems and leaves: [shadow side, lit side]
Lily.config.stemColors = {
    stem: [[0.06, 0.2, 0.06], [0.36, 0.66, 0.24]],
    leaf: [[0.02, 0.1, 0.04], [0.15, 0.42, 0.16]]
};

// ---------------------------------------------------------------------------------------------
// The plants. Each spray is an arching stem (points in the same fx/fy fractions as the flowers,
// from off the bottom of the screen up to the drooping tip). Bells are hung along it automatically:
//   bells: how many,  from/to: where along the stem the first and last bell hang (0 = base, 1 = tip),
//   size: [first bell, last bell] (the ones near the tip are small buds),
//   drop: how far each bell hangs below the stem (stage units),  side: 1 / -1 which way the stalks lean,
//   depth < 1 = further back and blurred,  delay: seconds before the stem starts growing.
// Leaves are drawn as broad pointed leaves: width: [widest, tip], in the same units as branch widths.
// ---------------------------------------------------------------------------------------------
const sprays = [
    // far, blurred
    { points: [[0.74, 1.9], [0.76, 0.95], [0.8, 0.66], [0.9, 0.5], [1.02, 0.5], [1.08, 0.58]],
        width: [22, 9], bells: 6, from: 0.5, to: 0.95, size: [0.95, 0.5], drop: 0.04, side: 1,
        depth: 0.45, delay: 0.5, dim: 0.62, sway: 3 },
    { points: [[0.2, 1.9], [0.17, 0.95], [0.1, 0.72], [0.0, 0.62], [-0.08, 0.66]],
        width: [22, 9], bells: 5, from: 0.55, to: 0.95, size: [0.95, 0.55], drop: 0.04, side: -1,
        depth: 0.45, delay: 0.7, dim: 0.6, sway: 3 },
    { points: [[0.52, 1.9], [0.55, 0.9], [0.56, 0.6], [0.6, 0.38], [0.7, 0.3], [0.78, 0.34]],
        width: [20, 8], bells: 6, from: 0.55, to: 0.97, size: [0.85, 0.45], drop: 0.035, side: 1,
        depth: 0.45, delay: 0.3, dim: 0.55, sway: 3, pink: true },

    // near, sharp: the big main spray in the middle, arching right
    { points: [[0.4, 1.9], [0.42, 1.0], [0.44, 0.7], [0.47, 0.44], [0.55, 0.26], [0.68, 0.19], [0.8, 0.22], [0.86, 0.32]],
        width: [30, 11], bells: 9, from: 0.45, to: 0.98, size: [1.15, 0.45], drop: 0.045, side: 1,
        depth: 1, delay: 0, sway: 4 },
    // a smaller one arching left
    { points: [[0.34, 1.9], [0.33, 1.0], [0.31, 0.78], [0.25, 0.6], [0.15, 0.5], [0.06, 0.52], [0.02, 0.6]],
        width: [26, 10], bells: 7, from: 0.5, to: 0.97, size: [1.05, 0.45], drop: 0.04, side: -1,
        depth: 1, delay: 0.35, sway: 4 }
];

const leaves = [
    // far, blurred
    { points: [[0.62, 1.9], [0.7, 1.0], [0.84, 0.72], [0.98, 0.6]], width: [170, 3], depth: 0.45, delay: 0.1, sway: 2 },
    { points: [[0.3, 1.9], [0.22, 1.0], [0.1, 0.78], [-0.04, 0.72]], width: [170, 3], depth: 0.45, delay: 0.2, sway: 2 },
    { points: [[0.48, 1.9], [0.5, 1.0], [0.47, 0.72], [0.4, 0.5]], width: [150, 3], depth: 0.45, delay: 0.4, sway: 2 },
    // near: two broad leaves wrapping the stems at the bottom
    { points: [[0.5, 1.9], [0.56, 1.05], [0.64, 0.8], [0.74, 0.64], [0.86, 0.58]], width: [190, 3], depth: 1, delay: 0.15, sway: 2.5 },
    { points: [[0.37, 1.9], [0.3, 1.05], [0.2, 0.86], [0.08, 0.76], [-0.02, 0.76]], width: [175, 3], depth: 1, delay: 0.25, sway: 2.5 }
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
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

for (const l of leaves) Lily.config.branches.push({ ...l, leaf: true, growTime: 1.8 });

sprays.forEach((s, si) => {
    const index = Lily.config.branches.length;
    Lily.config.branches.push({ points: s.points, width: s.width, depth: s.depth, delay: s.delay, sway: s.sway, ph: si * 1.7, growTime });
    for (let i = 0; i < s.bells; i++) {
        const k = i / (s.bells - 1);
        const at = s.from + (s.to - s.from) * k;
        const [x, y] = sprayPoint(s.points, at);
        const sc = s.size[0] + (s.size[1] - s.size[0]) * Math.pow(k, 0.8);
        const drop = s.drop * (0.6 + 0.4 * sc) * (0.85 + 0.3 * rnd());
        const lean = s.side * (0.008 + 0.012 * rnd()) / Lily.config.stage.aspect;
        // the bell opens just after the growing stem reaches its stalk
        const reach = s.delay + growTime * (1 - Math.cbrt(1 - at));
        Lily.config.flowers.push({
            fx: x + lean, fy: y + drop, sc,
            rot: (rnd() - 0.5) * 0.25, flip: rnd() < 0.5 ? 1 : -1,
            hue: s.pink ? 8 : (rnd() - 0.5) * 6, sat: s.pink ? 1.1 : 0.1 + rnd() * 0.14,
            dim: s.dim || 1, ph: rnd() * 6.28, flex: 0.35, swing: 7, hang: true,
            depth: s.depth, delay: reach + 0.1, keepInView: s.depth < 1 ? 0.3 : 0.8,
            noHair: s.depth < 1, stem: null,
            stalk: { on: index, at, width: 7, arch: 0.4 }
        });
    }
});
// far flowers first, then near (each list is drawn in order)
Lily.config.flowers.sort((a, b) => a.depth - b.depth);