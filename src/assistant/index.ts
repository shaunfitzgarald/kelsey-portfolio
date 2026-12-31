import type { ChatSession } from 'firebase/ai';
import type { FormationName } from '../content/profile';
import type { TimeFilter } from '../booking/api';
import { assistantReady } from '../env';
import { readPicture } from './picture';
import { preparedAnswer } from './resumeAnswers';

export interface Handlers { text(raw: string): void; times(filter: TimeFilter): void }
export interface ReplyHandlers {
  text(text: string): void;
  picture(name: FormationName): void;
  times(filter: TimeFilter): void;
}

export const MAX_QUESTION = 600;
export const MAX_QUESTIONS = 25;

let chat: Pick<ChatSession, 'sendMessageStream'> | null = null;
let failures = 0;
const MAX_FAILURES = 3;

/** @returns whether the reply came from the live model or from prepared résumé answers */
export async function reply(question: string, on: ReplyHandlers): Promise<'live' | 'prepared'> {
  if (assistantReady && failures < MAX_FAILURES) {
    try {
      const { ask, startChat } = await import('./live');
      chat ??= await startChat();
      let pictured = false;
      await ask(chat, question.slice(0, MAX_QUESTION), {
        text(raw) {
          const { picture, text } = readPicture(raw);
          if (picture && !pictured) { pictured = true; on.picture(picture); }
          if (text) on.text(text.trim());
        },
        times(filter) { pictured = true; on.picture('calendar'); on.times(filter); },
      });
      failures = 0;
      return 'live';
    } catch (err) {
      console.warn('Assistant unavailable, using résumé answers.', err);
      failures++; // try live again on the next question, then stop asking
      chat = null;
    }
  }
  const prepared = preparedAnswer(question);
  await new Promise((r) => setTimeout(r, 900)); // let the petals gather
  on.picture(prepared.picture);
  on.text(prepared.text);
  if (prepared.times) on.times({});
  return 'prepared';
}
