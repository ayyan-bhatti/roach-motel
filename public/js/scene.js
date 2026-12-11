// The motel itself, drawn in SVG, and the residents.
const OX = '#4b0d1f', DARK = '#35070f', BLUSH = '#ffd6e2', ROSE = '#f580a4', POOL = '#1fd6be';

export function drawMotel(into) {
  const L = 130, R = 1310, N = 6, W = (R - L) / N;
  let s = '';
  const rect = (x, y, w, h, f, extra = '') => { s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra}/>`; };
  s += `<path d="M0 330 Q200 210 420 300 T860 250 T1440 320 V700 H0Z" fill="${ROSE}"/>`;
  // Building
  rect(L, 250, R - L, 300, BLUSH);
  for (let i = 0; i < N; i++) {
    const x = L + i * W;
    // Upstairs
    rect(x + 26, 290, 60, 95, OX, 'rx="3"');
    rect(x + 104, 290, 66, 56, i === 1 || i === 4 ? POOL : ROSE, 'rx="3"');
    rect(x + 135, 290, 4, 56, OX);
    // Downstairs: the rooms you'll visit
    s += `<path d="M${x + 26} 550 V${440} a6 6 0 0 1 6 -6 h52 a6 6 0 0 1 6 6 V550z" fill="${OX}"/><circle cx="${x + 79}" cy="497" r="4" fill="${BLUSH}"/>`;
    s += `<text x="${x + 58}" y="466" text-anchor="middle" font-family="Shrikhand" font-size="20" fill="${BLUSH}">${101 + i}</text>`;
    rect(x + 104, 440, 66, 60, i === 2 || i === 5 ? POOL : ROSE, 'rx="3"');
    rect(x + 135, 440, 4, 60, OX);
  }
  // A guest who can't get out
  s += `<g fill="${DARK}"><ellipse cx="${L + W * 2 + 137}" cy="488" rx="15" ry="21"/><path d="M${L + W * 2 + 130} 470 q-9 -14 -18 -14 M${L + W * 2 + 144} 470 q9 -14 18 -14" stroke="${DARK}" stroke-width="3" fill="none"/></g>`;
  // Roof, balcony, rail
  rect(L - 34, 228, R - L + 68, 28, OX, 'rx="4"');
  rect(L - 18, 400, R - L + 36, 16, OX, 'rx="3"');
  rect(L - 14, 358, R - L + 28, 5, OX);
  for (let x = L - 14; x <= R + 10; x += 22) rect(x, 360, 4, 42, OX);
  for (const x of [L - 12, L + W * 2 - 4, L + W * 4 - 4, R + 4]) rect(x, 256, 9, 294, OX);
  // Neon
  s += `<g transform="translate(1058 130)"><rect x="122" y="60" width="12" height="50" fill="${OX}"/><rect x="0" y="-6" width="256" height="72" rx="20" fill="${OX}"/><text class="neon" x="128" y="46" text-anchor="middle" font-family="Shrikhand" font-size="42" fill="${POOL}">Vacancy</text></g>`;
  // Car park
  rect(0, 548, 1440, 200, OX);
  for (let i = 0; i <= N; i++) s += `<path d="M${L + i * W} 566 l-14 34 h8 l14 -34z" fill="${ROSE}" opacity=".55"/>`;
  // A car that has been here a while
  s += `<g transform="translate(236 506)"><path d="M0 62 q0-26 30-28 l26-26 q6-8 20-8 h62 q14 0 22 8 l26 26 q38 2 38 28 v10 h-224z" fill="${ROSE}" stroke="${DARK}" stroke-width="5"/><path d="M62 34 l18-20 q4-4 10-4 h18 v24z M116 10 h22 q8 0 12 4 l18 20 h-52z" fill="${BLUSH}"/><circle cx="54" cy="74" r="21" fill="${DARK}"/><circle cx="176" cy="74" r="21" fill="${DARK}"/><circle cx="54" cy="74" r="8" fill="${BLUSH}"/><circle cx="176" cy="74" r="8" fill="${BLUSH}"/></g>`;
  into.innerHTML = `<svg viewBox="0 110 1440 638" role="img" aria-label="A two-storey pink motel with six numbered doors">${s}</svg>`;
}

const ROACH = `<svg viewBox="0 0 46 30" width="46" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
<path class="l" d="M18 10 L10 2"/><path class="l" d="M23 9 L23 1"/><path class="l" d="M28 10 L35 3"/><path class="l" d="M18 20 L10 28"/><path class="l" d="M23 21 L23 29"/><path class="l" d="M28 20 L35 27"/>
<path d="M36 13 q5 -1 9 -7 M36 17 q5 1 9 7" stroke-width="1.5"/><ellipse cx="20" cy="15" rx="15" ry="7.5" fill="currentColor" stroke="none"/><circle cx="35" cy="15" r="4.5" fill="currentColor" stroke="none"/><path d="M6 15 H30" stroke="#f580a4" stroke-width="1"/></svg>`;

export function roaches(layer, count = 4) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const P = { x: -999, y: -999 };
  addEventListener('pointermove', (e) => { P.x = e.clientX; P.y = e.clientY; }, { passive: true });
  const all = Array.from({ length: count }, (_, i) => {
    const el = document.createElement('div');
    el.className = 'roach';
    el.innerHTML = ROACH;
    layer.append(el);
    return { el, x: innerWidth * (.15 + .22 * i), y: innerHeight * (.9 + (i % 2) * .05), a: Math.random() * 6.28, v: 0, nap: i * 40 };
  });
  (function tick() {
    for (const r of all) {
      const dx = r.x - P.x, dy = r.y - P.y, scared = Math.hypot(dx, dy) < 130;
      if (scared) {
        const want = Math.atan2(dy, dx), d = Math.atan2(Math.sin(want - r.a), Math.cos(want - r.a));
        r.a += d * .25; r.v += (8 - r.v) * .3; r.nap = 0;
      } else if (r.nap > 0) { r.nap--; r.v *= .8; } else {
        r.a += (Math.random() - .5) * .35; r.v += (1.8 - r.v) * .08;
        if (Math.random() < .006) r.nap = 60 + Math.random() * 160;
      }
      r.x += Math.cos(r.a) * r.v; r.y += Math.sin(r.a) * r.v;
      // Turn back at the edges, and keep to the skirting board unless chased
      const top = innerHeight * .8;
      if (r.x < 20 || r.x > innerWidth - 20) { r.x = Math.min(innerWidth - 20, Math.max(20, r.x)); r.a = Math.PI - r.a; }
      if (r.y > innerHeight - 16) { r.y = innerHeight - 16; r.a = -r.a; }
      if (r.y < top && !scared) r.a += Math.atan2(Math.sin(Math.PI / 2 - r.a), Math.cos(Math.PI / 2 - r.a)) * .1;
      if (r.y < 20) { r.y = 20; r.a = -r.a; }
      r.el.classList.toggle('rest', r.v < .3);
      r.el.style.transform = `translate(${r.x}px, ${r.y}px) rotate(${r.a}rad)`;
    }
    requestAnimationFrame(tick);
  })();
}
