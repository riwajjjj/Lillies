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
    const cx = c.getContext('2d');
    cx.drawImage(image, 0, 0);
    return cx.getImageData(0, 0, image.width, image.height).data;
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
        const x = (i + rand() * step) | 0;
        const y = (j + rand() * step) | 0;
        if (alphaAt(x, y) < 128) continue; // background
        const k = (y * w + x) * 4;
        pts.push({ x, y, r: px[k], g: px[k + 1], b: px[k + 2] });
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
        hairs.push({
          x: i - CX, y: j - CY,
          dx: (nx * ca - ny * sa) * len, dy: (nx * sa + ny * ca) * len,
          r: px[k] + (255 - px[k]) * L, g: px[k + 1] + (232 - px[k + 1]) * L, b: px[k + 2] + (248 - px[k + 2]) * L,
          a: range(0.3, 0.75)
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
