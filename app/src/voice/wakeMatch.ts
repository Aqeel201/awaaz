/**
 * Does a speech-recognition transcript roughly contain the wake phrase ("Hey <name>")?
 *
 * The recogniser may answer in Urdu script (ur-PK), Devanagari (hi-IN) or Latin (en-IN),
 * so everything is first turned into rough Latin letters, then compared on a
 * "consonant skeleton" (vowels and the weak letters w/v/y/h removed), because Urdu
 * script usually leaves short vowels out: "Jugnu" → "jgn", "جگنو" → "jgn".
 * "Hey" itself is optional: recognisers often drop it.
 */

const URDU: Record<string, string> = {
  ا: 'a', آ: 'a', أ: 'a', إ: 'i', ب: 'b', پ: 'p', ت: 't', ٹ: 't', ث: 's', ج: 'j', چ: 'ch', ح: 'h', خ: 'kh',
  د: 'd', ڈ: 'd', ذ: 'z', ر: 'r', ڑ: 'r', ز: 'z', ژ: 'zh', س: 's', ش: 'sh', ص: 's', ض: 'z', ط: 't', ظ: 'z',
  ع: '', غ: 'gh', ف: 'f', ق: 'q', ک: 'k', ك: 'k', گ: 'g', ل: 'l', م: 'm', ن: 'n', ں: 'n', و: 'o', ہ: 'h',
  ه: 'h', ھ: 'h', ۃ: 'h', ء: '', ئ: 'i', ی: 'i', ي: 'i', ے: 'e', ۓ: 'e', ؤ: 'o',
};

const DEVANAGARI: Record<string, string> = {
  अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऋ: 'ri',
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th',
  ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'f', ब: 'b', भ: 'bh',
  म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', ज़: 'z', फ़: 'f', ड़: 'r', ढ़: 'r',
  क़: 'q', ख़: 'kh', ग़: 'gh', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'ai', 'ो': 'o',
  'ौ': 'au', 'ं': 'n', 'ँ': 'n', 'ः': 'h', '्': '', '़': '', 'ृ': 'ri',
};

/** Turn Urdu / Devanagari / Latin text into lowercase rough Latin words. */
export function toLatin(text: string): string {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    if (URDU[ch] !== undefined) out += URDU[ch];
    else if (DEVANAGARI[ch] !== undefined) out += DEVANAGARI[ch];
    else out += ch;
  }
  // Devanagari nukta forms are 2 code points after NFD; NFC keeps most as one, map the rest.
  return out
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Consonant skeleton: drop vowels and the weak letters w, v, y, h; collapse doubles. */
export function skeleton(word: string): string {
  return word
    .toLowerCase()
    .replace(/[aeiouwvyh]/g, '')
    .replace(/(.)\1+/g, '$1');
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** 1 = same, 0 = nothing alike. */
export function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
}

const HEY = new Set(['hey', 'hay', 'he', 'hi', 'hai', 'hae', 'ae', 'ay', 'aye', 'ai', 'ei', 'e', 'heh', 'hei', 'ey', 'a']);

export interface WakeMatch {
  matched: boolean;
  /** Best similarity of the name found (0..1). */
  score: number;
  /** "Hey" (or how recognisers spell it) was heard before the name. */
  heardHey: boolean;
}

/**
 * Roughly recognised = the assistant's name is in the transcript (all its words, in order,
 * allowing for spelling/script differences). "Hey" is reported but not required.
 */
export function matchWakePhrase(transcript: string, name: string): WakeMatch {
  const heard = toLatin(transcript).split(' ').filter(Boolean);
  const target = toLatin(name).split(' ').filter(Boolean);
  if (!heard.length || !target.length) return { matched: false, score: 0, heardHey: false };

  let best = 0;
  let bestAt = -1;
  // Slide the name (n words) over the transcript; also try the name written as one joined word.
  const n = target.length;
  const joinedTarget = target.join('');
  for (let i = 0; i < heard.length; i++) {
    for (const len of new Set([n, 1, 2])) {
      if (i + len > heard.length) continue;
      // Don't glue "hey" onto the name ("heyjugnu"); "hey" is checked separately.
      if (len > 1 && HEY.has(heard[i]) && !HEY.has(target[0])) continue;
      const window = heard.slice(i, i + len).join('');
      const s = wordScore(window, joinedTarget);
      if (s > best) {
        best = s;
        bestAt = i;
      }
    }
  }
  const heardHey = bestAt > 0 && HEY.has(heard[bestAt - 1]);
  return { matched: best >= MATCH_THRESHOLD, score: Number(best.toFixed(2)), heardHey };
}

export const MATCH_THRESHOLD = 0.67;

/** Score one heard word against the name: max of spelling similarity and skeleton similarity. */
function wordScore(heard: string, target: string): number {
  const spell = similarity(heard, target);
  const sh = skeleton(heard);
  const st = skeleton(target);
  // A 0–1 consonant skeleton ("Awaaz" → "z") is too weak alone; require some spelling likeness too.
  let skel = 0;
  if (st.length >= 2) skel = similarity(sh, st);
  else if (st.length === 1 && sh === st && spell >= 0.4) skel = 0.8;
  return Math.max(spell, skel);
}

/**
 * "Hey Awaaz torch on karo" → "torch on karo": the words after the wake phrase, in the script the
 * recogniser used (the command parser understands Urdu / Hindi script too). '' when the name is not
 * there or nothing follows it. When the name appears twice ("Hey Awaaz awaaz barhao"), the first
 * one is the wake phrase.
 */
export function commandAfterWake(transcript: string, name: string): string {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const latin = words.map(w => toLatin(w).replace(/ /g, ''));
  const target = toLatin(name).split(' ').filter(Boolean);
  if (!words.length || !target.length) return '';
  const joined = target.join('');
  let best = 0;
  let end = -1;
  for (let i = 0; i < words.length; i++) {
    for (const len of new Set([target.length, 1, 2])) {
      if (i + len > words.length) continue;
      if (len > 1 && HEY.has(latin[i]) && !HEY.has(target[0])) continue;
      const win = latin.slice(i, i + len).join('');
      if (!win) continue;
      const s = wordScore(win, joined);
      if (s > best) {
        best = s;
        end = i + len;
      }
    }
  }
  if (best < MATCH_THRESHOLD || end < 0) return '';
  return words
    .slice(end)
    .join(' ')
    .replace(/^[\s,.!?،۔-]+/, '')
    .trim();
}
