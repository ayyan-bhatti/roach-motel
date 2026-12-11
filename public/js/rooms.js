// Six rooms, six dark patterns. Each is (stage, api) => cleanup. api = { win, fine(why), say(text) }.
export const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const heading = (text) => { const h = el('h2', '', text); h.tabIndex = -1; return h; };
const button = (text, cls, on) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', on); return b; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function guilt(stage, api) {
  const steps = [
    { h: 'Leaving so soon?', p: "You've only been here nine seconds. We made the bed and everything.", yes: 'Stay and be happy', no: 'No thanks, I enjoy being alone' },
    { h: 'Do you want to cancel?', p: 'Think carefully before you answer.', yes: 'Cancel', no: 'Continue', trick: true },
    { h: 'Meet Gary.', p: "Gary is a roach. He has 400 children, and they've all learned your name. If you go, he'll have to tell them why.", yes: 'Comfort Gary', no: 'Disappoint 400 children' },
  ];
  const show = (i) => {
    const s = steps[i], q = el('div', 'q'), ask = el('div', 'ask'), h = heading(s.h);
    const stay = () => { api.fine(s.trick ? 'You cancelled the cancelling.' : "Lovely! You're staying."); show(0); };
    const go = () => (i + 1 < steps.length ? show(i + 1) : api.win());
    ask.append(button(s.yes, 'btn big', stay), button(s.no, 'meek', go));
    q.append(h, el('p', '', s.p), ask);
    stage.replaceChildren(q);
    h.focus();
  };
  show(0);
}

function runaway(stage, api) {
  stage.classList.add('room2');
  const q = el('div', 'q'), h = heading('Just press cancel.');
  q.append(h, el('p', '', "It's right there. We can't think why people say it's hard to find."));
  const b = button('Cancel', 'btn flee', () => { if (stamina <= 0) api.win(); else dodge(); });
  let stamina = 9, busy = false;
  const put = (x, y) => { b.style.left = `${x}px`; b.style.top = `${y}px`; };
  const dodge = (px, py) => {
    if (busy || stamina <= 0) return;
    busy = true;
    stamina--;
    const W = stage.clientWidth - b.offsetWidth - 24, H = stage.clientHeight - b.offsetHeight - 24;
    let x, y, tries = 0;
    do { x = 24 + Math.random() * (W - 24); y = 24 + Math.random() * (H - 24); } while (px != null && tries++ < 20 && Math.hypot(x - px, y - py) < 260);
    put(x, y);
    if (stamina === 0) { b.classList.add('tired'); b.textContent = 'Cancel (out of breath)'; api.say('The button is tired. Press it now.'); }
    setTimeout(() => { busy = false; }, 260);
  };
  const near = (e) => {
    const r = b.getBoundingClientRect(), o = stage.getBoundingClientRect();
    const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
    if (e.pointerType !== 'touch' && Math.hypot(dx, dy) < 60) dodge(e.clientX - o.left, e.clientY - o.top);
  };
  stage.addEventListener('pointermove', near);
  stage.replaceChildren(q, b);
  put(stage.clientWidth / 2 - b.offsetWidth / 2, stage.clientHeight * .6);
  h.focus();
  return () => { stage.removeEventListener('pointermove', near); stage.classList.remove('room2'); };
}

function negative(stage, api) {
  // want = the switch position that gets you out
  const rows = [["Don't stop sending me emails", false], ["Opt out of not being phoned", false], ["Please don't not cancel my stay", true], ['Stop us from charging your card', true], ["I'd rather not leave less often", true]];
  // "Rather not leave less often" = wants to leave just as often, so on.
  const state = rows.map(([, want]) => !want);
  const q = el('div', 'q'), h = heading('Your preferences.'), list = el('div', 'toggles');
  rows.forEach(([text], i) => {
    const b = button('', 'tg', () => { state[i] = !state[i]; b.setAttribute('aria-checked', state[i]); });
    b.role = 'switch';
    b.setAttribute('aria-checked', state[i]);
    b.append(el('span', '', text), el('span', 'sw'));
    list.append(b);
  });
  const p = el('p', '', 'You want to leave, and never hear from us again. Set these so we understand.');
  q.append(h, p, list, button('Save my preferences', 'btn', () => {
    const right = rows.filter(([, w], i) => w === state[i]).length;
    if (right === rows.length) return api.win();
    api.fine(`${right} of 5 say what you think they say.`);
    p.textContent = `${right} of 5 say what you think they say. We won't tell you which.`;
    list.classList.remove('shake'); void list.offsetWidth; list.classList.add('shake');
  }));
  stage.replaceChildren(q);
  h.focus();
}

function hold(stage, api) {
  stage.classList.add('room4');
  const q = el('div', 'q'), h = heading('To cancel, please call.'), phone = el('div', 'phone'), screen = el('div', 'screen'), line = el('div', ''), wait = el('div', 'wait'), bar = el('i'), keys = el('div', 'keys');
  q.append(h, el('p', '', 'Our lines are open from 4:02 to 4:06, on days we feel like it. Listen carefully, because our options have changed.'));
  wait.append(bar);
  screen.append(line, wait);
  phone.append(screen, keys);
  stage.replaceChildren(q, phone);
  let menu = 0, timer, raf;
  // ms: how long you have. onKey / onTime decide what happens.
  const menus = [
    { text: 'For more rooms, press 1. For bigger rooms, press 2. To hear about roaches, press 3. To leave, say nothing at all.', ms: 6000, key: () => bad('You have chosen more rooms. Starting again.'), time: () => go(1) },
    { text: 'Thank you for your patience. To continue, press the number of letters in the word "cancel".', ms: 9000, key: (k) => (k === '6' ? go(2) : bad('Wrong. Starting again.')), time: () => bad('Are you there? Starting again.') },
    { text: 'You are third in the queue. Press # now to keep your place.', ms: 4000, key: (k) => (k === '#' ? go(3) : bad('You lost your place.')), time: () => bad('You lost your place.') },
    { text: 'You are first in the queue. Please do not press anything.', ms: 4500, key: () => bad('We asked you not to do that.'), time: () => go(4) },
    { text: 'You are first in the queue, again. Press # to keep your place.', ms: 3500, key: (k) => (k === '#' ? api.win() : bad('You lost your place.')), time: () => bad('You lost your place.') },
  ];
  const go = (i) => {
    menu = i;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    const m = menus[i], t0 = performance.now();
    line.textContent = m.text;
    api.say(m.text);
    const f = (now) => { bar.style.width = `${Math.min(100, (now - t0) / m.ms * 100)}%`; raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    timer = setTimeout(m.time, m.ms);
  };
  const bad = (why) => { api.fine(why); clearTimeout(timer); cancelAnimationFrame(raf); bar.style.width = 0; line.textContent = why; timer = setTimeout(() => go(0), 1600); menu = -1; };
  const press = (k) => { if (menu >= 0) menus[menu].key(k); };
  for (const k of '123456789*0#') keys.append(button(k, '', () => press(k)));
  const onKey = (e) => { if (/^[0-9#*]$/.test(e.key)) press(e.key); };
  addEventListener('keydown', onKey);
  h.focus();
  go(0);
  return () => { clearTimeout(timer); cancelAnimationFrame(raf); removeEventListener('keydown', onKey); stage.classList.remove('room4'); };
}

function popups(stage, api) {
  const ads = shuffle([['Wait!', 'Get 2% off the room you are trying to leave.', 'Yes please'], ['Last chance!', 'Only 1 chance left. 212 people are looking at this pop-up.', 'Claim it'], ['Enjoying the pop-ups?', 'Rate them five stars.', 'Five stars'], ['We use cookies', 'So do the roaches. They are under the bed.', 'Accept all crumbs'], ['Get our app', "It's this, but smaller.", 'Install'], ["You've won!", 'A longer stay.', 'Collect prize'], ['Allow alerts?', "We'd like to buzz you at 4am.", 'Allow']]);
  const spots = [{ top: '8px', right: '10px' }, { top: '8px', left: '10px' }, { bottom: '-34px', right: '4px' }, { bottom: '8px', left: '50%' }];
  const q = el('div', 'q'), h = heading('One moment.');
  q.append(h, el('p', '', "We're just getting your bill. Please close anything that's in the way."));
  stage.replaceChildren(q);
  let open = 0, extra = 0, n = 0;
  const ticks = [];
  const spawn = (ad) => {
    open++;
    const p = el('div', 'pop'), w = Math.min(330, stage.clientWidth * .84);
    p.style.left = `${12 + Math.random() * Math.max(0, stage.clientWidth - w - 24)}px`;
    p.style.top = `${12 + Math.random() * Math.max(0, stage.clientHeight - 270)}px`;
    p.style.animationDelay = `${(n++ % 7) * 90}ms`;
    const title = el('h3', '', ad[0]);
    p.append(title, el('p', '', ad[1]));
    if (ad[0] === 'Last chance!') {
      const t = el('p', 'tick', 'Offer ends in 00:05');
      let s = 5;
      ticks.push(setInterval(() => { s = s ? s - 1 : 5; t.textContent = `Offer ends in 00:0${s}`; }, 1000)); // it always starts again
      p.append(t);
    }
    p.append(button(ad[2], 'yes', () => {
      api.fine('You accepted an offer.');
      if (extra < 4) { extra++; spawn(['Great choice!', 'People who liked that also liked this.', 'More']); }
      shut(p);
    }));
    const x = button('×', 'x', () => shut(p));
    x.setAttribute('aria-label', `Close: ${ad[0]}`);
    Object.assign(x.style, spots[n % spots.length]);
    p.append(x);
    stage.append(p);
  };
  const shut = (p) => { p.remove(); if (--open === 0) api.win(); };
  ads.forEach(spawn);
  h.focus();
  return () => ticks.forEach(clearInterval);
}

function slider(stage, api) {
  const pin = 1000 + Math.floor(Math.random() * 8999);
  const q = el('div', 'q'), h = heading('Last step, we promise.'), num = el('div', 'dialnum', '0'), box = el('div', 'slide'), r = el('input'), n = el('div', 'nudge');
  q.append(h, el('p', '', `For your security, enter your cancellation number, ${pin}, using our award-winning slider.`));
  Object.assign(r, { type: 'range', min: 0, max: 9999, value: 0 });
  r.setAttribute('aria-label', `Cancellation number. Set it to ${pin}.`);
  const set = (v) => { r.value = v; num.textContent = r.value; };
  r.addEventListener('input', () => set(r.value));
  for (const d of [-10, -1, 1, 10]) n.append(button(d > 0 ? `+${d}` : `−${-d}`, '', () => set(+r.value + d)));
  box.append(r, n);
  q.append(num, box, button('Let me out', 'btn', () => {
    if (+r.value === pin) return api.win();
    api.fine('So close. Or not. We reset it for you.');
    set(0);
  }));
  stage.replaceChildren(q);
  h.focus();
}

export const ROOMS = [
  { n: 101, name: 'The guilt trip', play: guilt, pattern: 'Confirmshaming', what: 'The polite "no" gets swapped for something you would be embarrassed to say out loud, so that staying feels kinder than leaving.', beat: 'Ignore the mood and read the verbs. Find the button that does what you came for, however sad it sounds.' },
  { n: 102, name: 'The runaway', play: runaway, pattern: 'Obstruction', what: "The button exists, and it's very hard to reach. It's hidden in settings, shown only on a computer, or buried six menus down.", beat: 'Search the web for "cancel" plus the company name. The direct link is usually there, and it skips the maze.' },
  { n: 103, name: 'The double negative', play: negative, pattern: 'Trick wording', what: 'Questions are written so that the obvious answer is the wrong one. Tired people get it wrong, and wrong answers pay.', beat: "Rewrite each line in your head as \"they will\" or \"they won't\". Then flip the switch." },
  { n: 104, name: 'The hold line', play: hold, pattern: 'The roach motel', what: 'Signing up took a click. Leaving takes a phone call, during office hours, to someone paid to talk you out of it.', beat: 'Put it in writing. A dated email is proof you asked, and your bank will want to see it if they charge you again.' },
  { n: 105, name: 'The pop-ups', play: popups, pattern: 'Nagging and false urgency', what: "Timers that restart, crowds that don't exist, and one more offer, always one more offer. It wears you down on purpose.", beat: 'Refresh the page. If the countdown starts again, it was never real.' },
  { n: 106, name: 'The last form', play: slider, pattern: 'Sludge', what: 'Nothing is refused. It is just slow, fiddly, and easy to get wrong, until giving up feels like your own idea.', beat: 'Take a screenshot of each step. If the form "fails", you have evidence, and you can dispute the charge.' },
];
