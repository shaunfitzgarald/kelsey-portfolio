import { describe, expect, it, vi } from 'vitest';
import { readPicture } from './picture';
import { preparedAnswer } from './resumeAnswers';
import { systemPrompt } from './prompt';
import { dayKey, filterSlots, groupByDay } from '../booking/api';

vi.mock('../firebase', () => ({ app: {}, functions: {} }));

describe('readPicture', () => {
  it('never shows a partial tag while streaming', () => {
    const full = '[[tiers]] Kelsey led a team.';
    for (let i = 0; i <= full.length; i++) expect(readPicture(full.slice(0, i)).text).not.toMatch(/[[\]]|tiers/);
    expect(readPicture(full)).toEqual({ picture: 'tiers', text: 'Kelsey led a team.' });
  });
  it('drops unknown tags and markdown bold', () => {
    expect(readPicture('[[castle]] **92%** renewal')).toEqual({ picture: null, text: '92% renewal' });
  });
});

describe('prepared answers', () => {
  it.each([
    ['What are her biggest results?', 'revenue'],
    ['How does she keep clients?', 'renewals'],
    ['Is she a fit for my role?', 'tiers'],
    ['Find a time to meet', 'calendar'],
  ])('covers the suggested question "%s"', (q, picture) => expect(preparedAnswer(q).picture).toBe(picture));

  it.each([
    ['What did Kelsey do in Cape Town?', 'mountain'],
    ['How did Kelsey reach a 92% renewal rate?', 'renewals'],
    ['How did Kelsey grow the Medicare vertical?', 'revenue'],
    ['How does Kelsey lead a customer success team?', 'tiers'],
    ['Can I book a meeting next week?', 'calendar'],
    ['What is the weather on Mars?', 'tree'],
  ])('%s', (q, picture) => expect(preparedAnswer(q).picture).toBe(picture));
});

describe('live chat loop', () => {
  const turn = (text: string, calls: object[] = []) => ({
    stream: (async function* () { for (const t of text.match(/.{1,5}/gs) ?? []) yield { text: () => t }; })(),
    response: Promise.resolve({ functionCalls: () => calls }),
  });
  it('answers a function call and returns its id', async () => {
    const { ask } = await import('./live');
    const sent: unknown[] = [];
    const turns = [turn('', [{ name: 'findMeetingTimes', args: {}, id: 'c1' }]), turn('[[calendar]] Choose a time.')];
    const on = { text: vi.fn(), times: vi.fn() };
    await ask({ sendMessageStream: async (m: unknown) => { sent.push(m); return turns.shift() as never; } } as never, 'meet?', on);
    expect(on.times).toHaveBeenCalledOnce();
    expect(sent[1]).toMatchObject([{ type: 'functionResponse', functionResponse: { name: 'findMeetingTimes', id: 'c1' } }]);
    expect(on.text).toHaveBeenLastCalledWith('[[calendar]] Choose a time.');
  });
  it('retries a busy model, then moves the conversation to the backup', async () => {
    vi.useFakeTimers();
    const { withBackup } = await import('./live');
    const main = { sendMessageStream: vi.fn().mockRejectedValue(new Error('AI: [429 ] Resource exhausted')), getHistory: async () => ['earlier'] };
    const backup = { sendMessageStream: vi.fn().mockResolvedValue(turn('Hello')) };
    const start = vi.fn().mockResolvedValue(backup);
    const chat = withBackup(main as never, start);
    const first = chat.sendMessageStream('hi');
    await vi.runAllTimersAsync();
    await first;
    await chat.sendMessageStream('again');
    expect(main.sendMessageStream).toHaveBeenCalledTimes(2);
    expect(start).toHaveBeenCalledExactlyOnceWith(['earlier']);
    expect(backup.sendMessageStream).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
  it('does not retry other errors', async () => {
    const { withBackup } = await import('./live');
    const main = { sendMessageStream: vi.fn().mockRejectedValue(new Error('AI: [400 ] Bad')), getHistory: async () => [] };
    await expect(withBackup(main as never, vi.fn()).sendMessageStream('hi')).rejects.toThrow('400');
    expect(main.sendMessageStream).toHaveBeenCalledTimes(1);
  });
  it('fails on an empty reply so the fallback can step in', async () => {
    const { ask } = await import('./live');
    await expect(ask({ sendMessageStream: async () => turn('') } as never, 'hi', { text() {}, times() {} })).rejects.toThrow('Empty');
  });
});

describe('times', () => {
  const at = (d: number, h: number) => new Date(2027, 0, d, h).toISOString();
  const slots = [at(5, 9), at(5, 14), at(6, 9)];
  it('filters by day and part of day', () => {
    expect(filterSlots(slots, { partOfDay: 'afternoon' })).toEqual([slots[1]]);
    expect(filterSlots(slots, { from: '2027-01-06' })).toEqual([slots[2]]);
    expect(groupByDay(slots).map(([d]) => d)).toEqual(['2027-01-05', '2027-01-06']);
    expect(dayKey(slots[0])).toBe('2027-01-05');
  });
});

it('the prompt carries the résumé and none of the old unsupported stats', () => {
  const p = systemPrompt(new Date('2027-01-05'), 'America/New_York');
  expect(p).toContain('92% annual renewal rate');
  expect(p).not.toMatch(/200%|300%|99%/);
});
