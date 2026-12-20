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

/** The design's sample conversation (screen 13), shown once on first run so the screen is not empty. */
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

export function loadChat(now = Date.now()): Promise<void> {
  if (loaded) return Promise.resolve();
  if (!loading) {
    loading = AsyncStorage.getItem(CHAT_KEY)
      .then(raw => {
        const parsed = parseHistory(raw);
        messages = parsed ?? sampleHistory(now);
        loaded = true;
        if (!parsed) save();
        emit();
      })
      .catch(() => {
        messages = sampleHistory(now);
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
