// Turns the photo into dots for the simpler version.
// Only runs when WebGL isn't available (see main.js).
(Lily.fallbacks = Lily.fallbacks || []).push(function () {
// Turns the photo into particles (dots) and edge hairs.
// Runs once when the image has loaded.

Lily.particles = (function () {
  const range = Lily.range;
  const rand = Lily.random;

  // Precomputes the angle terms used for the petal wave, so each frame is cheap.
  // We use whole-number multiples of the angle (2 and 3) so there's no seam at ±180°.
  function angleTerms(x, y) {
    const th = Math.atan2(y, x);
    return {
      rn: Math.min(1.2, Math.hypot(x, y) / Lily.config.maxRadius), // 0 at centre, ~1 at petal tips
      c1: Math.cos(th * 2), s1: Math.sin(th * 2),
      c2: Math.cos(th * 3 + 1), s2: Math.sin(th * 3 + 1)
    };
  }

  function readPixels(image) {
    const c = document.createElement('canvas');
    c.width = image.width;
    c.height = image.height;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(image, 0, 0);
    return cx.getImageData(0, 0, image.width, image.height).data;
  }

  // ---- colour helpers ----
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function hslToRgb(h, s, l) {
    h = (((h % 360) + 360) % 360) / 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => { if (t < 0) t += 1; if (t > 1) t -= 1;
      return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }
  const wrap = a => ((a + 540) % 360) - 180; // angle difference in -180..180

  // Makes the photo look like a vivid stargazer lily
  function grade(r, g, b) {
    const G = Lily.config.grade;
    let [h, s, l] = rgbToHsl(r, g, b);
    // How "yellow" is this pixel (0 = pink, 1 = yellow), with a soft blend between
    const yellowness = Math.max(0, Math.min(1, (h - 22) / 18)) * (h < 100 ? 1 : 0);
    const pinkH = G.pinkHue + wrap(h - G.pinkHue) * 0.55;
    const yellowH = G.yellowHue + (h - 45) * 0.4;
    h = pinkH + wrap(yellowH - pinkH) * yellowness;
    s = Math.min(0.92, s * (G.saturation - yellowness * 0.75) + 0.04);
    l = 0.5 + (l * (G.darken - yellowness * 0.22) - 0.5) * G.contrast;
    l += (Lily.random() - 0.5) * 0.04;                                        // painterly grain
    l = Math.max(0.03, Math.min(0.95, l));
    return hslToRgb(h, s, l);
  }

  function build(image) {
    const cfg = Lily.config;
    const w = image.width, h = image.height;
    const px = readPixels(image);
    const CX = cfg.flowerCenter.x, CY = cfg.flowerCenter.y;
    const alphaAt = (i, j) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : px[(j * w + i) * 4 + 3];

    // ---- 1. Particles: sample the flower on a jittered grid ----
    const step = cfg.particleStep;
    const pts = [];
    for (let j = 0; j < h; j += step) {
      for (let i = 0; i < w; i += step) {
        const x = Math.round(i + (rand() - 0.5) * step * 0.5);
        const y = Math.round(j + (rand() - 0.5) * step * 0.5);
        if (alphaAt(x, y) < 128) continue; // background
        const k = (y * w + x) * 4;
        let [cr, cg, cb] = grade(px[k], px[k + 1], px[k + 2]);

        // How close is this dot to the edge? Close dots get a pale lavender rim.
        let edge = cfg.rimWidth + 1;
        for (let d = 1; d <= cfg.rimWidth && edge > cfg.rimWidth; d++) {
          for (let a = 0; a < 8; a++) {
            const ang = a * Math.PI / 4;
            if (alphaAt(x + Math.round(Math.cos(ang) * d), y + Math.round(Math.sin(ang) * d)) < 128) { edge = d; break; }
          }
        }
        if (edge <= cfg.rimWidth) {
          const m = Math.pow(1 - (edge - 1) / cfg.rimWidth, 1.6) * cfg.rimStrength;
          cr += (235 - cr) * m; cg += (205 - cg) * m; cb += (250 - cb) * m;
        }
        pts.push({ x, y, r: cr, g: cg, b: cb });
      }
    }

    const n = pts.length;
    const P = {
      n,
      x: new Float32Array(n), y: new Float32Array(n), rn: new Float32Array(n),
      c1: new Float32Array(n), s1: new Float32Array(n), c2: new Float32Array(n), s2: new Float32Array(n),
      r: new Uint8Array(n), g: new Uint8Array(n), b: new Uint8Array(n), a: new Float32Array(n)
    };
    pts.forEach((p, i) => {
      const X = p.x - CX, Y = p.y - CY, t = angleTerms(X, Y);
      P.x[i] = X; P.y[i] = Y; P.rn[i] = t.rn;
      P.c1[i] = t.c1; P.s1[i] = t.s1; P.c2[i] = t.c2; P.s2[i] = t.s2;
      P.r[i] = p.r; P.g[i] = p.g; P.b[i] = p.b;
      P.a[i] = range(0.78, 0.97);
    });

    // ---- 2. Hairs: on edge pixels, pointing outward ----
    const hairs = [];
    for (let j = 1; j < h - 1; j++) {
      for (let i = 1; i < w - 1; i++) {
        if (alphaAt(i, j) < 128) continue;
        const inside = alphaAt(i - 2, j) >= 128 && alphaAt(i + 2, j) >= 128 &&
                       alphaAt(i, j - 2) >= 128 && alphaAt(i, j + 2) >= 128;
        if (inside) continue;                 // not an edge
        if (rand() > cfg.hairChance) continue;

        // Outward direction = opposite of where the flower is "thickest" nearby
        let gx = 0, gy = 0;
        for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) {
          const q = alphaAt(i + u, j + v) / 255;
          gx += u * q; gy += v * q;
        }
        const m = Math.hypot(gx, gy) || 1, nx = -gx / m, ny = -gy / m;
        const ang = range(-0.7, 0.7), ca = Math.cos(ang), sa = Math.sin(ang);
        const len = range(cfg.hairLength[0], cfg.hairLength[1]);

        // Hair colour = pixel colour pushed toward pale pink-white
        const k = (j * w + i) * 4, L = range(cfg.hairWhiteness[0], cfg.hairWhiteness[1]);
        const [hr, hg, hb] = grade(px[k], px[k + 1], px[k + 2]);
        hairs.push({
          x: i - CX, y: j - CY,
          dx: (nx * ca - ny * sa) * len, dy: (nx * sa + ny * ca) * len,
          r: hr + (240 - hr) * L, g: hg + (218 - hg) * L, b: hb + (255 - hb) * L,
          a: range(0.45, 0.9)
        });
      }
    }

    const hn = hairs.length;
    const Hh = {
      n: hn,
      x: new Float32Array(hn), y: new Float32Array(hn), dx: new Float32Array(hn), dy: new Float32Array(hn),
      rn: new Float32Array(hn), c1: new Float32Array(hn), s1: new Float32Array(hn),
      r: new Uint8Array(hn), g: new Uint8Array(hn), b: new Uint8Array(hn), a: new Float32Array(hn)
    };
    hairs.forEach((p, i) => {
      const t = angleTerms(p.x, p.y);
      Hh.x[i] = p.x; Hh.y[i] = p.y; Hh.dx[i] = p.dx; Hh.dy[i] = p.dy;
      Hh.rn[i] = t.rn; Hh.c1[i] = t.c1; Hh.s1[i] = t.s1;
      Hh.r[i] = p.r; Hh.g[i] = p.g; Hh.b[i] = p.b; Hh.a[i] = p.a;
    });

    return { particles: P, hairs: Hh };
  }

  // A stem is a band of green dots along a curve; t = position along it, q = across it
  function makeStem(count, width) {
    const s = {
      n: count, width,
      t: new Float32Array(count), q: new Float32Array(count),
      r: new Uint8Array(count), g: new Uint8Array(count), b: new Uint8Array(count), a: new Float32Array(count)
    };
    for (let i = 0; i < count; i++) {
      const q = rand() * 2 - 1;
      s.t[i] = rand();
      s.q[i] = q;
      const light = 0.22 + q * 0.08 + range(-0.04, 0.04); // one side lighter, like a rounded stem
      s.r[i] = 255 * light * 0.55;
      s.g[i] = 255 * light * 1.25;
      s.b[i] = 255 * light * 0.45;
      s.a[i] = range(0.7, 0.9);
    }
    return s;
  }

  return { build, makeStem };
})();

});
