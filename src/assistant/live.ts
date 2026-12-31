import { AgentPlatformBackend, FunctionCallingMode, getAI, getGenerativeModel, Schema, ThinkingLevel } from 'firebase/ai';
import type { ChatSession, Content, Part } from 'firebase/ai';
import { fetchAndActivate, getRemoteConfig, getValue } from 'firebase/remote-config';
import { app } from '../firebase';
import { filterSlots, formatDay, formatTime, getAvailability, visitorZone, type TimeFilter } from '../booking/api';
import { systemPrompt } from './prompt';
import type { Handlers } from './index';

/** Override with Remote Config key `assistant_model`. The newest models can be short of capacity, so test before switching. */
const DEFAULT_MODEL = 'gemini-3.8-flash';
/** Takes over the conversation when the main model is busy. */
const BACKUP_MODEL = 'gemini-3.5-flash-lite';
const MAX_TOOL_ROUNDS = 3;
const RETRY_WAITS = [800];

async function modelName(): Promise<string> {
  try {
    const rc = getRemoteConfig(app);
    rc.defaultConfig = { assistant_model: DEFAULT_MODEL };
    rc.settings.fetchTimeoutMillis = 2500;
    await fetchAndActivate(rc);
    return getValue(rc, 'assistant_model').asString() || DEFAULT_MODEL;
  } catch {
    return DEFAULT_MODEL;
  }
}

type Chat = Pick<ChatSession, 'sendMessageStream'>;

export async function startChat(): Promise<Chat> {
  return withBackup(await chatWith(await modelName()), (history) => chatWith(BACKUP_MODEL, history));
}

/** Uses the main chat until it stays busy, then moves the conversation to the backup. */
export function withBackup(
  main: Pick<ChatSession, 'sendMessageStream' | 'getHistory'>,
  startBackup: (history: Content[]) => Promise<Chat>,
): Chat {
  let backup: Chat | null = null;
  return {
    async sendMessageStream(message) {
      if (!backup) {
        try {
          return await send(main, message);
        } catch (err) {
          if (!isBusy(err)) throw err;
          backup = await startBackup(await main.getHistory());
        }
      }
      return send(backup, message);
    },
  };
}

async function chatWith(name: string, history: Content[] = []): Promise<ChatSession> {
  // The Agent Platform Gemini API is the current name for Vertex AI.
  const ai = getAI(app, { backend: new AgentPlatformBackend('global'), useLimitedUseAppCheckTokens: true });
  const model = getGenerativeModel(ai, {
    model: name,
    systemInstruction: systemPrompt(new Date(), visitorZone),
    generationConfig: { maxOutputTokens: 700, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
    toolConfig: { functionCallingConfig: { mode: FunctionCallingMode.AUTO } },
    tools: [{
      functionDeclarations: [{
        name: 'findMeetingTimes',
        description: 'Look up open 30-minute times on Kelsey’s calendar and show them to the visitor with a booking form.',
        parameters: Schema.object({
          properties: {
            from: Schema.string({ description: 'First acceptable day, YYYY-MM-DD, in the visitor’s time zone.' }),
            to: Schema.string({ description: 'Last acceptable day, YYYY-MM-DD.' }),
            partOfDay: Schema.enumString({ enum: ['morning', 'afternoon'] }),
          },
          optionalProperties: ['from', 'to', 'partOfDay'],
        }),
      }],
    }],
  });
  return model.startChat({ history });
}

/** Google briefly answers 429 or 503 when shared capacity is short. Nothing has streamed yet, so sending again is safe. */
const isBusy = (err: unknown) => /\[(429|503)\b/.test(String(err));

async function send(chat: Chat, message: Parameters<Chat['sendMessageStream']>[0]) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await chat.sendMessageStream(message);
    } catch (err) {
      const wait = RETRY_WAITS[attempt];
      if (wait === undefined || !isBusy(err)) throw err;
      await new Promise((r) => setTimeout(r, wait * (0.75 + Math.random() / 2)));
    }
  }
}

export async function ask(chat: Chat, question: string, on: Handlers): Promise<void> {
  let message: string | Part[] = question;
  let shown = '';
  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const { stream, response } = await chat.sendMessageStream(message);
    let text = '';
    for await (const chunk of stream) {
      text += chunk.text();
      on.text(shown + text);
    }
    if (text) shown += `${text}\n\n`;
    const calls = (await response).functionCalls() ?? [];
    if (!calls.length) break;
    message = await Promise.all(calls.map(async (call): Promise<Part> => ({
      type: 'functionResponse',
      functionResponse: {
        name: call.name,
        ...(call.id ? { id: call.id } : {}),
        response: call.name === 'findMeetingTimes'
          ? await findTimes(call.args as TimeFilter, on)
          : { error: 'Unknown function.' },
      },
    })));
  }
  if (!shown.trim()) throw new Error('Empty reply');
}

async function findTimes(filter: TimeFilter, on: Handlers): Promise<object> {
  try {
    const { slots } = await getAvailability();
    const matches = filterSlots(slots, filter);
    // If nothing fits, show everything rather than an empty calendar.
    on.times(matches.length ? filter : {});
    const list = (matches.length ? matches : slots).slice(0, 12).map((s) => `${formatDay(s)}, ${formatTime(s)}`);
    return { matchedRequest: matches.length > 0, openTimes: list, shownOnPage: true };
  } catch {
    on.times({});
    return { error: 'The calendar could not be loaded. The page shows Kelsey’s email address instead.' };
  }
}
