/**
 * SQLite storage for the chat history and Awaaz's small memory (Day 10). One table of messages
 * (the message itself as JSON, plus `at` for ordering) and one key/value table. Everything stays
 * on the phone; nothing here goes to a server.
 */
import * as SQLite from 'expo-sqlite';

import type { ChatMessage } from './store';

const DB_NAME = 'awaaz.db';
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function db(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME)
      .then(async d => {
        await d.execAsync(
          'CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY NOT NULL, at INTEGER NOT NULL, role TEXT NOT NULL, json TEXT NOT NULL);' +
            'CREATE INDEX IF NOT EXISTS messages_at ON messages (at);' +
            'CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY NOT NULL, v TEXT NOT NULL);',
        );
        return d;
      })
      .catch(e => {
        dbPromise = null; // try again next time
        throw e;
      });
  }
  return dbPromise;
}

export async function loadMessages(): Promise<ChatMessage[]> {
  const rows = await (await db()).getAllAsync<{ json: string }>('SELECT json FROM messages ORDER BY at, rowid');
  const out: ChatMessage[] = [];
  for (const r of rows) {
    try {
      const m = JSON.parse(r.json) as ChatMessage;
      if (m && typeof m.id === 'string' && typeof m.role === 'string') out.push(m);
    } catch {
      /* skip a damaged row */
    }
  }
  return out;
}

export async function insertMessages(list: ChatMessage[]): Promise<void> {
  if (!list.length) return;
  const d = await db();
  for (const m of list) {
    await d.runAsync('INSERT OR REPLACE INTO messages (id, at, role, json) VALUES (?, ?, ?, ?)', [m.id, m.at, m.role, JSON.stringify(m)]);
  }
}

export async function clearMessages(): Promise<void> {
  await (await db()).runAsync('DELETE FROM messages');
}

export async function getKv(key: string): Promise<string | null> {
  const row = await (await db()).getFirstAsync<{ v: string }>('SELECT v FROM kv WHERE k = ?', [key]);
  return row ? row.v : null;
}

export async function setKv(key: string, value: string): Promise<void> {
  await (await db()).runAsync('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', [key, value]);
}

/** Test helper: forget the open handle. */
export function resetDbForTests() {
  dbPromise = null;
  (SQLite as unknown as { __reset?: () => void }).__reset?.();
}
