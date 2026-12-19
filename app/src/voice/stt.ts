/**
 * Speech-to-text through Android's SpeechRecognizer (expo-speech-recognition). Free, no API key;
 * runs on-device where the phone has the offline model, otherwise through Google's recogniser.
 * Nothing is recorded or saved by Awaaz.
 */
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

/** Languages tried in order: Urdu first, then Hindi (same spoken language), then Indian English. */
export const STT_LANGS = ['ur-PK', 'hi-IN', 'en-IN'] as const;
export type SttLang = (typeof STT_LANGS)[number];

export interface SttResultEvent {
  isFinal: boolean;
  results: { transcript: string; confidence?: number }[];
}
export interface SttErrorEvent {
  error: string;
  message?: string;
}
type Listener<T> = (e: T) => void;
export interface Subscription {
  remove(): void;
}

/** The part of ExpoSpeechRecognitionModule Awaaz uses (lets tests pass a fake). */
export interface SttEngine {
  start(options: Record<string, unknown>): void;
  stop(): void;
  abort(): void;
  isRecognitionAvailable(): boolean;
  getPermissionsAsync(): Promise<{ granted: boolean; canAskAgain?: boolean }>;
  requestPermissionsAsync(): Promise<{ granted: boolean; canAskAgain?: boolean }>;
  addListener(event: 'start' | 'end', cb: Listener<void>): Subscription;
  addListener(event: 'result', cb: Listener<SttResultEvent>): Subscription;
  addListener(event: 'error', cb: Listener<SttErrorEvent>): Subscription;
}

export const defaultEngine = ExpoSpeechRecognitionModule as unknown as SttEngine;

export type MicPermission = 'granted' | 'denied' | 'blocked';

export async function ensureMicPermission(engine: SttEngine = defaultEngine): Promise<MicPermission> {
  try {
    const now = await engine.getPermissionsAsync();
    if (now.granted) return 'granted';
    const asked = await engine.requestPermissionsAsync();
    if (asked.granted) return 'granted';
    return asked.canAskAgain === false ? 'blocked' : 'denied';
  } catch {
    return 'denied';
  }
}

export function recognitionAvailable(engine: SttEngine = defaultEngine): boolean {
  try {
    return engine.isRecognitionAvailable();
  } catch {
    return false;
  }
}

/** Options for one short take (wake phrase / command). */
export function takeOptions(lang: SttLang, hints: string[]): Record<string, unknown> {
  return {
    lang,
    interimResults: true,
    continuous: false,
    maxAlternatives: 3,
    contextualStrings: hints,
    requiresOnDeviceRecognition: false,
    addsPunctuation: false,
    androidIntentOptions: {
      EXTRA_LANGUAGE_MODEL: 'web_search',
      EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 1500,
      EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 1200,
    },
  };
}

/** Errors that mean "nothing usable was heard" (try again), not a broken setup. */
export const NOTHING_HEARD = new Set(['no-speech', 'speech-timeout', 'no-match', 'aborted']);

/** Roman Urdu text for an error code. */
export function errorText(code: string): string {
  switch (code) {
    case 'not-allowed':
      return 'Mic ki ijazat nahi mili. Settings se Microphone allow karein.';
    case 'service-not-allowed':
      return 'Phone mein speech recognition service nahi mili. "Google" app update/enable karein.';
    case 'network':
      return 'Internet nahi mila. Offline Urdu/Hindi model ke liye Google app mein "Offline speech recognition" download karein.';
    case 'audio-capture':
      return 'Mic kisi aur app ke paas hai. Doosri app band kar ke dobara koshish karein.';
    case 'busy':
    case 'too-many-requests':
      return 'Recognizer masroof hai, thori der baad dobara boliye.';
    case 'language-not-supported':
      return 'Is phone par Urdu/Hindi/English recognition mojood nahi.';
    default:
      return NOTHING_HEARD.has(code) ? 'Kuch sunai nahi diya. Orb dabayein aur dobara boliye.' : 'Kuch gadbad ho gayi. Orb dabayein aur dobara koshish karein.';
  }
}
