import path from 'node:path';
import { createServer, listen } from './http.js';
import { openHotel } from './stay.js';
import { letter, wakeup } from './letters.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const hotel = openHotel(process.env.DB || path.join(ROOT, 'data/motel.db'));

const routes = {
  'POST /api/check-in': () => hotel.checkIn(),
  'POST /api/enter': ({ body }) => hotel.enter(body.id, body.room),
  'POST /api/leave': ({ body }) => hotel.leave(body.id, body.room),
  'POST /api/sign': ({ body }) => hotel.sign(body.id, body.name),
  'GET /api/board': () => hotel.board(),
  'POST /api/letter': ({ body }) => letter(body),
  'POST /api/wakeup': ({ body }) => ({ ics: wakeup(body) }),
};

listen(createServer({ routes, mounts: { '/': path.join(ROOT, 'public') }, bodyLimit: 8192 }), 'Roach Motel', 4103);
