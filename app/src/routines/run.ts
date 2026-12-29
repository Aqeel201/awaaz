/**
 * Routines (Day 11): one phrase runs several small steps, and Chat gets one honest summary.
 * Each step is a normal Awaaz command (same code as a single spoken command), so the safety rules
 * stay the same: a routine never calls or messages anybody by itself. Steps Android cannot do from an
 * app are said plainly instead of being faked.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { runAction, type ActionResult } from '../actions/execute';
import type { Intent } from '../brain/intents';
import { newsReply, prayerReply } from '../brain/info';
import { weatherReply } from '../brain/weather';
import { ROUTINES, ROUTINES_KEY, parseState, type Routine } from './model';

export type RunnableId = 'subah' | 'ghar' | 'class' | 'namaz';

export interface RoutineDeps {
  run: (i: Intent) => Promise<ActionResult>;
  weather: () => Promise<string>;
  /** Top headlines (Day 12). */
  news: () => Promise<string>;
  /** Next namaz (Day 12). */
  prayer: () => Promise<string>;
  /** Is this routine switched on in the Routines tab? */
  enabled: (id: Routine['id']) => Promise<boolean>;
}

export const defaultRoutineDeps: RoutineDeps = {
  run: i => runAction(i),
  weather: () => weatherReply('aaj'),
  news: () => newsReply(2),
  prayer: () => prayerReply('agli'),
  enabled: async id => {
    try {
      return parseState(await AsyncStorage.getItem(ROUTINES_KEY))[id];
    } catch {
      return parseState(null)[id];
    }
  },
};

const src = 'rules' as const;
const mark = (ok: boolean) => (ok ? '✓' : '✗');
const step = (ok: boolean, text: string) => `${mark(ok)} ${text}`;

/** Runs the routine and returns the Roman Urdu summary Awaaz writes in Chat. */
export async function runRoutine(id: RunnableId, deps: RoutineDeps = defaultRoutineDeps): Promise<string> {
  const routine = ROUTINES.find(r => r.id === id);
  if (!routine) return 'Ye routine mujhe nahi mili.';
  if (!(await deps.enabled(id))) return `“${routine.title}” abhi band hai. Routines tab mein switch on karein, phir dobara boliye.`;

  const lines: string[] = [];
  const attempt = async (intent: Intent, okText: string, failText: string) => {
    try {
      const r = await deps.run(intent);
      lines.push(step(r.ok, r.ok ? okText : `${failText}: ${r.sub}`));
    } catch {
      lines.push(step(false, failText));
    }
  };

  switch (id) {
    case 'subah': {
      await attempt({ type: 'alarm', source: src }, 'Clock app khol di (alarm wahan se band karein)', 'Clock nahi khuli');
      lines.push(step(true, await deps.weather().catch(() => 'Mausam abhi nahi mil saka.')));
      lines.push(step(true, await deps.prayer().catch(() => 'Namaz ke auqaat abhi nahi mil sake.')));
      lines.push(step(true, (await deps.news().catch(() => 'Khabrein abhi nahi mil sakin.')).replace(/\n/g, '\n   ')));
      break;
    }
    case 'ghar': {
      await attempt({ type: 'open_app', app: 'Maps', source: src }, 'Maps khul gaya', 'Maps nahi khula');
      lines.push('• Ammi ko message: “Ammi ko WhatsApp karo ke main ghar aa raha hoon” bolein, Haan ke baad hi jayega.');
      break;
    }
    case 'class': {
      await attempt({ type: 'volume', state: 'mute', source: src }, 'Volume mute kar diya', 'Mute nahi hua');
      await attempt({ type: 'reminder', seconds: 3600, message: 'Class khatam, volume wapas karein', source: src }, 'Reminder: 1 ghante baad', 'Reminder nahi laga');
      break;
    }
    case 'namaz': {
      await attempt({ type: 'volume', state: 'mute', source: src }, 'Volume mute kar diya', 'Mute nahi hua');
      await attempt({ type: 'reminder', seconds: 1200, message: 'Namaz ke baad volume wapas karein', source: src }, 'Reminder: 20 minute baad volume wapas karne ka', 'Reminder nahi laga');
      break;
    }
  }
  const okAll = lines.every(l => !l.startsWith('✗'));
  return `${routine.title}: ${okAll ? 'ho gaya.' : 'kuch steps nahi hue.'}\n${lines.join('\n')}`;
}
