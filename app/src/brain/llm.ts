/**
 * Asks the Awaaz proxy (Vercel, free Hobby) to turn a sentence into an Intent with Gemini
 * (Groq as backup). The API keys live only on the proxy; the app sends just the spoken text.
 * With no proxy URL configured, or no internet, this returns null and the offline rules decide.
 */
import Constants from 'expo-constants';

import { sanitizeIntent, type Intent } from './intents';

export const LLM_TIMEOUT_MS = 6000;

export function proxyUrl(): string {
  const extra = (Constants.expoConfig?.extra ?? {}) as { awaazProxyUrl?: unknown };
  return typeof extra.awaazProxyUrl === 'string' ? extra.awaazProxyUrl.replace(/\/+$/, '') : '';
}

export async function askLlm(text: string, base: string = proxyUrl(), fetchFn: typeof fetch = fetch): Promise<Intent | null> {
  if (!base || !text.trim()) return null;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => ctl?.abort(), LLM_TIMEOUT_MS);
  try {
    const res = await fetchFn(`${base.replace(/\/+$/, '')}/api/intent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 300) }),
      signal: ctl?.signal,
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { provider?: string; intent?: unknown };
    return sanitizeIntent(body.intent, body.provider === 'groq' ? 'groq' : 'gemini');
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
