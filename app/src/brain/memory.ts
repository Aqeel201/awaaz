/**
 * "Pichli baat yaad rakho" (Day 10): Awaaz remembers the last command (kept in SQLite, so it
 * survives closing the app) and understands short follow-ups:
 *   "wahi dobara karo" / "phir se"  -> the last command again
 *   "usko message bhi karo"         -> the same contact as last time
 * Nothing is guessed when there is nothing to remember. Call/SMS/WhatsApp still ask first.
 */
import { getKv, setKv } from '../chat/db';
import { parseIntent, type Intent } from './index';
import { normalize, parseRules } from './rules';

export const LAST_KEY = 'brain.lastIntent.v1';
/** A remembered command goes stale after this long ("wahi dobara" an hour later is not a follow-up). */
export const MEMORY_TTL_MS = 6 * 60 * 60 * 1000;

export interface Remembered {
  intent: Intent;
  at: number;
}

const AGAIN = /(^|\s)(wahi|wohi|yehi|ye hi|same)\s+(dobara|dubara|phir|phr|again|kaam)|(^|\s)(dobara|dubara|phir se|phirse|ek baar aur|once more|do it again|repeat)(\s|$)/;
const PRONOUN = /(^|\s)(usko|us ko|unko|un ko|isko|is ko|usay|use|unhein|usse)(\s|$)/;

/** Pure: turn a follow-up sentence into an Intent using the last one, or null when it is not one. */
export function resolveFollowUp(text: string, last: Remembered | null, now = Date.now()): Intent | null {
  if (!last || now - last.at > MEMORY_TTL_MS || last.intent.type === 'unknown') return null;
  const t = normalize(text);
  if (AGAIN.test(t) && t.split(' ').length <= 5) return { ...last.intent };
  const name = last.intent.contact;
  if (name && PRONOUN.test(t)) {
    const parsed = parseRules(t.replace(PRONOUN, ` ${name} `).replace(/\s+/g, ' ').trim());
    if (parsed && (parsed.type === 'call' || parsed.type === 'sms' || parsed.type === 'whatsapp')) {
      return { ...parsed, contact: parsed.contact?.trim() ? parsed.contact : name };
    }
  }
  return null;
}

export async function getLast(): Promise<Remembered | null> {
  try {
    const raw = await getKv(LAST_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Remembered;
    return v && v.intent && typeof v.intent.type === 'string' && typeof v.at === 'number' ? v : null;
  } catch {
    return null;
  }
}

export async function remember(intent: Intent, at = Date.now()): Promise<void> {
  if (intent.type === 'unknown') return;
  try {
    await setKv(LAST_KEY, JSON.stringify({ intent: { ...intent, number: undefined }, at }));
  } catch {
    /* memory is best effort */
  }
}

/** The one entry point for screens and the background agent: follow-ups first, then rules/Gemini. */
export async function parseWithMemory(text: string): Promise<Intent> {
  const last = await getLast();
  const follow = resolveFollowUp(text, last);
  const intent = follow ?? (await parseIntent(text));
  await remember(intent);
  return intent;
}
