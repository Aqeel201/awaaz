import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

/** Behaviour switches on Settings (screen 17). Defaults are the design's. */
export interface BehaviourPrefs {
  confirmBeforeSend: boolean;
  lockScreen: boolean;
  floatingBubble: boolean;
}

export const DEFAULT_PREFS: BehaviourPrefs = { confirmBeforeSend: true, lockScreen: true, floatingBubble: false };
export const PREFS_KEY = 'awaaz.settings.behaviour';

export function parsePrefs(raw: string | null | undefined): BehaviourPrefs {
  if (!raw) return { ...DEFAULT_PREFS };
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof BehaviourPrefs, unknown>>;
    const pick = (k: keyof BehaviourPrefs) => (typeof v[k] === 'boolean' ? (v[k] as boolean) : DEFAULT_PREFS[k]);
    return { confirmBeforeSend: pick('confirmBeforeSend'), lockScreen: pick('lockScreen'), floatingBubble: pick('floatingBubble') };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function useBehaviourPrefs() {
  const [prefs, setPrefs] = useState<BehaviourPrefs>(DEFAULT_PREFS);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(PREFS_KEY)
      .then(raw => alive && setPrefs(parsePrefs(raw)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  const toggle = useCallback((k: keyof BehaviourPrefs) => {
    setPrefs(p => {
      const next = { ...p, [k]: !p[k] };
      AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);
  return { prefs, toggle };
}

/** Next theme when the Theme row is tapped: System → Light → Dark → System. */
export const nextTheme = (p: 'system' | 'light' | 'dark') => (p === 'system' ? 'light' : p === 'light' ? 'dark' : 'system');
export const THEME_LABEL = { system: 'System', light: 'Light', dark: 'Dark' } as const;

/** "Aqeel Ahmed" → "AA", "Awaaz" → "AW". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? 'A').slice(0, 2).toUpperCase();
}
