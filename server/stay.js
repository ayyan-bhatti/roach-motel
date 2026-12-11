// A guest's stay. The server holds the stopwatch, so the leaderboard can't be won from the browser console.
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { HttpError } from './http.js';

export const ROOMS = 6;
const MIN_ROOM = 1500, TTL = 2 * 3600_000, MAX_GUESTS = 5000;
// Three-letter names we'd rather not print on the wall
const RUDE = new Set(['ASS', 'CUM', 'FAG', 'FUK', 'FUC', 'FUX', 'GAY', 'JEW', 'KKK', 'KYS', 'NIG', 'NGR', 'NGA', 'PIS', 'POO', 'SEX', 'TIT', 'VAG', 'WTF', 'DIK', 'COK', 'CNT', 'SHT', 'SUK', 'FCK', 'FKU', 'RAP', 'PEE', 'HOE']);

export function openHotel(file, clock = Date.now) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS stays (id INTEGER PRIMARY KEY, name TEXT NOT NULL, ms INTEGER NOT NULL, at INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS by_time ON stays (ms);');
  const add = db.prepare('INSERT INTO stays (name, ms, at) VALUES (?, ?, ?)');
  const top = db.prepare('SELECT name, ms FROM stays ORDER BY ms, id LIMIT 10');
  const ahead = db.prepare('SELECT COUNT(*) AS n FROM stays WHERE ms < ?');
  const total = db.prepare('SELECT COUNT(*) AS n FROM stays');
  const guests = new Map();

  const find = (id) => {
    const g = guests.get(id);
    if (!g || clock() - g.seen > TTL) throw new HttpError(410, "We've lost your booking. Check in again.");
    g.seen = clock();
    return g;
  };
  return {
    checkIn() {
      const now = clock();
      for (const [k, g] of guests) { if (now - g.seen > TTL) guests.delete(k); }
      if (guests.size >= MAX_GUESTS) guests.delete(guests.keys().next().value);
      const id = randomUUID();
      guests.set(id, { done: 0, ms: 0, entered: 0, seen: now });
      return { id };
    },
    enter(id, room) {
      const g = find(id);
      if (room !== g.done || g.entered) throw new HttpError(409, 'That room is not open to you.');
      g.entered = clock();
      return { ok: true };
    },
    leave(id, room) {
      const g = find(id);
      if (room !== g.done || !g.entered) throw new HttpError(409, 'You were not in that room.');
      const ms = clock() - g.entered;
      if (ms < MIN_ROOM) throw new HttpError(400, 'No one leaves that fast.');
      g.ms += ms; g.done++; g.entered = 0;
      return { ms, total: g.ms, rank: g.done === ROOMS ? ahead.get(g.ms).n + 1 : null };
    },
    sign(id, name) {
      const g = find(id);
      if (g.done !== ROOMS) throw new HttpError(409, 'You have not checked out yet.');
      const n = String(name ?? '').toUpperCase();
      if (!/^[A-Z]{3}$/.test(n) || RUDE.has(n)) throw new HttpError(400, 'Pick three letters. Nice ones.');
      guests.delete(id);
      add.run(n, g.ms, clock());
      return { board: this.board() };
    },
    board() { return { top: top.all().map((x) => ({ name: x.name, ms: x.ms })), total: total.get().n }; },
    close() { db.close(); },
  };
}
