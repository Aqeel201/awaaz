import { usePathname, useRouter } from 'expo-router';

import { startLive } from '../flow/model';
import { useOnboarding } from '../onboarding';
import { useBehaviourPrefs } from '../settings/prefs';
import { useWakeWord, wakeActiveOn } from './useWakeWord';

/**
 * Mounted once in the root layout: starts listening when the setting is on, opens the Listening
 * screen on a wake. Only while Awaaz is on screen; in the background the agent
 * (src/background/agent.ts) runs commands without the UI.
 */
export function WakeHost() {
  const router = useRouter();
  const pathname = usePathname();
  const { name, done } = useOnboarding();
  const { prefs } = useBehaviourPrefs();

  useWakeWord({
    enabled: done && prefs.wakeWord,
    active: wakeActiveOn(pathname),
    name,
    onWake: () => {
      startLive();
      router.push('/listening');
    },
  });
  return null;
}
