// Starts everything: loads the photo, handles resizing, wind input and the animation loop.

(function () {
  const hint = document.getElementById('hint');
  const cfg = Lily.config;
  const reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Calmer movement for people who ask their system for reduced motion
  if (reduceMotion) {
    const k = cfg.reducedMotion.movement;
    cfg.flutter *= k; cfg.ripple *= k; cfg.breathing *= k; cfg.windStrength *= k;
    cfg.camera.drift = 0; cfg.camera.tilt *= k;
    cfg.streaks.rise = 0; cfg.streaks.pulseSpeed *= k;
  }

  // Switch to the simpler dot version. A canvas that already has a WebGL context can't
  // give out a 2D one, so it is swapped for a fresh copy first.
  function startFallback(reason) {
    console.warn('Using the simpler version. Turn on hardware acceleration for the full effect.', reason || '');
    if (Lily.gl) {
      const ext = Lily.gl.gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();   // free the GPU memory
      const old = document.getElementById('canvas');
      old.replaceWith(old.cloneNode(false));
    }
    hint.textContent = 'Drag across the screen to blow wind';
    for (const run of Lily.fallbacks || []) run();
  }

  // No WebGL (acceleration off, old browser) or it failed to set up: use the simpler version
  if (!Lily.gl || !Lily.scene || !Lily.flower) { startFallback(); return; }

  const scene = Lily.scene, state = scene.state, canvas = Lily.gl.canvas;
  let running = true, lost = false, photo = null;

  // ---- Size and quality ----
  const levels = cfg.qualityLevels;
  let level = 0;
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, cfg.maxPixelRatio, levels[level].ratio);
    const W = Math.max(2, Math.floor(innerWidth * ratio)), H = Math.max(2, Math.floor(innerHeight * ratio));
    canvas.width = W;
    canvas.height = H;
    state.streakSamples = levels[level].streakSamples;
    scene.resize(W, H, ratio);
  }
  resize();
  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });

  // ---- Load the photo, then prepare it for the GPU ----
  function buildFlower() {
    state.shape = Lily.photoShape(photo);
    state.flower = Lily.flower.build(photo);
    scene.layout();
  }
  Lily.loadPhoto(img => {
    photo = img;
    try { buildFlower(); }
    catch (e) { running = false; startFallback(e); return; }
    if (reduceMotion) scene.skipIntro(); else scene.replay();
  });

  // ---- Lost WebGL context (phones do this when memory runs low or the app is backgrounded) ----
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();   // tells the browser we want it back
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    try {
      Lily.gl.restore();
      scene.restore();
      resize();
      if (photo) buildFlower();
      lost = false;
    } catch (e) { running = false; startFallback(e); }
  });

  // ---- Wind from dragging, tilt and touch from the pointer ----
  let gust = 0, lastX = null, touchTarget = 0, tiltTarget = [0, 0], lastTap = 0;
  const hideHint = () => hint.classList.add('hidden');
  setTimeout(hideHint, 6000);

  function pointerAt(e) {
    const dpr = state.dpr;
    state.touch[0] = e.clientX * dpr;
    state.touch[1] = e.clientY * dpr;
    tiltTarget = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5];
  }

  addEventListener('pointerdown', e => {
    lastX = e.clientX;
    pointerAt(e);
    touchTarget = cfg.touch.strength;
    hideHint();
    // double-tap / double-click: bloom again
    if (e.timeStamp - lastTap < 320) scene.replay();
    lastTap = e.timeStamp;
  });
  addEventListener('pointermove', e => {
    if (lastX !== null) {
      const dx = (e.clientX - lastX) / innerWidth;
      const pressed = e.buttons || e.pointerType === 'touch';
      gust += dx * (pressed ? 4 : 1.5);
      gust = Math.max(-1.6, Math.min(1.6, gust));
    }
    lastX = e.clientX;
    pointerAt(e);
    touchTarget = cfg.touch.strength;
  });
  addEventListener('pointerup', e => { if (e.pointerType === 'touch') touchTarget = 0; });
  addEventListener('pointerleave', () => { lastX = null; touchTarget = 0; tiltTarget = [0, 0]; });

  // ---- Automatic quality: if frames are slow, step down one level (never back up, to avoid flicker) ----
  let slowSum = 0, slowCount = 0;
  function watchSpeed(frameSeconds) {
    if (!cfg.autoQuality || level >= levels.length - 1) return;
    // skip the start (photo processing) and gaps from hidden tabs
    if (state.time < 2.5 || frameSeconds > 0.25) return;
    slowSum += frameSeconds;
    if (++slowCount < 90) return;
    const avg = slowSum / slowCount;
    slowSum = slowCount = 0;
    if (avg > 1 / 40) {
      level++;
      console.info('Running slowly (' + Math.round(1 / avg) + ' fps) - lowering quality to level ' + level);
      resize();
    }
  }

  // ---- Animation loop ----
  let last = performance.now();
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw);
    last = now;
    if (lost) return;
    state.time += dt;
    watchSpeed(raw);

    gust *= Math.pow(0.3, dt);           // your gust fades out
    touchTarget *= Math.pow(0.35, dt);   // the push fades when the pointer stops
    state.touch[2] += (touchTarget - state.touch[2]) * Math.min(1, dt * 6);
    state.tilt[0] += (tiltTarget[0] - state.tilt[0]) * Math.min(1, dt * 1.5);
    state.tilt[1] += (tiltTarget[1] - state.tilt[1]) * Math.min(1, dt * 1.5);
    const t = state.time;
    const breeze = 0.35 * Math.sin(t * 0.23) + 0.2 * Math.sin(t * 0.57 + 1.3) + 0.1 * Math.sin(t * 1.3);
    state.wind += ((breeze * 0.45 * (reduceMotion ? cfg.reducedMotion.movement : 1) + gust) - state.wind) * Math.min(1, dt * 3);

    scene.draw(dt);
  }
  requestAnimationFrame(frame);
})();
