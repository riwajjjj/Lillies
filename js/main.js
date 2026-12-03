// Starts everything: loads the photo, handles resizing, wind input and the animation loop.

(function () {
  const hint = document.getElementById('hint');

  // No WebGL (graphics acceleration off, or an old browser): run the simpler dot version instead
  if (!Lily.gl || !Lily.scene) {
    console.warn('WebGL unavailable - using the simpler version. Turn on hardware acceleration for the full effect.');
    hint.textContent = 'Drag across the screen to blow wind';
    for (const run of Lily.fallbacks || []) run();
    return;
  }

  const cfg = Lily.config, scene = Lily.scene, state = scene.state, canvas = Lily.gl.canvas;

  // ---- Size ----
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, cfg.maxPixelRatio);
    const W = Math.max(2, Math.floor(innerWidth * dpr)), H = Math.max(2, Math.floor(innerHeight * dpr));
    canvas.width = W;
    canvas.height = H;
    scene.resize(W, H, dpr);
  }
  resize();
  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });

  // ---- Load the photo, then prepare it for the GPU ----
  const image = new Image();
  image.onload = () => { state.flower = Lily.flower.build(image); scene.replay(); };
  image.src = window.FLOWER_SRC;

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

  // ---- Animation loop ----
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;

    gust *= Math.pow(0.3, dt);           // your gust fades out
    touchTarget *= Math.pow(0.35, dt);   // the push fades when the pointer stops
    state.touch[2] += (touchTarget - state.touch[2]) * Math.min(1, dt * 6);
    state.tilt[0] += (tiltTarget[0] - state.tilt[0]) * Math.min(1, dt * 1.5);
    state.tilt[1] += (tiltTarget[1] - state.tilt[1]) * Math.min(1, dt * 1.5);
    const t = state.time;
    const breeze = 0.35 * Math.sin(t * 0.23) + 0.2 * Math.sin(t * 0.57 + 1.3) + 0.1 * Math.sin(t * 1.3);
    state.wind += ((breeze * 0.45 + gust) - state.wind) * Math.min(1, dt * 3);

    scene.draw(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
