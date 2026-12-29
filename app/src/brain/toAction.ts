/**
 * Intent → the data the Thinking / Confirm / Done / Chat screens read (DemoAction shape).
 * Day 5: the action carries its intent; src/actions/execute.ts runs it for real and the Done
 * screen shows that real result (the `done` here is only the tile/icon and a fallback).
 */
import type { IconName } from '../components/Icon';
import type { DemoAction } from '../flow/model';
import type { Intent } from './intents';

const COLORS = ['#3E7BFA', '#FF5C8A', '#F59E0B', '#7C5CFA', '#10B981'];
const colorFor = (name: string) => COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

const hhmm12 = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
const dur = (s: number) => (s % 3600 === 0 ? `${s / 3600} ghanta` : s >= 60 ? `${Math.round(s / 60)} minute` : `${s} second`);

/** Kinds Thinking runs straight away (no confirm sheet). Call / SMS / WhatsApp always ask first. */
export const DIRECT_KINDS = ['alarm', 'reminder', 'open_app', 'search_google', 'search_youtube', 'torch', 'volume', 'wifi', 'bluetooth'] as const;
export const isDirect = (k: string) => (DIRECT_KINDS as readonly string[]).includes(k);
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface Plain {
  label: string;
  icon: IconName;
  tile: 'green' | 'teal' | 'coral';
  /** Short line about the result for Done / Chat. */
  result: string;
}

function plain(i: Intent): Plain {
  switch (i.type) {
    case 'alarm':
      return { label: i.seconds ? 'Timer' : 'Alarm', icon: 'alarm', tile: 'coral', result: i.seconds ? `Timer · ${dur(i.seconds)}` : i.time ? `Alarm · ${hhmm12(i.time)}` : 'Alarm (waqt nahi bataya)' };
    case 'reminder':
      return { label: 'Reminder', icon: 'bell', tile: 'coral', result: `Reminder${i.message ? ` · ${i.message}` : ''}${i.seconds ? ` · ${dur(i.seconds)} baad` : i.time ? ` · ${hhmm12(i.time)}` : ''}` };
    case 'open_app':
      return { label: 'App kholna', icon: 'open', tile: 'teal', result: `${i.app ?? 'App'} kholna` };
    case 'search_google':
      return { label: 'Google search', icon: 'search', tile: 'teal', result: `Google · ${i.query ?? ''}`.trim() };
    case 'search_youtube':
      return { label: 'YouTube search', icon: 'search', tile: 'coral', result: `YouTube · ${i.query ?? ''}`.trim() };
    case 'torch':
      return { label: 'Torch', icon: 'sun', tile: 'teal', result: `Torch ${i.state === 'off' ? 'band' : 'on'}` };
    case 'volume':
      return { label: 'Volume', icon: 'volume', tile: 'teal', result: i.state === 'set' && i.level !== undefined ? `Volume ${i.level}%` : `Volume ${{ up: 'barhao', down: 'kam karo', mute: 'mute', max: 'full', on: 'on (unmute)', off: 'mute', set: 'set' }[i.state ?? 'up']}` };
    case 'wifi':
      return { label: 'Wi-Fi', icon: 'globe', tile: 'teal', result: `Wi-Fi ${i.state === 'off' ? 'band' : 'on'} · settings` };
    case 'bluetooth':
      return { label: 'Bluetooth', icon: 'globe', tile: 'teal', result: `Bluetooth ${i.state === 'off' ? 'band' : 'on'} · settings` };
    default:
      return { label: 'Command', icon: 'sparkle', tile: 'teal', result: 'Command' };
  }
}

/** Builds the screen data for an intent heard as `phrase`. Messaging kinds get a confirm sheet. */
export function intentToAction(i: Intent, phrase: string): DemoAction {
  const via = i.source === 'rules' ? '' : ' (AI)';
  const base = { phrase, needsInternet: false, intent: i } as const;

  if (i.type === 'whatsapp' || i.type === 'sms' || i.type === 'call') {
    const name = i.contact ?? 'Contact';
    const wa = i.type === 'whatsapp';
    const call = i.type === 'call';
    const label = wa ? 'WhatsApp message' : call ? 'Phone call' : 'SMS';
    const icon: IconName = wa ? 'wa' : call ? 'phone' : 'chat';
    const tile = wa ? 'green' : 'teal';
    const msg = i.message ? sentence(i.message) : undefined;
    return {
      ...base,
      kind: i.type,
      steps: [`Matlab samjha: ${label}${via}`, i.contact ? `Contact: ${name}` : 'Contact naam batana hoga', call ? 'Call tayyar ho rahi hai' : 'Message tayyar ho raha hai'],
      confirm: {
        title: label,
        sub: wa ? 'WhatsApp khulega, message likha hoga' : call ? 'Dialer khulega' : 'SMS app khulegi, message likha hoga',
        tileIcon: icon,
        tile,
        recipient: { name, initial: name.charAt(0).toUpperCase(), color: colorFor(name), number: i.number ? i.number : call ? 'Number aap dialer mein chunenge' : wa ? 'Chat aap WhatsApp mein chunenge' : 'Number aap SMS app mein chunenge' },
        message: call ? undefined : msg ?? 'Message batana hoga',
        question: call ? 'Call laga doon?' : 'Bhej doon?',
        sendLabel: call ? 'Haan, call karo' : 'Haan, bhej do',
        sendIcon: call ? 'phone' : 'send',
      },
      done: {
        title: call ? 'Dialer khul gaya' : wa ? 'WhatsApp khul gaya' : 'SMS khul gaya',
        sub: call ? `${name} ka number chun kar call karein` : `${name} ko chun kar Send dabayein`,
        receiptLine: call ? `Phone call · ${name}` : `“${msg ?? ''}”`,
        receiptStatus: call ? 'Dialer khula' : 'Message likh diya, aap bhejein',
        tileIcon: icon,
        tile,
      },
      chat: {
        heard: phrase,
        cardTitle: `${wa ? 'WhatsApp' : call ? 'Call' : 'SMS'} · ${name}`,
        cardBody: call ? 'Dialer khola' : `“${msg ?? ''}”`,
        status: call ? 'Dialer khola' : wa ? 'WhatsApp khola' : 'SMS khola',
        tileIcon: icon,
        tile,
      },
    };
  }

  if (i.type === 'weather') {
    // The answer is fetched on Thinking and written to Chat as Awaaz's reply.
    return { ...base, kind: 'weather', needsInternet: true, weatherDay: i.query === 'kal' ? 'kal' : 'aaj', steps: [`Matlab samjha: Mausam ka sawal${via}`, 'Jagah: Skardu', 'Jawab tayyar'], confirm: null, done: null, chat: null };
  }

  if (i.type === 'prayer' || i.type === 'news') {
    const prayer = i.type === 'prayer';
    return { ...base, kind: i.type, answer: i.type, needsInternet: true, steps: [`Matlab samjha: ${prayer ? 'Namaz ke auqaat' : 'Khabrein'}${via}`, prayer ? 'Jagah: Skardu' : 'Source: Dawn', 'Jawab tayyar'], confirm: null, done: null, chat: null };
  }

  if (i.type === 'routine') {
    const id = (['subah', 'ghar', 'class', 'namaz'] as const).find(r => r === i.query) ?? 'subah';
    const name = { subah: 'Subah ki shuruaat', ghar: 'Ghar ja raha hoon', class: 'Class mode', namaz: 'Namaz / Sukoon time' }[id];
    // Like weather: the steps run on Thinking and the summary lands in Chat (no confirm sheet).
    return { ...base, kind: 'routine', routineId: id, needsInternet: false, steps: [`Matlab samjha: Routine${via}`, name, 'Steps chal rahe hain'], confirm: null, done: null, chat: null };
  }

  if (i.type === 'unknown') {
    return {
      ...base,
      kind: 'unknown',
      steps: ['Baat sun li', 'Kaam samajhne ki koshish', 'Samajh nahi aaya'],
      confirm: null,
      done: { title: 'Samajh nahi aaya', sub: 'Dobara boliye, ya “Ammi ko call lagao” jaisa kuch kahein', receiptLine: phrase, receiptStatus: 'Koi kaam nahi hua', tileIcon: 'info', tile: 'teal' },
      chat: { heard: phrase, cardTitle: 'Samajh nahi aaya', cardBody: 'Koi kaam nahi hua', status: 'Dobara boliye', tileIcon: 'info', tile: 'coral' },
    };
  }

  const p = plain(i);
  return {
    ...base,
    kind: i.type,
    steps: [`Matlab samjha: ${p.label}${via}`, p.result, 'Kaam ho raha hai'],
    confirm: null,
    // Fallback only: Done shows the real result from src/actions/execute.ts.
    done: { title: p.label, sub: 'Chal raha hai…', receiptLine: p.result, receiptStatus: 'Chal raha hai', tileIcon: p.icon, tile: p.tile === 'coral' ? 'teal' : p.tile },
    chat: { heard: phrase, cardTitle: p.label, cardBody: p.result, status: 'Chal raha hai', tileIcon: p.icon, tile: p.tile },
  };
}
