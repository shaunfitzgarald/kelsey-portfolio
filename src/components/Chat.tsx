import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_QUESTIONS, reply } from '../assistant';
import type { TimeFilter } from '../booking/api';
import { captions, type FormationName } from '../content/profile';
import { AskBar } from './AskBar';
import { Booking } from './Booking';

interface Turn { id: number; question: string; answer: string; times?: TimeFilter; prepared?: boolean; finished?: boolean }

interface Props {
  open: boolean;
  first: { question: string; key: number } | null;
  picture: FormationName;
  setPicture: (p: FormationName) => void;
  stageRef: (el: HTMLDivElement | null) => void;
  onClose: () => void;
}

const STARTERS = ['What are her biggest results?', 'How does she keep clients?', 'Is she a fit for my role?', 'Find a time to meet'];

export function Chat({ open, first, picture, setPicture, stageRef, onClose }: Props) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const handled = useRef(0);

  const ask = useCallback(async (question: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    const id = Date.now();
    const patch = (p: Partial<Turn>) => setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...p } : t)));
    setTurns((all) => [...all, { id, question, answer: '' }]);
    setPicture('thinking');
    let pictured = false;
    const source = await reply(question, {
      text: (answer) => patch({ answer }),
      picture: (p) => { pictured = true; setPicture(p); },
      times: (times) => patch({ times }),
    });
    if (!pictured) setPicture('tree');
    patch({ prepared: source === 'prepared', finished: true });
    busyRef.current = false;
    setBusy(false);
  }, [setPicture]);

  useEffect(() => {
    if (!open) return;
    if (matchMedia('(hover: hover)').matches) input.current?.focus();
    if (first && first.key !== handled.current) {
      handled.current = first.key;
      if (first.question) void ask(first.question);
    }
  }, [open, first, ask]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Bring each new question to the top so the answer reads downward from it.
  useEffect(() => {
    const el = log.current;
    const last = el?.querySelector<HTMLElement>('.turn:last-of-type');
    if (el && last) el.scrollTo({ top: last.offsetTop - 16, behavior: 'smooth' });
  }, [turns.length]);

  const full = turns.length >= MAX_QUESTIONS;

  return (
    <section className="chat" role="dialog" aria-modal="true" aria-label="Ask about Kelsey" inert={!open} data-open={open}>
      <div className="stage">
        <div className="stage-picture" ref={stageRef} aria-hidden="true" />
        <p className="stage-caption" key={picture}>{captions[picture]}</p>
      </div>
      <div className="talk">
        <header>
          <h2>Ask about Kelsey</h2>
          <button type="button" className="button quiet" onClick={onClose}>Close</button>
        </header>
        <div className="log" ref={log} role="log" aria-live="polite" aria-busy={busy}>
          {turns.length === 0 && (
            <div className="welcome">
              <p>I’m an AI assistant that knows Kelsey’s résumé. Ask me about her work, paste in a job description, or have me find a time for you to meet her.</p>
              <div className="starters">
                {STARTERS.map((s) => <button key={s} type="button" className="chip" onClick={() => void ask(s)}>{s}</button>)}
              </div>
            </div>
          )}
          {turns.map((t) => (
            <div className="turn" key={t.id}>
              <p className="question">{t.question}</p>
              {t.prepared && <p className="notice">Live answers aren’t available right now, so this comes from a set of prepared résumé answers.</p>}
              {t.answer ? <Answer text={t.answer} /> : !t.finished && <p className="waiting">Gathering an answer…</p>}
              {t.times && <Booking filter={t.times} />}
            </div>
          ))}
        </div>
        <footer>
          {full
            ? <p className="notice">That’s the question limit for one visit. Kelsey can answer the rest: book a time or email her below.</p>
            : <AskBar onAsk={(q) => void ask(q)} label="Ask a question" busy={busy} inputRef={input} />}
          <p className="fine">AI can make mistakes. Check anything important with Kelsey.</p>
        </footer>
      </div>
    </section>
  );
}

function Answer({ text }: { text: string }) {
  return (
    <div className="answer">
      {text.split(/\n{2,}/).map((block, i) => {
        const lines = block.split('\n').filter((l) => l.trim());
        const items = lines.filter((l) => /^\s*[-*•]\s/.test(l));
        const prose = lines.filter((l) => !/^\s*[-*•]\s/.test(l)).join(' ');
        return (
          <div key={i}>
            {prose && <p>{prose}</p>}
            {items.length > 0 && <ul>{items.map((l, n) => <li key={n}>{l.replace(/^\s*[-*•]\s+/, '')}</li>)}</ul>}
          </div>
        );
      })}
    </div>
  );
}
