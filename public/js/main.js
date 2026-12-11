import { drawMotel, roaches } from './scene.js';
import { ROOMS, el } from './rooms.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage'), inside = $('inside'), outside = $('outside');
drawMotel($('building'));
roaches($('roaches'));

async function post(url, body = {}) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Something broke. Try again.');
  return data;
}
const time = (ms) => { const s = ms / 1000; return s < 60 ? `${s.toFixed(1)}s` : `${Math.floor(s / 60)}m ${String(Math.floor(s % 60)).padStart(2, '0')}s`; };
const money = (c) => `$${(c / 100).toFixed(2)}`;

/* ---------- The stay ---------- */
let S = null;
function bill(cents) {
  S.cents += cents;
  const b = $('bill');
  b.textContent = money(S.cents);
  b.classList.remove('up'); void b.offsetWidth; b.classList.add('up');
}

async function checkIn(e) {
  const r = e.currentTarget.getBoundingClientRect();
  inside.style.setProperty('--dx', `${r.left + r.width / 2}px`);
  inside.style.setProperty('--dy', `${r.top + r.height / 2}px`);
  if (S) return;
  const me = S = { id: null, cents: 0, times: [], total: 0, ranked: true, from: e.currentTarget };
  // If the server is out, you can still play. You just won't make the guest book.
  try { me.id = (await post('/api/check-in')).id; } catch { me.ranked = false; }
  if (S !== me) return;
  inside.hidden = false;
  outside.inert = true;
  document.body.classList.add('in');
  bill(1499);
  enter(0);
}

async function enter(i) {
  const me = S, room = ROOMS[i];
  $('hudroom').textContent = `Room ${room.n}`;
  if (me.ranked) try { await post('/api/enter', { id: me.id, room: i }); } catch { me.ranked = false; }
  if (S !== me) return;
  const t0 = performance.now();
  let over = false;
  me.meter = setInterval(() => bill(1499), 12000); // one "month" every twelve seconds
  inside.scrollTop = 0;
  const api = {
    fine(why) { if (!over) { bill(499); api.say(why); } },
    say(text) { $('say').textContent = text; },
    async win() {
      if (over) return;
      over = true;
      me.leave();
      let ms = performance.now() - t0, rank = null;
      if (me.ranked) try {
        if (ms < 1600) await new Promise((r) => setTimeout(r, 1600 - ms));
        const r = await post('/api/leave', { id: me.id, room: i });
        ms = r.ms; rank = r.rank;
      } catch { me.ranked = false; }
      if (S !== me) return;
      me.times.push(ms);
      me.total += ms;
      placard(room, i, rank);
    },
  };
  const cleanup = room.play(stage, api);
  me.leave = () => { clearInterval(me.meter); cleanup?.(); me.leave = () => {}; };
}

function placard(room, i, rank) {
  const p = el('div', 'placard'), h = el('h2', '', room.pattern), beat = el('p', 'beat');
  h.tabIndex = -1;
  beat.append(el('strong', '', 'How to beat it: '), room.beat);
  const last = i === ROOMS.length - 1, next = el('button', 'btn', last ? 'Check out' : `Go to room ${ROOMS[i + 1].n}`);
  next.addEventListener('click', () => { next.disabled = true; if (last) checkout(rank); else enter(i + 1); });
  p.append(h, el('p', '', room.what), beat, next);
  stage.replaceChildren(p);
  inside.scrollTop = 0;
  h.focus();
}

function checkout(rank) {
  const me = S, box = el('div', 'end'), txt = el('div', 'txt'), h = el('h2', '', 'You got out.');
  h.tabIndex = -1;
  $('hudroom').textContent = 'Checked out';
  $('quit').textContent = 'Back outside';
  txt.append(h, el('p', '', `It took you ${time(me.total)} to leave somewhere you joined with one click. Real ones count on you giving up around room three.`));

  if (me.ranked) {
    const f = el('form', 'sign'), label = el('label', '', rank ? `You're number ${rank}. Sign the guest book.` : 'Sign the guest book.'), input = el('input'), b = el('button', 'btn', 'Sign'), err = el('p', 'err');
    Object.assign(input, { maxLength: 3, minLength: 3, required: true, pattern: '[A-Za-z]{3}', placeholder: 'ABC', autocomplete: 'off', title: 'Three letters' });
    err.role = 'alert';
    label.append(input);
    f.append(label, b, err);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      b.disabled = true;
      try { const r = await post('/api/sign', { id: me.id, name: input.value }); board(r.board); f.replaceChildren(el('p', '', "You're in the book.")); } catch (x) { err.textContent = x.message; b.disabled = false; }
    });
    txt.append(f);
  }
  const acts = el('div', 'acts'), share = el('button', 'btn', 'Share my time'), real = el('a', '', 'Now cancel a real one');
  share.addEventListener('click', async () => {
    const text = `I escaped the Roach Motel in ${time(me.total)}. Checking in took one click. ${location.origin}`;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text }); await navigator.clipboard.writeText(text); share.textContent = 'Copied'; } catch (x) { if (x.name !== 'AbortError') share.textContent = "Couldn't copy"; }
  });
  real.href = '#desk';
  real.addEventListener('click', (e) => { e.preventDefault(); out(); $('desk').scrollIntoView(); });
  acts.append(share, real);
  txt.append(acts);

  const rec = el('div', 'receipt');
  rec.append(el('h3', '', 'Roach Motel'));
  const row = (a, b, cls = '') => { const d = el('div', cls); d.append(el('span', '', a), el('span', '', b)); rec.append(d); };
  ROOMS.forEach((r, i) => row(`${r.n}  ${r.name}`, time(me.times[i])));
  row('Time to leave', time(me.total), 'sum');
  row('Pretend bill', money(me.cents));
  box.append(txt, rec);
  stage.replaceChildren(box);
  inside.scrollTop = 0;
  h.focus();
}

function out() {
  const from = S?.from;
  S?.leave?.();
  S = null;
  stage.className = 'stage';
  stage.replaceChildren();
  inside.hidden = true;
  outside.inert = false;
  document.body.classList.remove('in');
  $('quit').textContent = 'Climb out of the window';
  from?.focus({ preventScroll: true });
}
$('checkin').addEventListener('click', checkIn);
$('checkin2').addEventListener('click', checkIn);
$('quit').addEventListener('click', out); // our own exit always works

/* ---------- Guest book ---------- */
function board(b) {
  const list = $('board');
  if (!b.top.length) return list.replaceChildren(el('li', 'none', 'No one has escaped yet. The first name in the book could be yours.'));
  list.replaceChildren(...b.top.map((x, i) => { const li = el('li'); li.append(el('span', '', i + 1), el('span', '', x.name), el('span', '', time(x.ms))); return li; }));
}
fetch('/api/board').then((r) => r.json()).then(board).catch(() => $('board').replaceChildren(el('li', 'none', 'The guest book is locked in a drawer. Try again later.')));

/* ---------- Front desk ---------- */
const fields = (f) => Object.fromEntries(new FormData(f));
async function submit(f, fn) {
  const err = f.querySelector('.err'), b = f.querySelector('.btn');
  err.textContent = '';
  b.disabled = true;
  try { await fn(); } catch (e) { err.textContent = e instanceof TypeError ? "We can't reach the server. Try again in a moment." : e.message; }
  b.disabled = false;
}
const pad = (n) => String(n).padStart(2, '0'), d = new Date(), today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
$('letter').elements.started.max = today;
$('wake').elements.ends.min = today;

$('letter').addEventListener('submit', (e) => {
  e.preventDefault();
  submit(e.target, async () => {
    const r = await post('/api/letter', fields(e.target));
    $('subj').textContent = r.subject;
    $('body').textContent = r.body;
    $('mailto').href = `mailto:?subject=${encodeURIComponent(r.subject)}&body=${encodeURIComponent(r.body)}`;
    $('letterout').hidden = false;
    $('letterout').scrollIntoView({ block: 'nearest' });
  });
});
$('copyletter').addEventListener('click', async () => {
  const b = $('copyletter');
  try { await navigator.clipboard.writeText(`${$('subj').textContent}\n\n${$('body').textContent}`); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('body')); b.textContent = 'Selected. Press Ctrl+C'; }
  setTimeout(() => { b.textContent = 'Copy letter'; }, 2200);
});
$('wake').addEventListener('submit', (e) => {
  e.preventDefault();
  submit(e.target, async () => {
    const { ics } = await post('/api/wakeup', fields(e.target));
    const a = el('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'wake-up-call.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
});
