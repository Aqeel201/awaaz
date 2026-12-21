/**
 * Intent schema shared by the offline rules, the Gemini/Groq proxy and the screens.
 * One spoken command becomes one Intent; Day 5 makes each type do something real.
 */
export const INTENT_TYPES = [
  'call',
  'sms',
  'whatsapp',
  'alarm',
  'reminder',
  'open_app',
  'search_google',
  'search_youtube',
  'torch',
  'volume',
  'wifi',
  'bluetooth',
  'weather',
  'unknown',
] as const;
export type IntentType = (typeof INTENT_TYPES)[number];

export interface Intent {
  type: IntentType;
  /** Contact name as spoken ("Ammi", "Ali"). */
  contact?: string;
  /** Message body for sms / whatsapp, or reminder text. */
  message?: string;
  /** Alarm / reminder time, 24h "HH:MM". */
  time?: string;
  /** App name for open_app ("WhatsApp", "Camera"). */
  app?: string;
  /** Search words for search_google / search_youtube; "kal" / "aaj" for weather. */
  query?: string;
  /** torch / wifi / bluetooth: on or off. volume: up, down, mute, max. */
  state?: 'on' | 'off' | 'up' | 'down' | 'mute' | 'max';
  /** Where the answer came from. */
  source: 'rules' | 'gemini' | 'groq';
}

const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const STATES = ['on', 'off', 'up', 'down', 'mute', 'max'];

/** Turns untrusted JSON (from the proxy) into a safe Intent, or null. */
export function sanitizeIntent(raw: unknown, source: Intent['source']): Intent | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.type !== 'string' || !(INTENT_TYPES as readonly string[]).includes(r.type)) return null;
  const out: Intent = { type: r.type as IntentType, source };
  const clip = (v: unknown) => (isStr(v) ? v.trim().slice(0, 300) : undefined);
  const contact = clip(r.contact);
  const message = clip(r.message);
  const app = clip(r.app);
  const query = clip(r.query);
  if (contact) out.contact = contact;
  if (message) out.message = message;
  if (app) out.app = app;
  if (query) out.query = query;
  if (isStr(r.time) && /^([01]?\d|2[0-3]):[0-5]\d$/.test(r.time.trim())) {
    const [h, m] = r.time.trim().split(':');
    out.time = `${h.padStart(2, '0')}:${m}`;
  }
  if (isStr(r.state) && STATES.includes(r.state)) out.state = r.state as Intent['state'];
  return out;
}
