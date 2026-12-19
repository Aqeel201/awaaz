/**
 * Text-to-speech for the voice chooser (screen 06) and, later, Awaaz's answers.
 * Uses Android's own TTS engine through expo-speech (free, offline when the voice is installed).
 *
 * Each of the four Awaaz voices gets:
 *  - its own pitch / rate (from VOICES in onboarding/model.ts),
 *  - a different installed voice where the phone has several (ur-PK → ur-IN → hi-IN → en-IN → en),
 *  - a short sample line in the script that voice reads best (Urdu / Hindi / Roman Urdu).
 */
import * as Speech from 'expo-speech';
import { Linking } from 'react-native';

import { VOICES, type VoiceId } from '../onboarding/model';

/** Language preference for Awaaz's speech, best first. */
export const LANG_PREFERENCE = ['ur-PK', 'ur-IN', 'ur', 'hi-IN', 'hi', 'en-IN', 'en-PK', 'en-GB', 'en-US', 'en'] as const;

export interface TtsVoice {
  identifier: string;
  name: string;
  language: string;
  quality?: string;
}

export type SampleScript = 'urdu' | 'hindi' | 'roman';

/** Sample lines per voice, one per script. Same meaning: "Salaam! I'm <name>, tell me what to do." */
export const SAMPLES: Record<VoiceId, Record<SampleScript, string>> = {
  zara: {
    urdu: 'السلام علیکم! میں زارا ہوں۔ بتائیے، کیا کام کروں؟',
    hindi: 'अस्सलाम अलैकुम! मैं ज़ारा हूँ। बताइए, क्या काम करूँ?',
    roman: 'Assalam o alaikum! Main Zara hoon. Bataiye, kya kaam karoon?',
  },
  hamza: {
    urdu: 'السلام علیکم! میں حمزہ ہوں۔ آپ کا ہر کام آرام سے کروں گا۔',
    hindi: 'अस्सलाम अलैकुम! मैं हमज़ा हूँ। आप का हर काम आराम से करूँगा।',
    roman: 'Assalam o alaikum! Main Hamza hoon. Aap ka har kaam aaram se karoonga.',
  },
  noor: {
    urdu: 'ہیلو! میں نور ہوں۔ چلیں، جلدی سے کام شروع کرتے ہیں!',
    hindi: 'हेलो! मैं नूर हूँ। चलें, जल्दी से काम शुरू करते हैं!',
    roman: 'Hello! Main Noor hoon. Chalein, jaldi se kaam shuru karte hain!',
  },
  rehan: {
    urdu: 'کیا حال ہے دوست؟ میں ریحان ہوں۔ بولو، کیا کرنا ہے؟',
    hindi: 'क्या हाल है दोस्त? मैं रेहान हूँ। बोलो, क्या करना है?',
    roman: 'Kya haal hai dost? Main Rehan hoon. Bolo, kya karna hai?',
  },
};

const norm = (l: string) => l.replace('_', '-').toLowerCase();

/** Rank of a language tag in LANG_PREFERENCE (lower is better; Infinity = not wanted). */
export function langRank(language: string): number {
  const l = norm(language);
  const exact = LANG_PREFERENCE.findIndex(p => p.toLowerCase() === l);
  if (exact >= 0) return exact;
  const base = l.split('-')[0];
  const byBase = LANG_PREFERENCE.findIndex(p => p.toLowerCase() === base);
  return byBase >= 0 ? byBase + 0.5 : Infinity;
}

/** Network voices need internet and often fail silently; local ones are preferred. */
const isNetwork = (v: TtsVoice) => /network/i.test(v.identifier) || /network/i.test(v.name);

/**
 * The installed voices worth using, best language first (then local before network,
 * enhanced before default, then by identifier so the order is stable).
 */
export function rankVoices(voices: TtsVoice[]): TtsVoice[] {
  return voices
    .filter(v => Number.isFinite(langRank(v.language)))
    .sort((a, b) => {
      const ra = Math.floor(langRank(a.language));
      const rb = Math.floor(langRank(b.language));
      if (ra !== rb) return ra - rb;
      if (isNetwork(a) !== isNetwork(b)) return isNetwork(a) ? 1 : -1;
      if ((a.quality === 'Enhanced') !== (b.quality === 'Enhanced')) return a.quality === 'Enhanced' ? -1 : 1;
      return a.identifier.localeCompare(b.identifier);
    });
}

export interface VoicePlan {
  voiceId: VoiceId;
  /** Installed TTS voice to use, or undefined → engine default for `language`. */
  ttsVoice?: string;
  language: string;
  pitch: number;
  rate: number;
  text: string;
  script: SampleScript;
}

export function scriptFor(language: string): SampleScript {
  const base = norm(language).split('-')[0];
  if (base === 'ur') return 'urdu';
  if (base === 'hi') return 'hindi';
  return 'roman';
}

/**
 * Decide how one Awaaz voice is spoken on this phone.
 * The best language available is used; within it, the four Awaaz voices take different
 * installed voices (round-robin) so Zara, Hamza, Noor and Rehan sound different even
 * before pitch and rate are applied.
 */
export function planVoice(id: VoiceId, installed: TtsVoice[]): VoicePlan {
  const v = VOICES.find(x => x.id === id) ?? VOICES[0];
  const ranked = rankVoices(installed);
  const best = ranked[0];
  const language = best ? best.language : LANG_PREFERENCE[0];
  const sameLang = best ? ranked.filter(r => Math.floor(langRank(r.language)) === Math.floor(langRank(best.language))) : [];
  const local = sameLang.filter(r => !isNetwork(r));
  const pool = local.length ? local : sameLang;
  const index = VOICES.findIndex(x => x.id === v.id);
  const tts = pool.length ? pool[index % pool.length] : undefined;
  const script = scriptFor(language);
  return { voiceId: v.id, ttsVoice: tts?.identifier, language, pitch: v.pitch, rate: v.rate, text: SAMPLES[v.id][script], script };
}

let cache: TtsVoice[] | null = null;

/** Installed voices (cached). Android's engine may still be starting, so an empty list is retried once. */
export async function installedVoices(retryDelayMs = 600): Promise<TtsVoice[]> {
  if (cache && cache.length) return cache;
  try {
    let list = (await Speech.getAvailableVoicesAsync()) as TtsVoice[];
    if (!list.length && retryDelayMs > 0) {
      await new Promise(r => setTimeout(r, retryDelayMs));
      list = (await Speech.getAvailableVoicesAsync()) as TtsVoice[];
    }
    cache = list;
    return list;
  } catch {
    return [];
  }
}

/** Tests only. */
export const __resetVoiceCache = () => {
  cache = null;
};

export type SampleOutcome = 'done' | 'stopped' | 'error';

export interface PlayHandlers {
  onStart?: () => void;
  onEnd?: (outcome: SampleOutcome, error?: string) => void;
}

/** Message shown when the phone cannot speak at all. */
export const NO_TTS_MESSAGE = 'Phone mein Text-to-Speech engine nahi mila. Settings → Text-to-speech mein "Speech Services by Google" install/select karein.';

/** Speak one voice's sample. Calls onEnd once with how it finished. */
export async function playSample(id: VoiceId, handlers: PlayHandlers = {}): Promise<VoicePlan> {
  const voices = await installedVoices();
  const plan = planVoice(id, voices);
  await Speech.stop().catch(() => undefined);
  let ended = false;
  const end = (o: SampleOutcome, e?: string) => {
    if (ended) return;
    ended = true;
    handlers.onEnd?.(o, e);
  };
  try {
    Speech.speak(plan.text, {
      language: plan.language,
      voice: plan.ttsVoice,
      pitch: plan.pitch,
      rate: plan.rate,
      onStart: () => void handlers.onStart?.(),
      onDone: () => void end('done'),
      onStopped: () => void end('stopped'),
      onError: (e: Error) => void end('error', e?.message ?? String(e)),
    });
  } catch (e) {
    end('error', e instanceof Error ? e.message : String(e));
  }
  return plan;
}

export const stopSpeaking = () => Speech.stop().catch(() => undefined);

/** Android's "Text-to-speech output" settings, to install or pick an engine. */
export async function openTtsSettings(): Promise<void> {
  await Linking.sendIntent('com.android.settings.TTS_SETTINGS').catch(() => Linking.openSettings());
}
