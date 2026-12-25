import type { Intent } from '../brain/intents';
import { bestNumber, resolveContactName, type PhoneContact, type Resolution } from './match';
import { contactsForCommand } from './phone';
import { loadNicknames } from './store';

export interface ContactDeps {
  contacts(): Promise<PhoneContact[]>;
  nicknames(): Promise<Record<string, string>>;
}

export const defaultContactDeps: ContactDeps = { contacts: contactsForCommand, nicknames: loadNicknames };

/** What happened when looking the spoken name up. Used for honest Done / confirm text. */
export interface Lookup {
  resolution: Resolution;
  /** Never throws: false when contacts could not be read at all. */
  readable: boolean;
}

export async function lookupContact(name: string, deps: ContactDeps = defaultContactDeps): Promise<Lookup> {
  try {
    const [contacts, nicknames] = await Promise.all([deps.contacts(), deps.nicknames()]);
    return { resolution: resolveContactName(name, contacts, nicknames), readable: contacts.length > 0 };
  } catch {
    return { resolution: { status: 'none' }, readable: false };
  }
}

/** The intent with the real contact name and number filled in when exactly one contact matches. */
export async function withContact(i: Intent, deps: ContactDeps = defaultContactDeps): Promise<Intent> {
  if (!i.contact || i.number) return i;
  const { resolution } = await lookupContact(i.contact, deps);
  if (resolution.status !== 'found') return i;
  const number = bestNumber(resolution.contact);
  return number ? { ...i, contact: resolution.contact.name, number } : i;
}
