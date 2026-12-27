import { clock12, DEMO_ACTIONS, getCurrentAction, isOnline, setCurrentAction, transcriptAt, words } from '../src/flow/model';
import { loadMessages } from '../src/chat/db';
import { getChatMessages, simulateRestartForTests, addMessages, CHAT_KEY, clearChat, dayLabel, loadChat, parseHistory, resetChatForTests, sampleHistory, withoutDemoSeed } from '../src/chat/store';
import { defaultState, parseState, ROUTINES } from '../src/routines/model';
import AsyncStorage from '@react-native-async-storage/async-storage';

describe('transcriptAt', () => {
  const p = 'Ali ko WhatsApp karo';
  it('is empty before the first word', () => expect(transcriptAt(p, 0)).toEqual({ final: '', partial: '' }));
  it('keeps the newest word partial (grey, with …)', () => expect(transcriptAt(p, 2)).toEqual({ final: 'Ali', partial: 'ko…' }));
  it('settles everything at the end', () => expect(transcriptAt(p, 4)).toEqual({ final: p, partial: '' }));
  it('clamps counts', () => {
    expect(transcriptAt(p, 99).final).toBe(p);
    expect(transcriptAt(p, -3).final).toBe('');
  });
  it('splits on any whitespace', () => expect(words('  a   b\nc ')).toEqual(['a', 'b', 'c']));
});

describe('clock12', () => {
  it.each([
    [new Date(2026, 11, 21, 22, 17), '10:17 PM'],
    [new Date(2026, 11, 21, 0, 5), '12:05 AM'],
    [new Date(2026, 11, 21, 12, 0), '12:00 PM'],
    [new Date(2026, 11, 21, 9, 3), '9:03 AM'],
  ])('%s → %s', (d, s) => expect(clock12(d)).toBe(s));
});

describe('demo actions', () => {
  it('default action is the WhatsApp demo from the design', () => {
    setCurrentAction('whatsapp');
    const a = getCurrentAction();
    expect(a.confirm?.recipient.name).toBe('Ali Raza');
    expect(a.confirm?.message).toBe('Main 10 minute mein aa raha hoon');
    expect(a.steps).toHaveLength(3);
  });
  it('weather needs internet and has no confirm sheet', () => {
    expect(DEMO_ACTIONS.weather.needsInternet).toBe(true);
    expect(DEMO_ACTIONS.weather.confirm).toBeNull();
  });
  it('call and whatsapp work offline', () => {
    expect(DEMO_ACTIONS.call.needsInternet).toBe(false);
    expect(DEMO_ACTIONS.whatsapp.needsInternet).toBe(false);
  });
});

describe('isOnline', () => {
  const real = global.fetch;
  afterEach(() => {
    global.fetch = real;
  });
  it('true on a 204', async () => {
    global.fetch = jest.fn().mockResolvedValue({ status: 204, ok: true }) as unknown as typeof fetch;
    expect(await isOnline()).toBe(true);
  });
  it('false when the request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('net')) as unknown as typeof fetch;
    expect(await isOnline()).toBe(false);
  });
});

describe('chat store', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetChatForTests();
  });
  const NOW = new Date(2026, 11, 21, 12, 0).getTime();

  it('sample history matches the design (3 spoken lines, 2 cards, 1 answer)', () => {
    const s = sampleHistory(NOW);
    expect(s.filter(m => m.role === 'user')).toHaveLength(3);
    expect(s.filter(m => m.role === 'action')).toHaveLength(2);
    expect(s.filter(m => m.role === 'assistant')).toHaveLength(1);
  });
  it('new installs start empty (no demo seed)', async () => {
    await loadChat();
    expect(await loadMessages()).toEqual([]);
    expect(await AsyncStorage.getItem(CHAT_KEY)).toBeNull();
  });
  it('old installs: the untouched demo seed is removed, real messages stay', async () => {
    const seeded = sampleHistory(NOW);
    const mine = { id: 'mx1', at: NOW, role: 'user' as const, text: 'torch on karo' };
    const edited = { ...seeded[5], text: 'changed by hand' };
    await AsyncStorage.setItem(CHAT_KEY, JSON.stringify([...seeded.slice(0, 5), edited, mine]));
    await loadChat();
    const saved = await loadMessages();
    expect(saved.map(m => m.id)).toEqual(['s6', 'mx1']);
    expect(await AsyncStorage.getItem(CHAT_KEY)).toBeNull(); // legacy copy removed after the move
    expect(withoutDemoSeed(sampleHistory(NOW + 99))).toEqual([]);
  });
  it('keeps saved history and appends', async () => {
    await AsyncStorage.setItem(CHAT_KEY, JSON.stringify([{ id: 'x', at: NOW, role: 'assistant', text: 'hi' }]));
    await loadChat();
    addMessages({ id: 'y', at: NOW, role: 'user', text: 'yo' });
    await new Promise(r => setTimeout(r, 0));
    expect((await loadMessages()).map(m => m.id)).toEqual(['x', 'y']);
  });
  it('clear empties history for good', async () => {
    await loadChat();
    clearChat();
    expect(await loadMessages()).toEqual([]);
  });
  it('history survives an app restart (reloads from SQLite)', async () => {
    await loadChat();
    addMessages({ id: 'k1', at: NOW, role: 'user', text: 'torch on karo' }, { id: 'k2', at: NOW + 1, role: 'assistant', text: 'ho gayi' });
    await new Promise(r => setTimeout(r, 0));
    simulateRestartForTests();
    await loadChat();
    expect(getChatMessages().map(m => m.id)).toEqual(['k1', 'k2']);
  });
  it('the legacy move happens once: later AsyncStorage copies are ignored', async () => {
    await AsyncStorage.setItem(CHAT_KEY, JSON.stringify([{ id: 'a', at: NOW, role: 'user', text: 'one' }]));
    await loadChat();
    expect((await loadMessages()).map(m => m.id)).toEqual(['a']);
    await AsyncStorage.setItem(CHAT_KEY, JSON.stringify([{ id: 'b', at: NOW, role: 'user', text: 'two' }]));
    const { setKv } = require('../src/chat/db');
    await setKv('chat.migrated.v1', '1');
    await loadChat();
    expect((await loadMessages()).map(m => m.id)).toEqual(['a']);
  });
  it('parseHistory ignores junk', () => {
    expect(parseHistory('nope')).toBeNull();
    expect(parseHistory('{"a":1}')).toBeNull();
    expect(parseHistory(null)).toBeNull();
    expect(parseHistory('[{"id":1},{"id":"a","role":"user"}]')).toHaveLength(1);
  });
  it('dayLabel: Aaj / Kal / date', () => {
    expect(dayLabel(NOW, NOW)).toBe('Aaj');
    expect(dayLabel(NOW - 86_400_000, NOW)).toBe('Kal');
    expect(dayLabel(new Date(2026, 11, 3).getTime(), NOW)).toBe('3 Dec');
  });
});

describe('routines model', () => {
  it('has the four design routines with Class mode off', () => {
    expect(ROUTINES.map(r => r.id)).toEqual(['subah', 'ghar', 'namaz', 'class']);
    expect(defaultState()).toEqual({ subah: true, ghar: true, namaz: true, class: false });
  });
  it('parseState merges saved booleans over the defaults', () => {
    expect(parseState('{"class":true,"subah":false,"ghar":"x"}')).toEqual({ subah: false, ghar: true, namaz: true, class: true });
    expect(parseState('garbage')).toEqual(defaultState());
    expect(parseState(null)).toEqual(defaultState());
  });
});
