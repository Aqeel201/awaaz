import type { AwaazActionsApi } from '../modules/awaaz-actions';
import { backgroundDeps, NOTIFIED_SUB, runAction, type ActionResult } from '../src/actions/execute';
import {
  BackgroundAgent,
  COMMAND_TIMEOUT_MS,
  RESUME_DELAY_MS,
  SAY,
  SETTLE_MS,
  backgroundAgentRunning,
  confirmText,
  confirmUrls,
  runAgentTask,
  spokenResult,
  stopBackgroundAgent,
  type AgentDeps,
} from '../src/background/agent';
import type { Intent } from '../src/brain/intents';
import { parseRules } from '../src/brain/rules';
import { replyAttempts } from '../src/voice/tts';
import { commandAfterWake } from '../src/voice/wakeMatch';
import { MAX_SETTLE_MS, WakeListener } from '../src/wake/WakeListener';

const stt = (global as unknown as { __stt: any }).__stt;
const flush = async () => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};

const I = (i: Omit<Intent, 'source'>): Intent => ({ source: 'rules', ...i });
const okResult = (title: string): ActionResult => ({ ok: true, title, sub: 'sub', line: 'line', status: 'done' });

function fakeAppState(initial = 'background') {
  let state = initial;
  const subs = new Set<(s: string) => void>();
  return {
    current: () => state,
    subscribe: (cb: (s: string) => void) => {
      subs.add(cb);
      return { remove: () => subs.delete(cb) };
    },
    set(s: string) {
      state = s;
      subs.forEach(cb => cb(s));
    },
  };
}

function makeDeps(over: Partial<AgentDeps> = {}) {
  const app = fakeAppState();
  const deps: AgentDeps & { app: ReturnType<typeof fakeAppState> } = {
    app,
    engine: stt,
    appState: app,
    loadSettings: jest.fn(async () => ({ enabled: true, name: 'Awaaz' })),
    parse: jest.fn(async (t: string) => parseRules(t) ?? I({ type: 'unknown' })),
    run: jest.fn(async (i: Intent) => okResult(i.type === 'torch' ? 'Torch on ho gayi' : 'Done')),
    confirm: jest.fn(() => 'notification' as const),
    weather: jest.fn(async () => 'Abhi Skardu mein 2°C hai.'),
    speak: jest.fn(async () => undefined),
    record: jest.fn(),
    stopNative: jest.fn(),
    now: () => 1000,
    ...over,
  };
  return deps;
}

beforeEach(() => {
  jest.useRealTimers();
  stt.start.mockClear();
  stt.abort.mockClear();
  stopBackgroundAgent();
});

describe('commandAfterWake', () => {
  it('returns the words after the wake phrase', () => {
    expect(commandAfterWake('hey awaaz torch on karo', 'Awaaz')).toBe('torch on karo');
    expect(commandAfterWake('Hey Awaz, volume barhao', 'Awaaz')).toBe('volume barhao');
    expect(commandAfterWake('hey jugnu ammi ko call karo', 'Jugnu')).toBe('ammi ko call karo');
  });
  it('first name is the wake phrase when it repeats', () => {
    expect(commandAfterWake('hey awaaz awaaz barhao', 'Awaaz')).toBe('awaaz barhao');
  });
  it('empty when nothing follows or the name is missing', () => {
    expect(commandAfterWake('hey awaaz', 'Awaaz')).toBe('');
    expect(commandAfterWake('torch on karo', 'Awaaz')).toBe('');
  });
  it('keeps Urdu script for the parser', () => {
    expect(commandAfterWake('ہے آواز ٹارچ جلاؤ', 'Awaaz')).toBe('ٹارچ جلاؤ');
  });
});

describe('WakeListener settle (background)', () => {
  it('waits for the command said in the same breath', async () => {
    jest.useFakeTimers();
    const onWake = jest.fn();
    const l = new WakeListener({ name: 'Awaaz', engine: stt, onWake, settleMs: 1000 });
    await l.start();
    stt.emit('result', { isFinal: false, results: [{ transcript: 'hey awaaz' }] });
    expect(onWake).not.toHaveBeenCalled();
    stt.emit('result', { isFinal: false, results: [{ transcript: 'hey awaaz torch on' }] });
    stt.emit('result', { isFinal: true, results: [{ transcript: 'hey awaaz torch on karo' }] });
    expect(onWake).toHaveBeenCalledWith('hey awaaz torch on karo');
    l.stop();
  });
  it('fires after silence, and never twice', async () => {
    jest.useFakeTimers();
    const onWake = jest.fn();
    const l = new WakeListener({ name: 'Awaaz', engine: stt, onWake, settleMs: 1000 });
    await l.start();
    stt.emit('result', { isFinal: false, results: [{ transcript: 'hey awaaz' }] });
    jest.advanceTimersByTime(1000);
    expect(onWake).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(MAX_SETTLE_MS);
    expect(onWake).toHaveBeenCalledTimes(1);
    l.stop();
  });
  it('fires on the end of the take', async () => {
    const onWake = jest.fn();
    const l = new WakeListener({ name: 'Awaaz', engine: stt, onWake, settleMs: 1000 });
    await l.start();
    stt.emit('result', { isFinal: false, results: [{ transcript: 'hey awaaz volume' }] });
    stt.emit('end');
    expect(onWake).toHaveBeenCalledWith('hey awaaz volume');
    l.stop();
  });
  it('without settleMs wakes at once (app behaviour)', async () => {
    const onWake = jest.fn();
    const l = new WakeListener({ name: 'Awaaz', engine: stt, onWake });
    await l.start();
    stt.emit('result', { isFinal: false, results: [{ transcript: 'hey awaaz' }] });
    expect(onWake).toHaveBeenCalledWith('hey awaaz');
    l.stop();
  });
});

describe('BackgroundAgent', () => {
  it('switch off: stops the service and ends at once', async () => {
    const d = makeDeps({ loadSettings: jest.fn(async () => ({ enabled: false, name: 'Awaaz' })) });
    await new BackgroundAgent(d).run();
    expect(d.stopNative).toHaveBeenCalled();
    expect(stt.start).not.toHaveBeenCalled();
  });

  it('listens in the background and runs a one-breath command, speaking the result', async () => {
    const d = makeDeps();
    const agent = new BackgroundAgent(d);
    const done = agent.run();
    await flush();
    expect(agent.isListening).toBe(true);
    expect(stt.start).toHaveBeenCalled();
    await agent.onWake('hey awaaz torch on karo');
    expect(d.parse).toHaveBeenCalledWith('torch on karo');
    expect(d.run).toHaveBeenCalledWith(expect.objectContaining({ type: 'torch', state: 'on' }));
    expect(d.speak).toHaveBeenLastCalledWith('Torch on ho gayi');
    expect(d.record).toHaveBeenCalledWith(expect.objectContaining({ role: 'user', text: 'torch on karo' }));
    expect(d.record).toHaveBeenCalledWith(expect.objectContaining({ role: 'action', title: 'Torch', status: 'done' }));
    await flush();
    expect(agent.isListening).toBe(true); // listening again
    agent.stop();
    await done;
  });

  it('rests while the app is on screen and listens again after it leaves', async () => {
    jest.useFakeTimers();
    const d = makeDeps();
    d.app.set('active');
    const agent = new BackgroundAgent(d);
    const done = agent.run();
    await flush();
    expect(agent.isListening).toBe(false);
    d.app.set('background');
    expect(agent.isListening).toBe(false);
    jest.advanceTimersByTime(RESUME_DELAY_MS);
    expect(agent.isListening).toBe(true);
    d.app.set('active');
    expect(agent.isListening).toBe(false);
    agent.stop();
    await done;
  });

  it('call / message: asks with the confirm, never runs it', async () => {
    const d = makeDeps();
    const agent = new BackgroundAgent(d);
    await agent.handle('ali ko whatsapp karo ke main aa raha hoon');
    expect(d.run).not.toHaveBeenCalled();
    expect(d.confirm).toHaveBeenCalledWith('WhatsApp · Ali', expect.stringContaining('“Main aa raha hoon”'), 'Haan, bhej do', expect.arrayContaining([expect.stringMatching(/^whatsapp:\/\/send\?text=Main%20aa%20raha%20hoon/)]));
    expect(d.speak).toHaveBeenLastCalledWith(SAY.confirmNotification('Bhej doon?'));
    expect(d.record).toHaveBeenCalledWith(expect.objectContaining({ role: 'action', status: 'Aap ke Haan ka intezar' }));
  });

  it('call with the overlay card', async () => {
    const d = makeDeps({ confirm: jest.fn(() => 'overlay' as const) });
    await new BackgroundAgent(d).handle('ammi ko call karo');
    expect(d.confirm).toHaveBeenCalledWith('Call · Ammi', expect.stringContaining('dialer'), 'Haan, call karo', ['tel:']);
    expect(d.run).not.toHaveBeenCalled();
    expect(d.speak).toHaveBeenLastCalledWith(SAY.confirmOverlay('Call laga doon?'));
  });

  it('no confirm in this APK (or notifications off): says so and does nothing', async () => {
    for (const status of [null, 'no_notify' as const]) {
      const d = makeDeps({ confirm: jest.fn(() => status) });
      await new BackgroundAgent(d).handle('ammi ko call karo');
      expect(d.run).not.toHaveBeenCalled();
      expect(d.speak).toHaveBeenLastCalledWith(SAY.noConfirm);
    }
  });

  it('a throwing confirm is treated as no confirm', async () => {
    const d = makeDeps({
      confirm: jest.fn(() => {
        throw new Error('x');
      }),
    });
    await new BackgroundAgent(d).handle('ali ko sms karo ke salam');
    expect(d.run).not.toHaveBeenCalled();
    expect(d.speak).toHaveBeenLastCalledWith(SAY.noConfirm);
  });

  it('weather and unknown are spoken', async () => {
    const d = makeDeps();
    const a = new BackgroundAgent(d);
    await a.handle('kal mausam kaisa hoga');
    expect(d.weather).toHaveBeenCalledWith('kal');
    expect(d.speak).toHaveBeenLastCalledWith('Abhi Skardu mein 2°C hai.');
    await a.handle('blah blah');
    expect(d.speak).toHaveBeenLastCalledWith(SAY.unknown);
  });

  it('a failed action says why', async () => {
    const d = makeDeps({ run: jest.fn(async () => ({ ok: false, title: 'Alarm: notification par tap karein', sub: NOTIFIED_SUB, line: 'Alarm', status: 'Notification bheji' })) });
    await new BackgroundAgent(d).handle('subah 6 baje alarm lagao');
    expect(d.speak).toHaveBeenLastCalledWith(`Alarm: notification par tap karein. ${NOTIFIED_SUB}`);
  });

  it('only the wake phrase: says "Ji?" and takes the command', async () => {
    const d = makeDeps();
    const agent = new BackgroundAgent(d);
    const p = agent.onWake('hey awaaz');
    await flush();
    expect(d.speak).toHaveBeenCalledWith(SAY.ask);
    stt.emit('end'); // late end of the wake take: ignored
    stt.emit('error', { error: 'aborted' }); // ignored too
    stt.emit('start');
    stt.emit('result', { isFinal: false, results: [{ transcript: 'volume' }] });
    stt.emit('result', { isFinal: true, results: [{ transcript: 'volume barhao' }] });
    await p;
    expect(d.run).toHaveBeenCalledWith(expect.objectContaining({ type: 'volume', state: 'up' }));
  });

  it('nothing heard after "Ji?"', async () => {
    jest.useFakeTimers();
    const d = makeDeps();
    const p = new BackgroundAgent(d).onWake('hey awaaz');
    await flush();
    jest.advanceTimersByTime(COMMAND_TIMEOUT_MS);
    await p;
    expect(d.speak).toHaveBeenLastCalledWith(SAY.nothing);
    expect(d.run).not.toHaveBeenCalled();
  });

  it('a crash while handling is spoken, and listening goes on', async () => {
    const d = makeDeps({ parse: jest.fn(async () => Promise.reject(new Error('boom'))) });
    const agent = new BackgroundAgent(d);
    const done = agent.run();
    await flush();
    await agent.onWake('hey awaaz torch on');
    expect(d.speak).toHaveBeenLastCalledWith(SAY.error);
    await flush();
    expect(agent.isListening).toBe(true);
    agent.stop();
    await done;
  });

  it('one agent at a time; the switch stops it', async () => {
    const d = makeDeps();
    const first = runAgentTask(() => d);
    await flush();
    expect(backgroundAgentRunning()).toBe(true);
    await runAgentTask(() => d); // returns at once
    expect(d.loadSettings).toHaveBeenCalledTimes(1);
    stopBackgroundAgent();
    await first;
    expect(backgroundAgentRunning()).toBe(false);
  });

  it('settle time is short enough to feel live', () => {
    expect(SETTLE_MS).toBeLessThanOrEqual(1500);
  });
});

describe('confirm text and links', () => {
  it('match the app confirm screen', () => {
    expect(confirmUrls(I({ type: 'call', contact: 'Ammi' }))).toEqual(['tel:']);
    expect(confirmUrls(I({ type: 'sms', message: 'salam' }))).toEqual(['sms:?body=Salam']);
    expect(confirmUrls(I({ type: 'whatsapp', message: 'salam' }))[0]).toBe('whatsapp://send?text=Salam');
    expect(confirmText(I({ type: 'whatsapp' })).body).toMatch(/khaali/);
    expect(confirmText(I({ type: 'sms', contact: 'Ali', message: 'hi' })).title).toBe('SMS · Ali');
  });
  it('spoken result', () => {
    expect(spokenResult(okResult('Torch on ho gayi'))).toBe('Torch on ho gayi');
  });
});

describe('background actions (app closed)', () => {
  function fakeNative(over: Partial<AwaazActionsApi> = {}): AwaazActionsApi {
    return {
      setAlarm: jest.fn(() => 'notified'),
      setTimer: jest.fn(() => 'ok'),
      listApps: jest.fn(() => [{ label: 'YouTube', package: 'com.google.android.youtube' }]),
      launchApp: jest.fn(() => 'notified'),
      openSystem: jest.fn(() => 'notified'),
      setTorch: jest.fn(() => 'ok'),
      getVolume: jest.fn(() => ({ status: 'ok', level: 5, max: 15, muted: false })),
      adjustVolume: jest.fn(() => ({ status: 'ok', level: 7, max: 15, muted: false })),
      setVolumePercent: jest.fn(() => ({ status: 'ok', level: 7, max: 15, muted: false })),
      openUrl: jest.fn(() => 'notified'),
      ...over,
    } as AwaazActionsApi;
  }

  it('"notified" is reported honestly, never as done', async () => {
    const n = fakeNative();
    const deps = backgroundDeps(n);
    const alarm = await runAction(I({ type: 'alarm', time: '06:00' }), deps);
    expect(alarm).toMatchObject({ ok: false, title: 'Alarm: notification par tap karein', status: 'Notification bheji' });
    const app = await runAction(I({ type: 'open_app', app: 'YouTube' }), deps);
    expect(app.title).toBe('YouTube: notification par tap karein');
    const search = await runAction(I({ type: 'search_google', query: 'skardu' }), deps);
    expect(search.title).toBe('Google: notification par tap karein');
    expect(n.openUrl).toHaveBeenCalledWith('https://www.google.com/search?q=skardu');
    const wifi = await runAction(I({ type: 'wifi', state: 'on' }), deps);
    expect(wifi.title).toBe('Wi-Fi settings: notification par tap karein');
  });

  it('torch and volume work directly from the background', async () => {
    const deps = backgroundDeps(fakeNative());
    expect((await runAction(I({ type: 'torch', state: 'on' }), deps)).ok).toBe(true);
    expect((await runAction(I({ type: 'volume', state: 'up' }), deps)).ok).toBe(true);
    expect((await runAction(I({ type: 'reminder', seconds: 600 }), deps)).title).toBe('Timer lag gaya');
  });

  it('opened links count as done; missing apps and old APKs fail', async () => {
    expect((await runAction(I({ type: 'search_youtube', query: 'naat' }), backgroundDeps(fakeNative({ openUrl: jest.fn(() => 'ok') })))).ok).toBe(true);
    expect((await runAction(I({ type: 'search_youtube', query: 'naat' }), backgroundDeps(fakeNative({ openUrl: jest.fn(() => 'no_app') })))).ok).toBe(false);
    const old = fakeNative();
    delete (old as Partial<AwaazActionsApi>).openUrl;
    expect((await runAction(I({ type: 'search_google', query: 'x' }), backgroundDeps(old))).ok).toBe(false);
  });

  it('notifications off: says why', async () => {
    const r = await runAction(I({ type: 'alarm', time: '07:00' }), backgroundDeps(fakeNative({ setAlarm: jest.fn(() => 'no_notify') })));
    expect(r.ok).toBe(false);
    expect(r.sub).toMatch(/notifications off/);
  });
});

describe('spoken replies', () => {
  it('Roman Urdu replies prefer Hindi / English voices, then the default', () => {
    const a = replyAttempts('Torch on ho gayi', [
      { identifier: 'ur', name: 'ur', language: 'ur-PK' },
      { identifier: 'en', name: 'en', language: 'en-IN' },
    ]);
    expect(a.map(x => x.language ?? 'default')).toEqual(['en', 'ur', 'default']);
    expect(replyAttempts('x', []).map(x => x.language ?? 'default')).toEqual(['hi', 'en', 'ur', 'default']);
  });
});
