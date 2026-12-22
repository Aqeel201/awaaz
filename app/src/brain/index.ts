import type { Intent } from './intents';
import { askLlm } from './llm';
import { parseDuration, parseLevel, parseRules } from './rules';

export * from './intents';
export { parseRules } from './rules';
export { intentToAction } from './toAction';
export { askLlm } from './llm';

/**
 * Offline rules first (instant, free, works without internet); only a sentence the rules
 * cannot place goes to Gemini through the proxy. If that fails too → `unknown`.
 */
export async function parseIntent(text: string, llm: (t: string) => Promise<Intent | null> = askLlm): Promise<Intent> {
  const local = parseRules(text);
  if (local) return local;
  const remote = await llm(text).catch(() => null);
  return remote ? enrich(remote, text) : { type: 'unknown', source: 'rules' };
}

/** Fills what the LLM left out but the sentence clearly says ("10 minute baad", "volume 50%"). */
export function enrich(i: Intent, text: string): Intent {
  if ((i.type === 'reminder' || i.type === 'alarm') && !i.time && !i.seconds) {
    const seconds = parseDuration(text);
    if (seconds) return { ...i, seconds };
  }
  if (i.type === 'volume' && !i.state) {
    const level = parseLevel(text);
    if (level !== undefined) return { ...i, state: 'set', level };
  }
  return i;
}
