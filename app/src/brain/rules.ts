/**
 * Offline command parser: Roman Urdu / Urdu script / Hindi / English keywords, no internet.
 * Returns null when nothing matches; then the LLM (Gemini via the proxy) gets a try.
 */
import type { Intent } from './intents';

const URDU_DIGITS: Record<string, string> = { '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };

/** Lower-case, Urdu digits to ASCII, punctuation removed (keeps ':' for times). */
export function normalize(text: string): string {
  return text
    .replace(/[۰-۹]/g, d => URDU_DIGITS[d])
    .toLowerCase()
    .replace(/[“”"'.,!?؟،]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Whole-word match for a `|` separated list (spaces around, so it also works for Urdu script). */
const W = (words: string) => new RegExp(`(^|\\s)(${words})(\\s|$)`);

const WORD = {
  call: W('call|phone|fon|کال|فون|कॉल|फोन|milao|ملاو'),
  whatsapp: /whats\s?app|watsapp|واٹس\s?ایپ|व्हाट्सएप|वॉट्सऐप/,
  sms: W('sms|message|msg|text|paigham|پیغام|میسج|मैसेज|एसएमएस'),
  alarm: W('alarm|alaram|الارم|अलार्म|jaga[a-z]*|uthana|uthao|utha do'),
  reminder: W('reminder|yaad|yad|یاد|याद|remind'),
  open: W('kholo|khol|open|chalao|launch|کھولو|کھول|खोलो|खोल|chala do'),
  search: W('google|search|dhundo|dhoondo|talash|ڈھونڈو|تلاش|ढूंढो|सर्च'),
  youtube: /youtube|یوٹیوب|यूट्यूब/,
  torch: W('torch|flashlight|flash light|tourch|ٹارچ|टॉर्च|batti|بتی'),
  volume: W('volume|awaaz|awaz|آواز|वॉल्यूम'),
  wifi: /wi-?\s?fi|وائی\s?فائی|वाई\s?फाई/,
  bluetooth: /blue\s?tooth|بلوٹوتھ|ब्लूटूथ/,
  weather: W('mausam|mosam|weather|baarish|barish|garmi|sardi|موسم|मौसम|बारिश|بارش'),
};

const OFF = W('band|off|bujha|bujhao|bund|بند|बंद|बुझा');
const MORE = W('barha[a-z]*|zyada|ziada|tez|up|increase|بڑھاو|बढ़ाओ');
const LESS = W('kam|ghata[a-z]*|down|decrease|dheema|dheemi|کم|कम');
const FULL = W('full|max|puri|poori');
const MUTE = W('mute|silent|band|بند|बंद');

/** "subah 6 baje", "6:30", "raat 10 baje", "6 pm" → 24h "HH:MM"; undefined when no time is spoken. */
export function parseTime(t: string): string | undefined {
  const m = t.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (!m) return undefined;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (h > 24 || min > 59) return undefined;
  const evening = /raat|shaam|sham|dopahar|dopehar|رات|شام|دوپہر|रात|शाम|दोपहर/.test(t);
  const morning = /subah|sobah|sabah|fajar|صبح|सुबह/.test(t);
  if (m[3] === 'pm' && h < 12) h += 12;
  else if (m[3] === 'am' && h === 12) h = 0;
  else if (!m[3]) {
    if (evening && h < 12) h += 12;
    else if (morning && h === 12) h = 0;
  }
  if (h === 24) h = 0;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

const CAPS = (s: string) => s.replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toUpperCase());
const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

/** "ali ko ..." → "Ali": the 1–3 words before " ko ". */
function contactBefore(t: string): string | undefined {
  const m = t.match(/^(?:please\s+|zara\s+|mujhe\s+)?(.+?)\s+(?:ko|کو|को)\s/);
  if (!m) return undefined;
  const name = squash(m[1].replace(/\b(call|phone|message|msg|sms|whatsapp)\b/g, ' '));
  return name && name.split(' ').length <= 3 ? CAPS(name) : undefined;
}

/** The message text: everything after "ke / ki / keh do / bolo / likho …". */
function messageAfter(t: string): string | undefined {
  const m = t.match(/\s(?:keh ?do|kah ?do|ke ?bol|bolo|likho|likh do|ke|ki|ye|yeh|that|saying|کہ|कि)\s+(.+)$/);
  const msg = m?.[1] ? squash(m[1].replace(/\s+(?:bhej do|bhejo|bhej dena|karo|kar do|send)$/, '')) : '';
  return msg || undefined;
}

export function parseRules(input: string): Intent | null {
  const t = normalize(input);
  if (!t) return null;
  const src = 'rules' as const;

  if (WORD.whatsapp.test(t) && !WORD.open.test(t)) {
    return { type: 'whatsapp', contact: contactBefore(t), message: messageAfter(t), source: src };
  }
  if (WORD.youtube.test(t) && (WORD.search.test(t) || /(^|\s)(par|pe|per|pr|mein)\s/.test(t)) && !WORD.open.test(t)) {
    const q = squash(t.replace(WORD.youtube, ' ').replace(/\b(par|pe|per|pr|mein|search|dhundo|dhoondo|talash|karo|kar do|lagao|chalao|dikhao)\b/g, ' '));
    return { type: 'search_youtube', query: q || undefined, source: src };
  }
  if (WORD.torch.test(t)) return { type: 'torch', state: OFF.test(t) ? 'off' : 'on', source: src };
  if (WORD.wifi.test(t)) return { type: 'wifi', state: OFF.test(t) ? 'off' : 'on', source: src };
  if (WORD.bluetooth.test(t)) return { type: 'bluetooth', state: OFF.test(t) ? 'off' : 'on', source: src };
  if (WORD.weather.test(t)) return { type: 'weather', query: /kal|tomorrow|کل|कल/.test(t) ? 'kal' : 'aaj', source: src };

  if (WORD.volume.test(t) && (MORE.test(t) || LESS.test(t) || FULL.test(t) || MUTE.test(t))) {
    const state = MUTE.test(t) ? 'mute' : FULL.test(t) ? 'max' : LESS.test(t) ? 'down' : 'up';
    return { type: 'volume', state, source: src };
  }

  if (WORD.alarm.test(t)) return { type: 'alarm', time: parseTime(t), source: src };
  if (WORD.reminder.test(t)) {
    const m = t.match(/^(.+?)\s+(?:ka|ki|ke)?\s*(?:reminder|yaad dila[a-z]*|yaad rakh[a-z]*)/);
    const what = m?.[1] ? squash(m[1].replace(/\b(mujhe|mujhay|mujhko|zara|ek|set|karo|kar do)\b/g, ' ')) : '';
    return { type: 'reminder', time: parseTime(t), message: what ? CAPS(what) : undefined, source: src };
  }

  if (WORD.call.test(t) && !WORD.sms.test(t)) {
    const lead = t.match(/^(?:call|phone|fon)\s+(?:to\s+|karo\s+)?(.+)$/);
    const contact = contactBefore(t) ?? (lead ? CAPS(squash(lead[1].replace(/\b(karo|lagao|milao|kar do|please)\b/g, ' '))) : undefined);
    return { type: 'call', contact: contact || undefined, source: src };
  }
  if (WORD.sms.test(t)) {
    const contact = contactBefore(t);
    const message = messageAfter(t);
    if (contact || message) return { type: 'sms', contact, message, source: src };
  }

  if (WORD.open.test(t)) {
    const app = squash(t.replace(WORD.open, ' ').replace(/\b(app|ko|ka|karo|kar do|please|zara|mujhe)\b/g, ' '));
    if (app) return { type: 'open_app', app: CAPS(app), source: src };
  }
  if (WORD.search.test(t)) {
    const q = squash(t.replace(WORD.search, ' ').replace(/\b(google|search|dhundo|dhoondo|talash|par|pe|per|mein|karo|kar do|ke bare mein|about|for|lagao)\b/g, ' '));
    return { type: 'search_google', query: q || undefined, source: src };
  }
  return null;
}
