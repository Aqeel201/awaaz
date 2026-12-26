/**
 * Day 9: WhatsApp auto-send. After the user's "Haan", Awaaz opens the chat with the text typed in
 * (as before) and, when the Accessibility service is on and the user allows it, the service presses
 * WhatsApp's Send once. Awaaz only says "bhej diya" when the service reports that it pressed Send.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { isAwaazServiceEnabled, nativeAutoSend, type AutoSendApi } from '../../modules/awaaz-accessibility';
import { PREFS_KEY, parsePrefs } from '../settings/prefs';

/** How long the service may press Send after "Haan" (WhatsApp needs a moment to open). */
export const ARM_WINDOW_MS = 15000;
/** How long Awaaz waits for the answer before falling back to "Send aap dabayein". */
export const WAIT_MS = 9000;
export const POLL_MS = 300;

export const defaultAutoSend: AutoSendApi | null = nativeAutoSend
  ? {
      ...nativeAutoSend,
      available: async () => {
        try {
          if (isAwaazServiceEnabled() !== true) return false;
          return parsePrefs(await AsyncStorage.getItem(PREFS_KEY)).autoSendWhatsApp;
        } catch {
          return false;
        }
      },
    }
  : null;

export type AutoOutcome = 'sent' | 'timeout' | 'off';

/** Arms before `open()`, waits for the service to press Send, always disarms. */
export async function withAutoSend(
  auto: AutoSendApi | null | undefined,
  open: () => Promise<'ok' | 'notified' | false>,
  sleep: (ms: number) => Promise<unknown> = ms => new Promise(r => setTimeout(r, ms)),
): Promise<{ opened: 'ok' | 'notified' | false; outcome: AutoOutcome }> {
  let armed = false;
  try {
    armed = !!auto && (await auto.available()) && auto.arm(ARM_WINDOW_MS);
  } catch {
    armed = false;
  }
  if (!armed || !auto) return { opened: await open(), outcome: 'off' };
  let opened: 'ok' | 'notified' | false = false;
  try {
    opened = await open();
    if (opened !== 'ok') return { opened, outcome: 'off' };
    for (let waited = 0; waited < WAIT_MS; waited += POLL_MS) {
      const r = auto.result();
      if (r === 'sent') return { opened, outcome: 'sent' };
      if (r === 'no_button') break;
      await sleep(POLL_MS);
    }
    return { opened, outcome: auto.result() === 'sent' ? 'sent' : 'timeout' };
  } finally {
    auto.cancel();
  }
}
