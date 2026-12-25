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

/** How often the voice list is read while Android's TTS engine is still binding (it binds lazily). */
export const VOICE_LIST_TRIES = 3;
export const VOICE_LIST_DELAY_MS = 800;

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/**
 * Installed voices (cached once non-empty). Android's engine binds lazily, so an empty list
 * (or an error) is retried: VOICE_LIST_TRIES reads over ~2 s.
 */
export async function installedVoices(retryDelayMs = VOICE_LIST_DELAY_MS, tries = VOICE_LIST_TRIES): Promise<TtsVoice[]> {
  if (cache && cache.length) return cache;
  let list: TtsVoice[] = [];
  for (let i = 0; i < Math.max(1, tries); i++) {
    if (i > 0) {
      if (retryDelayMs <= 0) break;
      await sleep(retryDelayMs);
    }
    try {
      list = ((await Speech.getAvailableVoicesAsync()) as TtsVoice[]) ?? [];
    } catch {
      list = [];
    }
    if (list.length) break;
  }
  if (list.length) cache = list;
  return list;
}

/** Tests only. */
export const __resetVoiceCache = () => {
  cache = null;
};

export type SampleOutcome = 'done' | 'stopped' | 'error';

/** One way of asking the engine to speak. */
export interface SpeakAttempt {
  /** Bare language code passed to the engine ('ur', 'hi', 'en'), or undefined → engine/phone default. */
  language?: string;
  /** Installed voice identifier, or undefined → the engine picks for `language`. */
  voice?: string;
  text: string;
  script: SampleScript;
  /** Why this attempt exists: the planned voice, a language-only fallback, or the engine default. */
  kind: 'planned' | 'language' | 'default';
}

export interface SpeakInfo {
  attempt: SpeakAttempt;
  /** 0 = first attempt. */
  index: number;
  /** True when Awaaz spoke, but not in Urdu or Hindi (English or the phone default). */
  fallback: boolean;
}

export interface PlayHandlers {
  onStart?: (info: SpeakInfo) => void;
  /** Called once. `info` is set when something was spoken (or is being spoken). */
  onEnd?: (outcome: SampleOutcome, error?: string, info?: SpeakInfo) => void;
}

/** Message shown when the phone cannot speak at all (every attempt failed). */
export const NO_TTS_MESSAGE = 'Phone mein Text-to-Speech engine nahi mila. Settings → Text-to-speech mein "Speech Services by Google" install/select karein.';
/** Softer note when Awaaz could only speak in English / the phone's default voice. */
export const FALLBACK_TTS_MESSAGE =
  'Urdu/Hindi awaaz phone mein nahi mili, is liye doosri awaaz mein suna rahe hain. Behtar awaaz ke liye TTS settings mein "Speech Services by Google" aur Urdu/Hindi voice install karein.';

/**
 * Fallback languages, best first. expo-speech on Android only honours a bare language code
 * (Locale.Builder.setLanguage rejects "ur-PK" and silently uses the phone default), so the
 * chain ur-PK → ur-IN → hi-IN → en-IN → en-US is tried as ur → hi → en.
 */
export const FALLBACK_LANGS = ['ur', 'hi', 'en'] as const;

const base = (l: string) => norm(l).split('-')[0];

/**
 * The attempts for one Awaaz voice, in order:
 *  1. the planned voice + its language (only when an installed voice was found),
 *  2. language only (no voice id) for each fallback language the engine is likely to accept
 *     (those with an installed voice; all of them when the voice list is empty),
 *  3. the engine default (no language, no voice) with the Roman Urdu line.
 */
export function buildAttempts(id: VoiceId, installed: TtsVoice[]): SpeakAttempt[] {
  const plan = planVoice(id, installed);
  const attempts: SpeakAttempt[] = [];
  if (plan.ttsVoice) {
    attempts.push({ kind: 'planned', voice: plan.ttsVoice, language: base(plan.language), text: plan.text, script: plan.script });
  }
  const bases = new Set(installed.map(v => base(v.language)));
  const langs = FALLBACK_LANGS.filter(l => !installed.length || bases.has(l));
  for (const l of langs) {
    const script = scriptFor(l);
    attempts.push({ kind: 'language', language: l, text: SAMPLES[plan.voiceId][script], script });
  }
  attempts.push({ kind: 'default', text: SAMPLES[plan.voiceId].roman, script: 'roman' });
  return attempts;
}

/** No onStart (or isSpeaking) within this time → try the next attempt. */
export const ATTEMPT_START_MS = 2500;
/** How often isSpeakingAsync is polled while waiting for a start. */
export const SPEAKING_POLL_MS = 400;
/** After a start, the attempt counts as done if the engine never reports the end. */
export const SPEAK_MAX_MS = 30000;

let session = 0;

type AttemptResult = { started: true; outcome: SampleOutcome; error?: string } | { started: false; error?: string };

/** Run one attempt. Resolves when it failed to start, or (after starting) when it ended. */
function runAttempt(a: SpeakAttempt, pitch: number, rate: number, mySession: number, onStarted: () => void): Promise<AttemptResult> {
  return new Promise(resolve => {
    let started = false;
    let settled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const clear = () => timers.forEach(t => clearTimeout(t));
    const settle = (r: AttemptResult) => {
      if (settled) return;
      settled = true;
      clear();
      resolve(r);
    };
    const markStarted = () => {
      if (started || settled || session !== mySession) return;
      started = true;
      clear();
      // Never hang if the engine does not report the end.
      timers.push(setTimeout(() => settle({ started: true, outcome: 'done' }), SPEAK_MAX_MS));
      onStarted();
    };
    try {
      Speech.speak(a.text, {
        ...(a.language ? { language: a.language } : {}),
        ...(a.voice ? { voice: a.voice } : {}),
        pitch,
        rate,
        onStart: () => markStarted(),
        onDone: () => {
          if (started) settle({ started: true, outcome: 'done' });
          else settle({ started: false, error: 'finished without speaking' });
        },
        onStopped: () => settle(started ? { started: true, outcome: 'stopped' } : { started: false, error: 'stopped' }),
        onError: (e: Error) => {
          const msg = e?.message || 'speech error';
          settle(started ? { started: true, outcome: 'error', error: msg } : { started: false, error: msg });
        },
      });
    } catch (e) {
      settle({ started: false, error: e instanceof Error ? e.message : String(e) });
      return;
    }
    if (settled || started) return; // the engine answered synchronously
    // Some engines are slow to report onStart: isSpeaking counts as a start too.
    const poll = () => {
      timers.push(
        setTimeout(() => {
          if (settled || started) return;
          Speech.isSpeakingAsync()
            .then(speaking => {
              if (speaking) markStarted();
              else if (!settled && !started) poll();
            })
            .catch(() => {
              if (!settled && !started) poll();
            });
        }, SPEAKING_POLL_MS),
      );
    };
    poll();
    timers.push(
      setTimeout(() => {
        if (!started) settle({ started: false, error: 'no start' });
      }, ATTEMPT_START_MS),
    );
  });
}

/**
 * Speak with a fallback chain: each attempt in turn until one starts speaking.
 * onStart fires once, for the attempt that spoke; onEnd fires once.
 * Only when every attempt fails is the outcome 'error' with no info.
 */
export async function speakWithFallback(attempts: SpeakAttempt[], pitch: number, rate: number, handlers: PlayHandlers = {}): Promise<{ outcome: SampleOutcome; info?: SpeakInfo }> {
  const mySession = ++session;
  let lastError: string | undefined;
  await Speech.stop().catch(() => undefined);
  for (let i = 0; i < attempts.length; i++) {
    if (session !== mySession) {
      handlers.onEnd?.('stopped');
      return { outcome: 'stopped' };
    }
    const a = attempts[i];
    const info: SpeakInfo = { attempt: a, index: i, fallback: a.script === 'roman' };
    const r = await runAttempt(a, pitch, rate, mySession, () => handlers.onStart?.(info));
    if (r.started) {
      handlers.onEnd?.(r.outcome, r.error, info);
      return { outcome: r.outcome, info };
    }
    lastError = r.error;
    if (session !== mySession) {
      handlers.onEnd?.('stopped');
      return { outcome: 'stopped' };
    }
    // Clear anything the engine queued for this attempt before the next one.
    await Speech.stop().catch(() => undefined);
  }
  handlers.onEnd?.('error', lastError);
  return { outcome: 'error' };
}

/** Speak one voice's sample, falling back as needed. Resolves with the plan once speech ended. */
export async function playSample(id: VoiceId, handlers: PlayHandlers = {}): Promise<VoicePlan> {
  const mySession = session + 1;
  session = mySession; // a new tap cancels any chain still running
  const voices = await installedVoices();
  const plan = planVoice(id, voices);
  if (session !== mySession) {
    handlers.onEnd?.('stopped');
    return plan;
  }
  await speakWithFallback(buildAttempts(id, voices), plan.pitch, plan.rate, handlers);
  return plan;
}

export const stopSpeaking = () => {
  session++;
  return Speech.stop().catch(() => undefined);
};

/** Android's "Text-to-speech output" settings, to install or pick an engine. */
export async function openTtsSettings(): Promise<void> {
  await Linking.sendIntent('com.android.settings.TTS_SETTINGS').catch(() => Linking.openSettings());
}

/** Reply languages for Roman Urdu text, best first: Hindi and English voices read Latin letters well. */
export const REPLY_LANGS = ['hi', 'en', 'ur'] as const;

/** Attempts for speaking a Roman Urdu reply (background commands, v0.2.1). */
export function replyAttempts(text: string, installed: TtsVoice[]): SpeakAttempt[] {
  const bases = new Set(installed.map(v => base(v.language)));
  const langs = REPLY_LANGS.filter(l => !installed.length || bases.has(l));
  const attempts: SpeakAttempt[] = langs.map(l => ({ kind: 'language', language: l, text, script: 'roman' }));
  attempts.push({ kind: 'default', text, script: 'roman' });
  return attempts;
}

/** Speak one of Awaaz's answers in the user's chosen voice (pitch / rate), with the fallback chain. */
export async function speakReply(text: string, id: VoiceId = 'zara'): Promise<SampleOutcome> {
  if (!text.trim()) return 'done';
  const voices = await installedVoices(300, 2);
  const plan = planVoice(id, voices);
  const r = await speakWithFallback(replyAttempts(text, voices), plan.pitch, plan.rate);
  return r.outcome;
}
