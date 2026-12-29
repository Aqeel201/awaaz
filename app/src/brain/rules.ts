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
  news: W('khabrein|khabren|khabar|khabrain|news|headlines|sarkhiyan|sarkhiyaan|خبریں|خبر|ख़बरें|खबरें|समाचार'),
  weather: W('mausam|mosam|weather|baarish|barish|garmi|sardi|موسم|मौसम|बारिश|بارش'),
};

/** Day 11: routine phrases (checked first, so "ghar ja raha hoon" is not read as an app / call). */
const ROUTINE_PHRASES: [string, RegExp][] = [
  ['subah', /(^|\s)(good morning|gud morning|subah bakhair|subah ki shuruaat|subah ka routine|صبح بخیر)(\s|$)/],
  ['ghar', /(^|\s)(ghar ja raha|ghar jaa raha|ghar ja rahi|ghar jar raha|ghar ke liye nikl|ghar nikal raha|going home)/],
  ['class', /(^|\s)(class shuru|class start|class mode|class ka waqt)(\s|$)/],
  ['namaz', /(^|\s)(namaz ka waqt|namaz mode|sukoon time|namaz time|نماز کا وقت)(?!\s+(kya|kab|kitne|kitna|bata|batao|batain))(\s|$)/],
];

const OFF = W('band|off|bujha|bujhao|bund|بند|बंद|बुझा');
const MORE = W('barha[a-z]*|zyada|ziada|tez|up|increase|بڑھاو|बढ़ाओ');
const LESS = W('kam|ghata[a-z]*|down|decrease|dheema|dheemi|کم|कम');
const FULL = W('full|max|puri|poori');
const MUTE = W('mute|silent|band|بند|बंद');
const UNMUTE = W('unmute|un mute');
const TIMER = W('timer|ٹائمر|टाइमर');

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

/** Spoken counting words (Roman Urdu / Hindi / English) → number, for "das minute baad". */
const NUMBER_WORDS: Record<string, number> = {
  ek: 1, aik: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, chaar: 4, four: 4, paanch: 5, panch: 5, five: 5,
  chhe: 6, che: 6, chay: 6, six: 6, saat: 7, seven: 7, aath: 8, eight: 8, nau: 9, nine: 9,
  das: 10, dus: 10, ten: 10, pandrah: 15, pandra: 15, fifteen: 15, bees: 20, twenty: 20, pachees: 25, pachis: 25,
  tees: 30, thirty: 30, chalees: 40, chalis: 40, forty: 40, pachaas: 50, pachas: 50, fifty: 50,
};
const UNIT_SECONDS: [RegExp, number][] = [
  [/^(sec|secs|second|seconds|sakand|سیکنڈ|सेकंड)$/, 1],
  [/^(min|mins|minute|minutes|minat|mint|منٹ|मिनट)$/, 60],
  [/^(ghanta|ghante|ghanty|ghantay|hour|hours|hr|hrs|گھنٹہ|گھنٹے|घंटा|घंटे)$/, 3600],
];

/**
 * "10 minute baad", "das minute mein", "aadhe ghante baad", "1 ghanta 30 minute", "30 sec" → seconds.
 * Undefined when the sentence holds no duration (then a clock time like "5 baje" may apply).
 */
export function parseDuration(text: string): number | undefined {
  const t = normalize(text);
  if (/(^|\s)(aadh[ae]|adh[ae]|half an?|half)\s+(ghant[ae]y?|ghanta|hour)/.test(t)) return 1800;
  if (/(^|\s)(dedh|derh)\s+(ghant[ae]y?|ghanta|hour)/.test(t)) return 5400;
  const tokens = t.split(' ');
  let total = 0;
  for (let i = 1; i < tokens.length; i++) {
    const unit = UNIT_SECONDS.find(([re]) => re.test(tokens[i]));
    if (!unit) continue;
    const prev = tokens[i - 1];
    const n = /^\d{1,4}$/.test(prev) ? Number(prev) : NUMBER_WORDS[prev];
    if (!n || n <= 0) continue;
    total += n * unit[1];
  }
  return total > 0 && total <= 86_400 ? total : undefined;
}

/** "volume 50%" / "volume 50 percent" / "awaaz aadhi" / "volume 7" (out of 10) → percent 0..100. */
export function parseLevel(text: string): number | undefined {
  const t = normalize(text);
  if (/(^|\s)(aadhi|adhi|aadha|half)(\s|$)/.test(t)) return 50;
  const pct = t.match(/(\d{1,3})\s*(%|percent|fisad|feesad)/);
  if (pct) return Math.min(100, Number(pct[1]));
  const n = t.match(/(^|\s)(\d{1,3})(\s|$)/);
  if (!n) return undefined;
  const v = Number(n[2]);
  if (v <= 10) return v * 10;
  return v <= 100 ? v : undefined;
}

const CAPS = (s: string) => s.replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toUpperCase());
const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
const sentenceCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Drops time / duration / filler words from a reminder text ("10 minute baad chai" → "chai"). */
function stripWhen(s: string): string {
  return squash(
    s
      .replace(/(\d{1,4}|[a-z]+)\s+(sec|secs|seconds?|minutes?|mins?|minat|mint|ghant[ae]y?|ghanta|hours?|hrs?)(\s+(baad|bad|mein|men|me|later))?/g, ' ')
      .replace(/(aadh[ae]|adh[ae]|dedh|derh)\s+ghant[ae]y?(\s+(baad|bad|mein))?/g, ' ')
      .replace(/\d{1,2}(:\d{2})?\s*(baje|bje|am|pm)?/g, ' ')
      .replace(/(^|\s)(kal|aaj|subah|shaam|sham|raat|dopahar|baje|baad|mujhe|mujhay|mujhko|zara|ek|set|karo|kar|do|dena|lagao|laga|lga|please|ka|ki|ke)(?=\s|$)/g, ' '),
  );
}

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

const PRAYER_NAMES: [string, RegExp][] = [
  ['fajr', W('fajr|fajar|fajer|فجر|फज्र|फजर')],
  ['zuhr', W('zuhr|zohar|zuhar|dhuhr|zohr|ظہر|ज़ुहर|जुहर')],
  ['asr', W('asr|asar|عصر|अस्र')],
  ['maghrib', W('maghrib|magrib|maghreb|مغرب|मग़रिब|मगरिब')],
  ['isha', W('isha|esha|ishaa|عشاء|عشا|इशा')],
];
const TIMING = W('kab|kitne baje|timing|timings|time|waqt|azan|adhan|auqaat|اوقات|کب|कब|टाइम');
const NAMAZ = W('namaz|namaaz|salah|salat|prayer|prayers|نماز|नमाज़|नमाज');
const NEXT = W('agli|next|اگلی');
/** "agli namaz kab hai" -> 'agli'; "fajr ka time" -> 'fajr'; "namaz ke timings" -> 'all'; else null. */
function parsePrayer(t: string): string | null {
  const named = PRAYER_NAMES.find(([, re]) => re.test(t));
  if (!named && !NAMAZ.test(t)) return null;
  if (!TIMING.test(t) && !NEXT.test(t)) return null;
  if (named) return named[0];
  return NEXT.test(t) ? 'agli' : 'all';
}

export function parseRules(input: string): Intent | null {
  const t = normalize(input);
  if (!t) return null;
  const src = 'rules' as const;

  for (const [id, re] of ROUTINE_PHRASES) if (re.test(t)) return { type: 'routine', query: id, source: src };

  if (WORD.whatsapp.test(t) && !WORD.open.test(t)) {
    return { type: 'whatsapp', contact: contactBefore(t), message: messageAfter(t), source: src };
  }
  if (WORD.youtube.test(t)) {
    const onYoutube = /(^|\s)(par|pe|per|pr|mein)\s/.test(t);
    const q = squash(t.replace(WORD.youtube, ' ').replace(/\b(par|pe|per|pr|mein|search|dhundo|dhoondo|talash|karo|kar do|lagao|chalao|chala do|dikhao|kholo|khol|open)\b/g, ' '));
    // "youtube par naat chalao" / "youtube par naat search karo" → search; "youtube kholo" → open the app.
    if ((onYoutube && q) || (WORD.search.test(t) && !WORD.open.test(t))) return { type: 'search_youtube', query: q || undefined, source: src };
  }
  if (WORD.torch.test(t)) return { type: 'torch', state: OFF.test(t) ? 'off' : 'on', source: src };
  if (WORD.wifi.test(t)) return { type: 'wifi', state: OFF.test(t) ? 'off' : 'on', source: src };
  if (WORD.bluetooth.test(t)) return { type: 'bluetooth', state: OFF.test(t) ? 'off' : 'on', source: src };
  // Day 12: namaz timings ("agli namaz kab hai", "fajr kitne baje") and headlines.
  const prayer = parsePrayer(t);
  if (prayer) return { type: 'prayer', query: prayer, source: src };
  if (WORD.news.test(t)) return { type: 'news', source: src };
  if (WORD.weather.test(t)) return { type: 'weather', query: /kal|tomorrow|کل|कल/.test(t) ? 'kal' : 'aaj', source: src };

  if (UNMUTE.test(t)) return { type: 'volume', state: 'on', source: src };
  if (WORD.volume.test(t)) {
    const level = parseLevel(t);
    if (level !== undefined && !MORE.test(t) && !LESS.test(t)) return { type: 'volume', state: 'set', level, source: src };
    if (MORE.test(t) || LESS.test(t) || FULL.test(t) || MUTE.test(t)) {
      const state = MUTE.test(t) ? 'mute' : FULL.test(t) ? 'max' : LESS.test(t) ? 'down' : 'up';
      return { type: 'volume', state, source: src };
    }
  }

  const timerWord = TIMER.test(t);
  if (WORD.alarm.test(t) || timerWord) {
    const seconds = parseDuration(t);
    if (seconds) return { type: timerWord ? 'reminder' : 'alarm', seconds, source: src };
    if (timerWord) return { type: 'reminder', source: src };
    return { type: 'alarm', time: parseTime(t), source: src };
  }
  if (WORD.reminder.test(t)) {
    const seconds = parseDuration(t);
    const after = t.match(/(?:reminder|yaad dila[a-z]*|yaad kara[a-z]*|remind me|remind)\s+(?:dena|do|karna|karo|dilana)?\s*(?:ke|ki|keh|kay|to|that)\s+(.+)$/);
    const before = t.match(/^(.+?)\s+(?:ka|ki|ke)?\s*(?:reminder|yaad dila[a-z]*|yaad kara[a-z]*|yaad rakh[a-z]*|remind)/);
    const what = stripWhen(after?.[1] ?? before?.[1] ?? '');
    return { type: 'reminder', time: seconds ? undefined : parseTime(t), seconds, message: what ? sentenceCase(what) : undefined, source: src };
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
