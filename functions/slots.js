/** Kelsey's meeting rules. Change them here. Times are in her own time zone. */
export const RULES = {
  timeZone: 'America/Los_Angeles',
  weekdays: [1, 2, 3, 4, 5], // Monday to Friday
  startHour: 9,
  endHour: 16,
  minutes: 30,
  bufferMinutes: 15,
  noticeHours: 24,
  daysAhead: 21,
};

const MIN = 60_000;

function partsIn(timeZone, date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(date);
  return Object.fromEntries(parts.filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)]));
}

/** Wall-clock time in a zone to a real instant, correct across daylight saving. */
export function zonedTime(timeZone, y, m, d, minutes) {
  const target = Date.UTC(y, m - 1, d, 0, minutes);
  let guess = target;
  for (let i = 0; i < 2; i++) {
    const p = partsIn(timeZone, new Date(guess));
    guess += target - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  }
  return new Date(guess);
}

/**
 * @param {Date} now
 * @param {{start: Date|string, end: Date|string}[]} busy
 * @returns {string[]} open start times, ISO 8601 UTC
 */
export function openSlots(now, busy, rules = RULES) {
  const blocks = busy.map((b) => [
    new Date(b.start).getTime() - rules.bufferMinutes * MIN,
    new Date(b.end).getTime() + rules.bufferMinutes * MIN,
  ]);
  const earliest = now.getTime() + rules.noticeHours * 60 * MIN;
  const today = partsIn(rules.timeZone, now);
  const slots = [];
  for (let i = 0; i <= rules.daysAhead; i++) {
    const day = new Date(Date.UTC(today.year, today.month - 1, today.day + i));
    if (!rules.weekdays.includes(day.getUTCDay())) continue;
    for (let m = rules.startHour * 60; m + rules.minutes <= rules.endHour * 60; m += rules.minutes) {
      const start = zonedTime(rules.timeZone, day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), m).getTime();
      const end = start + rules.minutes * MIN;
      if (start < earliest) continue;
      if (blocks.some(([from, to]) => start < to && end > from)) continue;
      slots.push(new Date(start).toISOString());
    }
  }
  return slots;
}

const clean = (v, max) =>
  // eslint-disable-next-line no-control-regex
  typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';

/** @returns {{start:string,name:string,email:string,topic:string}|{problem:string}} */
export function parseBooking(data) {
  const name = clean(data?.name, 80).replace(/\n/g, ' ');
  const email = clean(data?.email, 160).toLowerCase();
  const topic = clean(data?.topic, 600);
  const at = new Date(typeof data?.start === 'string' ? data.start : NaN);
  if (!name) return { problem: 'Enter your name.' };
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email)) return { problem: 'Enter an email address like name@company.com.' };
  if (Number.isNaN(at.getTime())) return { problem: 'Choose a time.' };
  return { start: at.toISOString(), name, email, topic };
}
