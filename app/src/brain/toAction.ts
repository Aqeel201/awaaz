/**
 * Intent → the data the Thinking / Confirm / Done / Chat screens read (DemoAction shape).
 * Day 5 swaps the "Din 5 mein asal" notes for real actions; the screens stay as they are.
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
      return { label: 'Alarm', icon: 'alarm', tile: 'coral', result: i.time ? `Alarm · ${hhmm12(i.time)}` : 'Alarm (waqt batana hoga)' };
    case 'reminder':
      return { label: 'Reminder', icon: 'bell', tile: 'coral', result: `Reminder${i.message ? ` · ${i.message}` : ''}${i.time ? ` · ${hhmm12(i.time)}` : ''}` };
    case 'open_app':
      return { label: 'App kholna', icon: 'open', tile: 'teal', result: `${i.app ?? 'App'} kholna` };
    case 'search_google':
      return { label: 'Google search', icon: 'search', tile: 'teal', result: `Google · ${i.query ?? ''}`.trim() };
    case 'search_youtube':
      return { label: 'YouTube search', icon: 'search', tile: 'coral', result: `YouTube · ${i.query ?? ''}`.trim() };
    case 'torch':
      return { label: 'Torch', icon: 'sun', tile: 'teal', result: `Torch ${i.state === 'off' ? 'band' : 'on'}` };
    case 'volume':
      return { label: 'Volume', icon: 'volume', tile: 'teal', result: `Volume ${{ up: 'barhao', down: 'kam karo', mute: 'mute', max: 'full', on: 'barhao', off: 'mute' }[i.state ?? 'up']}` };
    case 'wifi':
      return { label: 'Wi-Fi', icon: 'globe', tile: 'teal', result: `Wi-Fi ${i.state === 'off' ? 'band' : 'on'} (settings kholi jayengi)` };
    case 'bluetooth':
      return { label: 'Bluetooth', icon: 'globe', tile: 'teal', result: `Bluetooth ${i.state === 'off' ? 'band' : 'on'} (settings kholi jayengi)` };
    default:
      return { label: 'Command', icon: 'sparkle', tile: 'teal', result: 'Command' };
  }
}

/** Builds the screen data for an intent heard as `phrase`. Messaging kinds get a confirm sheet. */
export function intentToAction(i: Intent, phrase: string): DemoAction {
  const via = i.source === 'rules' ? '' : ' (AI)';
  const base = { phrase, needsInternet: false } as const;

  if (i.type === 'whatsapp' || i.type === 'sms' || i.type === 'call') {
    const name = i.contact ?? 'Contact';
    const wa = i.type === 'whatsapp';
    const call = i.type === 'call';
    const label = wa ? 'WhatsApp message' : call ? 'Phone call' : 'SMS';
    const icon: IconName = wa ? 'wa' : call ? 'phone' : 'chat';
    const tile = wa ? 'green' : 'teal';
    const msg = i.message ? sentence(i.message) : undefined;
    const enc = encodeURIComponent(msg ?? '');
    return {
      ...base,
      kind: i.type,
      openUrl: wa ? `whatsapp://send?text=${enc}` : call ? 'tel:' : `sms:?body=${enc}`,
      steps: [`Matlab samjha: ${label}${via}`, i.contact ? `Contact: ${name}` : 'Contact naam batana hoga', call ? 'Call tayyar ho rahi hai' : 'Message tayyar ho raha hai'],
      confirm: {
        title: label,
        sub: wa ? 'WhatsApp khulega, message likha hoga' : call ? 'Dialer khulega' : 'SMS app khulegi, message likha hoga',
        tileIcon: icon,
        tile,
        recipient: { name, initial: name.charAt(0).toUpperCase(), color: colorFor(name), number: 'Number Din 8 (contacts sync) mein judega' },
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
    return { ...base, kind: 'weather', needsInternet: true, steps: [`Matlab samjha: Mausam ka sawal${via}`, 'Jagah mili: Aap ka sheher', 'Tayyar'], confirm: null, done: { title: 'Samajh gaya!', sub: 'Mausam ka jawab abhi judna baqi hai', receiptLine: `Mausam · ${i.query === 'kal' ? 'kal' : 'aaj'}`, receiptStatus: 'Samajh liya', tileIcon: 'cloud', tile: 'teal' }, chat: { heard: phrase, cardTitle: 'Mausam', cardBody: `Mausam · ${i.query === 'kal' ? 'kal' : 'aaj'}`, status: 'Samajh liya', tileIcon: 'cloud', tile: 'teal' } };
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
    steps: [`Matlab samjha: ${p.label}${via}`, 'Tafseel mil gayi', 'Tayyar'],
    confirm: null,
    done: { title: 'Samajh gaya!', sub: 'Asal action Din 5 mein judega', receiptLine: p.result, receiptStatus: 'Samajh liya', tileIcon: p.icon, tile: p.tile === 'coral' ? 'teal' : p.tile },
    chat: { heard: phrase, cardTitle: p.label, cardBody: p.result, status: 'Samajh liya', tileIcon: p.icon, tile: p.tile },
  };
}
