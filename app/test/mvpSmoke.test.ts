import type { AwaazActionsApi } from '../modules/awaaz-actions';
import { parseIntent } from '../src/brain';
import { runAction, type ActionDeps } from '../src/actions/execute';

/**
 * MVP smoke: every command from the v0.1.0 list, spoken the way users speak
 * (Roman Urdu, English) goes parseIntent -> runAction end to end.
 */
function native(): jest.Mocked<AwaazActionsApi> {
  const vol = { status: 'ok', level: 8, max: 15, muted: false };
  return {
    setAlarm: jest.fn(() => 'ok'),
    setTimer: jest.fn(() => 'ok'),
    listApps: jest.fn(() => [{ label: 'YouTube', package: 'com.google.android.youtube' }]),
    launchApp: jest.fn(() => 'ok'),
    openSystem: jest.fn(() => 'ok'),
    setTorch: jest.fn(() => 'ok'),
    getVolume: jest.fn(() => vol),
    adjustVolume: jest.fn(() => vol),
    setVolumePercent: jest.fn(() => vol),
  } as unknown as jest.Mocked<AwaazActionsApi>;
}

const noLlm = async () => null;

describe('MVP smoke: spoken phrase -> real action', () => {
  const cases: [string, string][] = [
    ['subah 6 baje alarm lagao', 'alarm'],
    ['10 minute baad chai ka reminder', 'reminder'],
    ['youtube kholo', 'open_app'],
    ['google par urdu shayari search karo', 'search_google'],
    ['youtube par naat chalao', 'search_youtube'],
    ['torch on karo', 'torch'],
    ['torch band karo', 'torch'],
    ['volume 50%', 'volume'],
    ['awaaz barhao', 'volume'],
    ['wifi on karo', 'wifi'],
    ['bluetooth kholo', 'bluetooth'],
    ['Ammi ko call karo', 'call'],
    ['Ali ko whatsapp karo ke main late hoon', 'whatsapp'],
    ['Bhai ko sms karo kal milte hain', 'sms'],
    ['turn on the torch', 'torch'],
    ['open youtube', 'open_app'],
    ['set an alarm for 7 am', 'alarm'],
  ];

  it.each(cases)('"%s" is understood as %s', async (text, type) => {
    const i = await parseIntent(text, noLlm);
    expect(i.type).toBe(type);
  });

  it('device actions report real success, never a fake one', async () => {
    const n = native();
    const deps: ActionDeps = { native: n, openURL: jest.fn().mockResolvedValue(true) };
    for (const t of ['torch on karo', 'youtube kholo', 'volume 50%', 'subah 6 baje alarm lagao', 'google par urdu shayari search karo']) {
      const r = await runAction(await parseIntent(t, noLlm), deps);
      expect({ t, ok: r.ok, sub: r.sub }).toEqual({ t, ok: true, sub: r.sub });
      expect(r.title.length).toBeGreaterThan(0);
    }
  });

  it('old APK without the native module says so instead of pretending', async () => {
    const deps: ActionDeps = { native: null, openURL: jest.fn().mockResolvedValue(true) };
    const r = await runAction(await parseIntent('torch on karo', noLlm), deps);
    expect(r.ok).toBe(false);
    expect(r.sub).toMatch(/APK/i);
  });

  it('nonsense stays unknown', async () => {
    expect((await parseIntent('asdf qwer', noLlm)).type).toBe('unknown');
  });
});
