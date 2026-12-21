import type { Intent } from './intents';
import { askLlm } from './llm';
import { parseRules } from './rules';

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
  return remote ?? { type: 'unknown', source: 'rules' };
}
