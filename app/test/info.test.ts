import { parseRules } from '../src/brain';
import { intentToAction } from '../src/brain/toAction';
import { clock12, infoReply, newsReply, parseHeadlines, pktParts, prayerReply } from '../src/brain/info';
import { BackgroundAgent } from '../src/background/agent';

const T = { Fajr: '05:35', Dhuhr: '12:00', Asr: '14:36', Maghrib: '16:54', Isha: '18:25' };
const json = (timings: unknown, ok = true) => (async () => ({ ok, status: ok ? 200 : 500, json: async () => ({ data: { timings } }) })) as unknown as typeof fetch;
// 30 Dec 2026, 10:00 PKT = 05:00 UTC
const AT10 = Date.UTC(2026, 11, 30, 5, 0);
const AT20 = Date.UTC(2026, 11, 30, 15, 0);

describe('prayer phrases', () => {
  it.each([
    ['agli namaz kab hai', 'agli'],
    ['namaz ke timings batao', 'all'],
    ['fajr kitne baje hai', 'fajr'],
    ['maghrib ka time kya hai', 'maghrib'],
    ['zohar ki azan kab hoti hai', 'zuhr'],
    ['namaz ka waqt kya hai', 'all'],
  ])('%s -> %s', (text, q) => {
    expect(parseRules(text)).toMatchObject({ type: 'prayer', query: q });
  });
  it('namaz ka waqt ho gaya is still the routine', () => {
    expect(parseRules('namaz ka waqt ho gaya')).toMatchObject({ type: 'routine', query: 'namaz' });
    expect(parseRules('namaz time')).toMatchObject({ type: 'routine' });
  });
  it('news phrases', () => {
    for (const t of ['khabrein sunao', 'aaj ki khabar batao', 'news sunao', 'headlines']) expect(parseRules(t)).toMatchObject({ type: 'news' });
  });
  it('does not steal other commands', () => {
    expect(parseRules('torch on karo')).toMatchObject({ type: 'torch' });
    expect(parseRules('kal ka mausam kaisa hoga')).toMatchObject({ type: 'weather' });
    expect(parseRules('namaz')).toBeNull();
  });
  it('answers on Thinking with no confirm sheet', () => {
    expect(intentToAction({ type: 'prayer', query: 'agli', source: 'rules' }, 'x')).toMatchObject({ kind: 'prayer', answer: 'prayer', needsInternet: true, confirm: null });
    expect(intentToAction({ type: 'news', source: 'rules' }, 'x')).toMatchObject({ kind: 'news', answer: 'news', confirm: null });
  });
});

describe('prayerReply', () => {
  it('formats times in 12h and PKT', () => {
    expect(clock12('14:36')).toBe('2:36 PM');
    expect(clock12('00:05')).toBe('12:05 AM');
    expect(pktParts(Date.UTC(2026, 11, 30, 20, 0))).toMatchObject({ day: 31, month: 12, minutes: 60 });
  });
  it('lists all five', async () => {
    expect(await prayerReply('all', AT10, undefined, json(T))).toBe('Aaj Skardu mein namaz ke auqaat: Fajr 5:35 AM, Zuhr 12:00 PM, Asr 2:36 PM, Maghrib 4:54 PM, Isha 6:25 PM.');
  });
  it('gives the next prayer with the time left', async () => {
    expect(await prayerReply('agli', AT10, undefined, json(T))).toBe('Agli namaz Zuhr hai, 12:00 PM par (2 ghante 0 minute baad), Skardu ke hisaab se.');
  });
  it('after Isha the next is tomorrow Fajr', async () => {
    expect(await prayerReply('agli', AT20, undefined, json(T))).toMatch(/Kal Fajr 5:35 AM/);
  });
  it('a named prayer says when it already passed', async () => {
    expect(await prayerReply('fajr', AT10, undefined, json(T))).toBe('Skardu mein Fajr 5:35 AM par hai (aaj ka waqt guzar chuka).');
    expect(await prayerReply('asr', AT10, undefined, json(T))).toBe('Skardu mein Asr 2:36 PM par hai.');
  });
  it('is honest on errors and bad data', async () => {
    expect(await prayerReply('all', AT10, undefined, json(T, false))).toMatch(/nahi mil sake/);
    expect(await prayerReply('all', AT10, undefined, json({ Fajr: 'x' }))).toMatch(/nahi mil sake/);
    const bad = (async () => { throw new Error('x'); }) as unknown as typeof fetch;
    expect(await prayerReply('all', AT10, undefined, bad)).toMatch(/nahi mil sake/);
  });
});

const RSS = `<rss><channel><title>Dawn</title><item><title>First &amp; best</title></item><item><title><![CDATA[Second it's]]></title></item><item><title>Third</title></item><item><title>Fourth</title></item></channel></rss>`;
const text = (s: string, ok = true) => (async () => ({ ok, status: ok ? 200 : 500, text: async () => s })) as unknown as typeof fetch;

describe('news', () => {
  it('parses titles, skipping the channel title', () => {
    expect(parseHeadlines(RSS, 3)).toEqual(['First & best', "Second it's", 'Third']);
  });
  it('writes a numbered Roman Urdu answer', async () => {
    expect(await newsReply(2, text(RSS))).toBe("Dawn ki taaza sarkhiyan:\n1. First & best\n2. Second it's");
  });
  it('is honest when the feed is down or empty', async () => {
    expect(await newsReply(3, text(RSS, false))).toMatch(/nahi mil sakin/);
    expect(await newsReply(3, text('<rss></rss>'))).toMatch(/nahi mil sakin/);
  });
  it('infoReply routes by intent type', async () => {
    const g = jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, status: 200, text: async () => RSS, json: async () => ({ data: { timings: T } }) } as unknown as Response);
    expect(await infoReply({ type: 'news', source: 'rules' })).toMatch(/Dawn ki taaza/);
    expect(await infoReply({ type: 'prayer', query: 'all', source: 'rules' })).toMatch(/namaz ke auqaat/);
    g.mockRestore();
  });
});

describe('background agent', () => {
  it('speaks and records prayer / news answers', async () => {
    const info = jest.fn(async () => 'Agli namaz Asr hai.');
    const speak = jest.fn(async () => undefined);
    const record = jest.fn();
    const agent = new BackgroundAgent({
      parse: async (t: string) => parseRules(t)!,
      info,
      speak,
      record,
      now: () => 1000,
    } as never);
    await agent.handle('agli namaz kab hai');
    expect(info).toHaveBeenCalled();
    expect(speak).toHaveBeenCalledWith('Agli namaz Asr hai.');
    expect(record).toHaveBeenLastCalledWith(expect.objectContaining({ role: 'assistant', text: 'Agli namaz Asr hai.' }));
  });
});
