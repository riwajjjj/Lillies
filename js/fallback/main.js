// Starts the simpler version.
// Only runs when WebGL isn't available (see main.js).
(Lily.fallbacks = Lily.fallbacks || []).push(function () {
// Starts everything: loads the photo, handles resizing, wind input and the animation loop.

(function () {
  const R = Lily.renderer;
  const scene = Lily.scene;
  const state = scene.state;

  // ---- Size ----
  function resize() {
    R.resize();
    scene.resize();
  }
  resize();
  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });

  // ---- Load the photo, then build particles ----
  Lily.loadPhoto(image => {
    state.data = Lily.particles.build(image);
    state.shape = Lily.photoShape(image);
    scene.resize();
  });

  // ---- Wind from dragging ----
  let gust = 0, lastX = null;
  const hint = document.getElementById('hint');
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
    state.wind += ((breeze * 0.45 + gust) - state.wind) * Math.min(1, dt * 3); // smooth changes

    scene.draw(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

});
