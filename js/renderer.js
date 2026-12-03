// Low-level drawing: we write coloured pixels straight into an image buffer,
// which is much faster than calling canvas drawing functions 100,000 times a frame.

Lily.renderer = (function () {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');

  // Two small canvases used to make the glow (shrinking an image blurs it)
  const glow1 = document.createElement('canvas');
  const glow1Ctx = glow1.getContext('2d');
  const glow2 = document.createElement('canvas');
  const glow2Ctx = glow2.getContext('2d');

  const r = {
    width: 0,
    height: 0,
    imageData: null,
    pixels: null,   // RGBA bytes
    pixels32: null  // same memory, one number per pixel (for fast clearing)
  };

  r.resize = function () {
    const ratio = Math.min(window.devicePixelRatio || 1, Lily.config.maxPixelRatio);
    r.width = Math.max(2, Math.floor(innerWidth * ratio));
    r.height = Math.max(2, Math.floor(innerHeight * ratio));
    canvas.width = r.width;
    canvas.height = r.height;

    glow1.width = Math.max(1, r.width >> 2);
    glow1.height = Math.max(1, r.height >> 2);
    glow2.width = Math.max(1, (r.width / 10) | 0);
    glow2.height = Math.max(1, (r.height / 10) | 0);
    for (const c of [ctx, glow1Ctx, glow2Ctx]) {
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
    }

    r.imageData = ctx.createImageData(r.width, r.height);
    r.pixels = r.imageData.data;
    r.pixels32 = new Uint32Array(r.pixels.buffer);
  };

  // Fill with near-black (bytes are stored as A,B,G,R in this number)
  r.clear = function () {
    r.pixels32.fill(0xFF070305);
  };

  // Blend one particle into the buffer. size 2 draws a 2x2 square.
  r.plot = function (x, y, red, green, blue, alpha, size) {
    x = x | 0;
    y = y | 0;
    const W = r.width;
    if (x < 0 || y < 0 || x >= W - 1 || y >= r.height - 1) return;
    const d = r.pixels;
    let i = (y * W + x) << 2;
    d[i] += (red - d[i]) * alpha; d[i + 1] += (green - d[i + 1]) * alpha; d[i + 2] += (blue - d[i + 2]) * alpha;
    if (size > 1) {
      i += 4;
      d[i] += (red - d[i]) * alpha; d[i + 1] += (green - d[i + 1]) * alpha; d[i + 2] += (blue - d[i + 2]) * alpha;
      i += W << 2;
      d[i] += (red - d[i]) * alpha; d[i + 1] += (green - d[i + 1]) * alpha; d[i + 2] += (blue - d[i + 2]) * alpha;
      i -= 4;
      d[i] += (red - d[i]) * alpha; d[i + 1] += (green - d[i + 1]) * alpha; d[i + 2] += (blue - d[i + 2]) * alpha;
    }
  };

  // Draw a fading line (used for the hairs)
  r.line = function (x0, y0, x1, y1, red, green, blue, alpha) {
    const dx = x1 - x0, dy = y1 - y0;
    const steps = Math.max(1, Math.max(Math.abs(dx), Math.abs(dy)) | 0);
    for (let j = 0; j <= steps; j++) {
      const q = j / steps;
      r.plot(x0 + dx * q, y0 + dy * q, red, green, blue, alpha * (1 - q * 0.75), 1);
    }
  };

  // Put the buffer on screen, then add the glow on top
  r.present = function () {
    const W = r.width, H = r.height, cfg = Lily.config;
    ctx.putImageData(r.imageData, 0, 0);

    glow1Ctx.clearRect(0, 0, glow1.width, glow1.height);
    glow1Ctx.drawImage(canvas, 0, 0, glow1.width, glow1.height);
    glow2Ctx.clearRect(0, 0, glow2.width, glow2.height);
    glow2Ctx.drawImage(glow1, 0, 0, glow2.width, glow2.height);

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = cfg.glowNear;
    ctx.drawImage(glow1, 0, 0, W, H);
    ctx.globalAlpha = cfg.glowFar;
    ctx.drawImage(glow2, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };

  return r;
})();
