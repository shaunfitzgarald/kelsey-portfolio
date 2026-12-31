import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AskBar } from './components/AskBar';
import { Booking } from './components/Booking';
import { Chat } from './components/Chat';
import { Footer } from './components/Legal';
import { chapters, education, profile, roles, skills, tools, type FormationName } from './content/profile';
import { usePetals } from './petals/usePetals';

const SUGGESTIONS = ['What is she best at?', 'How did she reach 92% renewals?', 'Find a time to meet'];

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const heroAsk = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [first, setFirst] = useState<{ question: string; key: number } | null>(null);
  const [picture, setPicture] = useState<FormationName>('tree');
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const [pastHero, setPastHero] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const [atContact, setAtContact] = useState(false);
  const contact = useRef<HTMLElement>(null);

  const stage = useMemo(() => (open && stageEl ? { el: stageEl, name: picture } : null), [open, stageEl, picture]);
  usePetals(canvas, stage);

  const ask = useCallback((question = '') => {
    opener.current = document.activeElement as HTMLElement;
    setFirst({ question, key: Date.now() });
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    document.documentElement.dataset.chat = open ? 'open' : 'closed';
    if (!open) opener.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setPastHero(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(heroAsk.current!);
    // Only call the scheduler once someone is close to it.
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShowBooking(true); near.disconnect(); } }, { rootMargin: '400px' });
    near.observe(contact.current!);
    // The floating button would sit on top of the booking form, so it steps aside there.
    const there = new IntersectionObserver(([e]) => setAtContact(e.isIntersecting), { rootMargin: '0px 0px -35% 0px' });
    there.observe(contact.current!);
    return () => { io.disconnect(); near.disconnect(); there.disconnect(); };
  }, []);

  return (
    <>
      <div className="ground" id="ground" aria-hidden="true" />
      <canvas ref={canvas} className="petals" aria-hidden="true" />
      <div className="page" inert={open}>
        <a className="skip" href="#work">Skip to Kelsey’s work</a>
        <header className="top">
          <a href="#top" className="wordmark">Kelsey Sinclaire Stephenson</a>
          <nav aria-label="Main">
            <a href="#work">Work</a>
            <a href="#resume">Résumé</a>
            <a href="#contact" className="button gold">Book a meeting</a>
          </nav>
        </header>

        <main>
          <section className="hero" id="top">
            <div className="hero-name" data-formation="name" data-ground="#ddd6f7" aria-hidden="true"><span className="plain">Kelsey</span></div>
            <div className="hero-foot">
              <div>
                <h1>Kelsey Sinclaire Stephenson turns new clients into long-time ones</h1>
                <p>She leads customer success, partnerships and account growth from {profile.location}.</p>
              </div>
              <div className="hero-ask" ref={heroAsk}>
                <AskBar onAsk={ask} label="Ask about Kelsey" />
                <div className="starters">
                  {SUGGESTIONS.map((s) => <button key={s} type="button" className="chip" onClick={() => ask(s)}>{s}</button>)}
                </div>
              </div>
            </div>
          </section>

          <div id="work">
            {chapters.map((c) => (
              <section className="chapter" key={c.formation}>
                <div className="chapter-picture" data-formation={c.formation} data-ground={c.ground} aria-hidden="true" />
                <div className="chapter-text">
                  <p className="when">{c.when}</p>
                  <h2>{c.title}</h2>
                  <p>{c.body}</p>
                  <button type="button" className="chip" onClick={() => ask(c.question)}>{c.ask}</button>
                </div>
              </section>
            ))}
          </div>

          <section className="resume" id="resume">
            <div className="resume-head">
              <h2>Résumé</h2>
              <p>{profile.summary}</p>
              <a className="button" href={profile.resumePdf} download>Download the PDF</a>
            </div>
            <div className="roles">
              {roles.map((r, i) => (
                <details key={r.company} open={i === 0}>
                  <summary>
                    <span className="role-title">{r.title}</span>
                    <span className="role-company">{r.company}</span>
                    <span className="role-dates">{r.dates}</span>
                  </summary>
                  <div className="role-body">
                    <p>{r.about}</p>
                    <ul>{r.points.map((p) => <li key={p}>{p}</li>)}</ul>
                    <p className="role-place">{r.location}</p>
                  </div>
                </details>
              ))}
            </div>
            <div className="resume-lists">
              <div><h3>Skills</h3><ul>{skills.map((s) => <li key={s}>{s}</li>)}</ul></div>
              <div><h3>Tools</h3><ul>{tools.map((s) => <li key={s}>{s}</li>)}</ul></div>
              <div>
                <h3>Education and certificates</h3>
                <ul>{education.map((e) => <li key={e.name}>{e.name}<small>{e.from}, {e.year}</small></li>)}</ul>
              </div>
            </div>
          </section>

          <section className="contact" id="contact" ref={contact}>
            <div className="contact-main">
              <h2>Talk with Kelsey</h2>
              <p>Choose a time for a 30-minute call.</p>
              {showBooking && <Booking />}
              <ul className="ways">
                <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
                <li><a href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`}>{profile.phone}</a></li>
                <li><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
              </ul>
            </div>
            <div className="contact-picture" data-formation="tree" data-ground="#e4def8" aria-hidden="true" />
          </section>
        </main>
        <Footer />
        <button type="button" className="button floating" data-show={pastHero && !atContact} inert={!pastHero || atContact} onClick={() => ask()}>Ask about Kelsey</button>
      </div>
      <Chat open={open} first={first} picture={picture} setPicture={setPicture} stageRef={setStageEl} onClose={close} />
    </>
  );
}
