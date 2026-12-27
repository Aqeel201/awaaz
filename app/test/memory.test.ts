import { loadMessages } from '../src/chat/db';
import { resetChatForTests } from '../src/chat/store';
import { getLast, LAST_KEY, MEMORY_TTL_MS, parseWithMemory, remember, resolveFollowUp } from '../src/brain/memory';
import { getKv } from '../src/chat/db';
import type { Intent } from '../src/brain';

const NOW = 1_800_000_000_000;
const call: Intent = { type: 'call', contact: 'Ammi', source: 'rules' };
const last = (intent: Intent, at = NOW - 60_000) => ({ intent, at });

describe('resolveFollowUp', () => {
  it('"wahi dobara karo" repeats the last command', () => {
    expect(resolveFollowUp('wahi dobara karo', last(call), NOW)).toEqual(call);
    expect(resolveFollowUp('phir se', last(call), NOW)).toEqual(call);
    expect(resolveFollowUp('ek baar aur', last({ type: 'torch', state: 'on', source: 'rules' }), NOW)?.type).toBe('torch');
  });
  it('"usko message karo" keeps the same contact', () => {
    const r = resolveFollowUp('usko whatsapp karo ke main late hoon', last(call), NOW);
    expect(r?.type).toBe('whatsapp');
    expect(r?.contact?.toLowerCase()).toContain('ammi');
  });
  it('nothing remembered, stale or unknown means no follow-up', () => {
    expect(resolveFollowUp('wahi dobara', null, NOW)).toBeNull();
    expect(resolveFollowUp('wahi dobara', last(call, NOW - MEMORY_TTL_MS - 1), NOW)).toBeNull();
    expect(resolveFollowUp('wahi dobara', last({ type: 'unknown', source: 'rules' }), NOW)).toBeNull();
  });
  it('a pronoun without a remembered contact is not guessed', () => {
    expect(resolveFollowUp('usko call karo', last({ type: 'torch', state: 'on', source: 'rules' }), NOW)).toBeNull();
  });
  it('ordinary sentences are left to the normal parser', () => {
    expect(resolveFollowUp('torch on karo', last(call), NOW)).toBeNull();
  });
});

describe('memory in SQLite', () => {
  beforeEach(() => resetChatForTests());
  it('remembers the last command, never a number, and skips unknown', async () => {
    await remember({ type: 'call', contact: 'Ali', number: '+923001234567', source: 'rules' }, NOW);
    const l = await getLast();
    expect(l?.intent.contact).toBe('Ali');
    expect(l?.intent.number).toBeUndefined();
    expect(await getKv(LAST_KEY)).not.toContain('923001234567');
    await remember({ type: 'unknown', source: 'rules' }, NOW + 1);
    expect((await getLast())?.at).toBe(NOW);
  });
  it('parseWithMemory: "torch on karo" then "wahi dobara" does the torch again', async () => {
    const a = await parseWithMemory('torch on karo');
    expect(a.type).toBe('torch');
    const b = await parseWithMemory('wahi dobara karo');
    expect(b).toMatchObject({ type: 'torch', state: 'on' });
  });
  it('damaged memory is ignored', async () => {
    const { setKv } = require('../src/chat/db');
    await setKv(LAST_KEY, '{nope');
    expect(await getLast()).toBeNull();
    expect(await loadMessages()).toEqual([]);
  });
});
