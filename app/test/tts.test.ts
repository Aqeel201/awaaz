import * as Speech from 'expo-speech';

import {
  ATTEMPT_START_MS,
  SPEAKING_POLL_MS,
  __resetVoiceCache,
  buildAttempts,
  installedVoices,
  langRank,
  planVoice,
  playSample,
  rankVoices,
  scriptFor,
  speakWithFallback,
  stopSpeaking,
  type TtsVoice,
} from '../src/voice/tts';

const v = (identifier: string, language: string): TtsVoice => ({ identifier, name: identifier, language });
const mocked = Speech as jest.Mocked<typeof Speech>;
type Opts = NonNullable<Parameters<typeof Speech.speak>[1]>;

/** Engine stub: `accept(opts)` decides whether an utterance speaks (start + done) or errors. */
const engine = (accept: (o: Opts) => boolean) =>
  mocked.speak.mockImplementation((_t, o) => {
    if (!o) return;
    if (accept(o)) {
      o.onStart?.();
      o.onDone?.();
    } else o.onError?.(new Error(`not supported: ${o.language ?? 'default'}`));
  });

beforeEach(() => {
  jest.clearAllMocks();
  mocked.speak.mockReset();
  mocked.isSpeakingAsync.mockResolvedValue(false);
  mocked.getAvailableVoicesAsync.mockResolvedValue([] as never);
  __resetVoiceCache();
});

afterEach(() => {
  jest.useRealTimers();
});

it('prefers Urdu, then Hindi, then Indian English', () => {
  expect(langRank('ur-PK')).toBeLessThan(langRank('hi-IN'));
  expect(langRank('hi-IN')).toBeLessThan(langRank('en-IN'));
  expect(langRank('fr-FR')).toBe(Infinity);
  const ranked = rankVoices([v('en-in-x-ena-local', 'en-IN'), v('fr', 'fr-FR'), v('hi-in-x-hia-network', 'hi-IN'), v('hi-in-x-hia-local', 'hi-IN')]);
  expect(ranked.map(r => r.identifier)).toEqual(['hi-in-x-hia-local', 'hi-in-x-hia-network', 'en-in-x-ena-local']);
});

it('gives the four Awaaz voices different installed voices and their own pitch/rate', () => {
  const installed = [v('hi-in-x-hia-local', 'hi-IN'), v('hi-in-x-hic-local', 'hi-IN'), v('hi-in-x-hid-local', 'hi-IN'), v('hi-in-x-hie-local', 'hi-IN')];
  const plans = (['zara', 'hamza', 'noor', 'rehan'] as const).map(id => planVoice(id, installed));
  expect(new Set(plans.map(p => p.ttsVoice)).size).toBe(4);
  expect(plans.map(p => p.pitch)).toEqual([1.1, 0.85, 1.2, 0.95]);
  expect(plans[0]).toMatchObject({ language: 'hi-IN', script: 'hindi' });
  expect(plans[0].text).toContain('ज़ारा');
});

it('uses Urdu script for an Urdu voice and Roman Urdu for English', () => {
  expect(scriptFor('ur-PK')).toBe('urdu');
  expect(scriptFor('en-IN')).toBe('roman');
  expect(planVoice('hamza', [v('ur-pk-x-cfn-local', 'ur-PK')]).text).toContain('حمزہ');
  expect(planVoice('rehan', [v('en-in-x-ene-local', 'en-IN')]).text).toBe('Kya haal hai dost? Main Rehan hoon. Bolo, kya karna hai?');
});

it('plans the engine default (ur-PK) when no voices are listed', () => {
  expect(planVoice('zara', [])).toMatchObject({ ttsVoice: undefined, language: 'ur-PK', script: 'urdu' });
});

describe('installedVoices', () => {
  it('retries the voice list up to 3 times while the engine binds', async () => {
    mocked.getAvailableVoicesAsync
      .mockResolvedValueOnce([] as never)
      .mockRejectedValueOnce(new Error('not ready'))
      .mockResolvedValueOnce([v('ur-pk-x-cfn-local', 'ur-PK')] as never);
    expect(await installedVoices(1)).toHaveLength(1);
    expect(mocked.getAvailableVoicesAsync).toHaveBeenCalledTimes(3);
    // cached once non-empty
    expect(await installedVoices(1)).toHaveLength(1);
    expect(mocked.getAvailableVoicesAsync).toHaveBeenCalledTimes(3);
  });

  it('gives up after 3 empty reads and does not cache the empty list', async () => {
    expect(await installedVoices(1)).toEqual([]);
    expect(mocked.getAvailableVoicesAsync).toHaveBeenCalledTimes(3);
    await installedVoices(1);
    expect(mocked.getAvailableVoicesAsync).toHaveBeenCalledTimes(6);
  });
});

describe('buildAttempts', () => {
  it('planned voice, then language only, then engine default (Urdu phone)', () => {
    const a = buildAttempts('zara', [v('ur-pk-x-cfn-network', 'ur-PK'), v('en-us-x-sfg-local', 'en-US')]);
    expect(a.map(x => [x.kind, x.language, x.voice])).toEqual([
      ['planned', 'ur', 'ur-pk-x-cfn-network'],
      ['language', 'ur', undefined],
      ['language', 'en', undefined],
      ['default', undefined, undefined],
    ]);
    expect(a[0].text).toContain('زارا');
    expect(a[3].text).toBe('Assalam o alaikum! Main Zara hoon. Bataiye, kya kaam karoon?');
  });

  it('tries ur → hi → en → default when the voice list is empty, Roman Urdu for en/default', () => {
    const a = buildAttempts('rehan', []);
    expect(a.map(x => x.language)).toEqual(['ur', 'hi', 'en', undefined]);
    expect(a.map(x => x.script)).toEqual(['urdu', 'hindi', 'roman', 'roman']);
    expect(a.every(x => x.voice === undefined)).toBe(true);
  });
});

describe('speakWithFallback', () => {
  const attempts = buildAttempts('zara', [v('ur-pk-x-cfn-network', 'ur-PK'), v('hi-in-x-hia-local', 'hi-IN')]);

  it('falls back to language only when the planned voice errors', async () => {
    engine(o => !o.voice);
    const onStart = jest.fn();
    const onEnd = jest.fn();
    const r = await speakWithFallback(attempts, 1.1, 0.95, { onStart, onEnd });
    expect(mocked.speak).toHaveBeenCalledTimes(2);
    expect(mocked.speak.mock.calls[1][1]).toMatchObject({ language: 'ur', pitch: 1.1, rate: 0.95 });
    expect(mocked.speak.mock.calls[1][1]).not.toHaveProperty('voice');
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onStart.mock.calls[0][0]).toMatchObject({ index: 1, fallback: false });
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith('done', undefined, expect.objectContaining({ index: 1 }));
    expect(r.outcome).toBe('done');
  });

  it('moves on when an attempt never starts within the timeout', async () => {
    jest.useFakeTimers();
    mocked.speak.mockImplementation((_t, o) => {
      if (o?.language === 'hi') {
        o.onStart?.();
        o.onDone?.();
      } // planned + ur: silent, never start
    });
    const onEnd = jest.fn();
    const p = speakWithFallback(attempts, 1, 1, { onEnd });
    await jest.advanceTimersByTimeAsync(ATTEMPT_START_MS * 2 + 50);
    await p;
    expect(mocked.speak.mock.calls.map(c => c[1]?.language)).toEqual(['ur', 'ur', 'hi']);
    expect(mocked.stop).toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledWith('done', undefined, expect.objectContaining({ index: 2, fallback: false }));
  });

  it('counts isSpeaking as a start when onStart never comes', async () => {
    jest.useFakeTimers();
    mocked.isSpeakingAsync.mockResolvedValue(true);
    const onStart = jest.fn();
    const p = speakWithFallback(attempts, 1, 1, { onStart });
    await jest.advanceTimersByTimeAsync(SPEAKING_POLL_MS + 10);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(mocked.speak).toHaveBeenCalledTimes(1);
    const done = mocked.speak.mock.calls[0][1]!;
    done.onDone?.();
    await expect(p).resolves.toMatchObject({ outcome: 'done' });
  });

  it('ends on the engine default with Roman Urdu and flags it as fallback', async () => {
    engine(o => !o.language && !o.voice);
    const onEnd = jest.fn();
    await speakWithFallback(buildAttempts('noor', []), 1.2, 1.08, { onEnd });
    const last = mocked.speak.mock.calls.at(-1)!;
    expect(last[0]).toBe('Hello! Main Noor hoon. Chalein, jaldi se kaam shuru karte hain!');
    expect(last[1]).not.toHaveProperty('language');
    expect(onEnd).toHaveBeenCalledWith('done', undefined, expect.objectContaining({ fallback: true, attempt: expect.objectContaining({ kind: 'default' }) }));
  });

  it('reports an error (once, no info) only when every attempt fails', async () => {
    engine(() => false);
    const onStart = jest.fn();
    const onEnd = jest.fn();
    const r = await speakWithFallback(attempts, 1, 1, { onStart, onEnd });
    expect(mocked.speak).toHaveBeenCalledTimes(attempts.length);
    expect(onStart).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith('error', 'not supported: default');
    expect(r).toEqual({ outcome: 'error' });
  });

  it('stops the chain when the user stops', async () => {
    mocked.speak.mockImplementation((_t, o) => {
      void stopSpeaking();
      o?.onStopped?.();
    });
    const onEnd = jest.fn();
    const r = await speakWithFallback(attempts, 1, 1, { onEnd });
    expect(mocked.speak).toHaveBeenCalledTimes(1);
    expect(r.outcome).toBe('stopped');
    expect(onEnd).toHaveBeenCalledWith('stopped');
  });
});

it('playSample speaks the planned voice first and falls back on error', async () => {
  mocked.getAvailableVoicesAsync.mockResolvedValue([v('ur-pk-x-cfn-local', 'ur-PK')] as never);
  engine(o => !o.voice);
  const onEnd = jest.fn();
  const plan = await playSample('zara', { onEnd });
  expect(mocked.stop).toHaveBeenCalled();
  expect(mocked.speak).toHaveBeenNthCalledWith(1, plan.text, expect.objectContaining({ language: 'ur', voice: 'ur-pk-x-cfn-local', pitch: 1.1, rate: 0.95 }));
  expect(mocked.speak).toHaveBeenNthCalledWith(2, plan.text, expect.objectContaining({ language: 'ur' }));
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(onEnd).toHaveBeenCalledWith('done', undefined, expect.objectContaining({ index: 1 }));
});
