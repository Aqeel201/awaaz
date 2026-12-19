import * as Speech from 'expo-speech';

import { __resetVoiceCache, installedVoices, langRank, planVoice, playSample, rankVoices, scriptFor, type TtsVoice } from '../src/voice/tts';

const v = (identifier: string, language: string): TtsVoice => ({ identifier, name: identifier, language });
const mocked = Speech as jest.Mocked<typeof Speech>;

beforeEach(() => {
  jest.clearAllMocks();
  __resetVoiceCache();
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

it('falls back to the engine default (ur-PK) when no voices are listed', () => {
  expect(planVoice('zara', [])).toMatchObject({ ttsVoice: undefined, language: 'ur-PK', script: 'urdu' });
});

it('retries the voice list once while the engine starts', async () => {
  mocked.getAvailableVoicesAsync.mockResolvedValueOnce([]).mockResolvedValueOnce([v('ur-pk-x-cfn-local', 'ur-PK')] as never);
  expect(await installedVoices(1)).toHaveLength(1);
  expect(mocked.getAvailableVoicesAsync).toHaveBeenCalledTimes(2);
});

it('speaks the sample and reports errors once', async () => {
  mocked.getAvailableVoicesAsync.mockResolvedValue([v('ur-pk-x-cfn-local', 'ur-PK')] as never);
  const onEnd = jest.fn();
  mocked.speak.mockImplementationOnce((_t, o) => {
    o?.onError?.(new Error('boom'));
    o?.onDone?.();
  });
  const plan = await playSample('zara', { onEnd });
  expect(mocked.stop).toHaveBeenCalled();
  expect(mocked.speak).toHaveBeenCalledWith(plan.text, expect.objectContaining({ language: 'ur-PK', voice: 'ur-pk-x-cfn-local', pitch: 1.1, rate: 0.95 }));
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(onEnd).toHaveBeenCalledWith('error', 'boom');
});
