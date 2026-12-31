export interface Availability { slots: string[]; minutes: number }
export interface BookingRequest { start: string; name: string; email: string; topic: string }
export interface TimeFilter { from?: string; to?: string; partOfDay?: 'morning' | 'afternoon' }

async function call<I, O>(name: string, data: I): Promise<O> {
  const [{ httpsCallable }, { functions }] = await Promise.all([import('firebase/functions'), import('../firebase')]);
  return (await httpsCallable<I, O>(functions, name, { timeout: 20_000 })(data)).data;
}

export const getAvailability = () => call<object, Availability>('availability', {});
export const bookMeeting = (r: BookingRequest) => call<BookingRequest, { start: string; end: string }>('book', r);

/** Messages our functions wrote for people carry one of these codes. Anything else is technical noise. */
export function problemText(err: unknown): string | null {
  const { code, message } = (err ?? {}) as { code?: string; message?: string };
  const ours = ['functions/invalid-argument', 'functions/already-exists', 'functions/resource-exhausted'];
  return code && ours.includes(code) && message ? message : null;
}

export const visitorZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Local calendar day as YYYY-MM-DD, in the visitor's own zone. */
export function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function filterSlots(slots: string[], f: TimeFilter = {}): string[] {
  return slots.filter((s) => {
    const day = dayKey(s);
    const hour = new Date(s).getHours();
    if (f.from && day < f.from) return false;
    if (f.to && day > f.to) return false;
    if (f.partOfDay === 'morning' && hour >= 12) return false;
    if (f.partOfDay === 'afternoon' && hour < 12) return false;
    return true;
  });
}

export function groupByDay(slots: string[]): [string, string[]][] {
  const days = new Map<string, string[]>();
  for (const s of slots) days.set(dayKey(s), [...(days.get(dayKey(s)) ?? []), s]);
  return [...days];
}

export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const formatDay = (iso: string) => new Date(iso).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');

export function googleCalendarUrl(start: string, end: string): string {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: 'Meeting with Kelsey Stephenson', dates: `${stamp(start)}/${stamp(end)}` });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function icsUrl(start: string, end: string): string {
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kelseysinclaire.com//EN', 'BEGIN:VEVENT',
    `UID:${stamp(start)}@kelseysinclaire.com`, `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, 'SUMMARY:Meeting with Kelsey Stephenson', 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}
