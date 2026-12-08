/* Particle Tulips — drop-in section
   Usage: put <section id="tulips"></section> in your HTML,
   then <script src="tulips.js"></script> before </body>.
   The canvas sizes itself to the section. */
(() => {
  const host = document.getElementById('tulips');
  if (!host) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'tulip-canvas';
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  // petal colours: [tip, base]
  const PALETTES = [
    ['#ff2d55', '#ff9a8b'], // red
    ['#ff6fae', '#ffd1e6'], // pink
    ['#ffd23f', '#fff3b0'], // yellow
    ['#b06bff', '#e6ccff'], // purple
    ['#ff7a3d', '#ffd0a8'], // orange
    ['#ffffff', '#ffe9f2'], // white
  ];
  const STEM = '#5fd38d', LEAF = '#3fb56f';

  let tulipCount = 5;
  let W, H, DPR, particles = [], tulips = [], start = performance.now();
  const rand = (a, b) => a + Math.random() * (b - a);

  function mix(c1, c2, t) {
    const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const a = p(c1), b = p(c2);
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
  }

  function addParticle(t, x, y, color, size, layer) {
    particles.push({
      t, tx: x, ty: y, color, size, layer,
      x: rand(0, W), y: rand(0, H) + H * 0.3,   // start scattered
      delay: rand(0, 1.6), tw: rand(0, Math.PI * 2),
    });
  }

  function buildTulip(baseX, baseY, height, palette, lean) {
    const t = { baseX, baseY, height, phase: rand(0, 6.28), lean };
    tulips.push(t);
    // scale by height, but never wider than its share of the screen
    const s = Math.min(height / 320, W / tulipCount / 95);
    const headY = -height;               // flower sits at top of stem
    const dens = Math.max(0.5, Math.min(1.2, W / 1200));

    // stem: gentle curve, local coords relative to base
    for (let i = 0; i < 160 * dens; i++) {
      const v = Math.random();
      const x = Math.sin(v * Math.PI) * lean * 20 * s + rand(-1.5, 1.5) * s;
      addParticle(t, x, headY * v, STEM, rand(0.8, 1.6), 0);
    }

    // two long leaves from the base
    [-1, 1].forEach(side => {
      const len = height * rand(0.4, 0.55), wid = 13 * s;
      for (let i = 0; i < 300 * dens; i++) {
        const v = Math.random();
        let u = rand(-1, 1);
        if (Math.random() < 0.3) u = Math.sign(u) * rand(0.85, 1); // leaf edges
        const w = Math.sin(Math.PI * Math.pow(v, 0.6)) * wid;
        // leaf hugs the stem low, then bends outward
        const cx = side * (v * v * len * 0.32 + v * len * 0.05);
        const cy = -v * len;
        addParticle(t, cx + u * w, cy,
          Math.random() < 0.15 ? STEM : LEAF, rand(0.8, 1.8), 0);
      }
    });

    // petals: back pair, then front three (cup shape)
    const petals = [
      { off: -9,  rot: -0.10, w: 20, h: 78, layer: 1, shade: 0.35 },
      { off: 9,   rot: 0.10,  w: 20, h: 78, layer: 1, shade: 0.35 },
      { off: -13, rot: -0.06, w: 22, h: 84, layer: 2, shade: 0.12 },
      { off: 13,  rot: 0.06,  w: 22, h: 84, layer: 2, shade: 0.12 },
      { off: 0,   rot: 0,     w: 25, h: 90, layer: 3, shade: 0 },
    ];
    petals.forEach(p => {
      const n = (p.layer === 3 ? 700 : 480) * dens;
      for (let i = 0; i < n; i++) {
        const v = Math.pow(Math.random(), 0.85);   // 0 base -> 1 tip
        // cup-shaped petal: round bottom, widest low, tapering to a soft point
        const w = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.55)), 0.7) * p.w * s;
        let u = rand(-1, 1);
        if (Math.random() < 0.35) u = Math.sign(u) * rand(0.85, 1); // brighter edges
        // tips curl inward toward the centre of the cup
        let x = u * w - Math.sign(p.off) * v * v * 7 * s, y = -v * p.h * s;
        // rotate around petal base
        const c = Math.cos(p.rot), sn = Math.sin(p.rot);
        const rx = x * c - y * sn, ry = x * sn + y * c;
        const col = mix(palette[1], palette[0], Math.min(1, v * 1.2 + p.shade));
        addParticle(t, p.off * s + rx + lean * 0, headY + 10 * s + ry, col,
          rand(0.8, 2.0) * (Math.abs(u) > 0.85 ? 1.2 : 1), p.layer);
      }
    });
  }

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = host.clientWidth;
    H = host.clientHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    particles = []; tulips = []; start = performance.now();
    const count = tulipCount = W < 600 ? 3 : W < 1000 ? 5 : 7;
    const order = PALETTES.slice().sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      const x = W * (i + 0.5) / count + rand(-20, 20);
      const h = H * rand(0.48, 0.68) * (i % 2 ? 0.9 : 1);
      buildTulip(x, H * 0.97, h, order[i % order.length], rand(-1, 1));
    }
    particles.sort((a, b) => a.layer - b.layer);
  }

  function frame(now) {
    const time = (now - start) / 1000;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    for (const p of particles) {
      const t = p.t;
      // sway: bends more toward the top of the plant
      const k = Math.min(1, -p.ty / t.height);
      const sway = Math.sin(time * 0.9 + t.phase) * 14 * k * k
                 + Math.sin(time * 2.1 + t.phase) * 2 * k;
      const gx = t.baseX + p.tx + sway;
      const gy = t.baseY + p.ty + Math.abs(sway) * 0.15 * k;

      // assemble from scattered start
      const prog = Math.max(0, Math.min(1, (time - p.delay) / 2.2));
      const e = 1 - Math.pow(1 - prog, 3);
      p.x += (gx - p.x) * (0.02 + e * 0.2);
      p.y += (gy - p.y) * (0.02 + e * 0.2);

      const tw = 0.55 + 0.45 * Math.sin(time * 2.5 + p.tw);
      ctx.globalAlpha = 0.35 + 0.55 * tw;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, 6.283);
      ctx.fill();
    }

    // a few drifting sparkles
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) {
      const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * W;
      const y = H - ((time * (12 + (i % 7) * 4) + i * 53) % (H + 20));
      ctx.globalAlpha = 0.25 + 0.35 * Math.sin(time * 3 + i);
      ctx.fillRect(x + Math.sin(time + i) * 8, y, 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  }

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 200); });
  host.addEventListener('click', layout); // tap to re-bloom
  layout();
  requestAnimationFrame(frame);
})();
