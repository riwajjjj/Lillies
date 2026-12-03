// Draws each frame on the GPU:
//   1. stems, leaves and flowers (+hairs) into an off-screen "scene" image
//   2. streaks: the scene's pixels smeared sideways
//   3. composite: background + streaks behind, flowers in front
//   4. glow: bright parts blurred
//   5. final: glow added, vignette and grain, to the screen

Lily.scene = (function () {
  const G = Lily.gl, gl = G.gl, S = Lily.shaders, cfg = Lily.config;

  const P = {
    flower: G.program(S.flowerVS, S.flowerFS),
    hair: G.program(S.hairVS, S.hairFS),
    ribbon: G.program(S.ribbonVS, S.ribbonFS),
    streak: G.program(S.quadVS, S.streakFS),
    composite: G.program(S.quadVS, S.compositeFS),
    bright: G.program(S.quadVS, S.brightFS),
    blur: G.program(S.quadVS, S.blurFS),
    final: G.program(S.quadVS, S.finalFS)
  };

  const state = {
    time: 0, wind: 0,
    W: 1, H: 1, dpr: 1, scale: 1, stageX: 0, stageW: 1,
    flower: null, T: {},
    flowers: cfg.flowers.map(f => ({ ...f, hx: 0, hy: 0 }))
  };
  const ribbonBuf = gl.createBuffer();

  function resize(W, H, dpr) {
    state.W = W; state.H = H; state.dpr = dpr;
    // Flowers sit on a portrait "stage" in the middle so wide screens don't spread them apart
    state.stageW = Math.min(W, H * 0.8);
    state.stageX = (W - state.stageW) / 2;
    state.scale = Math.min(state.stageW * 0.98 / 547, H * 0.58 / 531);

    for (const k in state.T) G.free(state.T[k]);
    state.T = {
      scene: G.target(W, H),
      streak: G.target(W / 2, H / 2),
      comp: G.target(W, H),
      bloomA: G.target(W / 4, H / 4),
      bloomB: G.target(W / 4, H / 4)
    };
  }

  function gradeUniforms() {
    const g = cfg.grade;
    return { uSat: g.saturation, uDarken: g.darken, uContrast: g.contrast,
             uPinkHue: g.pinkHue, uYellowHue: g.yellowHue, uGrain: g.grain };
  }

  // Position, rotation, mirror and wave timing of one flower this frame
  function flowerUniforms(f) {
    const t = state.time, k = state.scale * f.sc * (1 + 0.012 * Math.sin(t * 0.8 + f.ph));
    const rot = f.rot + f.hx * 0.004, cr = Math.cos(rot), sr = Math.sin(rot);
    const F = state.flower;
    return {
      k,
      uM: [k * cr * f.flip, -k * sr, k * sr * f.flip, k * cr],
      uPos: [state.stageX + f.fx * state.stageW + f.hx * state.scale, f.fy * state.H + f.hy * state.scale],
      uW1: [Math.cos(t * 1.05 + f.ph), Math.sin(t * 1.05 + f.ph)],
      uW2: [Math.cos(t * 2.3 + f.ph * 2), Math.sin(t * 2.3 + f.ph * 2)],
      uFlutter: cfg.flutter, uRipple: cfg.ripple, uBreath: cfg.breathing,
      uWindBend: -state.wind * cfg.windStrength * f.flip,
      uCenter: [cfg.flowerCenter.x, cfg.flowerCenter.y], uMaxR: cfg.maxRadius,
      uRes: [state.W, state.H], uTexSize: [F.w, F.h],
      uDim: f.dim, uRimCol: cfg.rimColor.map(v => v / 255)
    };
  }

  // A ribbon is a strip along a list of points with a width at each point
  function drawRibbon(points, widths, colA, colB, mid) {
    const n = points.length, data = new Float32Array(n * 2 * 4);
    for (let i = 0; i < n; i++) {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
      const nx = -dy / m, ny = dx / m, wd = widths[i], t = i / (n - 1), o = i * 8;
      data.set([points[i][0] + nx * wd, points[i][1] + ny * wd, 1, t,
                points[i][0] - nx * wd, points[i][1] - ny * wd, -1, t], o);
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

  // Stem curve from the flower down off-screen; the top follows the swaying flower
  function stemPoint(f, u) {
    const W = state.W, H = state.H, m = 1 - u, follow = Math.pow(m, 1.5);
    const x0 = state.stageX + f.fx * state.stageW, y0 = f.fy * H;
    const x2 = state.stageX + f.stem.endX * state.stageW, y2 = f.stem.endY * H;
    const x1 = (x0 + x2) / 2 + (x0 - x2) * 0.4, y1 = (y0 + y2) / 2;
    return [m * m * x0 + 2 * m * u * x1 + u * u * x2 + f.hx * state.scale * follow,
            m * m * y0 + 2 * m * u * y1 + u * u * y2 + f.hy * state.scale * follow];
  }

  function drawStemsAndLeaves() {
    const t = state.time, k = state.scale;
    for (const f of state.flowers) {
      if (!f.stem) continue;
      const pts = [], wds = [];
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        pts.push(stemPoint(f, u));
        wds.push(f.stem.width * k * f.sc * (0.8 + u * 0.4));
      }
      drawRibbon(pts, wds, [0.05, 0.14, 0.05], [0.2, 0.42, 0.14], 0);

      const leaf = f.stem.leaf;
      if (!leaf) continue;
      const base = stemPoint(f, leaf.at), L = leaf.length * k;
      const sway = 0.07 * Math.sin(t * 0.8 + f.ph * 1.3) - state.wind * 0.15;
      const lp = [], lw = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28, ang = leaf.angle + sway * u + 0.35 * u * u * Math.sign(Math.cos(leaf.angle));
        const prev = lp.length ? lp[lp.length - 1] : base;
        lp.push(i ? [prev[0] + Math.cos(ang) * L / 28, prev[1] + Math.sin(ang) * L / 28] : base);
        lw.push(L * 0.13 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 0.85) + 0.5);
      }
      drawRibbon(lp, lw, [0.04, 0.12, 0.04], [0.2, 0.38, 0.13], 1);
    }
  }

  function drawFlower(f) {
    const F = state.flower, U = flowerUniforms(f), grade = gradeUniforms();

    G.use(P.flower, Object.assign({}, U, grade, { uRimW: cfg.rimWidth, uRimStrength: cfg.rimStrength }));
    G.tex(0, P.flower, 'uTex', F.tex);
    G.tex(1, P.flower, 'uDist', F.distTex);
    G.attrib(P.flower, 'aUv', F.meshBuf, 2, 2, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, F.idxBuf);
    gl.drawElements(gl.TRIANGLES, F.idxCount, gl.UNSIGNED_SHORT, 0);
    G.done();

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

  function draw() {
    const T = state.T, t = state.time, sc = cfg.streaks, bg = cfg.background.map(v => v / 255);

    for (const f of state.flowers) {
      f.hx = Math.sin(t * 0.6 + f.ph) * 5 + Math.sin(t * 1.7 + f.ph * 2) * 1.6 + state.wind * 24 * f.flex;
      f.hy = Math.sin(t * 0.5 + f.ph) * 2.5 + Math.abs(state.wind) * 4;
    }

    // 1. Scene
    G.bindTarget(T.scene);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (state.flower) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      drawStemsAndLeaves();
      for (const f of state.flowers) drawFlower(f);
      gl.disable(gl.BLEND);
    }

    // 2. Streaks
    G.bindTarget(T.streak);
    G.use(P.streak, { uRes: [T.streak.w, T.streak.h], uTime: t, uLen: sc.length, uStrength: sc.strength,
                      uDensity: sc.density, uBandTop: sc.bandTop, uBandBot: sc.bandBottom });
    G.tex(0, P.streak, 'uScene', T.scene.tex);
    G.drawQuad(P.streak);

    // 3. Composite
    G.bindTarget(T.comp);
    G.use(P.composite, { uBg: bg });
    G.tex(0, P.composite, 'uScene', T.scene.tex);
    G.tex(1, P.composite, 'uStreak', T.streak.tex);
    G.drawQuad(P.composite);

    // 4. Glow: bright pass, then blur twice in each direction
    G.bindTarget(T.bloomA);
    G.use(P.bright, { uThreshold: cfg.bloom.threshold });
    G.tex(0, P.bright, 'uSrc', T.comp.tex);
    G.drawQuad(P.bright);
    for (const spread of [1, 2.2]) {
      G.bindTarget(T.bloomB);
      G.use(P.blur, { uStep: [spread / T.bloomA.w, 0] });
      G.tex(0, P.blur, 'uSrc', T.bloomA.tex);
      G.drawQuad(P.blur);
      G.bindTarget(T.bloomA);
      G.use(P.blur, { uStep: [0, spread / T.bloomA.h] });
      G.tex(0, P.blur, 'uSrc', T.bloomB.tex);
      G.drawQuad(P.blur);
    }

    // 5. Final
    G.bindTarget(null);
    G.use(P.final, { uBloomStrength: cfg.bloom.strength, uTime: t });
    G.tex(0, P.final, 'uSrc', T.comp.tex);
    G.tex(1, P.final, 'uBloom', T.bloomA.tex);
    G.drawQuad(P.final);
  }

  return { state, resize, draw };
})();
