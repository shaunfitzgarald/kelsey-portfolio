import test from 'node:test';
import assert from 'node:assert/strict';
import { openSlots, parseBooking, zonedTime, RULES } from './slots.js';

const LA = 'America/Los_Angeles';
const hour = (iso) => Number(new Intl.DateTimeFormat('en-US', { timeZone: LA, hour: 'numeric', hourCycle: 'h23' }).format(new Date(iso)));

test('zonedTime handles winter and summer offsets', () => {
  assert.equal(zonedTime(LA, 2027, 1, 5, 540).toISOString(), '2027-01-05T17:00:00.000Z');
  assert.equal(zonedTime(LA, 2027, 7, 6, 540).toISOString(), '2027-07-06T16:00:00.000Z');
});

test('slots stay in working hours across the March clock change', () => {
  const slots = openSlots(new Date('2027-03-08T18:00:00Z'), []);
  assert.ok(slots.length > 100);
  for (const s of slots) {
    assert.ok(hour(s) >= RULES.startHour && hour(s) < RULES.endHour, s);
    const wd = new Intl.DateTimeFormat('en-US', { timeZone: LA, weekday: 'short' }).format(new Date(s));
    assert.ok(!['Sat', 'Sun'].includes(wd));
  }
});

test('gives at least 24 hours notice', () => {
  const now = new Date('2027-01-05T18:10:00Z');
  assert.ok(openSlots(now, []).every((s) => new Date(s) - now >= 24 * 3600e3));
});

test('removes busy time plus the buffer on both sides', () => {
  const slots = openSlots(new Date('2027-01-04T18:00:00Z'), [{ start: '2027-01-06T18:00:00Z', end: '2027-01-06T18:30:00Z' }]);
  assert.ok(slots.includes('2027-01-06T17:00:00.000Z'));
  for (const t of ['17:30', '18:00', '18:30']) assert.ok(!slots.includes(`2027-01-06T${t}:00.000Z`), t);
  assert.ok(slots.includes('2027-01-06T19:00:00.000Z'));
});

test('parseBooking validates and cleans', () => {
  const start = '2027-01-06T19:00:00.000Z';
  assert.match(parseBooking({ start, email: 'a@b.co' }).problem, /name/);
  assert.match(parseBooking({ start, name: 'A', email: 'nope' }).problem, /email/);
  assert.match(parseBooking({ name: 'A', email: 'a@b.co', start: 'soon' }).problem, /time/);
  assert.match(parseBooking(undefined).problem, /name/);
  assert.deepEqual(parseBooking({ start, name: ' Ana\u0000 ', email: 'ANA@B.co', topic: 'x'.repeat(900) }), {
    start, name: 'Ana', email: 'ana@b.co', topic: 'x'.repeat(600),
  });
});
