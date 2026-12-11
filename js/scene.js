// Draws the simpler version each frame.
// Only runs when WebGL isn't available (see main.js).
(Lily.fallbacks = Lily.fallbacks || []).push(function () {
// Draws the scene each frame: background streaks, stems and the flowers.

  Lily.scene = (function () {
    const R = Lily.renderer;
    const range = Lily.range;
    const rand = Lily.random;

    const state = {
      time: 0,
      wind: 0,
      scale: 1,      // photo pixels -> screen pixels for a size-1 flower
      data: null,    // { particles, hairs } once the photo is loaded
      shape: null,   // flower outline, for fitting it on screen (layout.js)
      L: null,
      streaks: [],
      // Dots for each branch / leaf in config.branches (cherry tree, lily-of-the-valley stems and leaves)
      branches: (Lily.config.branches || []).map(b => {
        const n = b.leaf ? 2200 : 900, t = new Float32Array(n), q = new Float32Array(n), l = new Float32Array(n);
        for (let i = 0; i < n; i++) { t[i] = rand(); q[i] = rand() * 2 - 1; l[i] = range(-0.08, 0.08); }
        return { b, n, t, q, l };
      }),
      flowers: Lily.config.flowers.map(f => ({
        ...f,
        stemDots: f.stem ? Lily.particles.makeStem(f.sc > 0.9 ? 2600 : 1600, f.stem.width) : null,
        hx: 0, hy: 0 // current head offset from swaying
      }))
    };

    function resize() {
      const W = R.width, H = R.height;
      // Flowers are fitted to the screen (layout.js). Streaks still use the full width.
      state.L = Lily.layout(W, H, Lily.config, state.shape);
      state.scale = state.L.scale;

      state.streaks = [];
      for (let i = 0; i < Lily.config.streakCount; i++) {
        state.streaks.push({
          x: rand() * W * 1.4 - W * 0.2,
          y: (0.2 + (rand() + rand() + rand()) / 3 * 0.6) * H, // bunched in the middle band
          len: range(60, 420) * W / 600,
          a: range(0.1, 0.4),
          speed: range(8, 45) * W / 600,
          thick: rand() < 0.45 ? 2 : 1
        });
      }
    }

    function drawStreaks(dt) {
      const W = R.width;
      for (const s of state.streaks) {
        s.x += s.speed * dt * (1 + state.wind * 0.8);
        if (s.x > W * 1.2) s.x = -s.len;
        const n = s.len | 0;
        for (let j = 0; j < n; j++) {
          const fade = s.a * Math.sin(Math.PI * j / n); // fades in and out at the ends
          R.plot(s.x + j, s.y, 205, 205, 222, fade, 1);
          if (s.thick > 1) R.plot(s.x + j, s.y + 1, 205, 205, 222, fade * 0.6, 1);
        }
      }
    }

    function drawStem(f) {
      const s = f.stemDots;
      if (!s) return;
      const W = R.width, H = R.height, k = state.scale;
      const [x0, y0] = state.L.pos(f);                                          // top (flower centre)
      const x2 = state.L.x(f.stem.endX), y2 = Math.max(f.stem.endY * H, y0 + 0.3 * H); // bottom (off screen)
      const x1 = (x0 + x2) / 2 + (x0 - x2) * 0.4, y1 = (y0 + y2) / 2; // curve control point
      const hx = f.hx * k, hy = f.hy * k, width = s.width * k * f.sc;

      for (let i = 0; i < s.n; i++) {
        const u = s.t[i], m = 1 - u;
        const follow = Math.pow(m, 1.5); // top of stem moves with the flower, bottom stays put
        const bx = m * m * x0 + 2 * m * u * x1 + u * u * x2;
        const by = m * m * y0 + 2 * m * u * y1 + u * u * y2;
        const dx = 2 * m * (x1 - x0) + 2 * u * (x2 - x1);
        const dy = 2 * m * (y1 - y0) + 2 * u * (y2 - y1);
        const len = Math.hypot(dx, dy) || 1;
        const off = s.q[i] * width * (0.8 + u * 0.4);
        R.plot(bx - dy / len * off + hx * follow, by + dx / len * off + hy * follow, s.r[i], s.g[i], s.b[i], s.a[i], 2);
      }
    }


    // ---- Branches and leaves (config.branches), drawn as dots like everything else ----
    const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
    function curve(P, u) {   // same smooth curve as the WebGL version, in fx/fy fractions
      const t = u * (P.length - 1), j = Math.min(Math.floor(t), P.length - 2), v = t - j;
      const a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(P.length - 1, j + 2)];
      const cr = k => 0.5 * (2 * b[k] + (-a[k] + c[k]) * v + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * v * v + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * v * v * v);
      return { fx: cr(0), fy: cr(1) };
    }
    function branchSway(b, u) {
      const sw = b.sway == null ? 1 : b.sway;
      return [(Math.sin(state.time * 0.7 + b.points.length + (b.ph || 0)) * 2 - state.wind * 6) * u * sw,
        Math.abs(state.wind) * 2 * u * sw];
    }
    function branchPoint(b, u) {
      const p = state.L.pos(curve(b.points, u)), s = branchSway(b, u);
      return [p[0] + s[0], p[1] + s[1]];
    }
    function branchGrow(b) { return ease((state.time - (b.delay || 0)) / (b.growTime || 1.6)); }

    function drawBranches(far) {
      const cs = Lily.config.stemColors || {}, k = state.scale;
      for (const d of state.branches) {
        const b = d.b;
        if (((b.depth == null ? 1 : b.depth) < 1) !== far) continue;
        const grow = branchGrow(b);
        if (grow <= 0) continue;
        const [A, B] = (b.leaf ? cs.leaf : cs.stem) || (b.leaf ? [[0.04, 0.12, 0.04], [0.2, 0.38, 0.13]] : [[0.05, 0.14, 0.05], [0.2, 0.42, 0.14]]);
        const dim = far ? 0.55 : 1, size = far ? 3 : 2, alpha = far ? 0.35 : 0.85;
        for (let i = 0; i < d.n; i++) {
          const u = d.t[i] * grow;
          const p = branchPoint(b, u), p2 = branchPoint(b, Math.min(1, u + 0.01));
          const dx = p2[0] - p[0], dy = p2[1] - p[1], len = Math.hypot(dx, dy) || 1;
          const w = (b.leaf ? b.width[0] * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8) + b.width[1]
              : b.width[0] + (b.width[1] - b.width[0]) * u) * k;
          const q = d.q[i], m = (q + 1) / 2 + d.l[i];   // shadow side -> lit side
          const off = q * w;
          R.plot(p[0] - dy / len * off, p[1] + dx / len * off,
              255 * dim * (A[0] + (B[0] - A[0]) * m), 255 * dim * (A[1] + (B[1] - A[1]) * m), 255 * dim * (A[2] + (B[2] - A[2]) * m),
              alpha, size);
        }
      }
    }

    // A hanging flower's own little stalk, from its branch to the top of the flower
    function drawStalk(f) {
      const s = f.stalk;
      if (!s || !Lily.config.branches) return;
      const b = Lily.config.branches[s.on];
      if (branchGrow(b) < s.at) return;
      const a = branchPoint(b, s.at), p = state.L.pos(f);
      const e = [p[0] + f.hx * state.scale, p[1] + f.hy * state.scale];
      const m = [a[0] + (e[0] - a[0]) * 0.85, Math.min(a[1], e[1]) - Math.abs(e[0] - a[0]) * (s.arch == null ? 0.35 : s.arch)];
      const cs = (Lily.config.stemColors || {}).stem || [[0.05, 0.14, 0.05], [0.2, 0.42, 0.14]];
      const c = cs[1], dim = f.depth < 1 ? 0.55 : 1;
      let px = a[0], py = a[1];
      for (let i = 1; i <= 12; i++) {
        const u = i / 12, v = 1 - u;
        const x = v * v * a[0] + 2 * v * u * m[0] + u * u * e[0], y = v * v * a[1] + 2 * v * u * m[1] + u * u * e[1];
        R.line(px, py, x, y, 255 * c[0] * dim, 255 * c[1] * dim, 255 * c[2] * dim, 0.8);
        px = x; py = y;
      }
    }

    // A flower only shows once its stalk's branch has grown to it
    function flowerReady(f) {
      if (!f.stalk || !Lily.config.branches) return true;
      return branchGrow(Lily.config.branches[f.stalk.on]) >= f.stalk.at;
    }

    function drawFlower(f) {
      const cfg = Lily.config, P = state.data.particles, Hh = state.data.hairs;
      const t = state.time, wind = state.wind, W = R.width, H = R.height;

      // Flower transform: size (with gentle breathing), rotation (with sway), mirror, position
      const k = state.scale * f.sc * (1 + 0.012 * Math.sin(t * 0.8 + f.ph));
      const rot = f.rot + (f.hang ? -(f.hx - (f.ax || 0)) * 0.006 : f.hx * 0.004);
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const m00 = k * cr * f.flip, m01 = -k * sr, m10 = k * sr * f.flip, m11 = k * cr;
      const p = state.L.pos(f), X = p[0] + f.hx * state.scale, Y = p[1] + f.hy * state.scale;

      // Two waves travelling around the flower, so each petal moves on its own timing
      const w1c = Math.cos(t * 1.05 + f.ph), w1s = Math.sin(t * 1.05 + f.ph);
      const w2c = Math.cos(t * 2.3 + f.ph * 2), w2s = Math.sin(t * 2.3 + f.ph * 2);
      const windBend = -wind * cfg.windStrength * f.flip;
      const stride = f.depth < 1 ? 2 : 1;   // far flowers are dimmer and less important: draw every 2nd dot
      // bigger dots when skipping, so the gaps don't show as dark speckles
      const size = Math.max(1, Math.min(4, Math.ceil(k * cfg.particleStep + 0.4))) + (stride - 1);

      for (let i = 0; i < P.n; i += stride) {
        const rn = P.rn[i];
        const wave1 = P.s1[i] * w1c + P.c1[i] * w1s; // = sin(t + 2θ)
        const wave2 = P.s2[i] * w2c + P.c2[i] * w2s;
        const bend = rn * rn * (cfg.flutter * wave1 + cfg.ripple * wave2 + windBend); // tips bend most
        const grow = 1 + rn * cfg.breathing * wave1;
        const x = P.x[i] * grow, y = P.y[i] * grow;
        const xb = x - y * bend, yb = y + x * bend; // small rotation around the centre
        R.plot(m00 * xb + m01 * yb + X, m10 * xb + m11 * yb + Y,
            P.r[i] * f.dim, P.g[i] * f.dim, P.b[i] * f.dim, P.a[i], size);
      }

      // Hairs follow the same bend, plus their own wobble and a push from the wind
      const wobble = 0.7 * k, push = wind * 2.4 * k;
      for (let i = 0; i < Hh.n; i += stride) {
        const rn = Hh.rn[i];
        const wave1 = Hh.s1[i] * w1c + Hh.c1[i] * w1s;
        const bend = rn * rn * (cfg.flutter * wave1 + windBend);
        const grow = 1 + rn * cfg.breathing * wave1;
        const x = Hh.x[i] * grow, y = Hh.y[i] * grow;
        const xb = x - y * bend, yb = y + x * bend;
        const x0 = m00 * xb + m01 * yb + X, y0 = m10 * xb + m11 * yb + Y;
        const x1 = x0 + m00 * Hh.dx[i] + m01 * Hh.dy[i] + wobble * Math.sin(t * 4.3 + i * 1.7) + push;
        const y1 = y0 + m10 * Hh.dx[i] + m11 * Hh.dy[i] + wobble * Math.cos(t * 3.7 + i * 2.3);
        R.line(x0, y0, x1, y1, Hh.r[i] * f.dim, Hh.g[i] * f.dim, Hh.b[i] * f.dim, Hh.a[i]);
      }
    }

    function draw(dt) {
      R.clear();
      drawStreaks(dt);
      if (state.data) {
        const t = state.time;
        for (const f of state.flowers) {
          const sw = f.swing || 1;
          f.hx = (Math.sin(t * 0.6 + f.ph) * 5 + Math.sin(t * 1.7 + f.ph * 2) * 1.6) * sw + state.wind * 24 * f.flex;
          f.hy = Math.sin(t * 0.5 + f.ph) * 2.5 * (f.hang ? 0.3 : 1) + Math.abs(state.wind) * 4;
          if (f.stalk && Lily.config.branches && state.scale > 0) {   // carried along by its branch
            const m = branchSway(Lily.config.branches[f.stalk.on], f.stalk.at);
            f.ax = m[0] / state.scale;
            f.hx += f.ax; f.hy += m[1] / state.scale;
          }
        }
        const far = state.flowers.filter(f => f.depth < 1 && flowerReady(f));
        const near = state.flowers.filter(f => f.depth >= 1 && flowerReady(f));
        drawBranches(true);                     // far stems and leaves, then far flowers
        for (const f of far) drawStalk(f);
        for (const f of far) drawFlower(f);
        drawBranches(false);                    // near branches, stems and leaves sit behind near flowers
        for (const f of state.flowers) drawStem(f);
        for (const f of near) drawStalk(f);
        for (const f of near) drawFlower(f);   // listed back-to-front in config
      }
      R.present();
    }

    return { state, resize, draw };
  })();

});// Draws the simpler version each frame.
// Only runs when WebGL isn't available (see main.js).
(Lily.fallbacks = Lily.fallbacks || []).push(function () {
// Draws the scene each frame: background streaks, stems and the flowers.

  Lily.scene = (function () {
    const R = Lily.renderer;
    const range = Lily.range;
    const rand = Lily.random;

    const state = {
      time: 0,
      wind: 0,
      scale: 1,      // photo pixels -> screen pixels for a size-1 flower
      data: null,    // { particles, hairs } once the photo is loaded
      shape: null,   // flower outline, for fitting it on screen (layout.js)
      L: null,
      streaks: [],
      // Dots for each branch / leaf in config.branches (cherry tree, lily-of-the-valley stems and leaves)
      branches: (Lily.config.branches || []).map(b => {
        const n = b.leaf ? 2200 : 900, t = new Float32Array(n), q = new Float32Array(n), l = new Float32Array(n);
        for (let i = 0; i < n; i++) { t[i] = rand(); q[i] = rand() * 2 - 1; l[i] = range(-0.08, 0.08); }
        return { b, n, t, q, l };
      }),
      flowers: Lily.config.flowers.map(f => ({
        ...f,
        stemDots: f.stem ? Lily.particles.makeStem(f.sc > 0.9 ? 2600 : 1600, f.stem.width) : null,
        hx: 0, hy: 0 // current head offset from swaying
      }))
    };

    function resize() {
      const W = R.width, H = R.height;
      // Flowers are fitted to the screen (layout.js). Streaks still use the full width.
      state.L = Lily.layout(W, H, Lily.config, state.shape);
      state.scale = state.L.scale;

      state.streaks = [];
      for (let i = 0; i < Lily.config.streakCount; i++) {
        state.streaks.push({
          x: rand() * W * 1.4 - W * 0.2,
          y: (0.2 + (rand() + rand() + rand()) / 3 * 0.6) * H, // bunched in the middle band
          len: range(60, 420) * W / 600,
          a: range(0.1, 0.4),
          speed: range(8, 45) * W / 600,
          thick: rand() < 0.45 ? 2 : 1
        });
      }
    }

    function drawStreaks(dt) {
      const W = R.width;
      for (const s of state.streaks) {
        s.x += s.speed * dt * (1 + state.wind * 0.8);
        if (s.x > W * 1.2) s.x = -s.len;
        const n = s.len | 0;
        for (let j = 0; j < n; j++) {
          const fade = s.a * Math.sin(Math.PI * j / n); // fades in and out at the ends
          R.plot(s.x + j, s.y, 205, 205, 222, fade, 1);
          if (s.thick > 1) R.plot(s.x + j, s.y + 1, 205, 205, 222, fade * 0.6, 1);
        }
      }
    }

    function drawStem(f) {
      const s = f.stemDots;
      if (!s) return;
      const W = R.width, H = R.height, k = state.scale;
      const [x0, y0] = state.L.pos(f);                                          // top (flower centre)
      const x2 = state.L.x(f.stem.endX), y2 = Math.max(f.stem.endY * H, y0 + 0.3 * H); // bottom (off screen)
      const x1 = (x0 + x2) / 2 + (x0 - x2) * 0.4, y1 = (y0 + y2) / 2; // curve control point
      const hx = f.hx * k, hy = f.hy * k, width = s.width * k * f.sc;

      for (let i = 0; i < s.n; i++) {
        const u = s.t[i], m = 1 - u;
        const follow = Math.pow(m, 1.5); // top of stem moves with the flower, bottom stays put
        const bx = m * m * x0 + 2 * m * u * x1 + u * u * x2;
        const by = m * m * y0 + 2 * m * u * y1 + u * u * y2;
        const dx = 2 * m * (x1 - x0) + 2 * u * (x2 - x1);
        const dy = 2 * m * (y1 - y0) + 2 * u * (y2 - y1);
        const len = Math.hypot(dx, dy) || 1;
        const off = s.q[i] * width * (0.8 + u * 0.4);
        R.plot(bx - dy / len * off + hx * follow, by + dx / len * off + hy * follow, s.r[i], s.g[i], s.b[i], s.a[i], 2);
      }
    }


    // ---- Branches and leaves (config.branches), drawn as dots like everything else ----
    const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
    function curve(P, u) {   // same smooth curve as the WebGL version, in fx/fy fractions
      const t = u * (P.length - 1), j = Math.min(Math.floor(t), P.length - 2), v = t - j;
      const a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(P.length - 1, j + 2)];
      const cr = k => 0.5 * (2 * b[k] + (-a[k] + c[k]) * v + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * v * v + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * v * v * v);
      return { fx: cr(0), fy: cr(1) };
    }
    function branchSway(b, u) {
      const sw = b.sway == null ? 1 : b.sway;
      return [(Math.sin(state.time * 0.7 + b.points.length + (b.ph || 0)) * 2 - state.wind * 6) * u * sw,
        Math.abs(state.wind) * 2 * u * sw];
    }
    function branchPoint(b, u) {
      const p = state.L.pos(curve(b.points, u)), s = branchSway(b, u);
      return [p[0] + s[0], p[1] + s[1]];
    }
    function branchGrow(b) { return ease((state.time - (b.delay || 0)) / (b.growTime || 1.6)); }

    function drawBranches(far) {
      const cs = Lily.config.stemColors || {}, k = state.scale;
      for (const d of state.branches) {
        const b = d.b;
        if (((b.depth == null ? 1 : b.depth) < 1) !== far) continue;
        const grow = branchGrow(b);
        if (grow <= 0) continue;
        const [A, B] = (b.leaf ? cs.leaf : cs.stem) || (b.leaf ? [[0.04, 0.12, 0.04], [0.2, 0.38, 0.13]] : [[0.05, 0.14, 0.05], [0.2, 0.42, 0.14]]);
        const dim = far ? 0.55 : 1, size = far ? 3 : 2, alpha = far ? 0.35 : 0.85;
        for (let i = 0; i < d.n; i++) {
          const u = d.t[i] * grow;
          const p = branchPoint(b, u), p2 = branchPoint(b, Math.min(1, u + 0.01));
          const dx = p2[0] - p[0], dy = p2[1] - p[1], len = Math.hypot(dx, dy) || 1;
          const w = (b.leaf ? b.width[0] * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8) + b.width[1]
              : b.width[0] + (b.width[1] - b.width[0]) * u) * k;
          const q = d.q[i], m = (q + 1) / 2 + d.l[i];   // shadow side -> lit side
          const off = q * w;
          R.plot(p[0] - dy / len * off, p[1] + dx / len * off,
              255 * dim * (A[0] + (B[0] - A[0]) * m), 255 * dim * (A[1] + (B[1] - A[1]) * m), 255 * dim * (A[2] + (B[2] - A[2]) * m),
              alpha, size);
        }
      }
    }

    // A hanging flower's own little stalk, from its branch to the top of the flower
    function drawStalk(f) {
      const s = f.stalk;
      if (!s || !Lily.config.branches) return;
      const b = Lily.config.branches[s.on];
      if (branchGrow(b) < s.at) return;
      const a = branchPoint(b, s.at), p = state.L.pos(f);
      const e = [p[0] + f.hx * state.scale, p[1] + f.hy * state.scale];
      const m = [a[0] + (e[0] - a[0]) * 0.85, Math.min(a[1], e[1]) - Math.abs(e[0] - a[0]) * (s.arch == null ? 0.35 : s.arch)];
      const cs = (Lily.config.stemColors || {}).stem || [[0.05, 0.14, 0.05], [0.2, 0.42, 0.14]];
      const c = cs[1], dim = f.depth < 1 ? 0.55 : 1;
      let px = a[0], py = a[1];
      for (let i = 1; i <= 12; i++) {
        const u = i / 12, v = 1 - u;
        const x = v * v * a[0] + 2 * v * u * m[0] + u * u * e[0], y = v * v * a[1] + 2 * v * u * m[1] + u * u * e[1];
        R.line(px, py, x, y, 255 * c[0] * dim, 255 * c[1] * dim, 255 * c[2] * dim, 0.8);
        px = x; py = y;
      }
    }

    // A flower only shows once its stalk's branch has grown to it
    function flowerReady(f) {
      if (!f.stalk || !Lily.config.branches) return true;
      return branchGrow(Lily.config.branches[f.stalk.on]) >= f.stalk.at;
    }

    function drawFlower(f) {
      const cfg = Lily.config, P = state.data.particles, Hh = state.data.hairs;
      const t = state.time, wind = state.wind, W = R.width, H = R.height;

      // Flower transform: size (with gentle breathing), rotation (with sway), mirror, position
      const k = state.scale * f.sc * (1 + 0.012 * Math.sin(t * 0.8 + f.ph));
      const rot = f.rot + (f.hang ? -(f.hx - (f.ax || 0)) * 0.006 : f.hx * 0.004);
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const m00 = k * cr * f.flip, m01 = -k * sr, m10 = k * sr * f.flip, m11 = k * cr;
      const p = state.L.pos(f), X = p[0] + f.hx * state.scale, Y = p[1] + f.hy * state.scale;

      // Two waves travelling around the flower, so each petal moves on its own timing
      const w1c = Math.cos(t * 1.05 + f.ph), w1s = Math.sin(t * 1.05 + f.ph);
      const w2c = Math.cos(t * 2.3 + f.ph * 2), w2s = Math.sin(t * 2.3 + f.ph * 2);
      const windBend = -wind * cfg.windStrength * f.flip;
      const stride = f.depth < 1 ? 2 : 1;   // far flowers are dimmer and less important: draw every 2nd dot
      // bigger dots when skipping, so the gaps don't show as dark speckles
      const size = Math.max(1, Math.min(4, Math.ceil(k * cfg.particleStep + 0.4))) + (stride - 1);

      for (let i = 0; i < P.n; i += stride) {
        const rn = P.rn[i];
        const wave1 = P.s1[i] * w1c + P.c1[i] * w1s; // = sin(t + 2θ)
        const wave2 = P.s2[i] * w2c + P.c2[i] * w2s;
        const bend = rn * rn * (cfg.flutter * wave1 + cfg.ripple * wave2 + windBend); // tips bend most
        const grow = 1 + rn * cfg.breathing * wave1;
        const x = P.x[i] * grow, y = P.y[i] * grow;
        const xb = x - y * bend, yb = y + x * bend; // small rotation around the centre
        R.plot(m00 * xb + m01 * yb + X, m10 * xb + m11 * yb + Y,
            P.r[i] * f.dim, P.g[i] * f.dim, P.b[i] * f.dim, P.a[i], size);
      }

      // Hairs follow the same bend, plus their own wobble and a push from the wind
      const wobble = 0.7 * k, push = wind * 2.4 * k;
      for (let i = 0; i < Hh.n; i += stride) {
        const rn = Hh.rn[i];
        const wave1 = Hh.s1[i] * w1c + Hh.c1[i] * w1s;
        const bend = rn * rn * (cfg.flutter * wave1 + windBend);
        const grow = 1 + rn * cfg.breathing * wave1;
        const x = Hh.x[i] * grow, y = Hh.y[i] * grow;
        const xb = x - y * bend, yb = y + x * bend;
        const x0 = m00 * xb + m01 * yb + X, y0 = m10 * xb + m11 * yb + Y;
        const x1 = x0 + m00 * Hh.dx[i] + m01 * Hh.dy[i] + wobble * Math.sin(t * 4.3 + i * 1.7) + push;
        const y1 = y0 + m10 * Hh.dx[i] + m11 * Hh.dy[i] + wobble * Math.cos(t * 3.7 + i * 2.3);
        R.line(x0, y0, x1, y1, Hh.r[i] * f.dim, Hh.g[i] * f.dim, Hh.b[i] * f.dim, Hh.a[i]);
      }
    }

    function draw(dt) {
      R.clear();
      drawStreaks(dt);
      if (state.data) {
        const t = state.time;
        for (const f of state.flowers) {
          const sw = f.swing || 1;
          f.hx = (Math.sin(t * 0.6 + f.ph) * 5 + Math.sin(t * 1.7 + f.ph * 2) * 1.6) * sw + state.wind * 24 * f.flex;
          f.hy = Math.sin(t * 0.5 + f.ph) * 2.5 * (f.hang ? 0.3 : 1) + Math.abs(state.wind) * 4;
          if (f.stalk && Lily.config.branches && state.scale > 0) {   // carried along by its branch
            const m = branchSway(Lily.config.branches[f.stalk.on], f.stalk.at);
            f.ax = m[0] / state.scale;
            f.hx += f.ax; f.hy += m[1] / state.scale;
          }
        }
        const far = state.flowers.filter(f => f.depth < 1 && flowerReady(f));
        const near = state.flowers.filter(f => f.depth >= 1 && flowerReady(f));
        drawBranches(true);                     // far stems and leaves, then far flowers
        for (const f of far) drawStalk(f);
        for (const f of far) drawFlower(f);
        drawBranches(false);                    // near branches, stems and leaves sit behind near flowers
        for (const f of state.flowers) drawStem(f);
        for (const f of near) drawStalk(f);
        for (const f of near) drawFlower(f);   // listed back-to-front in config
      }
      R.present();
    }

    return { state, resize, draw };
  })();

});