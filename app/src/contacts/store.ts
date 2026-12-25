import AsyncStorage from '@react-native-async-storage/async-storage';

import { nickKey, type Nicknames, type PhoneContact } from './match';

export const NICKNAMES_KEY = 'awaaz.contacts.nicknames';
export const CONTACTS_CACHE_KEY = 'awaaz.contacts.cache';

export async function loadNicknames(): Promise<Nicknames> {
  try {
    const raw = await AsyncStorage.getItem(NICKNAMES_KEY);
    const v = raw ? (JSON.parse(raw) as unknown) : {};
    if (!v || typeof v !== 'object') return {};
    const out: Nicknames = {};
    for (const [k, id] of Object.entries(v as Record<string, unknown>)) if (typeof id === 'string' && k) out[k] = id;
    return out;
  } catch {
    return {};
  }
}

export async function setNickname(nickname: string, contactId: string): Promise<Nicknames> {
  const key = nickKey(nickname);
  const all = await loadNicknames();
  if (!key) return all;
  all[key] = contactId;
  await AsyncStorage.setItem(NICKNAMES_KEY, JSON.stringify(all));
  return all;
}

export async function removeNickname(nickname: string): Promise<Nicknames> {
  const all = await loadNicknames();
  delete all[nickKey(nickname)];
  await AsyncStorage.setItem(NICKNAMES_KEY, JSON.stringify(all));
  return all;
}

export async function loadCachedContacts(): Promise<PhoneContact[]> {
  try {
    const raw = await AsyncStorage.getItem(CONTACTS_CACHE_KEY);
    const v = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(v) ? (v as PhoneContact[]).filter(c => c && typeof c.id === 'string' && typeof c.name === 'string' && Array.isArray(c.numbers)) : [];
  } catch {
    return [];
  }
}

export async function saveCachedContacts(list: PhoneContact[]): Promise<void> {
  await AsyncStorage.setItem(CONTACTS_CACHE_KEY, JSON.stringify(list));
}
