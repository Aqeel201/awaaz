/**
 * Day 12: namaz timings (Aladhan, free, no key) and headlines (Dawn RSS, free, no key).
 * Both answer in Roman Urdu and fail honestly when the internet or the source is down.
 * Prayer times use University of Islamic Sciences, Karachi (method 1) with the Hanafi Asr (school 1),
 * the common choice in Pakistan, for Skardu. They are calculated, so the mosque's azan can differ by a minute or two.
 */
import type { Intent } from './intents';
import { SKARDU } from './weather';

export type PrayerId = 'fajr' | 'zuhr' | 'asr' | 'maghrib' | 'isha';
export const PRAYERS: { id: PrayerId; key: string; label: string }[] = [
  { id: 'fajr', key: 'Fajr', label: 'Fajr' },
  { id: 'zuhr', key: 'Dhuhr', label: 'Zuhr' },
  { id: 'asr', key: 'Asr', label: 'Asr' },
  { id: 'maghrib', key: 'Maghrib', label: 'Maghrib' },
  { id: 'isha', key: 'Isha', label: 'Isha' },
];

const PKT_OFFSET_MS = 5 * 3600 * 1000;
/** Wall-clock parts in Pakistan time, whatever the phone's own zone is. */
export function pktParts(now: number) {
  const d = new Date(now + PKT_OFFSET_MS);
  return { day: d.getUTCDate(), month: d.getUTCMonth() + 1, year: d.getUTCFullYear(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

const two = (n: number) => String(n).padStart(2, '0');
const toMinutes = (hhmm: string) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};
export const clock12 = (hhmm: string) => {
  const mins = toMinutes(hhmm);
  const h = Math.floor(mins / 60);
  return `${h % 12 || 12}:${two(mins % 60)} ${h >= 12 ? 'PM' : 'AM'}`;
};

async function timingsFor(day: number, month: number, year: number, place: typeof SKARDU, fetchFn: typeof fetch): Promise<Record<string, string>> {
  const url = `https://api.aladhan.com/v1/timings/${two(day)}-${two(month)}-${year}?latitude=${place.lat}&longitude=${place.lon}&method=1&school=1&timezonestring=Asia%2FKarachi`;
  const res = await fetchFn(url);
  if (!res.ok) throw new Error(String(res.status));
  const j = await res.json();
  const t = j?.data?.timings;
  if (!t || PRAYERS.some(p => !Number.isFinite(toMinutes(t[p.key])))) throw new Error('bad data');
  return t;
}

/** `which`: a prayer id, 'agli' (the next one) or 'all'. */
export async function prayerReply(which = 'all', now = Date.now(), place = SKARDU, fetchFn: typeof fetch = fetch): Promise<string> {
  const failText = 'Namaz ke auqaat abhi nahi mil sake. Internet check kar ke dobara poochein.';
  try {
    const p = pktParts(now);
    const t = await timingsFor(p.day, p.month, p.year, place, fetchFn);
    const named = PRAYERS.find(x => x.id === which);
    if (named) {
      const at = t[named.key];
      const passed = toMinutes(at) <= p.minutes;
      return `${place.name} mein ${named.label} ${clock12(at)} par hai${passed ? ' (aaj ka waqt guzar chuka)' : ''}.`;
    }
    if (which === 'agli') {
      const next = PRAYERS.find(x => toMinutes(t[x.key]) > p.minutes);
      if (next) {
        const left = toMinutes(t[next.key]) - p.minutes;
        const eta = left >= 60 ? `${Math.floor(left / 60)} ghante ${left % 60} minute` : `${left} minute`;
        return `Agli namaz ${next.label} hai, ${clock12(t[next.key])} par (${eta} baad), ${place.name} ke hisaab se.`;
      }
      // After Isha: tomorrow's Fajr.
      const tom = new Date(now + PKT_OFFSET_MS + 24 * 3600 * 1000);
      const t2 = await timingsFor(tom.getUTCDate(), tom.getUTCMonth() + 1, tom.getUTCFullYear(), place, fetchFn);
      return `Aaj ki saari namazein ho chuki. Kal Fajr ${clock12(t2.Fajr)} par hai, ${place.name} ke hisaab se.`;
    }
    const list = PRAYERS.map(x => `${x.label} ${clock12(t[x.key])}`).join(', ');
    return `Aaj ${place.name} mein namaz ke auqaat: ${list}.`;
  } catch {
    return failText;
  }
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&#x27;/g, "'")
    .replace(/&#8217;/g, '’')
    .replace(/\s+/g, ' ')
    .trim();

/** First `n` item titles of an RSS feed. */
export function parseHeadlines(xml: string, n = 3): string[] {
  const out: string[] = [];
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? [];
  for (const item of items) {
    const m = /<title>([\s\S]*?)<\/title>/.exec(item);
    const title = m ? decode(m[1]) : '';
    if (title) out.push(title);
    if (out.length >= n) break;
  }
  return out;
}

export const NEWS_URL = 'https://www.dawn.com/feeds/home';

export async function newsReply(n = 3, fetchFn: typeof fetch = fetch): Promise<string> {
  try {
    const res = await fetchFn(NEWS_URL);
    if (!res.ok) throw new Error(String(res.status));
    const titles = parseHeadlines(await res.text(), n);
    if (!titles.length) throw new Error('empty');
    return `Dawn ki taaza sarkhiyan:\n${titles.map((t, i) => `${i + 1}. ${t}`).join('\n')}`;
  } catch {
    return 'Khabrein abhi nahi mil sakin. Internet check kar ke dobara poochein.';
  }
}

/** One entry point for the screens and the background agent. */
export async function infoReply(intent: Intent): Promise<string> {
  return intent.type === 'news' ? newsReply() : prayerReply(intent.query ?? 'all');
}
