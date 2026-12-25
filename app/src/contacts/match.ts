/**
 * Day 8: finding "Ammi", "Bhai", "Ali" in the phone's contacts. Pure functions (no phone access),
 * so they are easy to test. A guess is never silent: several equal matches come back as
 * "ambiguous" and the action says so, instead of calling the wrong person.
 */

export interface PhoneContact {
  id: string;
  name: string;
  /** Raw numbers as saved on the phone. */
  numbers: string[];
}

/** nickname (normalised) → contact id. Set by the user in Settings. */
export type Nicknames = Record<string, string>;

export type Resolution =
  | { status: 'found'; contact: PhoneContact; via: 'nickname' | 'name' | 'alias' }
  | { status: 'ambiguous'; candidates: PhoneContact[] }
  | { status: 'none' };

/** Words people use for the same relative; saved names vary ("Ammi", "Mummy", "Mom"). */
export const ALIAS_GROUPS: string[][] = [
  ['ammi', 'ami', 'amma', 'mummy', 'mamma', 'mama', 'mom', 'mother', 'walida', 'maa', 'mami'],
  ['abbu', 'abu', 'abba', 'papa', 'dad', 'daddy', 'father', 'walid', 'baba'],
  ['bhai', 'bhaiya', 'bhaijan', 'brother', 'bro'],
  ['behan', 'bahan', 'baji', 'api', 'apa', 'sister', 'sis'],
  ['dada', 'dadu', 'grandpa'],
  ['dadi', 'nani', 'granny', 'grandma'],
  ['chacha', 'uncle', 'mamu', 'phupho', 'khala'],
  ['biwi', 'wife', 'begum', 'shohar', 'husband'],
  ['beta', 'son', 'beti', 'daughter'],
];

const FILLER = new Set(['ji', 'sahab', 'sahib', 'saab', 'sir', 'bhai', 'ko', 'se', 'ka', 'ki', 'ke']);

/** lowercase, letters/digits only, single spaces. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const tokens = (s: string) => norm(s).split(' ').filter(Boolean);

/** The nickname as stored/looked up: "Meri Ammi" → "meri ammi", "Ammi ji" → "ammi". */
export function nickKey(s: string): string {
  const t = tokens(s);
  const core = t.filter(w => !(FILLER.has(w) && w !== 'bhai') || t.length === 1);
  return (core.length ? core : t).join(' ');
}

function aliasesOf(q: string): string[] {
  for (const g of ALIAS_GROUPS) if (g.includes(q)) return g.filter(w => w !== q);
  return [];
}

/** Contacts whose name has every query word (a word may be a prefix: "ali" in "Ali Raza"). */
function byName(q: string, contacts: PhoneContact[]): { exact: PhoneContact[]; partial: PhoneContact[] } {
  const qt = tokens(q);
  if (!qt.length) return { exact: [], partial: [] };
  const qn = qt.join(' ');
  const exact: PhoneContact[] = [];
  const partial: PhoneContact[] = [];
  for (const c of contacts) {
    const cn = norm(c.name);
    if (!cn) continue;
    if (cn === qn) exact.push(c);
    else {
      const ct = cn.split(' ');
      if (qt.every(w => ct.some(x => x === w))) partial.push(c);
    }
  }
  return { exact, partial };
}

const pick = (list: PhoneContact[]): Resolution | null => {
  if (list.length === 1) return null; // caller handles
  return list.length > 1 ? { status: 'ambiguous', candidates: list.slice(0, 5) } : null;
};

export function resolveContactName(query: string, contacts: PhoneContact[], nicknames: Nicknames = {}): Resolution {
  const q = nickKey(query);
  if (!q) return { status: 'none' };
  const withNumber = contacts.filter(c => c.numbers.length > 0);

  // 1. nickname the user set
  const nid = nicknames[q];
  if (nid) {
    const c = withNumber.find(x => x.id === nid);
    if (c) return { status: 'found', contact: c, via: 'nickname' };
  }
  // 2. the saved name itself
  const n = byName(query, withNumber);
  if (n.exact.length === 1) return { status: 'found', contact: n.exact[0], via: 'name' };
  const amb = pick(n.exact);
  if (amb) return amb;
  if (n.partial.length === 1) return { status: 'found', contact: n.partial[0], via: 'name' };
  const amb2 = pick(n.partial);
  if (amb2) return amb2;
  // 3. same relative saved under another word (Ammi ↔ Mummy)
  const hits: PhoneContact[] = [];
  for (const a of aliasesOf(q)) {
    const r = byName(a, withNumber);
    for (const c of [...r.exact, ...r.partial]) if (!hits.includes(c)) hits.push(c);
  }
  if (hits.length === 1) return { status: 'found', contact: hits[0], via: 'alias' };
  if (hits.length > 1) return { status: 'ambiguous', candidates: hits.slice(0, 5) };
  return { status: 'none' };
}

/**
 * Number for WhatsApp / dialer. Pakistani local numbers (03xx…) get +92 (assumption: the app's
 * user is in Pakistan); numbers already in +country or 00country form are kept.
 */
export function cleanNumber(raw: string): string {
  const keepPlus = raw.trim().startsWith('+');
  const d = raw.replace(/\D/g, '');
  if (!d) return '';
  if (keepPlus) return `+${d}`;
  if (d.startsWith('00')) return `+${d.slice(2)}`;
  if (d.startsWith('0') && d.length === 11) return `+92${d.slice(1)}`;
  if (d.startsWith('92') && d.length === 12) return `+${d}`;
  return d;
}

/** wa.me wants digits only, no plus. */
export const waDigits = (n: string) => n.replace(/\D/g, '');

/** Prefer a mobile-looking number when a contact has several. */
export function bestNumber(c: PhoneContact): string {
  const cleaned = c.numbers.map(cleanNumber).filter(Boolean);
  return cleaned.find(n => /^\+923\d{9}$/.test(n)) ?? cleaned[0] ?? '';
}
