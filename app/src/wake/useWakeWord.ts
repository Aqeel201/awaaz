import { useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';

import { AwaazWake, type AwaazWakeApi } from '../../modules/awaaz-wake';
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

/**
 * Runs the "Hey <name>" listener while enabled and active. The microphone foreground service (native)
 * is up whenever it is enabled, so listening survives the app going to the background.
 */
export function useWakeWord({ enabled, active, name, onWake, engine, native = AwaazWake }: WakeHostOptions): { state: WakeState; reason?: string } {
  const [status, setStatus] = useState<{ state: WakeState; reason?: string }>({ state: 'idle' });
  const wakeRef = useRef(onWake);
  wakeRef.current = onWake;
  const nameRef = useRef(name);
  nameRef.current = name;

  // Foreground service follows the switch.
  useEffect(() => {
    if (!enabled || !native) return;
    native.startListening();
    return () => {
      native.stopListening();
    };
  }, [enabled, native]);

  // Listener follows switch + "mic is free".
  useEffect(() => {
    if (!enabled || !active) {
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
  }, [enabled, active, name, engine]);

  return status;
}

/** Screens where the microphone is free for the "Hey Awaaz" listener. */
export const WAKE_PATHS = ['/', '/chat', '/routines', '/settings'];
export const wakeActiveOn = (pathname: string) => WAKE_PATHS.includes(pathname) || pathname === '/index';
