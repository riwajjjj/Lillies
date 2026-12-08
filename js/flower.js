// Prepares the photo for the GPU, once, when it has loaded:
// textures, an edge-distance map, the bendable mesh and the edge hairs.

Lily.flower = (function () {
  if (!Lily.gl) return null;  // no WebGL: the simpler version is used instead
  const G = Lily.gl, gl = G.gl;
  const range = Lily.range, rand = Lily.random;

  function build(image) {
    const cfg = Lily.config;
    const w = image.width, h = image.height;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const cx = c.getContext('2d', { willReadFrequently: true });  // we only read it once; avoids a slow GPU readback
    cx.drawImage(image, 0, 0);
    const px = cx.getImageData(0, 0, w, h).data;
    const solidAt = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] >= 128;

    // 1. Bleed petal colours a few pixels into the background, so smooth
    //    texture sampling at the edges doesn't pick up dark fringes.
    const filled = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) filled[i] = px[i * 4 + 3] >= 128 ? 1 : 0;
    for (let pass = 0; pass < 4; pass++) {
      const added = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (filled[i]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = yy * w + xx;
          if (!filled[j]) continue;
          r += px[j * 4]; g += px[j * 4 + 1]; b += px[j * 4 + 2]; n++;
        }
        if (n) { px[i * 4] = r / n; px[i * 4 + 1] = g / n; px[i * 4 + 2] = b / n; added.push(i); }
      }
      for (const i of added) filled[i] = 1;
    }

    // 2. Distance from every petal pixel to the nearest edge (two-pass chamfer)
    const D = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      D[i] = !solidAt(x, y) ? 0 : (x === 0 || y === 0 || x === w - 1 || y === h - 1) ? 1 : 1e9;
    }
    for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!D[i]) continue;
      D[i] = Math.min(D[i], D[i - 1] + 1, D[i - w] + 1, D[i - w - 1] + 1.414, D[i - w + 1] + 1.414);
    }
    for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x >= 1; x--) {
      const i = y * w + x;
      if (!D[i]) continue;
      D[i] = Math.min(D[i], D[i + 1] + 1, D[i + w] + 1, D[i + w + 1] + 1.414, D[i + w - 1] + 1.414);
    }
    const dist = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) dist[i] = Math.min(255, D[i] / 16 * 255);

    // 3. A 3D shape for lighting: each petal domes up away from its edges,
    //    plus fine relief from the photo's light and dark (veins, freckles).
    const lum = new Float32Array(w * h), tmp = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) lum[i] = (0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]) / 255;
    for (let pass = 0; pass < 2; pass++) {               // soften the relief a little (box blur)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let sum = 0, n = 0;
        for (let k = -2; k <= 2; k++) {
          const xx = pass ? x : x + k, yy = pass ? y + k : y;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          sum += lum[yy * w + xx]; n++;
        }
        tmp[y * w + x] = sum / n;
      }
      lum.set(tmp);
    }
    const height = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      height[i] = D[i] ? Math.sqrt(Math.min(D[i], 28) / 28) + lum[i] * 0.35 : 0;
    }
    const bump = Lily.config.light.bumpiness;
    const normal = new Uint8Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const hx = height[y * w + Math.min(w - 1, x + 1)] - height[y * w + Math.max(0, x - 1)];
      const hy = height[Math.min(h - 1, y + 1) * w + x] - height[Math.max(0, y - 1) * w + x];
      let nx = -hx * bump, ny = -hy * bump, nz = 1;
      const m = Math.hypot(nx, ny, nz);
      normal[i * 3] = (nx / m * 0.5 + 0.5) * 255;
      normal[i * 3 + 1] = (ny / m * 0.5 + 0.5) * 255;
      normal[i * 3 + 2] = (nz / m * 0.5 + 0.5) * 255;
    }

    const tex = G.texture(w, h, gl.RGBA, new Uint8Array(px.buffer));
    const distTex = G.texture(w, h, gl.LUMINANCE, dist);
    const normTex = G.texture(w, h, gl.RGB, normal);

    // 4. Mesh: a grid of triangles over the photo, skipping empty cells
    // Indices are 16-bit, so the grid can have at most 65535 corners: (N + 1)^2 <= 65535
    const N = Math.max(4, Math.min(254, cfg.meshDetail | 0));
    const uv = new Float32Array((N + 1) * (N + 1) * 2);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = (j * (N + 1) + i) * 2;
      uv[k] = i / N; uv[k + 1] = j / N;
    }
    const idx = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x0 = Math.floor(i / N * w) - 2, x1 = Math.ceil((i + 1) / N * w) + 2;
      const y0 = Math.floor(j / N * h) - 2, y1 = Math.ceil((j + 1) / N * h) + 2;
      let any = false;
      for (let y = y0; y <= y1 && !any; y++) for (let x = x0; x <= x1; x++) if (solidAt(x, y)) { any = true; break; }
      if (!any) continue;
      const a = j * (N + 1) + i, b = a + 1, c2 = a + N + 1, d = c2 + 1;
      idx.push(a, b, c2, b, d, c2);
    }
    const meshBuf = G.buffer(uv);
    const idxBuf = G.buffer(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER);

    // 5. Hairs on the edge pixels, pointing outward.
    //    Each hair is a strip of 2 triangles = 6 vertices, 12 floats each:
    //    base(2) dir(2) end side col(3) white alpha seed
    const CX = cfg.flowerCenter.x, CY = cfg.flowerCenter.y;
    const corners = [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]];
    const hv = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if (!solidAt(x, y)) continue;
      if (solidAt(x - 2, y) && solidAt(x + 2, y) && solidAt(x, y - 2) && solidAt(x, y + 2)) continue;
      let gx = 0, gy = 0;
      for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) {
        if (solidAt(x + u, y + v)) { gx += u; gy += v; }
      }
      const m = Math.hypot(gx, gy) || 1, nx = -gx / m, ny = -gy / m;
      const count = Math.floor(cfg.hairDensity + rand());
      for (let k = 0; k < count; k++) {
        const ang = range(-0.75, 0.75), ca = Math.cos(ang), sa = Math.sin(ang);
        const len = range(cfg.hairLength[0], cfg.hairLength[1]);
        const dx = (nx * ca - ny * sa) * len, dy = (nx * sa + ny * ca) * len;
        const p = (y * w + x) * 4;
        const white = range(cfg.hairWhiteness[0], cfg.hairWhiteness[1]);
        const alpha = range(cfg.hairAlpha[0], cfg.hairAlpha[1]);
        const seed = rand() * 1000;
        const bx = x - CX + range(-0.5, 0.5), by = y - CY + range(-0.5, 0.5);  // one jitter per hair
        for (const [end, side] of corners) {
          hv.push(bx, by, dx, dy, end, side,
            px[p] / 255, px[p + 1] / 255, px[p + 2] / 255, white, alpha, seed);
        }
      }
    }
    const hairBuf = G.buffer(new Float32Array(hv));

    return { w, h, tex, distTex, normTex, meshBuf, idxBuf, idxCount: idx.length, hairBuf, hairVerts: hv.length / 12 };
  }

  return { build };
})();
