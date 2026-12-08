// Works out where the flowers go and how big they are, so they always fit on screen.
// Shared by the WebGL version and the simpler dot version.
//
// Flowers are placed on a "stage": a portrait box whose height is 1 and width is
// config.stage.aspect. fx/fy in config.flowers are fractions of that box.
// The stage is then sized so every flower (fully open, at its rotation) fits the screen.

// The outline of the flower in the photo, as points around the centre (photo pixels).
// Used to measure how much room a rotated flower really needs.
Lily.photoShape = function (image) {
  const cfg = Lily.config, CX = cfg.flowerCenter.x, CY = cfg.flowerCenter.y;
  const w = image.width, h = image.height;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.drawImage(image, 0, 0);
  const px = cx.getImageData(0, 0, w, h).data;

  const BINS = 90, far = new Float32Array(BINS);
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (px[(y * w + x) * 4 + 3] < 128) continue;
    const dx = x - CX, dy = y - CY;
    const b = Math.floor((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI) * BINS) % BINS;
    far[b] = Math.max(far[b], Math.hypot(dx, dy));
  }
  const pts = [];
  for (let b = 0; b < BINS; b++) {
    const a = (b + 0.5) / BINS * 2 * Math.PI - Math.PI;
    if (far[b] > 0) pts.push([Math.cos(a) * far[b], Math.sin(a) * far[b]]);
  }
  return pts;
};

// Before the photo has loaded, assume a round flower
function defaultShape(r) {
  const pts = [];
  for (let i = 0; i < 32; i++) pts.push([Math.cos(i / 32 * 2 * Math.PI) * r, Math.sin(i / 32 * 2 * Math.PI) * r]);
  return pts;
}

// W, H: screen size in pixels. Returns:
//   scale  - photo pixels -> screen pixels for a flower with sc = 1
//   pos(f) - screen position of a flower's centre
//   x(fx)  - screen x of a stage fraction (used for where stems end)
Lily.layout = function (W, H, cfg, shape) {
  const st = cfg.stage, A = st.aspect;
  const sizeF = st.flowerSize / (2 * cfg.maxRadius);   // photo pixels -> stage units
  const pts = shape && shape.length ? shape : defaultShape(cfg.maxRadius);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const f of cfg.flowers) {
    const ax = f.fx * A, ay = f.fy, s = sizeF * f.sc;
    const keep = f.keepInView == null ? 1 : f.keepInView;  // share of the flower that must stay on screen
    const cr = Math.cos(f.rot), sr = Math.sin(f.rot);
    for (const [px, py] of pts) {
      const x = px * f.flip;
      const X = ax + keep * s * (cr * x - sr * py), Y = ay + keep * s * (sr * x + cr * py);
      if (X < minX) minX = X; if (X > maxX) maxX = X;
      if (Y < minY) minY = Y; if (Y > maxY) maxY = Y;
    }
  }

  const m = st.margin * Math.min(W, H);
  // stage.zoom > 1 zooms in past the fit (edges may go off screen)
  const Hs = Math.max(1, Math.min((W - 2 * m) / (maxX - minX), (H - 2 * m) / (maxY - minY))) * (st.zoom || 1);
  const ox = W / 2 - Hs * (minX + maxX) / 2;
  const oy = H * st.centerY - Hs * (minY + maxY) / 2;

  return {
    scale: Hs * sizeF,
    pos: f => [ox + Hs * f.fx * A, oy + Hs * f.fy],
    x: fx => ox + Hs * fx * A
  };
};

<<<<<<< HEAD
// Loads the flower photo named by config.photo (and config.photoData for double-click use). On a web server the normal image file is used.
=======
// Loads the flower photo (config.photo / config.photoData; the lily by default). On a web server the normal image file is used.
>>>>>>> 9c8ce9d5247689b3fc4c5a506cce89e3a19e3263
// Opened by double-click (file://), browsers won't let us read the pixels of an
// image file, so the copy embedded as text in js/<flower>-data.js is loaded instead.
Lily.loadPhoto = function (onLoad) {
  const img = new Image();
  img.onload = () => onLoad(img);
  function useEmbedded() {
    img.onerror = null;
    if (window.FLOWER_SRC) { img.src = window.FLOWER_SRC; return; }
    const s = document.createElement('script');
<<<<<<< HEAD
    s.src = Lily.config.photoData;
=======
    s.src = Lily.config.photoData || 'js/flower-data.js';
>>>>>>> 9c8ce9d5247689b3fc4c5a506cce89e3a19e3263
    s.onload = () => { img.src = window.FLOWER_SRC; };
    document.head.appendChild(s);
  }
  if (location.protocol === 'file:') useEmbedded();
<<<<<<< HEAD
  else { img.onerror = useEmbedded; img.src = Lily.config.photo; }
};
=======
  else { img.onerror = useEmbedded; img.src = Lily.config.photo || 'assets/flower.webp'; }
};
>>>>>>> 9c8ce9d5247689b3fc4c5a506cce89e3a19e3263
