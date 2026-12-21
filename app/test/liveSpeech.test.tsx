import { act, renderHook } from '@testing-library/react-native';

import type { SttEngine } from '../src/voice/stt';
import { useLiveSpeech } from '../src/voice/useLiveSpeech';

function fakeEngine(over: Partial<SttEngine> = {}) {
  const l: Record<string, (e: never) => void> = {};
  const engine = {
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
    isRecognitionAvailable: () => true,
    getPermissionsAsync: async () => ({ granted: true }),
    requestPermissionsAsync: async () => ({ granted: true }),
    addListener: (ev: string, cb: (e: never) => void) => {
      l[ev] = cb;
      return { remove: jest.fn() };
    },
    ...over,
  } as unknown as SttEngine;
  return { engine, emit: (ev: string, e?: unknown) => l[ev]?.(e as never) };
}
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

it('streams interim text and finishes on a final result', async () => {
  const { engine, emit } = fakeEngine();
  const { result } = await renderHook(() => useLiveSpeech(true, engine));
  await flush();
  expect((engine.start as jest.Mock).mock.calls[0][0].lang).toBe('ur-PK');
  await act(async () => emit('result', { isFinal: false, results: [{ transcript: 'ammi ko' }] }));
  expect(result.current.text).toBe('ammi ko');
  expect(result.current.final).toBeNull();
  await act(async () => emit('result', { isFinal: true, results: [{ transcript: 'ammi ko call lagao' }] }));
  expect(result.current.final).toBe('ammi ko call lagao');
});

it('tries Hindi then English when nothing is heard', async () => {
  const { engine, emit } = fakeEngine();
  const { result } = await renderHook(() => useLiveSpeech(true, engine));
  await flush();
  await act(async () => emit('error', { error: 'no-speech' }));
  await act(async () => emit('error', { error: 'language-not-supported' }));
  const langs = (engine.start as jest.Mock).mock.calls.map(c => c[0].lang);
  expect(langs).toEqual(['ur-PK', 'hi-IN', 'en-IN']);
  await act(async () => emit('error', { error: 'no-speech' }));
  expect(result.current.error).toContain('Kuch sunai nahi diya');
});

it('explains a denied microphone and an unavailable recogniser', async () => {
  const a = fakeEngine({ getPermissionsAsync: async () => ({ granted: false }), requestPermissionsAsync: async () => ({ granted: false, canAskAgain: false }) });
  const r1 = await renderHook(() => useLiveSpeech(true, a.engine));
  await flush();
  expect(r1.result.current.error).toContain('Mic ki ijazat');
  const b = fakeEngine({ isRecognitionAvailable: () => false });
  const r2 = await renderHook(() => useLiveSpeech(true, b.engine));
  await flush();
  expect(r2.result.current.error).toContain('speech recognition');
});

it('finish() uses what was heard so far', async () => {
  const { engine, emit } = fakeEngine();
  const { result } = await renderHook(() => useLiveSpeech(true, engine));
  await flush();
  await act(async () => emit('result', { isFinal: false, results: [{ transcript: 'torch on' }] }));
  await act(async () => result.current.finish());
  expect(result.current.final).toBe('torch on');
  expect(engine.stop).toHaveBeenCalled();
});

it('does nothing when disabled (demo mode)', async () => {
  const { engine } = fakeEngine();
  await renderHook(() => useLiveSpeech(false, engine));
  await flush();
  expect(engine.start).not.toHaveBeenCalled();
});
