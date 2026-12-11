// Draws each frame on the GPU:
//   1. far flowers (depth < 1) into their own image, then blurred
//   2. near stems, leaves, flowers (+hairs) and pollen into the "scene" image
//   3. streaks: both images smeared sideways
//   4. composite: background + streaks, then far flowers, then near flowers
//   5. glow: bright parts blurred
//   6. final: glow, lens colour fringe, vignette and grain, to the screen

Lily.scene = (function () {
  if (!Lily.gl) return null;  // no WebGL: the simpler version is used instead
  // If a shader fails to compile on this device, give up on WebGL so main.js can switch
  // to the simpler version (instead of the whole page stopping with an error)
  try { return createScene(); }
  catch (e) { console.error('WebGL setup failed - using the simpler version instead.', e); return null; }

  function createScene() {
    const G = Lily.gl, gl = G.gl, S = Lily.shaders, cfg = Lily.config;
    const range = Lily.range, rand = Lily.random;

    // Pollen seeds: x, y, speed, size (kept on the CPU too, to re-upload after a lost context)
    const pollenData = new Float32Array(cfg.pollen.count * 4);
    for (let i = 0; i < cfg.pollen.count; i++) {
      pollenData.set([rand(), rand(), range(0.3, 1.2), range(cfg.pollen.size[0], cfg.pollen.size[1])], i * 4);
    }

    // Everything that lives on the GPU. Made at startup, and again if the context is lost and restored.
    let P, ribbonBuf, pollenBuf;
    function createResources() {
      P = {
        flower: G.program(S.flowerVS, S.flowerFS),
        hair: G.program(S.hairVS, S.hairFS),
        ribbon: G.program(S.ribbonVS, S.ribbonFS),
        pollen: G.program(S.pollenVS, S.pollenFS),
        streak: G.program(S.quadVS, S.streakFS),
        composite: G.program(S.quadVS, S.compositeFS),
        bright: G.program(S.quadVS, S.brightFS),
        blur: G.program(S.quadVS, S.blurFS),
        final: G.program(S.quadVS, S.finalFS)
      };
      ribbonBuf = gl.createBuffer();
      pollenBuf = G.buffer(pollenData);
    }
    createResources();

    const state = {
      time: 0, wind: 0, introStart: 0, drift: 0, streakScroll: 0,
      cam: [0, 0], tilt: [0, 0], touch: [0, 0, 0],
      W: 1, H: 1, dpr: 1, scale: 1, L: null,
      shape: null,               // flower outline, for fitting it on screen (layout.js)
      streakSamples: 24,         // lowered by main.js on slow devices
      flower: null, T: {},
      flowers: cfg.flowers.map(f => ({ ...f, hx: 0, hy: 0, grow: 0, open: 0 }))
    };

    function resize(W, H, dpr) {
      state.W = W; state.H = H; state.dpr = dpr;
      layout();

      for (const k in state.T) G.free(state.T[k]);
      state.T = {
        back: G.target(W / 2, H / 2),   // far flowers get blurred anyway, so half size is plenty
        backA: G.target(W / 2, H / 2),
        backB: G.target(W / 2, H / 2),
        scene: G.target(W, H),
        streak: G.target(W / 2, H / 2),
        comp: G.target(W, H),
        bloomA: G.target(W / 4, H / 4),
        bloomB: G.target(W / 4, H / 4)
      };
    }

    // Fit the flowers to the screen (call again once the photo's real outline is known)
    function layout() {
      state.L = Lily.layout(state.W, state.H, cfg, state.shape);
      state.scale = state.L.scale;
    }

    // The WebGL context came back after being lost: everything on the GPU must be made again.
    // main.js then rebuilds the flower and calls resize().
    function restore() {
      createResources();
      state.T = {};
      state.flower = null;
    }

    const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

    function gradeUniforms(f) {
      const g = cfg.grade;
      // a flower can override saturation (sat) and brightness (light), e.g. for a white tulip
      return { uSat: f.sat != null ? f.sat : g.saturation, uDarken: f.light != null ? f.light : g.darken, uContrast: g.contrast,
        uPinkHue: g.pinkHue + (f.hue || 0), uYellowHue: g.yellowHue, uGrain: g.grain };
    }

    // Where a layer at this depth is shifted by the camera
    const camOffset = depth => [state.cam[0] * depth, state.cam[1] * depth];

    // Position, rotation, mirror, wave timing, opening and lighting of one flower this frame
    function flowerUniforms(f) {
      const t = state.time, k = state.scale * f.sc * (1 + 0.012 * Math.sin(t * 0.8 + f.ph));
      const rot = f.rot + (f.hang ? -(f.hx - (f.ax || 0)) * 0.006 : f.hx * 0.004), cr = Math.cos(rot), sr = Math.sin(rot);
      const F = state.flower, c = camOffset(f.depth), p = state.L.pos(f);
      const lx = -0.45 + 0.25 * Math.sin(t * 0.17) - state.wind * 0.25, ly = -0.55 + 0.15 * Math.cos(t * 0.13);
      const lm = Math.hypot(lx, ly, 0.85);
      return {
        k,
        uM: [k * cr * f.flip, -k * sr, k * sr * f.flip, k * cr],
        uPos: [p[0] + f.hx * state.scale + c[0], p[1] + f.hy * state.scale + c[1]],
        uW1: [Math.cos(t * 1.05 + f.ph), Math.sin(t * 1.05 + f.ph)],
        uW2: [Math.cos(t * 2.3 + f.ph * 2), Math.sin(t * 2.3 + f.ph * 2)],
        uFlutter: cfg.flutter, uRipple: cfg.ripple, uBreath: cfg.breathing,
        uWindBend: -state.wind * cfg.windStrength * f.flip,
        uOpen: f.open, uFade: Math.min(1, f.open * 4),
        uTouch: f.depth < 1 ? [0, 0, 0] : state.touch, uTouchR: cfg.touch.radius * state.dpr,
        uCenter: [cfg.flowerCenter.x, cfg.flowerCenter.y], uMaxR: cfg.maxRadius,
        uRes: [state.W, state.H], uTexSize: [F.w, F.h],
        uDim: f.dim, uRimCol: cfg.rimColor.map(v => v / 255),
        uLight: [lx / lm, ly / lm, 0.85 / lm], uShade: cfg.light.shading, uSheen: cfg.light.sheen
      };
    }

    // A ribbon is a strip along a list of points with a width at each point
    function drawRibbon(points, widths, colA, colB, mid) {
      const n = points.length;
      if (n < 2) return;
      const data = new Float32Array(n * 2 * 4);
      for (let i = 0; i < n; i++) {
        const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
        const nx = -dy / m, ny = dx / m, wd = widths[i], t = i / (n - 1);
        data.set([points[i][0] + nx * wd, points[i][1] + ny * wd, 1, t,
          points[i][0] - nx * wd, points[i][1] - ny * wd, -1, t], i * 8);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, ribbonBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      G.use(P.ribbon, { uRes: [state.W, state.H], uColA: colA, uColB: colB, uMid: mid });
      G.attrib(P.ribbon, 'aPos', ribbonBuf, 2, 4, 0);
      G.attrib(P.ribbon, 'aSide', ribbonBuf, 1, 4, 2);
      G.attrib(P.ribbon, 'aT', ribbonBuf, 1, 4, 3);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
      G.done();
    }

    // Stem curve from the flower (u = 0) down off-screen (u = 1); the top follows the swaying flower
    function stemPoint(f, u) {
      const H = state.H, m = 1 - u, follow = Math.pow(m, 1.5), c = camOffset(f.depth);
      const [x0, y0] = state.L.pos(f);
      const x2 = state.L.x(f.stem.endX), y2 = Math.max(f.stem.endY * H, y0 + 0.3 * H);   // always ends off screen
      const x1 = (x0 + x2) / 2 + (x0 - x2) * 0.4, y1 = (y0 + y2) / 2;
      return [m * m * x0 + 2 * m * u * x1 + u * u * x2 + f.hx * state.scale * follow + c[0],
        m * m * y0 + 2 * m * u * y1 + u * u * y2 + f.hy * state.scale * follow + c[1]];
    }

    function drawStemAndLeaf(f) {
      if (!f.stem || f.grow <= 0) return;
      const t = state.time, k = state.scale;
      // The stem grows up from the bottom of the screen
      const top = 1 - f.grow, pts = [], wds = [];
      for (let i = 0; i <= 40; i++) {
        const u = top + f.grow * i / 40;
        pts.push(stemPoint(f, u));
        wds.push(f.stem.width * k * f.sc * (0.8 + u * 0.4) * (i === 0 ? 0.6 : 1));
      }
      const sc = cfg.stemColors || {};
      drawRibbon(pts, wds, ...(sc.stem || [[0.05, 0.14, 0.05], [0.2, 0.42, 0.14]]), 0);

      const leaf = f.stem.leaf;
      if (!leaf) return;
      const leafGrow = ease((f.grow - (1 - leaf.at)) / 0.35); // unfurls once the stem passes it
      if (leafGrow <= 0) return;
      const base = stemPoint(f, leaf.at), L = leaf.length * k * leafGrow;
      const sway = 0.07 * Math.sin(t * 0.8 + f.ph * 1.3) - state.wind * 0.15;
      const lp = [], lw = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28, ang = leaf.angle + sway * u + 0.35 * u * u * Math.sign(Math.cos(leaf.angle));
        const prev = lp.length ? lp[lp.length - 1] : base;
        lp.push(i ? [prev[0] + Math.cos(ang) * L / 28, prev[1] + Math.sin(ang) * L / 28] : base);
        lw.push(L * 0.13 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 0.85) + 0.5);
      }
      drawRibbon(lp, lw, ...(sc.leaf || [[0.04, 0.12, 0.04], [0.2, 0.38, 0.13]]), 1);
    }

    // Optional branches (cfg.branches): smooth tapering ribbons through points given in the same
    // fx/fy fractions as the flowers. Used for the cherry tree and the lily-of-the-valley stems.
    // Extra settings a branch can have (all optional):
    //   leaf: true   - drawn as a broad leaf (wide in the middle, pointed tip) in leaf colours
    //   depth: < 1   - further back: drawn with the blurred far flowers
    //   sway: 1      - how much it moves in the wind (the tip moves most)
    //   delay: 0     - seconds before it starts to grow

    // How far the wind and the slow sway move a branch at u (screen pixels)
    function branchSway(b, u) {
      const sw = b.sway == null ? 1 : b.sway;
      return [(Math.sin(state.time * 0.7 + b.points.length + (b.ph || 0)) * 2 - state.wind * 6) * u * sw,
        Math.abs(state.wind) * 2 * u * sw];
    }

    // The branch curve at u (0 = start, 1 = tip), in screen pixels, swaying and growing like the drawn branch.
    // Returns null if the branch hasn't grown that far yet.
    function branchPoint(b, u) {
      const P0 = b.points, d = b.depth == null ? 1 : b.depth, c = camOffset(d);
      const grow = ease((state.time - state.introStart - (b.delay || 0)) / (b.growTime || 1.6));
      if (u > grow + 1e-6) return null;
      const t = u * (P0.length - 1), j = Math.min(Math.floor(t), P0.length - 2), v = t - j;
      const q0 = P0[Math.max(0, j - 1)], q1 = P0[j], q2 = P0[j + 1], q3 = P0[Math.min(P0.length - 1, j + 2)];
      const cr = (a, b1, c1, e) => 0.5 * (2 * b1 + (-a + c1) * v + (2 * a - 5 * b1 + 4 * c1 - e) * v * v + (-a + 3 * b1 - 3 * c1 + e) * v * v * v);
      const p = state.L.pos({ fx: cr(q0[0], q1[0], q2[0], q3[0]), fy: cr(q0[1], q1[1], q2[1], q3[1]) });
      const sw = branchSway(b, u);
      return [p[0] + c[0] + sw[0], p[1] + c[1] + sw[1]];
    }

    function drawBranches(far) {
      if (!cfg.branches) return;
      const k = state.scale, sc = cfg.stemColors || {};
      const stemCol = sc.stem || [[0.05, 0.14, 0.05], [0.2, 0.42, 0.14]];
      const leafCol = sc.leaf || [[0.04, 0.12, 0.04], [0.2, 0.38, 0.13]];
      for (const b of cfg.branches) {
        if (((b.depth == null ? 1 : b.depth) < 1) !== far) continue;
        const grow = ease((state.time - state.introStart - (b.delay || 0)) / (b.growTime || 1.6));
        if (grow <= 0) continue;
        const pts = [], wds = [], n = b.leaf ? 40 : 48;
        for (let i = 0; i <= n; i++) {
          const u = (i / n) * grow;
          pts.push(branchPoint(b, u));
          // leaves: widest a little below the middle, pointed tip; branches: taper from thick to thin
          const w = b.leaf ? b.width[0] * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8) + b.width[1]
              : b.width[0] + (b.width[1] - b.width[0]) * u;
          wds.push(w * k);
        }
        drawRibbon(pts, wds, ...(b.leaf ? leafCol : stemCol), b.leaf ? 1 : 0);
      }
    }

    // A flower's own short stalk (f.stalk = { on: branch index, at: 0..1 along it, width }):
    // a thin curve from that point on the branch to the top of the swaying flower.
    // Used for the hanging lily-of-the-valley bells.
    function drawStalk(f) {
      const s = f.stalk;
      if (!s || !cfg.branches) return;
      const a = branchPoint(cfg.branches[s.on], s.at);
      if (!a) return;
      const c = camOffset(f.depth), p = state.L.pos(f);
      const e = [p[0] + f.hx * state.scale + c[0], p[1] + f.hy * state.scale + c[1]];
      const g = ease((state.time - state.introStart - f.delay + 0.3) / 0.6);   // grows out just before the bell opens
      if (g <= 0) return;
      // arches out sideways first, then curves down into the bell
      const m = [a[0] + (e[0] - a[0]) * 0.85, Math.min(a[1], e[1]) - Math.abs(e[0] - a[0]) * (s.arch == null ? 0.35 : s.arch)];
      const pts = [], wds = [], n = 16, w = (s.width || 10) * state.scale;
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * g, v = 1 - u;
        pts.push([v * v * a[0] + 2 * v * u * m[0] + u * u * e[0], v * v * a[1] + 2 * v * u * m[1] + u * u * e[1]]);
        wds.push(w * (1 - 0.35 * u));
      }
      const sc = cfg.stemColors || {};
      drawRibbon(pts, wds, ...(sc.stem || [[0.05, 0.14, 0.05], [0.2, 0.42, 0.14]]), 0);
    }

    function drawFlower(f) {
      if (f.open <= 0) return;
      const F = state.flower, U = flowerUniforms(f), grade = gradeUniforms(f);

      G.use(P.flower, Object.assign({}, U, grade, { uRimW: cfg.rimWidth, uRimStrength: cfg.rimStrength }));
      G.tex(0, P.flower, 'uTex', F.tex);
      G.tex(1, P.flower, 'uDist', F.distTex);
      G.tex(2, P.flower, 'uNorm', F.normTex);
      G.attrib(P.flower, 'aUv', F.meshBuf, 2, 2, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, F.idxBuf);
      gl.drawElements(gl.TRIANGLES, F.idxCount, gl.UNSIGNED_SHORT, 0);
      G.done();

      if (f.noHair) return;   // e.g. blurred background blossoms: skip the fuzz
      G.use(P.hair, Object.assign({}, U, grade, {
        uTime: state.time, uWob: 0.7 * U.k, uPush: state.wind * 2.4 * U.k, uHairW: cfg.hairWidth * state.dpr
      }));
      const b = F.hairBuf;
      G.attrib(P.hair, 'aBase', b, 2, 12, 0);
      G.attrib(P.hair, 'aDir', b, 2, 12, 2);
      G.attrib(P.hair, 'aEnd', b, 1, 12, 4);
      G.attrib(P.hair, 'aSide', b, 1, 12, 5);
      G.attrib(P.hair, 'aCol', b, 3, 12, 6);
      G.attrib(P.hair, 'aWhite', b, 1, 12, 9);
      G.attrib(P.hair, 'aAlpha', b, 1, 12, 10);
      G.attrib(P.hair, 'aSeed', b, 1, 12, 11);
      gl.drawArrays(gl.TRIANGLES, 0, F.hairVerts);
      G.done();
    }

    function drawPollen() {
      const fade = Math.min(1, Math.max(0, (state.time - state.introStart - 1.5) / 2));
      if (fade <= 0) return;
      // pollen.fall: drift down instead of up; pollen.petal: petal shapes; pollen.color: rgb 0..1
      const pc = cfg.pollen;
      G.use(P.pollen, { uTime: state.time, uDrift: state.drift, uDpr: state.dpr, uRes: [state.W, state.H],
        uCam: state.cam, uFade: fade, uFall: pc.fall ? 1 : 0, uPetal: pc.petal ? 1 : 0,
        uPCol: pc.color || [1.0, 0.86, 0.62] });
      G.attrib(P.pollen, 'aSeed', pollenBuf, 4, 4, 0);
      gl.drawArrays(gl.POINTS, 0, cfg.pollen.count);
      G.done();
    }

    function blurInto(src, mid, dst, amount) {
      G.bindTarget(mid);
      G.use(P.blur, { uStep: [amount / mid.w, 0] });
      G.tex(0, P.blur, 'uSrc', src.tex);
      G.drawQuad(P.blur);
      G.bindTarget(dst);
      G.use(P.blur, { uStep: [0, amount / dst.h] });
      G.tex(0, P.blur, 'uSrc', mid.tex);
      G.drawQuad(P.blur);
    }

    function update(dt) {
      const t = state.time, intro = t - state.introStart, d = state.dpr;
      for (const f of state.flowers) {
        const sw = f.swing || 1;   // bigger for small hanging flowers, so they visibly swing
        f.hx = (Math.sin(t * 0.6 + f.ph) * 5 + Math.sin(t * 1.7 + f.ph * 2) * 1.6) * sw + state.wind * 24 * f.flex;
        f.hy = Math.sin(t * 0.5 + f.ph) * 2.5 * (f.hang ? 0.3 : 1) + Math.abs(state.wind) * 4;
        // a flower on its own stalk is carried along by the branch it hangs from
        if (f.stalk && cfg.branches && state.scale > 0) {
          const m = branchSway(cfg.branches[f.stalk.on], f.stalk.at);
          f.ax = m[0] / state.scale;
          f.hx += f.ax; f.hy += m[1] / state.scale;
        }
        f.grow = ease((intro - f.delay) / cfg.intro.stemTime);
        f.open = ease((intro - f.delay - cfg.intro.stemTime * 0.75) / cfg.intro.openTime);
      }
      // Camera: slow drift plus tilt toward the pointer
      const cc = cfg.camera;
      state.cam = [(Math.sin(t * 0.13) * cc.drift + state.tilt[0] * cc.tilt) * d,
        (Math.sin(t * 0.11 + 1) * cc.drift * 0.6 + state.tilt[1] * cc.tilt * 0.6) * d];
      state.drift += state.wind * dt * 0.05;
      state.streakScroll = (state.streakScroll + dt * cfg.streaks.rise) % 8192;  // wrapped to keep floats precise
    }

    function draw(dt) {
      update(dt);
      const T = state.T, t = state.time, sc = cfg.streaks, bg = cfg.background.map(v => v / 255);
      const far = state.flowers.filter(f => f.depth < 1), near = state.flowers.filter(f => f.depth >= 1);

      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      // 1. Far layer, then blur it
      G.bindTarget(T.back);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (state.flower) {
        gl.enable(gl.BLEND);
        drawBranches(true);
        for (const f of far) drawStemAndLeaf(f);
        for (const f of far) drawStalk(f);
        for (const f of far) drawFlower(f);
        gl.disable(gl.BLEND);
      }
      blurInto(T.back, T.backB, T.backA, 1);
      blurInto(T.backA, T.backB, T.backA, cfg.backBlur);

      // 2. Near layer
      G.bindTarget(T.scene);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (state.flower) {
        gl.enable(gl.BLEND);
        drawBranches(false);
        for (const f of near) drawStemAndLeaf(f);
        for (const f of near) drawStalk(f);
        for (const f of near) drawFlower(f);
        drawPollen();
        gl.disable(gl.BLEND);
      }

      // 3. Streaks
      G.bindTarget(T.streak);
      G.use(P.streak, { uRes: [T.streak.w, T.streak.h], uTime: t * sc.pulseSpeed, uLen: sc.length, uStrength: sc.strength,
        uDensity: sc.density, uBandTop: sc.bandTop, uBandBot: sc.bandBottom,
        uScroll: state.streakScroll, uWind: state.wind * sc.windLean, uSamples: state.streakSamples });
      G.tex(0, P.streak, 'uScene', T.scene.tex);
      G.tex(1, P.streak, 'uBack', T.backA.tex);
      G.drawQuad(P.streak);

      // 4. Composite
      G.bindTarget(T.comp);
      G.use(P.composite, { uBg: bg });
      G.tex(0, P.composite, 'uScene', T.scene.tex);
      G.tex(1, P.composite, 'uStreak', T.streak.tex);
      G.tex(2, P.composite, 'uBack', T.backA.tex);
      G.drawQuad(P.composite);

      // 5. Glow
      G.bindTarget(T.bloomA);
      G.use(P.bright, { uThreshold: cfg.bloom.threshold });
      G.tex(0, P.bright, 'uSrc', T.comp.tex);
      G.drawQuad(P.bright);
      blurInto(T.bloomA, T.bloomB, T.bloomA, 1);
      blurInto(T.bloomA, T.bloomB, T.bloomA, 2.2);

      // 6. Final
      G.bindTarget(null);
      G.use(P.final, { uBloomStrength: cfg.bloom.strength, uTime: t, uChroma: cfg.chromatic });
      G.tex(0, P.final, 'uSrc', T.comp.tex);
      G.tex(1, P.final, 'uBloom', T.bloomA.tex);
      G.drawQuad(P.final);
    }

    // Start the opening animation again
    function replay() { state.introStart = state.time; }
    // Show the flowers already open (for reduced motion)
    function skipIntro() { state.introStart = state.time - 1000; }

    return { state, resize, layout, restore, draw, replay, skipIntro };
  }
})();