import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { IconName } from '../components/Icon';
import { clearMessages, resetDbForTests, getKv, insertMessages, loadMessages, setKv } from './db';

/**
 * Chat history (screen 13). Days 3-9 kept it in AsyncStorage; since Day 10 it lives in SQLite
 * (see ./db.ts, "pichli baat yaad rakho") and the old AsyncStorage copy is migrated once. Messages: what the user said, what Awaaz did (action card), and
 * plain Awaaz replies.
 */
export type ChatMessage =
  | { id: string; at: number; role: 'user'; text: string; seconds?: number }
  | { id: string; at: number; role: 'action'; title: string; body: string; status: string; tileIcon: IconName; tile: 'green' | 'teal' | 'coral' }
  | { id: string; at: number; role: 'assistant'; text: string };

/** Legacy AsyncStorage key (Days 3-9); only read once, to migrate into SQLite. */
export const CHAT_KEY = 'awaaz.chat.v1';
const MIGRATED = 'chat.migrated.v1';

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

export const newId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

/** One-time move of the Day 3-9 AsyncStorage history into SQLite (the old copy is removed after). */
async function migrateLegacy(): Promise<void> {
  if ((await getKv(MIGRATED)) === '1') return;
  const legacy = parseHistory(await AsyncStorage.getItem(CHAT_KEY));
  if (legacy) await insertMessages(withoutDemoSeed(legacy));
  await setKv(MIGRATED, '1');
  if (legacy) await AsyncStorage.removeItem(CHAT_KEY);
}

export function loadChat(): Promise<void> {
  if (loaded) return Promise.resolve();
  if (!loading) {
    loading = migrateLegacy()
      .catch(() => undefined)
      .then(() => loadMessages())
      .then(saved => {
        // Merge with anything added while loading (addMessages before load finished).
        messages = [...saved, ...messages.filter(m => !saved.some(c => c.id === m.id))];
        loaded = true;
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
    insertMessages(m).catch(() => undefined);
    emit();
  };
  if (loaded) go();
  else loadChat().then(go);
}

export function clearChat() {
  messages = [];
  loaded = true;
  clearMessages().catch(() => undefined);
  emit();
}

/** Test helper: like a fresh app process: forget what is in memory, keep the database. */
export function simulateRestartForTests() {
  messages = [];
  loaded = false;
  loading = null;
}

/** Test helper: forget everything in memory and in the database. */
export function resetChatForTests() {
  resetDbForTests();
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

/** Current in-memory list (for non-React code). */
export const getChatMessages = (): ChatMessage[] => messages;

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
