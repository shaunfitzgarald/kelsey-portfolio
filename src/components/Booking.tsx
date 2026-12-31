import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  bookMeeting, filterSlots, formatDay, formatTime, getAvailability, googleCalendarUrl, groupByDay, icsUrl, problemText,
  visitorZone, type TimeFilter,
} from '../booking/api';
import { profile } from '../content/profile';

type Load = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; slots: string[]; minutes: number };

export function Booking({ filter }: { filter?: TimeFilter }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [showAll, setShowAll] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');
  const [done, setDone] = useState<{ start: string; end: string; email: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  useEffect(() => {
    let gone = false;
    getAvailability().then(
      (a) => { if (!gone) setLoad({ state: 'ready', ...a }); },
      () => { if (!gone) setLoad({ state: 'failed' }); },
    );
    return () => { gone = true; };
  }, [attempt]);

  useEffect(() => { if (done) doneRef.current?.focus(); }, [done]);
  useEffect(() => {
    if (slot) formRef.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
    if (slot) formRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [slot]);

  const all = load.state === 'ready' ? load.slots : [];
  const matching = useMemo(() => filterSlots(all, filter), [all, filter]);
  const narrowed = matching.length > 0 && matching.length < all.length && !showAll;
  const days = useMemo(() => groupByDay(narrowed ? matching : all), [narrowed, matching, all]);
  const current = days.find(([d]) => d === day) ?? days[0];

  if (done) {
    return (
      <div className="booking booked">
        <h3 ref={doneRef} tabIndex={-1}>You’re meeting Kelsey</h3>
        <p className="booked-time">{formatDay(done.start)}, {formatTime(done.start)}</p>
        <p>It’s on Kelsey’s calendar. She’ll send the call link to {done.email}.</p>
        <p className="booked-links">
          <a className="button" href={googleCalendarUrl(done.start, done.end)} target="_blank" rel="noreferrer">Add to Google Calendar</a>
          <a className="button quiet" href={icsUrl(done.start, done.end)} download="meeting-with-kelsey.ics">Download for Apple or Outlook</a>
        </p>
      </div>
    );
  }

  if (load.state === 'loading') return <div className="booking"><p role="status">Checking Kelsey’s calendar…</p></div>;

  if (load.state === 'failed' || !current) {
    return (
      <div className="booking">
        <p role="status">
          {load.state === 'failed' ? 'Kelsey’s calendar didn’t load.' : 'Kelsey has no open times in the next three weeks.'}{' '}
          Email her at <a href={`mailto:${profile.email}?subject=Meeting%20request`}>{profile.email}</a> with a few times that suit you.
        </p>
        {load.state === 'failed' && (
          <button type="button" className="button quiet" onClick={() => { setLoad({ state: 'loading' }); setAttempt(attempt + 1); }}>
            Load the calendar again
          </button>
        )}
      </div>
    );
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot || sending) return;
    const data = new FormData(e.currentTarget);
    const email = String(data.get('email')).trim();
    setSending(true);
    setProblem('');
    try {
      const booked = await bookMeeting({ start: slot, name: String(data.get('name')), email, topic: String(data.get('topic')) });
      setDone({ ...booked, email });
    } catch (err) {
      setProblem(problemText(err) ?? `The meeting wasn’t booked. Try again, or email ${profile.email}.`);
      if ((err as { code?: string }).code === 'functions/already-exists') {
        setSlot(null);
        setAttempt(attempt + 1);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="booking">
      <div className="days" role="group" aria-label="Day">
        {days.map(([key, slots]) => {
          const d = new Date(slots[0]);
          return (
            <button
              key={key} type="button" className="day" aria-pressed={key === current[0]} aria-label={formatDay(slots[0])}
              onClick={() => { setDay(key); setSlot(null); }}
            >
              <span>{d.toLocaleDateString([], { weekday: 'short' })}</span>
              <b>{d.getDate()}</b>
              <span>{d.toLocaleDateString([], { month: 'short' })}</span>
            </button>
          );
        })}
      </div>
      <div className="times" role="group" aria-label={`Times on ${formatDay(current[1][0])}`}>
        {current[1].map((s) => (
          <button key={s} type="button" className="time" aria-pressed={s === slot} onClick={() => { setSlot(s); setProblem(''); }}>
            {formatTime(s)}
          </button>
        ))}
      </div>
      <p className="zone">
        {load.minutes} minutes, shown in your time zone ({visitorZone.replaceAll('_', ' ')}).
        {narrowed && <> <button type="button" className="link" onClick={() => setShowAll(true)}>Show all times</button></>}
      </p>
      {slot && (
        <form ref={formRef} onSubmit={submit}>
          <label htmlFor={`${id}n`}>Your name</label>
          <input id={`${id}n`} name="name" required maxLength={80} autoComplete="name" />
          <label htmlFor={`${id}e`}>Your email</label>
          <input id={`${id}e`} name="email" type="email" required maxLength={160} autoComplete="email" />
          <label htmlFor={`${id}t`}>What would you like to talk about? (optional)</label>
          <textarea id={`${id}t`} name="topic" rows={2} maxLength={600} />
          <button type="submit" className="button gold" disabled={sending}>
            {sending ? 'Booking…' : `Book ${formatDay(slot)}, ${formatTime(slot)}`}
          </button>
        </form>
      )}
      <p className="problem" role="alert">{problem}</p>
    </div>
  );
}
