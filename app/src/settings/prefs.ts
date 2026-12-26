import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

/** Behaviour switches on Settings (screen 17). Defaults are the design's. */
export interface BehaviourPrefs {
  confirmBeforeSend: boolean;
  lockScreen: boolean;
  floatingBubble: boolean;
  /** "Hey Awaaz" background listening (Day 7). Off until the user turns it on. */
  wakeWord: boolean;
  /** Day 9: after Haan, Awaaz presses WhatsApp's Send itself (needs the Accessibility service). */
  autoSendWhatsApp: boolean;
}

export const DEFAULT_PREFS: BehaviourPrefs = { confirmBeforeSend: true, lockScreen: true, floatingBubble: false, wakeWord: false, autoSendWhatsApp: true };
export const PREFS_KEY = 'awaaz.settings.behaviour';

export function parsePrefs(raw: string | null | undefined): BehaviourPrefs {
  if (!raw) return { ...DEFAULT_PREFS };
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof BehaviourPrefs, unknown>>;
    const pick = (k: keyof BehaviourPrefs) => (typeof v[k] === 'boolean' ? (v[k] as boolean) : DEFAULT_PREFS[k]);
    return { confirmBeforeSend: pick('confirmBeforeSend'), lockScreen: pick('lockScreen'), floatingBubble: pick('floatingBubble'), wakeWord: pick('wakeWord'), autoSendWhatsApp: pick('autoSendWhatsApp') };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

const listeners = new Set<(p: BehaviourPrefs) => void>();
let shared: BehaviourPrefs | null = null;

/** Settings and the background listener (WakeHost) share one live copy of the switches. */
export function useBehaviourPrefs() {
  const [prefs, setPrefs] = useState<BehaviourPrefs>(shared ?? DEFAULT_PREFS);
  useEffect(() => {
    let alive = true;
    const sub = (p: BehaviourPrefs) => alive && setPrefs(p);
    listeners.add(sub);
    AsyncStorage.getItem(PREFS_KEY)
      .then(raw => {
        if (!alive) return;
        shared = parsePrefs(raw);
        setPrefs(shared);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      listeners.delete(sub);
    };
  }, []);
  const toggle = useCallback((k: keyof BehaviourPrefs) => {
    const next = { ...(shared ?? DEFAULT_PREFS), [k]: !(shared ?? DEFAULT_PREFS)[k] };
    shared = next;
    AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => undefined);
    listeners.forEach(l => l(next));
  }, []);
  return { prefs, toggle };
}

/** Tests: forget the shared copy. */
export function resetPrefsCache() {
  shared = null;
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
