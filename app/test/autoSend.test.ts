import type { AutoSendApi, AutoSendResult } from '../modules/awaaz-accessibility';
import { ARM_WINDOW_MS, withAutoSend } from '../src/actions/autosend';
import { runAction, type ActionDeps } from '../src/actions/execute';
import type { Intent } from '../src/brain/intents';
import { DEFAULT_PREFS, parsePrefs } from '../src/settings/prefs';

/* eslint-disable @typescript-eslint/no-require-imports */
const plugin = require('../plugins/withAwaazAccessibility');

function fakeAuto(results: AutoSendResult[], available = true, armOk = true) {
  let i = 0;
  const api = {
    available: jest.fn(async () => available),
    arm: jest.fn(() => armOk),
    result: jest.fn((): AutoSendResult => results[Math.min(i++, results.length - 1)]),
    cancel: jest.fn(),
  };
  return api satisfies AutoSendApi;
}
const wa = (over: Partial<Intent> = {}): Intent => ({ type: 'whatsapp', contact: 'Ammi', number: '+923001234567', message: 'main aa raha hoon', source: 'rules', ...over });
const deps = (auto: AutoSendApi | null, openURL: ActionDeps['openURL'] = jest.fn().mockResolvedValue(true)): ActionDeps => ({ native: null, openURL, autoSend: auto, sleep: async () => undefined });

describe('withAutoSend', () => {
  it('arms before opening and reports sent when the service pressed Send', async () => {
    const auto = fakeAuto(['waiting', 'waiting', 'sent']);
    const order: string[] = [];
    auto.arm.mockImplementation(() => (order.push('arm'), true));
    const r = await withAutoSend(auto, async () => (order.push('open'), 'ok' as const), async () => undefined);
    expect(order).toEqual(['arm', 'open']);
    expect(auto.arm).toHaveBeenCalledWith(ARM_WINDOW_MS);
    expect(r).toEqual({ opened: 'ok', outcome: 'sent' });
    expect(auto.cancel).toHaveBeenCalled();
  });
  it('times out honestly and disarms', async () => {
    const auto = fakeAuto(['waiting']);
    const r = await withAutoSend(auto, async () => 'ok', async () => undefined);
    expect(r.outcome).toBe('timeout');
    expect(auto.cancel).toHaveBeenCalled();
  });
  it('stops waiting when the service says there was no Send button', async () => {
    const auto = fakeAuto(['no_button']);
    expect((await withAutoSend(auto, async () => 'ok', async () => undefined)).outcome).toBe('timeout');
    expect(auto.result).toHaveBeenCalledTimes(2);
  });
  it('never arms when off, unavailable or unarmable', async () => {
    for (const auto of [null, fakeAuto(['sent'], false), fakeAuto(['sent'], true, false)]) {
      const open = jest.fn().mockResolvedValue('ok');
      const r = await withAutoSend(auto, open);
      expect(r).toEqual({ opened: 'ok', outcome: 'off' });
      if (auto) expect(auto.result).not.toHaveBeenCalled();
    }
  });
  it('does not wait when the chat could not be opened or only a notification was posted', async () => {
    const a = fakeAuto(['sent']);
    expect((await withAutoSend(a, async () => 'notified')).outcome).toBe('off');
    expect(a.cancel).toHaveBeenCalled();
    expect((await withAutoSend(fakeAuto(['sent']), async () => false)).opened).toBe(false);
  });
});

describe('WhatsApp action with auto-send', () => {
  it('says "bhej diya" only after the service pressed Send', async () => {
    const r = await runAction(wa(), deps(fakeAuto(['waiting', 'sent'])));
    expect(r).toMatchObject({ ok: true, title: 'WhatsApp message bhej diya', status: 'Bhej diya' });
  });
  it('falls back to "Send khud dabayein" when auto-send did not happen', async () => {
    const r = await runAction(wa(), deps(fakeAuto(['waiting'])));
    expect(r.ok).toBe(true);
    expect(r.title).toBe('WhatsApp khul gaya');
    expect(r.sub).toMatch(/auto-send nahi hua: Send khud dabayein/);
  });
  it('is unchanged without a number, without text, or with no auto-send support', async () => {
    const auto = fakeAuto(['sent']);
    await runAction(wa({ number: undefined }), deps(auto));
    await runAction(wa({ message: undefined }), deps(auto));
    expect(auto.arm).not.toHaveBeenCalled();
    const r = await runAction(wa(), deps(null));
    expect(r.title).toBe('WhatsApp khul gaya');
    expect(r.sub).toMatch(/Send dabayein/);
  });
  it('never auto-sends SMS or calls', async () => {
    const auto = fakeAuto(['sent']);
    await runAction(wa({ type: 'sms' }), deps(auto));
    await runAction(wa({ type: 'call' }), deps(auto));
    expect(auto.arm).not.toHaveBeenCalled();
  });
});

describe('prefs and service', () => {
  it('auto-send switch defaults on and parses', () => {
    expect(DEFAULT_PREFS.autoSendWhatsApp).toBe(true);
    expect(parsePrefs(JSON.stringify({ autoSendWhatsApp: false })).autoSendWhatsApp).toBe(false);
  });
  it('service reads window content, only clicks when armed, only in WhatsApp', () => {
    expect(plugin.XML).toMatch(/canRetrieveWindowContent="true"/);
    expect(plugin.XML).toMatch(/packageNames="com.whatsapp,com.whatsapp.w4b"/);
    expect(plugin.XML).toMatch(/flagReportViewIds/);
    expect(plugin.KOTLIN).toMatch(/armed_until/);
    expect(plugin.KOTLIN).toMatch(/if \(until == 0L\) return/);
    expect(plugin.KOTLIN).toMatch(/ACTION_CLICK/);
    expect(plugin.KOTLIN).toMatch(/\$pkg:id\/send/);
  });
});
