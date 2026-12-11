import test from 'node:test';
import assert from 'node:assert/strict';
import { openHotel, ROOMS } from '../server/stay.js';
import { letter, wakeup } from '../server/letters.js';

function hotel() { let t = 1e6; const h = openHotel(':memory:', () => t); return { h, wait: (ms) => { t += ms; } }; }
const status = (s) => (e) => e.status === s;

test('a full stay: only time inside rooms counts', () => {
  const { h, wait } = hotel(), { id } = h.checkIn();
  let last;
  for (let r = 0; r < ROOMS; r++) { h.enter(id, r); wait(5000); last = h.leave(id, r); wait(60000); }
  assert.equal(last.total, ROOMS * 5000);
  assert.equal(last.rank, 1);
  assert.deepEqual(h.sign(id, 'abc').board.top, [{ name: 'ABC', ms: ROOMS * 5000 }]);
});
test("you can't skip rooms, leave twice, or leave instantly", () => {
  const { h, wait } = hotel(), { id } = h.checkIn();
  assert.throws(() => h.enter(id, 3), status(409));
  assert.throws(() => h.leave(id, 0), status(409));
  h.enter(id, 0);
  assert.throws(() => h.leave(id, 0), status(400));
  assert.throws(() => h.enter(id, 0), status(409)); // re-entering would reset the clock
  wait(2000); h.leave(id, 0);
  assert.throws(() => h.leave(id, 0), status(409));
  assert.throws(() => h.sign(id, 'ABC'), status(409));
});
test('one stay signs once, with a decent name', () => {
  const { h, wait } = hotel(), { id } = h.checkIn();
  for (let r = 0; r < ROOMS; r++) { h.enter(id, r); wait(2000); h.leave(id, r); }
  for (const n of ['AB', 'ABCD', '<b>', 'KKK', null, {}]) assert.throws(() => h.sign(id, n), status(400));
  h.sign(id, 'OKA');
  assert.throws(() => h.sign(id, 'OKA'), status(410));
});
test('unknown and expired guests are turned away', () => {
  const { h, wait } = hotel(), { id } = h.checkIn();
  assert.throws(() => h.enter('nope', 0), status(410));
  wait(3 * 3600_000);
  assert.throws(() => h.enter(id, 0), status(410));
});

const now = Date.UTC(2026, 11, 11);
test('letters cite the right law for the place and the date', () => {
  assert.match(letter({ service: 'GymCo', region: 'us' }, now).body, /15 U\.S\.C\. § 8403/);
  assert.match(letter({ service: 'GymCo', region: 'eu', started: '2026-12-05' }, now).body, /2011\/83\/EU/);
  assert.match(letter({ service: 'GymCo', region: 'eu', started: '2026-01-05' }, now).body, /2005\/29\/EC/);
  assert.match(letter({ service: 'GymCo', region: 'uk', started: '2027-01-05' }, now).body, /2024/); // a future date is not "recent"
  assert.doesNotMatch(letter({ service: 'GymCo', region: '__proto__' }, now).body, /undefined/);
  assert.throws(() => letter({ service: '  ' }), status(400));
});
test('subject lines cannot be injected into', () => assert.doesNotMatch(letter({ service: 'X\r\nBcc: a@b.c' }).subject, /[\r\n]/));
test('reminders land two days early, or today', () => {
  assert.match(wakeup({ service: 'TV', ends: '2026-12-20' }, now), /DTSTART;VALUE=DATE:20261218/);
  assert.match(wakeup({ service: 'TV', ends: '2026-12-12' }, now), /DTSTART;VALUE=DATE:20261211/);
  assert.throws(() => wakeup({ service: 'TV', ends: '2026-12-01' }, now), status(400));
  assert.throws(() => wakeup({ service: 'TV', ends: '2026-02-31' }, now), status(400));
});
test('calendar text is escaped and folded', () => {
  const out = wakeup({ service: 'A;B,C\nEND:VEVENT', ends: '2026-12-20' }, now);
  assert.equal(out.match(/^END:VEVENT/gm).length, 1);
  for (const l of out.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75);
});
