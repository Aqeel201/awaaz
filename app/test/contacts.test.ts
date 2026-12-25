import AsyncStorage from '@react-native-async-storage/async-storage';

import { runAction, type ActionDeps } from '../src/actions/execute';
import { whatsappUrls } from '../src/actions/urls';
import { BackgroundAgent, confirmUrls } from '../src/background/agent';
import type { Intent } from '../src/brain/intents';
import { bestNumber, cleanNumber, nickKey, resolveContactName, waDigits, type PhoneContact } from '../src/contacts/match';
import { contactsForCommand, syncContacts } from '../src/contacts/phone';
import { withContact, type ContactDeps } from '../src/contacts/resolve';
import { loadCachedContacts, loadNicknames, removeNickname, setNickname } from '../src/contacts/store';

const C = (id: string, name: string, ...numbers: string[]): PhoneContact => ({ id, name, numbers });
const book = [
  C('1', 'Ali Raza', '0300 1234567'),
  C('2', 'Ali Khan', '0311-7654321'),
  C('3', 'Mummy', '+92 345 1112223'),
  C('4', 'Bhai Jan', '03211234567'),
  C('5', 'Sara', '+1 (415) 555-0100'),
  C('6', 'No Number'),
];
const I = (i: Omit<Intent, 'source'>): Intent => ({ source: 'rules', ...i });

describe('number cleaning', () => {
  it('turns Pakistani local numbers into +92 and keeps international ones', () => {
    expect(cleanNumber('0300 1234567')).toBe('+923001234567');
    expect(cleanNumber('+92 345 1112223')).toBe('+923451112223');
    expect(cleanNumber('00923001234567')).toBe('+923001234567');
    expect(cleanNumber('923001234567')).toBe('+923001234567');
    expect(cleanNumber('+1 (415) 555-0100')).toBe('+14155550100');
    expect(cleanNumber('abc')).toBe('');
    expect(waDigits('+923001234567')).toBe('923001234567');
  });
  it('prefers a mobile number', () => {
    expect(bestNumber(C('x', 'X', '051 1234567', '0300 1234567'))).toBe('+923001234567');
    expect(bestNumber(C('x', 'X'))).toBe('');
  });
});

describe('resolveContactName', () => {
  it('exact and partial names', () => {
    expect(resolveContactName('Sara', book)).toMatchObject({ status: 'found', via: 'name', contact: { id: '5' } });
    expect(resolveContactName('ali raza', book)).toMatchObject({ status: 'found', contact: { id: '1' } });
    expect(resolveContactName('Raza', book)).toMatchObject({ status: 'found', contact: { id: '1' } });
  });
  it('two Alis is ambiguous, never a silent guess', () => {
    const r = resolveContactName('Ali', book);
    expect(r.status).toBe('ambiguous');
    if (r.status === 'ambiguous') expect(r.candidates.map(c => c.id)).toEqual(['1', '2']);
  });
  it('Ammi finds Mummy through the alias list', () => {
    expect(resolveContactName('Ammi', book)).toMatchObject({ status: 'found', via: 'alias', contact: { id: '3' } });
    expect(resolveContactName('Ammi ji', book)).toMatchObject({ status: 'found', contact: { id: '3' } });
  });
  it('a nickname beats everything', () => {
    expect(resolveContactName('Ali', book, { ali: '2' })).toMatchObject({ status: 'found', via: 'nickname', contact: { id: '2' } });
    expect(resolveContactName('Ammi', book, { ammi: '5' })).toMatchObject({ contact: { id: '5' } });
  });
  it('skips contacts without a number, and unknown names are none', () => {
    expect(resolveContactName('No Number', book)).toEqual({ status: 'none' });
    expect(resolveContactName('Zubair', book)).toEqual({ status: 'none' });
    expect(resolveContactName('', book)).toEqual({ status: 'none' });
  });
  it('nickKey drops honorifics but keeps "bhai" as a name', () => {
    expect(nickKey('  Ammi JI ')).toBe('ammi');
    expect(nickKey('Bhai')).toBe('bhai');
    expect(nickKey('Ali bhai')).toBe('ali bhai');
  });
});

describe('store', () => {
  beforeEach(() => AsyncStorage.clear());
  it('saves, loads and removes nicknames', async () => {
    expect(await loadNicknames()).toEqual({});
    await setNickname('Ammi Ji', '3');
    await setNickname('Boss', '1');
    expect(await loadNicknames()).toEqual({ ammi: '3', boss: '1' });
    expect(await removeNickname('Boss')).toEqual({ ammi: '3' });
    expect(await setNickname('   ', '1')).toEqual({ ammi: '3' });
  });
  it('survives junk in storage', async () => {
    await AsyncStorage.setItem('awaaz.contacts.nicknames', '{bad');
    expect(await loadNicknames()).toEqual({});
    await AsyncStorage.setItem('awaaz.contacts.cache', JSON.stringify([{ id: 1 }, C('1', 'A', '1')]));
    expect(await loadCachedContacts()).toHaveLength(1);
  });
});

describe('phone contacts (expo-contacts)', () => {
  const fake = () => (global as unknown as { __contacts: { granted: boolean; data: unknown[] } }).__contacts;
  beforeEach(async () => {
    await AsyncStorage.clear();
    fake().granted = true;
    fake().data = [
      { id: 'a', name: 'Ali Raza', phoneNumbers: [{ number: '0300 1234567' }] },
      { id: 'b', name: 'Nameless Numberless' },
    ];
  });
  it('sync keeps contacts with a name and a number', async () => {
    expect(await syncContacts()).toEqual({ ok: true, count: 1 });
    expect(await loadCachedContacts()).toEqual([C('a', 'Ali Raza', '0300 1234567')]);
  });
  it('denied permission is reported, and the background never prompts', async () => {
    await syncContacts();
    fake().granted = false;
    expect(await syncContacts()).toEqual({ ok: false, reason: 'denied' });
    expect(await contactsForCommand()).toEqual([C('a', 'Ali Raza', '0300 1234567')]); // last synced copy
  });
});

const depsFor = (nick: Record<string, string> = {}, list = book): ContactDeps => ({ contacts: async () => list, nicknames: async () => nick });

describe('withContact', () => {
  it('fills the real name and number for one match', async () => {
    expect(await withContact(I({ type: 'call', contact: 'Ammi' }), depsFor())).toMatchObject({ contact: 'Mummy', number: '+923451112223' });
  });
  it('leaves ambiguous, unknown and number-already-set intents alone', async () => {
    const amb = I({ type: 'call', contact: 'Ali' });
    expect(await withContact(amb, depsFor())).toBe(amb);
    const none = I({ type: 'call', contact: 'Zubair' });
    expect(await withContact(none, depsFor())).toBe(none);
    const set = I({ type: 'call', contact: 'Ali', number: '+1' });
    expect(await withContact(set, depsFor())).toBe(set);
    const noName = I({ type: 'call' });
    expect(await withContact(noName, depsFor())).toBe(noName);
  });
  it('never throws when contacts cannot be read', async () => {
    const bad: ContactDeps = { contacts: async () => Promise.reject(new Error('x')), nicknames: async () => ({}) };
    const i = I({ type: 'call', contact: 'Ammi' });
    expect(await withContact(i, bad)).toBe(i);
  });
});

describe('links with a number', () => {
  it('WhatsApp opens the right chat; without a number it is the old link', () => {
    expect(whatsappUrls('Salam', '+92 300 1234567')).toEqual(['whatsapp://send?phone=923001234567&text=Salam', 'https://wa.me/923001234567?text=Salam']);
    expect(whatsappUrls('Salam')[0]).toBe('whatsapp://send?text=Salam');
  });
  it('confirmUrls uses the number', () => {
    expect(confirmUrls(I({ type: 'call', number: '+923001234567' }))).toEqual(['tel:+923001234567']);
    expect(confirmUrls(I({ type: 'sms', number: '+923001234567', message: 'hi' }))).toEqual(['sms:+923001234567?body=Hi']);
    expect(confirmUrls(I({ type: 'whatsapp', number: '+923001234567', message: 'hi' }))[0]).toContain('phone=923001234567');
  });
});

describe('runAction with contacts', () => {
  const mk = (contacts?: ContactDeps): [ActionDeps, jest.Mock] => {
    const open = jest.fn().mockResolvedValue(true);
    return [{ native: null, openURL: open, contacts }, open];
  };
  it('call: dialer opens with the number filled in', async () => {
    const [d, open] = mk(depsFor());
    const r = await runAction(I({ type: 'call', contact: 'Ammi' }), d);
    expect(open).toHaveBeenCalledWith('tel:+923451112223');
    expect(r).toMatchObject({ ok: true, sub: 'Mummy ka number likha hai, Call dabayein' });
  });
  it('whatsapp: right chat, text prefilled, user still presses Send', async () => {
    const [d, open] = mk(depsFor());
    const r = await runAction(I({ type: 'whatsapp', contact: 'Sara', message: 'salam' }), d);
    expect(open).toHaveBeenCalledWith('whatsapp://send?phone=14155550100&text=Salam');
    expect(r.sub).toBe('Sara ki chat khul gayi, Send dabayein');
    expect(r.status).toContain('aap bhejein');
  });
  it('sms to a nickname', async () => {
    const [d, open] = mk(depsFor({ boss: '2' }));
    await runAction(I({ type: 'sms', contact: 'Boss', message: 'late' }), d);
    expect(open).toHaveBeenCalledWith('sms:+923117654321?body=Late');
  });
  it('ambiguous name: opens the app without a number and says why', async () => {
    const [d, open] = mk(depsFor());
    const r = await runAction(I({ type: 'call', contact: 'Ali' }), d);
    expect(open).toHaveBeenCalledWith('tel:');
    expect(r.sub).toContain('Kai “Ali” mile (Ali Raza, Ali Khan)');
    expect(r.status).toBe('Dialer khula');
  });
  it('unknown name and unreadable contacts are told honestly', async () => {
    const [d] = mk(depsFor());
    expect((await runAction(I({ type: 'whatsapp', contact: 'Zubair', message: 'hi' }), d)).sub).toContain('contacts mein nahi mila');
    const [d2] = mk(depsFor({}, []));
    expect((await runAction(I({ type: 'call', contact: 'Ammi' }), d2)).sub).toContain('Contacts sync karein');
  });
  it('without contacts deps the old behaviour stays', async () => {
    const [d, open] = mk(undefined);
    const r = await runAction(I({ type: 'call', contact: 'Ammi' }), d);
    expect(open).toHaveBeenCalledWith('tel:');
    expect(r.sub).toBe('Ammi ka number chun kar Call dabayein');
  });
});

describe('background agent resolves before asking', () => {
  it('passes the number to the confirm card links', async () => {
    jest.useFakeTimers();
    const urls: string[][] = [];
    const agent = new BackgroundAgent({
      engine: { start: jest.fn(), stop: jest.fn(), abort: jest.fn(), addListener: jest.fn(() => ({ remove: jest.fn() })) } as never,
      appState: { current: () => 'background', subscribe: () => ({ remove: jest.fn() }) },
      loadSettings: async () => ({ enabled: false, name: 'Awaaz' }),
      parse: async () => I({ type: 'call', contact: 'Ammi' }),
      resolve: i => withContact(i, depsFor()),
      run: jest.fn(),
      confirm: (_t, _b, _y, u) => {
        urls.push(u);
        return 'notification';
      },
      weather: jest.fn(),
      speak: jest.fn(async () => undefined),
      record: jest.fn(),
      stopNative: jest.fn(),
    });
    await (agent as unknown as { handle(c: string): Promise<void> }).handle('Ammi ko call lagao');
    jest.useRealTimers();
    expect(urls).toEqual([['tel:+923451112223']]);
  });
});
