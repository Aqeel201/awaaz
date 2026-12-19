/**
 * Wake-word training takes with real speech recognition (screen 07).
 * One take = one short recognition session; it counts when the transcript roughly contains
 * the assistant's name ("Hey <name>"). True always-on wake word (openWakeWord) is Day 7.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { STT_LANGS, defaultEngine, ensureMicPermission, errorText, recognitionAvailable, takeOptions, NOTHING_HEARD, type SttEngine, type SttLang } from './stt';
import { matchWakePhrase } from './wakeMatch';

export type ListenStatus =
  | 'idle' // waiting for a tap on the orb
  | 'starting'
  | 'listening'
  | 'heard' // last take counted
  | 'miss' // something was said but not the phrase / nothing heard
  | 'denied' // mic permission refused
  | 'unavailable' // no recogniser on the phone
  | 'error';

export interface WakeTrainingListen {
  status: ListenStatus;
  /** Live (partial / final) transcript of the current or last take. */
  transcript: string;
  /** Roman Urdu hint under the orb. */
  message: string;
  lang: SttLang;
  /** Start one take (also used by the orb tap). */
  start: () => Promise<void>;
  stop: () => void;
}

interface Options {
  name: string;
  phrase: string;
  /** False once all takes are done: no auto-restart. */
  active: boolean;
  onTake: () => void;
  engine?: SttEngine;
  /** Delay before listening for the next take after one counted. */
  nextTakeDelayMs?: number;
}

export const STATUS_TEXT: Partial<Record<ListenStatus, string>> = {
  idle: 'Orb dabayein aur boliye',
  starting: 'Mic khul raha hai…',
  listening: 'Sun rahe hain… ab boliye',
  heard: 'Shabaash! Aik take ho gayi',
  miss: 'Theek se samajh nahi aaya, orb dabayein aur dobara boliye',
  denied: 'Mic ki ijazat chahiye. Orb dabayein ya Settings se allow karein.',
  unavailable: 'Is phone par speech recognition nahi mili ("Google" app chahiye).',
};

export function useWakeTraining({ name, phrase, active, onTake, engine = defaultEngine, nextTakeDelayMs = 800 }: Options): WakeTrainingListen {
  const [status, setStatus] = useState<ListenStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [message, setMessage] = useState(STATUS_TEXT.idle!);
  const [langIndex, setLangIndex] = useState(0);

  const s = useRef({ session: 0, counted: false, langIndex: 0, active, name, phrase, mounted: true, status: 'idle' as ListenStatus, onTake, timer: null as ReturnType<typeof setTimeout> | null });
  s.current.active = active;
  s.current.name = name;
  s.current.phrase = phrase;
  s.current.onTake = onTake;

  const set = useCallback((st: ListenStatus, msg?: string) => {
    if (!s.current.mounted) return;
    s.current.status = st;
    setStatus(st);
    setMessage(msg ?? STATUS_TEXT[st] ?? '');
  }, []);

  const begin = useCallback(() => {
    const r = s.current;
    r.session += 1;
    r.counted = false;
    setTranscript('');
    set('starting');
    try {
      engine.start(takeOptions(STT_LANGS[r.langIndex], [r.phrase, r.name]));
    } catch (e) {
      set('error', errorText('unknown'));
    }
  }, [engine, set]);

  const start = useCallback(async () => {
    if (!s.current.active) return;
    if (s.current.timer) clearTimeout(s.current.timer);
    const perm = await ensureMicPermission(engine);
    if (perm !== 'granted') {
      set('denied');
      return;
    }
    if (!recognitionAvailable(engine)) {
      set('unavailable');
      return;
    }
    begin();
  }, [begin, engine, set]);

  const stop = useCallback(() => {
    if (s.current.timer) clearTimeout(s.current.timer);
    try {
      engine.abort();
    } catch {
      /* not running */
    }
  }, [engine]);

  useEffect(() => {
    const r = s.current;
    r.mounted = true;
    const subs = [
      engine.addListener('start', () => {
        // A new recognition session: it can count a take again.
        if (r.timer) clearTimeout(r.timer);
        r.counted = false;
        set('listening');
      }),
      engine.addListener('result', e => {
        const alts = e.results.map(x => x.transcript).filter(Boolean);
        if (alts.length) setTranscript(alts[0]);
        if (r.counted) return;
        const hit = alts.some(t => matchWakePhrase(t, r.name).matched);
        if (hit) {
          r.counted = true;
          r.onTake();
          set('heard');
          try {
            engine.stop();
          } catch {
            /* already stopped */
          }
        } else if (e.isFinal) {
          set('miss');
        }
      }),
      engine.addListener('error', e => {
        if (e.error === 'language-not-supported' && r.langIndex < STT_LANGS.length - 1) {
          r.langIndex += 1;
          setLangIndex(r.langIndex);
          begin();
          return;
        }
        if (r.counted) return; // stop() after a hit can end with "aborted"/"no-match"
        if (e.error === 'not-allowed') set('denied');
        else if (e.error === 'service-not-allowed') set('unavailable', errorText(e.error));
        else if (NOTHING_HEARD.has(e.error)) set('miss', errorText(e.error));
        else set('error', errorText(e.error));
      }),
      engine.addListener('end', () => {
        if (!r.counted && (r.status === 'listening' || r.status === 'starting')) set('miss', errorText('no-speech'));
        // Take counted and more to go → listen for the next one by itself.
        if (r.counted && r.active && r.mounted) {
          r.timer = setTimeout(() => r.mounted && r.active && begin(), nextTakeDelayMs);
        }
      }),
    ];
    return () => {
      r.mounted = false;
      if (r.timer) clearTimeout(r.timer);
      subs.forEach(x => x.remove());
      try {
        engine.abort();
      } catch {
        /* not running */
      }
    };
  }, [begin, engine, nextTakeDelayMs, set]);

  return { status, transcript, message, lang: STT_LANGS[langIndex], start, stop };
}
