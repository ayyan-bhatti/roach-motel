// The front desk: cancellation letters and calendar reminders.
import { HttpError } from './http.js';

const clean = (v, max) => String(v ?? '').replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').trim().slice(0, max);
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;

const LAW = {
  us: () => "Under the Restore Online Shoppers' Confidence Act (15 U.S.C. § 8403), a company that charges customers on a recurring basis must give them a simple way to stop those charges. Please treat this message as that request.",
  eu: (fresh) => (fresh ? 'I signed up within the last 14 days, so I am also using my right of withdrawal under Article 9 of Directive 2011/83/EU. Please refund what I have paid.' : 'Under Article 9 of the Unfair Commercial Practices Directive (2005/29/EC), putting onerous or disproportionate barriers in the way of ending a contract is an aggressive commercial practice.'),
  uk: (fresh) => (fresh ? 'I signed up within the last 14 days, so I am also using my right to cancel under the Consumer Contracts Regulations 2013. Please refund what I have paid.' : 'Putting onerous or disproportionate barriers in the way of ending a contract is an unfair commercial practice under Part 4 of the Digital Markets, Competition and Consumers Act 2024.'),
  other: () => 'Please treat this message as full notice to cancel. I do not agree to any further charges.',
};

export function letter(input, now = Date.now()) {
  const service = clean(input.service, 60), name = clean(input.name, 60), ref = clean(input.ref, 60);
  if (!service) throw new HttpError(400, 'Which subscription are you cancelling?');
  const region = Object.hasOwn(LAW, input.region) ? input.region : 'other';
  const age = isDate(input.started) ? Math.floor((now - Date.parse(input.started)) / 86400000) : null;
  const fresh = age !== null && age >= 0 && age <= 14;
  const lines = [
    'Hello,',
    `Please cancel my ${service} subscription today and turn off automatic renewal.${ref ? ` My account is ${ref}.` : ''}`,
    LAW[region](fresh),
    'Please confirm by email that it is cancelled, the date it ends, and that you will not charge me again. I withdraw permission to charge any payment method you have saved. If another payment is taken, I will dispute it with my bank.',
    "I have made my decision, so there's no need to send me offers or ask me to call.",
    `Thank you${name ? `,\n${name}` : ''}`,
  ];
  return { subject: `Cancel my ${service} subscription`, body: lines.join('\n\n') };
}

const ics = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
/** RFC 5545 lines are folded at 75 octets. */
function fold(line) {
  let out = '', n = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (n + b > 73) { out += '\r\n '; n = 1; }
    out += ch; n += b;
  }
  return out;
}

export function wakeup({ service, ends }, now = Date.now()) {
  const what = clean(service, 60);
  if (!what) throw new HttpError(400, 'Which free trial is it?');
  if (!isDate(ends || '')) throw new HttpError(400, 'When does the trial end?');
  const end = Date.parse(ends), today = Date.parse(new Date(now).toISOString().slice(0, 10));
  if (end < today) throw new HttpError(400, 'That trial has already ended. Write a cancellation letter instead.');
  // Two days early, or today if it is closer than that.
  const day = Math.max(today, end - 2 * 86400000), d = (t) => new Date(t).toISOString().slice(0, 10).replaceAll('-', '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Roach Motel//Wake-up call//EN', 'BEGIN:VEVENT', `UID:${crypto.randomUUID()}@roach-motel`,
    `DTSTAMP:${new Date(now).toISOString().replace(/[-:]|\.\d{3}/g, '')}`, `DTSTART;VALUE=DATE:${d(day)}`, `DTEND;VALUE=DATE:${d(day + 86400000)}`,
    `SUMMARY:${ics(`Cancel ${what}`)}`, `DESCRIPTION:${ics(`Your free trial ends on ${ends}. Cancel now and you won't be charged.`)}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ics(`Cancel ${what}`)}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
