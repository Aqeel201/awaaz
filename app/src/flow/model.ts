import type { IconName } from '../components/Icon';

/**
 * Voice flow data for screens 09–12 and 19 (Listening → Thinking → Confirm → Done).
 * Day 3 runs on demo commands so every screen can be walked through on the phone.
 * Day 4 replaces `phrase`/`steps` with real speech recognition and the intent parser;
 * Day 5 makes the actions real. The screens only read `DemoAction`, so they stay as they are.
 */
import type { IntentType } from '../brain/intents';

/** Demo suggestions (chips) and real intent types share DemoAction. */
export type DemoKind = 'whatsapp' | 'call' | 'weather';
export type ActionKind = IntentType;

export interface DemoAction {
  kind: ActionKind;
  /** What the user "said" (shown live on Listening and as the quote on Thinking). */
  phrase: string;
  /** Thinking steps: "Matlab samjha", "Contact mila", then the active one. */
  steps: [string, string, string];
  /** Needs internet to answer (Gemini / weather). Offline → screen 19. */
  needsInternet: boolean;
  /** Confirm sheet content (null for answers that need no confirmation). */
  /** Link that really does the action on the phone (opens WhatsApp / dialer / SMS). */
  openUrl?: string;
  /** Weather question: which day to answer in Chat. */
  weatherDay?: 'aaj' | 'kal';
  confirm: null | {
    title: string;
    sub: string;
    tileIcon: IconName;
    tile: 'green' | 'teal';
    recipient: { name: string; initial: string; color: string; number: string };
    /** Message preview bubble (WhatsApp). */
    message?: string;
    question: string;
    sendLabel: string;
    sendIcon: IconName;
  };
  done: { title: string; sub: string; receiptLine: string; receiptStatus: string; tileIcon: IconName; tile: 'green' | 'teal' } | null;
  /** Chat history entry written when the action finishes. */
  chat: { heard: string; cardTitle: string; cardBody: string; status: string; tileIcon: IconName; tile: 'green' | 'teal' | 'coral' } | null;
}

export const DEMO_ACTIONS: Record<DemoKind, DemoAction> = {
  whatsapp: {
    kind: 'whatsapp',
    phrase: 'Ali ko WhatsApp karo ke main 10 minute mein aa raha hoon',
    steps: ['Matlab samjha: WhatsApp message', 'Contact mila: Ali Raza', 'Message tayyar ho raha hai'],
    needsInternet: false,
    confirm: {
      title: 'WhatsApp message',
      sub: 'Accessibility se bheja jayega',
      tileIcon: 'wa',
      tile: 'green',
      recipient: { name: 'Ali Raza', initial: 'A', color: '#3E7BFA', number: 'Mobile · +92 3•• ••• 4521' },
      message: 'Main 10 minute mein aa raha hoon',
      question: 'Bhej doon?',
      sendLabel: 'Haan, bhej do',
      sendIcon: 'send',
    },
    done: {
      title: 'Bhej diya!',
      sub: 'Ali Raza ko WhatsApp par chala gaya',
      receiptLine: '“Main 10 minute mein aa raha hoon”',
      receiptStatus: 'Delivered',
      tileIcon: 'wa',
      tile: 'green',
    },
    chat: { heard: 'Ali ko WhatsApp karo main 10 minute mein aa raha hoon', cardTitle: 'WhatsApp · Ali Raza', cardBody: '“Main 10 minute mein aa raha…”', status: 'Bhej diya', tileIcon: 'wa', tile: 'green' },
  },
  call: {
    kind: 'call',
    phrase: 'Ammi ko call lagao',
    steps: ['Matlab samjha: Phone call', 'Contact mila: Ammi', 'Call tayyar ho rahi hai'],
    needsInternet: false,
    confirm: {
      title: 'Phone call',
      sub: 'Seedha call lagayi jayegi',
      tileIcon: 'phone',
      tile: 'teal',
      recipient: { name: 'Ammi', initial: 'A', color: '#FF5C8A', number: 'Mobile · +92 3•• ••• 7788' },
      question: 'Call laga doon?',
      sendLabel: 'Haan, call karo',
      sendIcon: 'phone',
    },
    done: { title: 'Call lag rahi hai', sub: 'Ammi ko phone mila diya', receiptLine: 'Phone call · Ammi', receiptStatus: 'Dial ho rahi hai', tileIcon: 'phone', tile: 'teal' },
    chat: { heard: 'Ammi ko call lagao', cardTitle: 'Call · Ammi', cardBody: 'Seedha call lagayi', status: 'Call lag gayi', tileIcon: 'phone', tile: 'teal' },
  },
  weather: {
    kind: 'weather',
    phrase: 'Kal ka mausam kaisa hoga?',
    steps: ['Matlab samjha: Mausam ka sawal', 'Jagah mili: Aap ka sheher', 'Jawab tayyar ho raha hai'],
    needsInternet: true,
    confirm: null,
    done: null,
    chat: null,
  },
};

/** Greeting name on Home. This is Aqeel's own app; a profile field in Settings can replace it later. */
export const OWNER_NAME = 'Aqeel';

export const DEFAULT_ACTION: DemoKind = 'whatsapp';

let current: DemoAction = DEMO_ACTIONS[DEFAULT_ACTION];
/** Live = real speech recognition + intent parser (Day 4). Demo = the Day 3 suggestion chips. */
let live = false;
let heard = '';

/** Picks a demo suggestion (chip); the next Listening run plays it. */
export const setCurrentAction = (k: DemoKind) => {
  current = DEMO_ACTIONS[k];
  live = false;
};
/** Sets the parsed action built from a real command. */
export const setActionObject = (a: DemoAction) => {
  current = a;
};
export const getCurrentAction = (): DemoAction => current;

/** Orb tap: the next Listening run uses the microphone. */
export const startLive = () => {
  live = true;
  heard = '';
};
export const isLive = () => live;
export const setHeard = (t: string) => {
  heard = t;
};
export const getHeard = () => heard;

/** Words of a phrase revealed one by one on Listening. */
export const words = (s: string): string[] => s.split(/\s+/).filter(Boolean);

/** Live transcript: `final` words are dark, the last word is still "partial" (grey, with …). */
export function transcriptAt(phrase: string, count: number): { final: string; partial: string } {
  const w = words(phrase);
  const n = Math.max(0, Math.min(count, w.length));
  if (n === 0) return { final: '', partial: '' };
  if (n === w.length) return { final: w.join(' '), partial: '' };
  return { final: w.slice(0, n - 1).join(' '), partial: `${w[n - 1]}…` };
}

/** "10:17 PM" for receipts and chat status lines. */
export function clock12(d: Date): string {
  let h = d.getHours();
  const m = d.getMinutes();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m < 10 ? '0' : ''}${m} ${ap}`;
}

/** Internet check used by Thinking → Offline. Fails closed after 4 s. */
export async function isOnline(timeoutMs = 4000): Promise<boolean> {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = setTimeout(() => ctl?.abort(), timeoutMs);
  try {
    const r = await fetch('https://clients3.google.com/generate_204', { method: 'GET', signal: ctl?.signal });
    return r.status === 204 || r.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}
