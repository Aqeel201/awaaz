import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { IconName } from '../components/Icon';

/**
 * Chat history (screen 13). Day 3 keeps it in AsyncStorage; Day 10 moves it to SQLite
 * ("pichli baat yaad rakho"). Messages: what the user said, what Awaaz did (action card), and
 * plain Awaaz replies.
 */
export type ChatMessage =
  | { id: string; at: number; role: 'user'; text: string; seconds?: number }
  | { id: string; at: number; role: 'action'; title: string; body: string; status: string; tileIcon: IconName; tile: 'green' | 'teal' | 'coral' }
  | { id: string; at: number; role: 'assistant'; text: string };

export const CHAT_KEY = 'awaaz.chat.v1';

/**
 * The design's sample conversation (screen 13). Days 3–4 seeded it on first run; since Day 5 new
 * installs start empty, and `withoutDemoSeed` removes these exact untouched demo lines from
 * older installs (it never touches anything the user really said or did).
 */
export function sampleHistory(now: number): ChatMessage[] {
  const t = (m: number) => now - m * 60_000;
  return [
    { id: 's1', at: t(30), role: 'user', text: 'Ali ko WhatsApp karo main 10 minute mein aa raha hoon', seconds: 4 },
    { id: 's2', at: t(30), role: 'action', title: 'WhatsApp · Ali Raza', body: '“Main 10 minute mein aa raha…”', status: 'Bhej diya', tileIcon: 'wa', tile: 'green' },
    { id: 's3', at: t(20), role: 'user', text: 'Kal subah 6 baje alarm lagao', seconds: 2 },
    { id: 's4', at: t(20), role: 'action', title: 'Alarm · Kal, 6:00 AM', body: 'Sirf kal ke liye', status: 'Lag gaya', tileIcon: 'alarm', tile: 'coral' },
    { id: 's5', at: t(10), role: 'user', text: 'Kal mausam kaisa hoga?', seconds: 2 },
    { id: 's6', at: t(10), role: 'assistant', text: 'Kal Skardu mein dhoop rahegi: din mein 4°C, raat ko −8°C.' },
  ];
}

const SEED_IDS = new Set(['s1', 's2', 's3', 's4', 's5', 's6']);
/** Compares a stored message with the seed line of the same id (ignoring its timestamp). */
function isUntouchedSeed(m: ChatMessage): boolean {
  if (!SEED_IDS.has(m.id)) return false;
  const seed = sampleHistory(0).find(x => x.id === m.id);
  if (!seed) return false;
  const strip = ({ at: _at, ...rest }: ChatMessage) => JSON.stringify(rest, Object.keys(rest).sort());
  return strip(seed) === strip(m);
}

/** Old installs: drop the untouched demo seed (Ali Raza etc.); keep every real message. */
export function withoutDemoSeed(list: ChatMessage[]): ChatMessage[] {
  return list.filter(m => !isUntouchedSeed(m));
}

export function parseHistory(raw: string | null | undefined): ChatMessage[] | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? (v as ChatMessage[]).filter(m => m && typeof m.id === 'string' && typeof m.role === 'string') : null;
  } catch {
    return null;
  }
}

type Listener = () => void;
let messages: ChatMessage[] = [];
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<Listener>();
let seq = 0;

const emit = () => listeners.forEach(l => l());
const save = () => AsyncStorage.setItem(CHAT_KEY, JSON.stringify(messages)).catch(() => undefined);

export const newId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

export function loadChat(): Promise<void> {
  if (loaded) return Promise.resolve();
  if (!loading) {
    loading = AsyncStorage.getItem(CHAT_KEY)
      .then(raw => {
        const parsed = parseHistory(raw);
        const clean = parsed ? withoutDemoSeed(parsed) : [];
        // Merge with anything added while loading (addMessages before load finished).
        messages = [...clean, ...messages.filter(m => !clean.some(c => c.id === m.id))];
        loaded = true;
        if (parsed && clean.length !== parsed.length) save();
        emit();
      })
      .catch(() => {
        loaded = true;
        emit();
      });
  }
  return loading;
}

export function addMessages(...m: ChatMessage[]) {
  const go = () => {
    messages = [...messages, ...m];
    save();
    emit();
  };
  if (loaded) go();
  else loadChat().then(go);
}

export function clearChat() {
  messages = [];
  loaded = true;
  save();
  emit();
}

/** Test helper: forget everything in memory. */
export function resetChatForTests() {
  messages = [];
  loaded = false;
  loading = null;
  seq = 0;
}

const subscribe = (l: Listener) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => messages;

export function useChat(): ChatMessage[] {
  const m = useSyncExternalStore(subscribe, snapshot, snapshot);
  if (!loaded && !loading) loadChat();
  return m;
}

/** "Aaj" for today, "Kal" for yesterday, otherwise "21 Dec". */
export function dayLabel(at: number, now = Date.now()): string {
  const d = new Date(at);
  const n = new Date(now);
  const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(d, n)) return 'Aaj';
  if (sameDay(d, new Date(now - 86_400_000))) return 'Kal';
  return `${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]}`;
}
