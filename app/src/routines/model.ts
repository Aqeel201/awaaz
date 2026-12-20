import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import type { IconName } from '../components/Icon';

/** Routines (screen 15): one phrase, several steps. Day 11 makes them run; Day 3 is the screen + on/off. */
export interface Routine {
  id: 'subah' | 'ghar' | 'namaz' | 'class';
  title: string;
  trigger: string;
  steps: string[];
  icon: IconName;
  tone: 'amber' | 'teal' | 'violet' | 'coral';
  defaultOn: boolean;
}

export const ROUTINES: Routine[] = [
  { id: 'subah', title: 'Subah ki shuruaat', trigger: '“Good morning Awaaz”', steps: ['Alarm band', 'Mausam', 'Khabrein'], icon: 'sun', tone: 'amber', defaultOn: true },
  { id: 'ghar', title: 'Ghar ja raha hoon', trigger: '“Ghar ja raha hoon”', steps: ['Ammi ko WhatsApp', 'Maps'], icon: 'home', tone: 'teal', defaultOn: true },
  { id: 'namaz', title: 'Namaz / Sukoon time', trigger: 'Har namaz ke waqt', steps: ['Silent 20 min', 'Status set'], icon: 'moon', tone: 'violet', defaultOn: true },
  { id: 'class', title: 'Class mode', trigger: '“Class shuru”', steps: ['Silent', 'Reminder 1 ghanta'], icon: 'book', tone: 'coral', defaultOn: false },
];

export type RoutineState = Record<Routine['id'], boolean>;
export const ROUTINES_KEY = 'awaaz.routines.enabled';

export const defaultState = (): RoutineState =>
  Object.fromEntries(ROUTINES.map(r => [r.id, r.defaultOn])) as RoutineState;

export function parseState(raw: string | null | undefined): RoutineState {
  const base = defaultState();
  if (!raw) return base;
  try {
    const v = JSON.parse(raw) as Partial<Record<string, unknown>>;
    for (const r of ROUTINES) if (typeof v[r.id] === 'boolean') base[r.id] = v[r.id] as boolean;
  } catch {
    /* defaults */
  }
  return base;
}

export function useRoutines() {
  const [state, setState] = useState<RoutineState>(defaultState);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(ROUTINES_KEY)
      .then(raw => alive && setState(parseState(raw)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  const toggle = useCallback((id: Routine['id']) => {
    setState(s => {
      const next = { ...s, [id]: !s[id] };
      AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);
  return { state, toggle };
}
