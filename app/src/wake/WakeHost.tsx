import { usePathname, useRouter } from 'expo-router';
import { AppState } from 'react-native';

import { AwaazWake } from '../../modules/awaaz-wake';
import { startLive } from '../flow/model';
import { useOnboarding } from '../onboarding';
import { useBehaviourPrefs } from '../settings/prefs';
import { useWakeWord, wakeActiveOn } from './useWakeWord';

/** Mounted once in the root layout: starts listening when the setting is on, opens the Listening screen on a wake. */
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
      if (AppState.currentState !== 'active') AwaazWake?.bringToFront();
      startLive();
      router.push('/listening');
    },
  });
  return null;
}
