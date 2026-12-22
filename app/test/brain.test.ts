import { parseIntent, parseRules, intentToAction, sanitizeIntent } from '../src/brain';
import { askLlm } from '../src/brain/llm';
import { normalize, parseTime } from '../src/brain/rules';

describe('parseRules', () => {
  const p = (s: string) => parseRules(s);
  it('call', () => {
    expect(p('Ammi ko call lagao')).toMatchObject({ type: 'call', contact: 'Ammi' });
    expect(p('call Ali')).toMatchObject({ type: 'call', contact: 'Ali' });
    expect(p('Bhai ko phone milao')).toMatchObject({ type: 'call', contact: 'Bhai' });
  });
  it('whatsapp with message', () => {
    expect(p('Ali ko WhatsApp karo ke main 10 minute mein aa raha hoon')).toMatchObject({ type: 'whatsapp', contact: 'Ali', message: 'main 10 minute mein aa raha hoon' });
  });
  it('sms', () => {
    expect(p('Ammi ko message karo ke khana tayyar hai')).toMatchObject({ type: 'sms', contact: 'Ammi', message: 'khana tayyar hai' });
  });
  it('alarm times', () => {
    expect(p('kal subah 6 baje alarm lagao')).toMatchObject({ type: 'alarm', time: '06:00' });
    expect(p('raat 10 baje alarm')).toMatchObject({ type: 'alarm', time: '22:00' });
    expect(p('set alarm 6:30 pm')).toMatchObject({ type: 'alarm', time: '18:30' });
    expect(p('alarm lagao')).toMatchObject({ type: 'alarm', time: undefined });
  });
  it('reminder', () => {
    expect(p('mujhe 5 baje dawai ka reminder do')).toMatchObject({ type: 'reminder', time: '05:00' });
  });
  it('open app, search, youtube', () => {
    expect(p('Camera kholo')).toMatchObject({ type: 'open_app', app: 'Camera' });
    expect(p('YouTube kholo')).toMatchObject({ type: 'open_app', app: 'Youtube' });
    expect(p('google par gilgit ka mausam search karo')).toMatchObject({ type: 'weather' });
    expect(p('google par urdu shayari search karo')).toMatchObject({ type: 'search_google', query: 'urdu shayari' });
    expect(p('youtube par naat search karo')).toMatchObject({ type: 'search_youtube', query: 'naat' });
  });
  it('torch, volume, wifi, bluetooth, weather', () => {
    expect(p('torch on karo')).toMatchObject({ type: 'torch', state: 'on' });
    expect(p('torch band karo')).toMatchObject({ type: 'torch', state: 'off' });
    expect(p('volume barhao')).toMatchObject({ type: 'volume', state: 'up' });
    expect(p('awaaz kam karo')).toMatchObject({ type: 'volume', state: 'down' });
    expect(p('volume full')).toMatchObject({ type: 'volume', state: 'max' });
    expect(p('wifi band karo')).toMatchObject({ type: 'wifi', state: 'off' });
    expect(p('bluetooth on')).toMatchObject({ type: 'bluetooth', state: 'on' });
    expect(p('kal ka mausam kaisa hoga')).toMatchObject({ type: 'weather', query: 'kal' });
  });
  it('Urdu script', () => {
    expect(p('ٹارچ بند کرو')).toMatchObject({ type: 'torch', state: 'off' });
    expect(p('موسم کیسا ہے')).toMatchObject({ type: 'weather' });
  });
  it('no match', () => {
    expect(p('')).toBeNull();
    expect(p('tum kaise ho')).toBeNull();
  });
});

describe('helpers', () => {
  it('normalize', () => expect(normalize('  Ali ko, “Call” karo! ۵ ')).toBe('ali ko call karo 5'));
  it('parseTime', () => {
    expect(parseTime('subah 12 baje')).toBe('00:00');
    expect(parseTime('hello')).toBeUndefined();
  });
});

describe('sanitizeIntent', () => {
  it('keeps good fields', () => {
    expect(sanitizeIntent({ type: 'alarm', time: '6:30', junk: 1 }, 'gemini')).toEqual({ type: 'alarm', time: '06:30', source: 'gemini' });
  });
  it('drops bad input', () => {
    expect(sanitizeIntent({ type: 'rm -rf' }, 'gemini')).toBeNull();
    expect(sanitizeIntent(null, 'gemini')).toBeNull();
    expect(sanitizeIntent({ type: 'torch', state: 'sideways', time: '99:99' }, 'groq')).toEqual({ type: 'torch', source: 'groq' });
  });
});

describe('parseIntent', () => {
  it('uses rules without calling the LLM', async () => {
    const llm = jest.fn();
    expect((await parseIntent('torch on', llm)).type).toBe('torch');
    expect(llm).not.toHaveBeenCalled();
  });
  it('asks the LLM when rules do not match', async () => {
    const llm = jest.fn().mockResolvedValue({ type: 'call', contact: 'Ali', source: 'gemini' });
    expect(await parseIntent('mera bhai se baat karwao', llm)).toMatchObject({ type: 'call', source: 'gemini' });
  });
  it('falls back to unknown when the LLM fails', async () => {
    expect((await parseIntent('mera bhai se baat karwao', () => Promise.reject(new Error('x')))).type).toBe('unknown');
    expect((await parseIntent('mera bhai se baat karwao', async () => null)).type).toBe('unknown');
  });
});

describe('askLlm', () => {
  const ok = (body: unknown) => jest.fn().mockResolvedValue({ ok: true, json: async () => body }) as unknown as typeof fetch;
  it('no proxy url → null', async () => expect(await askLlm('x', '')).toBeNull());
  it('parses provider answer', async () => {
    const f = ok({ provider: 'gemini', intent: { type: 'torch', state: 'on' } });
    expect(await askLlm('torch', 'https://p.example/', f)).toEqual({ type: 'torch', state: 'on', source: 'gemini' });
    expect((f as unknown as jest.Mock).mock.calls[0][0]).toBe('https://p.example/api/intent');
  });
  it('errors → null', async () => {
    expect(await askLlm('x', 'https://p', jest.fn().mockRejectedValue(new Error('net')) as unknown as typeof fetch)).toBeNull();
    expect(await askLlm('x', 'https://p', jest.fn().mockResolvedValue({ ok: false }) as unknown as typeof fetch)).toBeNull();
  });
});

describe('intentToAction', () => {
  it('whatsapp gets a confirm sheet', () => {
    const a = intentToAction({ type: 'whatsapp', contact: 'Ali', message: 'main aa raha hoon', source: 'rules' }, 'x');
    expect(a.confirm?.recipient.name).toBe('Ali');
    expect(a.confirm?.message).toBe('Main aa raha hoon');
    expect(a.done?.title).toBe('WhatsApp khul gaya');
    expect(a.intent).toMatchObject({ type: 'whatsapp', contact: 'Ali', message: 'main aa raha hoon' });
  });
  it('call carries its intent (the dialer opens only after the confirm)', () => {
    const a = intentToAction({ type: 'call', contact: 'Ammi', source: 'rules' }, 'x');
    expect(a.intent?.type).toBe('call');
    expect(a.confirm?.recipient.number).toBe('Number aap dialer mein chunenge');
  });
  it('call has no message', () => {
    const a = intentToAction({ type: 'call', contact: 'Ammi', source: 'rules' }, 'Ammi ko call lagao');
    expect(a.confirm?.message).toBeUndefined();
    expect(a.confirm?.sendLabel).toBe('Haan, call karo');
  });
  it('alarm has no confirm but a done card', () => {
    const a = intentToAction({ type: 'alarm', time: '06:00', source: 'rules' }, 'alarm');
    expect(a.confirm).toBeNull();
    expect(a.done?.receiptLine).toBe('Alarm · 6:00 AM');
  });
  it('weather needs internet; unknown says so', () => {
    expect(intentToAction({ type: 'weather', source: 'rules' }, 'm').needsInternet).toBe(true);
    expect(intentToAction({ type: 'unknown', source: 'rules' }, 'm').done?.title).toBe('Samajh nahi aaya');
  });
  it('marks AI answers', () => {
    expect(intentToAction({ type: 'torch', source: 'gemini' }, 'm').steps[0]).toContain('(AI)');
  });
});
