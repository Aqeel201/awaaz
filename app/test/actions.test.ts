import type { AwaazActionsApi, VolumeState } from '../modules/awaaz-actions';
import { appKey, KNOWN_APPS, resolveApp } from '../src/actions/apps';
import { fmtDuration, hhmm12, runAction, type ActionDeps } from '../src/actions/execute';
import { dialUrl, googleSearchUrl, playStoreUrls, smsUrl, whatsappUrls, youtubeSearchUrl } from '../src/actions/urls';
import { enrich, parseIntent, parseRules, sanitizeIntent } from '../src/brain';
import { parseDuration, parseLevel } from '../src/brain/rules';
import type { Intent } from '../src/brain/intents';

const I = (i: Omit<Intent, 'source'>): Intent => ({ source: 'rules', ...i });

/** Fake native module: records calls, returns what each test sets. */
function fakeNative(over: Partial<AwaazActionsApi> = {}) {
  const vol: VolumeState = { status: 'ok', level: 6, max: 15, muted: false };
  const n: jest.Mocked<AwaazActionsApi> = {
    setAlarm: jest.fn(() => 'ok'),
    setTimer: jest.fn(() => 'ok'),
    listApps: jest.fn(() => [
      { label: 'YouTube', package: 'com.google.android.youtube' },
      { label: 'WhatsApp', package: 'com.whatsapp' },
      { label: 'Daraz', package: 'com.daraz.android' },
      { label: 'Hi Translate', package: 'com.transsion.hitranslate' },
    ]),
    launchApp: jest.fn(() => 'ok'),
    openSystem: jest.fn(() => 'ok'),
    setTorch: jest.fn(() => 'ok'),
    getVolume: jest.fn(() => vol),
    adjustVolume: jest.fn(() => ({ status: 'ok', level: 8, max: 15, muted: false })),
    setVolumePercent: jest.fn(() => ({ status: 'ok', level: 8, max: 15, muted: false })),
    ...over,
  } as jest.Mocked<AwaazActionsApi>;
  return n;
}
const deps = (native: AwaazActionsApi | null, openURL: ActionDeps['openURL'] = jest.fn().mockResolvedValue(true)): ActionDeps => ({ native, openURL });

describe('parseDuration', () => {
  it('digits and words, minutes / hours / seconds', () => {
    expect(parseDuration('10 minute baad')).toBe(600);
    expect(parseDuration('das minute mein yaad dilana')).toBe(600);
    expect(parseDuration('2 ghante baad')).toBe(7200);
    expect(parseDuration('aadhe ghante baad')).toBe(1800);
    expect(parseDuration('dedh ghante baad')).toBe(5400);
    expect(parseDuration('1 ghanta 30 minute baad')).toBe(5400);
    expect(parseDuration('30 sec ka timer')).toBe(30);
    expect(parseDuration('5 منٹ بعد')).toBe(300);
  });
  it('no duration / out of range', () => {
    expect(parseDuration('5 baje')).toBeUndefined();
    expect(parseDuration('alarm lagao')).toBeUndefined();
    expect(parseDuration('30 ghante')).toBeUndefined();
  });
});

describe('parseLevel', () => {
  it('percent, half, out of ten', () => {
    expect(parseLevel('volume 50%')).toBe(50);
    expect(parseLevel('volume 80 percent karo')).toBe(80);
    expect(parseLevel('awaaz aadhi karo')).toBe(50);
    expect(parseLevel('volume 7 karo')).toBe(70);
    expect(parseLevel('volume 150 percent')).toBe(100);
    expect(parseLevel('volume barhao')).toBeUndefined();
  });
});

describe('rules: Day 5 commands', () => {
  const p = (s: string) => parseRules(s);
  it('timers and duration reminders (no false 10:00 clock time)', () => {
    expect(p('10 minute baad alarm lagao')).toMatchObject({ type: 'alarm', seconds: 600 });
    expect(p('10 minute baad alarm lagao')?.time).toBeUndefined();
    expect(p('5 minute ka timer lagao')).toMatchObject({ type: 'reminder', seconds: 300 });
    expect(p('10 minute baad chai ka reminder')).toMatchObject({ type: 'reminder', seconds: 600, message: 'Chai' });
    expect(p('10 minute baad chai ka reminder')?.time).toBeUndefined();
    expect(p('mujhe 20 minute baad yaad dilana ke chai bana lun')).toMatchObject({ type: 'reminder', seconds: 1200, message: 'Chai bana lun' });
    expect(p('10 minute baad reminder lagao')).toMatchObject({ type: 'reminder', seconds: 600 });
    expect(p('10 minute baad reminder lagao')?.message).toBeUndefined();
  });
  it('clock reminders keep the message', () => {
    expect(p('shaam 5 baje dawai ka reminder')).toMatchObject({ type: 'reminder', time: '17:00', message: 'Dawai' });
    expect(p('raat 9 baje yaad dilana ke gas band karni hai')).toMatchObject({ type: 'reminder', time: '21:00', message: 'Gas band karni hai' });
  });
  it('volume levels and unmute', () => {
    expect(p('volume 50 percent karo')).toMatchObject({ type: 'volume', state: 'set', level: 50 });
    expect(p('awaaz aadhi karo')).toMatchObject({ type: 'volume', state: 'set', level: 50 });
    expect(p('unmute karo')).toMatchObject({ type: 'volume', state: 'on' });
    expect(p('volume mute karo')).toMatchObject({ type: 'volume', state: 'mute' });
    expect(p('awaaz thori kam karo')).toMatchObject({ type: 'volume', state: 'down' });
  });
  it('open app variants', () => {
    expect(p('WhatsApp kholo')).toMatchObject({ type: 'open_app', app: 'Whatsapp' });
    expect(p('settings kholo')).toMatchObject({ type: 'open_app', app: 'Settings' });
    expect(p('youtube par naat chalao')).toMatchObject({ type: 'search_youtube', query: 'naat' });
  });
});

describe('sanitizeIntent / enrich (LLM answers)', () => {
  it('accepts seconds and level, rejects junk', () => {
    expect(sanitizeIntent({ type: 'reminder', seconds: 600 }, 'gemini')).toMatchObject({ seconds: 600 });
    expect(sanitizeIntent({ type: 'reminder', seconds: '120' }, 'gemini')).toMatchObject({ seconds: 120 });
    expect(sanitizeIntent({ type: 'reminder', seconds: -5 }, 'gemini')?.seconds).toBeUndefined();
    expect(sanitizeIntent({ type: 'volume', level: 40 }, 'groq')).toMatchObject({ state: 'set', level: 40 });
    expect(sanitizeIntent({ type: 'volume', level: 400 }, 'groq')?.level).toBeUndefined();
    expect(sanitizeIntent({ type: 'volume', state: 'set' }, 'groq')?.state).toBeUndefined();
  });
  it('fills a duration / level the LLM left out', () => {
    expect(enrich(I({ type: 'reminder' }), 'paanch minute baad yaad dilao')).toMatchObject({ seconds: 300 });
    expect(enrich(I({ type: 'volume' }), 'volume 30% kar do')).toMatchObject({ state: 'set', level: 30 });
    expect(enrich(I({ type: 'alarm', time: '06:00' }), '6 baje')).toEqual(I({ type: 'alarm', time: '06:00' }));
  });
  it('parseIntent enriches remote answers', async () => {
    const llm = jest.fn().mockResolvedValue({ type: 'reminder', source: 'gemini' });
    expect(await parseIntent('chai ke liye thori der mein, das minute mein bata dena', llm)).toMatchObject({ type: 'reminder', seconds: 600 });
  });
});

describe('apps', () => {
  const installed = [
    { label: 'YouTube', package: 'com.google.android.youtube' },
    { label: 'Facebook Lite', package: 'com.facebook.lite' },
    { label: 'Hi Translate', package: 'com.transsion.hitranslate' },
    { label: 'X', package: 'com.twitter.android' },
  ];
  it('appKey strips spaces and filler', () => {
    expect(appKey('You Tube app')).toBe('youtube');
    expect(appKey('Whats-App ko')).toBe('whatsapp');
  });
  it('every known app has a package or a system screen and unique key', () => {
    for (const a of KNOWN_APPS) expect(a.packages.length > 0 || !!a.system).toBe(true);
    expect(new Set(KNOWN_APPS.map(a => a.key)).size).toBe(KNOWN_APPS.length);
  });
  it('known names, Urdu / Hindi script, misspellings', () => {
    expect(resolveApp('YouTube')).toMatchObject({ kind: 'package', packages: ['com.google.android.youtube', 'app.revanced.android.youtube'] });
    expect(resolveApp('یوٹیوب')).toMatchObject({ kind: 'package', label: 'YouTube' });
    expect(resolveApp('watsapp')).toMatchObject({ kind: 'package', label: 'WhatsApp' });
    expect(resolveApp('कैमरा')).toMatchObject({ kind: 'system', screen: 'camera' });
    expect(resolveApp('Settings')).toMatchObject({ kind: 'system', screen: 'settings' });
  });
  it('keeps only installed packages when the list is known (Facebook Lite)', () => {
    expect(resolveApp('facebook', installed)).toMatchObject({ kind: 'package', packages: ['com.facebook.lite'] });
  });
  it('installed label match for unknown names, short labels need an exact match', () => {
    expect(resolveApp('hi translate', installed)).toMatchObject({ kind: 'package', packages: ['com.transsion.hitranslate'] });
    expect(resolveApp('translate', installed)).toMatchObject({ kind: 'package', packages: ['com.transsion.hitranslate'] });
    expect(resolveApp('xylophone', installed)).toMatchObject({ kind: 'store' });
  });
  it('not installed → Play Store', () => {
    expect(resolveApp('Daraz', installed)).toMatchObject({ kind: 'store', query: 'Daraz' });
    expect(resolveApp('Ludo Star', installed)).toMatchObject({ kind: 'store', query: 'Ludo Star' });
  });
});

describe('urls', () => {
  it('encode the spoken words', () => {
    expect(googleSearchUrl('urdu shayari')).toBe('https://www.google.com/search?q=urdu%20shayari');
    expect(googleSearchUrl()).toBe('https://www.google.com/');
    expect(youtubeSearchUrl('naat & qawwali')).toBe('https://www.youtube.com/results?search_query=naat%20%26%20qawwali');
    expect(youtubeSearchUrl(' ')).toBe('https://www.youtube.com/');
    expect(playStoreUrls('Ludo')[0]).toBe('market://search?q=Ludo&c=apps');
    expect(whatsappUrls('Main aa raha hoon')).toEqual(['whatsapp://send?text=Main%20aa%20raha%20hoon', 'https://wa.me/?text=Main%20aa%20raha%20hoon']);
    expect(dialUrl()).toBe('tel:');
    expect(dialUrl('+92 300-1234567')).toBe('tel:+923001234567');
    expect(smsUrl('Salam')).toBe('sms:?body=Salam');
  });
});

describe('runAction', () => {
  it('helpers', () => {
    expect(hhmm12('18:30')).toBe('6:30 PM');
    expect(fmtDuration(600)).toBe('10 minute');
    expect(fmtDuration(5400)).toBe('1 ghanta 30 minute');
    expect(fmtDuration(45)).toBe('45 second');
  });
  it('alarm with a time opens the Clock app prefilled (SKIP_UI false)', async () => {
    const n = fakeNative();
    const r = await runAction(I({ type: 'alarm', time: '06:30' }), deps(n));
    expect(n.setAlarm).toHaveBeenCalledWith(6, 30, 'Awaaz alarm', false);
    expect(r).toMatchObject({ ok: true, title: 'Alarm tayyar', line: 'Alarm · 6:30 AM' });
  });
  it('alarm without time opens the alarm list and says so', async () => {
    const n = fakeNative();
    const r = await runAction(I({ type: 'alarm' }), deps(n));
    expect(n.openSystem).toHaveBeenCalledWith('alarms');
    expect(r.sub).toContain('Waqt samajh nahi aaya');
  });
  it('no clock app → honest failure', async () => {
    const r = await runAction(I({ type: 'alarm', time: '06:00' }), deps(fakeNative({ setAlarm: jest.fn(() => 'no_app') })));
    expect(r).toMatchObject({ ok: false, title: 'Alarm nahi laga', sub: 'Phone par Clock app nahi mili' });
  });
  it('reminder after a duration = Clock timer with the label', async () => {
    const n = fakeNative();
    const r = await runAction(I({ type: 'reminder', seconds: 600, message: 'Chai' }), deps(n));
    expect(n.setTimer).toHaveBeenCalledWith(600, 'Reminder: Chai', false);
    expect(r).toMatchObject({ ok: true, title: 'Timer lag gaya', line: 'Reminder · 10 minute · Chai' });
  });
  it('reminder at a time = labelled alarm; without a time it asks', async () => {
    const n = fakeNative();
    await runAction(I({ type: 'reminder', time: '17:00', message: 'Dawai' }), deps(n));
    expect(n.setAlarm).toHaveBeenCalledWith(17, 0, 'Reminder: Dawai', false);
    expect(await runAction(I({ type: 'reminder', message: 'Dawai' }), deps(n))).toMatchObject({ ok: false, title: 'Kab yaad dilaun?' });
  });
  it('open app: installed package, system screen, Play Store fallback', async () => {
    const n = fakeNative();
    expect(await runAction(I({ type: 'open_app', app: 'Youtube' }), deps(n))).toMatchObject({ ok: true, title: 'YouTube khul gaya' });
    expect(n.launchApp).toHaveBeenCalledWith('com.google.android.youtube');
    expect(await runAction(I({ type: 'open_app', app: 'Camera' }), deps(n))).toMatchObject({ ok: true, title: 'Camera khul gaya' });
    expect(n.openSystem).toHaveBeenCalledWith('camera');
    const open = jest.fn().mockResolvedValue(true);
    const r = await runAction(I({ type: 'open_app', app: 'Ludo Star' }), deps(n, open));
    expect(open).toHaveBeenCalledWith('market://search?q=Ludo%20Star&c=apps');
    expect(r).toMatchObject({ ok: false, title: 'Ludo Star nahi mili', status: 'Play Store khula' });
  });
  it('open app: launch refused for every package → Play Store', async () => {
    const open = jest.fn().mockResolvedValue(true);
    const r = await runAction(I({ type: 'open_app', app: 'WhatsApp' }), deps(fakeNative({ launchApp: jest.fn(() => 'not_installed') }), open));
    expect(r.status).toBe('Play Store khula');
  });
  it('searches open Google / YouTube', async () => {
    const open = jest.fn().mockResolvedValue(true);
    expect(await runAction(I({ type: 'search_google', query: 'skardu weather' }), deps(null, open))).toMatchObject({ ok: true, title: 'Google par dhoond diya' });
    expect(open).toHaveBeenCalledWith('https://www.google.com/search?q=skardu%20weather');
    expect(await runAction(I({ type: 'search_youtube' }), deps(null, open))).toMatchObject({ ok: true, title: 'YouTube khul gaya' });
    const fail = jest.fn().mockRejectedValue(new Error('x'));
    expect(await runAction(I({ type: 'search_google', query: 'a' }), deps(null, fail))).toMatchObject({ ok: false });
  });
  it('torch on/off, no flash, camera busy, undo', async () => {
    const n = fakeNative();
    const on = await runAction(I({ type: 'torch', state: 'on' }), deps(n));
    expect(n.setTorch).toHaveBeenCalledWith(true);
    expect(on).toMatchObject({ ok: true, title: 'Torch on ho gayi', undo: { type: 'torch', state: 'off' } });
    expect((await runAction(I({ type: 'torch', state: 'off' }), deps(n))).title).toBe('Torch band ho gayi');
    expect(await runAction(I({ type: 'torch' }), deps(fakeNative({ setTorch: jest.fn(() => 'no_flash') })))).toMatchObject({ ok: false, title: 'Torch nahi mili' });
    expect((await runAction(I({ type: 'torch' }), deps(fakeNative({ setTorch: jest.fn(() => 'busy') })))).sub).toBe('Camera abhi kisi aur app mein chal raha hai');
  });
  it('volume up / down / mute / unmute / max / set, with undo to the old level', async () => {
    const n = fakeNative();
    const up = await runAction(I({ type: 'volume', state: 'up' }), deps(n));
    expect(n.adjustVolume).toHaveBeenCalledWith('up', 2);
    expect(up).toMatchObject({ ok: true, title: 'Volume barha diya', sub: 'Media volume ab 53% hai (8/15)', undo: { type: 'volume', state: 'set', level: 40 } });
    await runAction(I({ type: 'volume', state: 'down' }), deps(n));
    expect(n.adjustVolume).toHaveBeenLastCalledWith('down', 2);
    await runAction(I({ type: 'volume', state: 'on' }), deps(n));
    expect(n.adjustVolume).toHaveBeenLastCalledWith('unmute', 2);
    await runAction(I({ type: 'volume', state: 'max' }), deps(n));
    expect(n.adjustVolume).toHaveBeenLastCalledWith('max', 2);
    await runAction(I({ type: 'volume', state: 'set', level: 30 }), deps(n));
    expect(n.setVolumePercent).toHaveBeenCalledWith(30);
    const m = fakeNative({ adjustVolume: jest.fn(() => ({ status: 'ok', level: 0, max: 15, muted: true })) });
    expect(await runAction(I({ type: 'volume', state: 'mute' }), deps(m))).toMatchObject({ title: 'Volume mute ho gaya', status: 'Mute' });
    const dnd = fakeNative({ adjustVolume: jest.fn(() => ({ status: 'denied', level: 3, max: 15, muted: false })) });
    expect(await runAction(I({ type: 'volume', state: 'up' }), deps(dnd))).toMatchObject({ ok: false, title: 'Volume nahi badla' });
  });
  it('Wi-Fi / Bluetooth open settings and say honestly why', async () => {
    const n = fakeNative();
    const w = await runAction(I({ type: 'wifi', state: 'on' }), deps(n));
    expect(n.openSystem).toHaveBeenCalledWith('wifi');
    expect(w).toMatchObject({ ok: true, title: 'Wi-Fi settings khul gayi' });
    expect(w.sub).toContain('Android apps ko Wi-Fi khud on nahi karne deta');
    const b = await runAction(I({ type: 'bluetooth', state: 'off' }), deps(n));
    expect(n.openSystem).toHaveBeenCalledWith('bluetooth');
    expect(b.sub).toContain('band');
  });
  it('call / SMS / WhatsApp open the app (user presses Send / Call)', async () => {
    const open = jest.fn().mockResolvedValue(true);
    expect(await runAction(I({ type: 'call', contact: 'Ammi' }), deps(null, open))).toMatchObject({ ok: true, title: 'Dialer khul gaya', sub: 'Ammi ka number chun kar Call dabayein' });
    expect(open).toHaveBeenLastCalledWith('tel:');
    expect(await runAction(I({ type: 'sms', contact: 'Ammi', message: 'khana tayyar hai' }), deps(null, open))).toMatchObject({ title: 'SMS app khul gayi', sub: 'Ammi chunein, phir Send dabayein' });
    expect(open).toHaveBeenLastCalledWith('sms:?body=Khana%20tayyar%20hai');
    const waOpen = jest.fn().mockRejectedValueOnce(new Error('no scheme')).mockResolvedValue(true);
    const wa = await runAction(I({ type: 'whatsapp', contact: 'Ali', message: 'aa raha hoon' }), deps(null, waOpen));
    expect(waOpen).toHaveBeenLastCalledWith('https://wa.me/?text=Aa%20raha%20hoon');
    expect(wa).toMatchObject({ ok: true, title: 'WhatsApp khul gaya', status: 'Message likh diya, aap bhejein' });
  });
  it('old APK without the native module: honest message, never a fake success', async () => {
    for (const i of [I({ type: 'torch' }), I({ type: 'volume', state: 'up' }), I({ type: 'alarm', time: '06:00' }), I({ type: 'wifi' }), I({ type: 'open_app', app: 'YouTube' })]) {
      expect(await runAction(i, deps(null))).toMatchObject({ ok: false, status: 'Purana APK' });
    }
  });
  it('a native crash becomes a failed result', async () => {
    const r = await runAction(I({ type: 'torch' }), deps(fakeNative({ setTorch: jest.fn(() => { throw new Error('boom'); }) })));
    expect(r).toMatchObject({ ok: false, title: 'Kuch galat ho gaya' });
  });
  it('unknown / weather are not actions', async () => {
    expect(await runAction(I({ type: 'unknown' }), deps(null))).toMatchObject({ ok: false });
  });
});
