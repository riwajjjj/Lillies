// Starts everything: loads the photo, handles resizing, wind input and the animation loop.

(function () {
  const hint = document.getElementById('hint');

  if (!Lily.gl) {
    hint.textContent = 'Your browser does not support WebGL, so the flowers cannot be drawn.';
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
  image.onload = () => { state.flower = Lily.flower.build(image); };
  image.src = window.FLOWER_SRC;

  // ---- Wind from dragging ----
  let gust = 0, lastX = null;
  const hideHint = () => hint.classList.add('hidden');
  setTimeout(hideHint, 5000);

  addEventListener('pointerdown', e => { lastX = e.clientX; hideHint(); });
  addEventListener('pointermove', e => {
    if (lastX !== null) {
      const dx = (e.clientX - lastX) / innerWidth;
      const pressed = e.buttons || e.pointerType === 'touch';
      gust += dx * (pressed ? 4 : 1.5);
      gust = Math.max(-1.6, Math.min(1.6, gust));
    }
    lastX = e.clientX;
  });
  addEventListener('pointerleave', () => { lastX = null; });

  // ---- Animation loop ----
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;

    gust *= Math.pow(0.3, dt); // your gust fades out
    const t = state.time;
    const breeze = 0.35 * Math.sin(t * 0.23) + 0.2 * Math.sin(t * 0.57 + 1.3) + 0.1 * Math.sin(t * 1.3);
    state.wind += ((breeze * 0.45 + gust) - state.wind) * Math.min(1, dt * 3);

    scene.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
