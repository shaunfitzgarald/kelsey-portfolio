import { useState, type FormEvent, type Ref } from 'react';
import { MAX_QUESTION } from '../assistant';

interface Props { onAsk: (q: string) => void; label: string; busy?: boolean; inputRef?: Ref<HTMLInputElement> }

export function AskBar({ onAsk, label, busy, inputRef }: Props) {
  const [value, setValue] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim() || busy) return;
    onAsk(value.trim());
    setValue('');
  }
  return (
    <form className="askbar" onSubmit={submit}>
      <input
        ref={inputRef} value={value} onChange={(e) => setValue(e.target.value)} maxLength={MAX_QUESTION}
        placeholder={label} aria-label={label} enterKeyHint="send" autoComplete="off"
      />
      <button type="submit" className="button" disabled={busy || !value.trim()}>Ask</button>
    </form>
  );
}
