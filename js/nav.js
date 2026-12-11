// Flower pages: ← → buttons and dots to move between them.
// To add a flower page, add it to this list.
(() => {
  const PAGES = [
    { href: 'index.html',  name: 'Lilies' },
    { href: 'tulips.html', name: 'Tulips' },
    { href: 'cherry.html', name: 'Cherry blossom' },
    { href: 'valley.html', name: 'Lily of the valley' }
  ];

  const file = location.pathname.split('/').pop() || 'index.html';
  let i = PAGES.findIndex(p => p.href === file);
  if (i < 0) i = 0;
  const prev = PAGES[(i - 1 + PAGES.length) % PAGES.length];
  const next = PAGES[(i + 1) % PAGES.length];

  const nav = document.createElement('nav');
  nav.className = 'flower-nav';
  nav.setAttribute('aria-label', 'Flowers');

  const link = (p, cls, text) => {
    const a = document.createElement('a');
    a.className = 'switch ' + cls;
    a.href = p.href;
    a.textContent = text;
    return a;
  };
  nav.appendChild(link(prev, 'prev', '← ' + prev.name));

  const dots = document.createElement('div');
  dots.className = 'dots';
  PAGES.forEach((p, k) => {
    const d = document.createElement('a');
    d.href = p.href;
    d.className = 'dot' + (k === i ? ' on' : '');
    d.setAttribute('aria-label', p.name);
    if (k === i) d.setAttribute('aria-current', 'page');
    dots.appendChild(d);
  });
  nav.appendChild(dots);

  nav.appendChild(link(next, 'next', next.name + ' →'));

  // taps on the buttons shouldn't blow wind on the flowers
  ['pointerdown', 'pointermove'].forEach(t => nav.addEventListener(t, e => e.stopPropagation()));
  document.body.appendChild(nav);
})();