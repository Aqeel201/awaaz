import { useCallback, useEffect, useRef, useState } from 'react';

import {
  NOTHING_HEARD,
  STT_LANGS,
  defaultEngine,
  ensureMicPermission,
  errorText,
  recognitionAvailable,
  takeOptions,
  type SttEngine,
  type SttLang,
} from './stt';

export interface LiveSpeech {
  /** Words heard so far (interim included). */
  text: string;
  /** Recognition finished with a usable sentence. */
  final: string | null;
  /** Roman Urdu message when nothing could be heard or the setup is broken. */
  error: string | null;
  /** Stop listening now and use what was heard so far. */
  finish: () => void;
}

/** Take limit: a command is a few seconds; stop after this even if the recogniser keeps going. */
export const LIVE_MAX_MS = 15000;
const HINTS = ['call', 'WhatsApp', 'SMS', 'alarm', 'reminder', 'torch', 'volume', 'Wi-Fi', 'Bluetooth', 'mausam', 'YouTube', 'Google'];

/**
 * One command by voice. Tries ur-PK, then hi-IN, then en-IN (a language the phone lacks, or a take with
 * no match, moves to the next one). Nothing is recorded or stored.
 */
export function useLiveSpeech(enabled: boolean, engine: SttEngine = defaultEngine): LiveSpeech {
  const [text, setText] = useState('');
  const [final, setFinal] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const textRef = useRef('');
  const doneRef = useRef(false);
  const langIdx = useRef(0);

  const conclude = useCallback((t: string | null, err?: string) => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (t) setFinal(t);
    else setError(err ?? errorText('no-speech'));
  }, []);

  const finish = useCallback(() => {
    try {
      engine.stop();
    } catch {
      /* already stopped */
    }
    conclude(textRef.current.trim() || null);
  }, [engine, conclude]);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    doneRef.current = false;
    langIdx.current = 0;
    const subs: { remove(): void }[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;

    const startTake = (lang: SttLang) => {
      textRef.current = '';
      engine.start(takeOptions(lang, HINTS));
    };
    const nextLang = (code: string) => {
      if (langIdx.current + 1 < STT_LANGS.length) {
        langIdx.current += 1;
        startTake(STT_LANGS[langIdx.current]);
      } else conclude(null, errorText(code));
    };

    (async () => {
      if (!recognitionAvailable(engine)) return alive && conclude(null, errorText('service-not-allowed'));
      const perm = await ensureMicPermission(engine);
      if (!alive) return;
      if (perm !== 'granted') return conclude(null, errorText('not-allowed'));
      subs.push(
        engine.addListener('result', e => {
          const t = e.results[0]?.transcript ?? '';
          if (!t) return;
          textRef.current = t;
          setText(t);
          if (e.isFinal) conclude(t.trim());
        }),
        engine.addListener('error', e => {
          if (doneRef.current) return;
          if (textRef.current.trim()) return conclude(textRef.current.trim());
          if (NOTHING_HEARD.has(e.error) || e.error === 'language-not-supported') return nextLang(e.error);
          conclude(null, errorText(e.error));
        }),
        engine.addListener('end', () => {
          if (!doneRef.current && textRef.current.trim()) conclude(textRef.current.trim());
        }),
      );
      timer = setTimeout(finish, LIVE_MAX_MS);
      startTake(STT_LANGS[0]);
    })();

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      subs.forEach(s => s.remove());
      try {
        engine.abort();
      } catch {
        /* ignore */
      }
    };
  }, [enabled, engine, conclude, finish]);

  return { text, final, error, finish };
}
