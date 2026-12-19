import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { DEFAULT_NAME, DEFAULT_VOICE, ONBOARDING_KEYS, cleanName, isValidName, isVoiceId, type VoiceId } from './model';

export interface Onboarding {
  /** False until the saved values have been read from storage. */
  ready: boolean;
  done: boolean;
  name: string;
  voice: VoiceId;
  wakeTrained: boolean;
  setName: (name: string) => void;
  setVoice: (voice: VoiceId) => void;
  setWakeTrained: (trained: boolean) => void;
  /** Mark onboarding finished (Home opens next time). */
  complete: () => void;
}

const Ctx = createContext<Onboarding | null>(null);

interface Props {
  children: React.ReactNode;
  /** Tests/previews: skip storage and start with these values. */
  initial?: Partial<Pick<Onboarding, 'done' | 'name' | 'voice' | 'wakeTrained'>>;
}

export function OnboardingProvider({ children, initial }: Props) {
  const [ready, setReady] = useState(!!initial);
  const [done, setDone] = useState(initial?.done ?? false);
  const [name, setNameState] = useState(initial?.name ?? DEFAULT_NAME);
  const [voice, setVoiceState] = useState<VoiceId>(initial?.voice ?? DEFAULT_VOICE);
  const [wakeTrained, setWakeTrainedState] = useState(initial?.wakeTrained ?? false);

  useEffect(() => {
    if (initial) return;
    let alive = true;
    AsyncStorage.multiGet([ONBOARDING_KEYS.done, ONBOARDING_KEYS.name, ONBOARDING_KEYS.voice, ONBOARDING_KEYS.wakeTrained])
      .then(([[, d], [, n], [, v], [, w]]) => {
        if (!alive) return;
        if (d === '1') setDone(true);
        if (n && isValidName(n)) setNameState(n);
        if (isVoiceId(v)) setVoiceState(v);
        if (w === '1') setWakeTrainedState(true);
      })
      .catch(() => undefined)
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setName = useCallback((n: string) => {
    const clean = cleanName(n);
    setNameState(clean);
    if (isValidName(clean)) AsyncStorage.setItem(ONBOARDING_KEYS.name, clean.trim()).catch(() => undefined);
  }, []);

  const setVoice = useCallback((v: VoiceId) => {
    setVoiceState(v);
    AsyncStorage.setItem(ONBOARDING_KEYS.voice, v).catch(() => undefined);
  }, []);

  const setWakeTrained = useCallback((t: boolean) => {
    setWakeTrainedState(t);
    AsyncStorage.setItem(ONBOARDING_KEYS.wakeTrained, t ? '1' : '0').catch(() => undefined);
  }, []);

  const complete = useCallback(() => {
    setDone(true);
    AsyncStorage.setItem(ONBOARDING_KEYS.done, '1').catch(() => undefined);
  }, []);

  const value = useMemo<Onboarding>(
    () => ({ ready, done, name, voice, wakeTrained, setName, setVoice, setWakeTrained, complete }),
    [ready, done, name, voice, wakeTrained, setName, setVoice, setWakeTrained, complete],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useOnboarding(): Onboarding {
  const v = useContext(Ctx);
  if (!v) throw new Error('useOnboarding must be used inside <OnboardingProvider>');
  return v;
}
