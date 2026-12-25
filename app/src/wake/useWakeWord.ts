import { useEffect, useRef, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';

import { AwaazWake, type AwaazWakeApi } from '../../modules/awaaz-wake';
import { stopBackgroundAgent } from '../background/agent';
import { WakeListener, type WakeState } from './WakeListener';
import type { SttEngine } from '../voice/stt';

/** Roman Urdu line for Settings when "Hey Awaaz" cannot run. */
export function wakeBlockedText(reason: string | undefined): string {
  switch (reason) {
    case 'not-allowed':
      return 'Mic ki ijazat nahi mili. Settings se Microphone allow karein.';
    case 'service-not-allowed':
      return 'Phone mein speech recognition service nahi mili. "Google" app enable karein.';
    default:
      return 'Abhi sunna shuru nahi ho saka.';
  }
}

/** Ask for the notification permission (Android 13+) with its reason shown by the Settings row. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return true;
  try {
    const r = await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS' as never);
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export interface WakeHostOptions {
  enabled: boolean;
  /** False while a command screen (listening, thinking...) owns the microphone. */
  active: boolean;
  name: string;
  onWake: () => void;
  engine?: SttEngine;
  native?: AwaazWakeApi | null;
}

/** AppState → "an Awaaz screen is in front". Unknown counts as front (the app is mounting). */
export const isForegroundState = (s: string | null | undefined) => s !== 'background' && s !== 'inactive';

/** True while an Awaaz screen is in front. */
export function useAppForeground(): boolean {
  const [fg, setFg] = useState(() => isForegroundState(AppState.currentState));
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => setFg(isForegroundState(s)));
    return () => sub.remove();
  }, []);
  return fg;
}

/**
 * Runs the app's "Hey <name>" listener while enabled, active and on screen. The microphone foreground
 * service (native) is up whenever the switch is on; since v0.2.1 it also runs the background agent
 * (src/background/agent.ts), which takes over "Hey Awaaz" while the app is in the background or
 * swiped away. The service is stopped only when the switch is turned off, never when the screen
 * goes away (swipe from recents unmounts this hook, and listening must go on).
 */
export function useWakeWord({ enabled, active, name, onWake, engine, native = AwaazWake }: WakeHostOptions): { state: WakeState; reason?: string } {
  const [status, setStatus] = useState<{ state: WakeState; reason?: string }>({ state: 'idle' });
  const wakeRef = useRef(onWake);
  wakeRef.current = onWake;
  const nameRef = useRef(name);
  nameRef.current = name;

  const foreground = useAppForeground();
  const wasEnabled = useRef(false);

  // Foreground service follows the switch: started when on; stopped only on an on → off change.
  useEffect(() => {
    if (enabled) {
      wasEnabled.current = true;
      native?.startListening();
    } else if (wasEnabled.current) {
      wasEnabled.current = false;
      stopBackgroundAgent();
      native?.stopListening();
    }
  }, [enabled, native]);

  // Listener follows switch + "mic is free" + app on screen (in the background the agent listens).
  useEffect(() => {
    if (!enabled || !active || !foreground) {
      setStatus(s => (s.state === 'blocked' ? s : { state: 'idle' }));
      return;
    }
    const listener = new WakeListener({
      name: nameRef.current,
      engine,
      onWake: () => wakeRef.current(),
      onState: (state, reason) => setStatus({ state, reason }),
    });
    listener.start();
    return () => listener.stop();
  }, [enabled, active, foreground, name, engine]);

  return status;
}

/** Screens where the microphone is free for the "Hey Awaaz" listener. */
export const WAKE_PATHS = ['/', '/chat', '/routines', '/settings'];
export const wakeActiveOn = (pathname: string) => WAKE_PATHS.includes(pathname) || pathname === '/index';
