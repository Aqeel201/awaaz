import * as Contacts from 'expo-contacts';

import type { PhoneContact } from './match';
import { loadCachedContacts, saveCachedContacts } from './store';

export type SyncResult = { ok: true; count: number } | { ok: false; reason: 'denied' | 'error' };

/** Reads the phone's contacts (name + numbers) and keeps a copy on the phone for offline / background use. */
export async function readPhoneContacts(): Promise<PhoneContact[]> {
  const { data } = await Contacts.getContactsAsync({ fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name] });
  const out: PhoneContact[] = [];
  for (const c of data) {
    const numbers = (c.phoneNumbers ?? []).map(p => p.number ?? '').filter(Boolean);
    if (c.name && numbers.length) out.push({ id: c.id ?? c.name, name: c.name, numbers });
  }
  return out;
}

/** Settings button: asks for the contacts permission when needed, then syncs. */
export async function syncContacts(ask = true): Promise<SyncResult> {
  try {
    let p = await Contacts.getPermissionsAsync();
    if (!p.granted && ask) p = await Contacts.requestPermissionsAsync();
    if (!p.granted) return { ok: false, reason: 'denied' };
    const list = await readPhoneContacts();
    await saveCachedContacts(list);
    return { ok: true, count: list.length };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

/**
 * Contacts for a spoken command: fresh from the phone when the permission is already granted (never
 * prompts, safe in the background), else the last synced copy.
 */
export async function contactsForCommand(): Promise<PhoneContact[]> {
  try {
    const p = await Contacts.getPermissionsAsync();
    if (p.granted) {
      const list = await readPhoneContacts();
      await saveCachedContacts(list);
      return list;
    }
  } catch {
    // fall through to the copy
  }
  return loadCachedContacts();
}
