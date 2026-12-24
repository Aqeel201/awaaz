import { requireOptionalNativeModule } from 'expo';

export type WakeStatus = 'ok' | 'denied' | 'no_context' | 'blocked' | 'error' | (string & {});

/** What the native module offers. Tests inject a fake with the same shape. */
export interface AwaazWakeApi {
  startListening(): WakeStatus;
  stopListening(): WakeStatus;
  isRunning(): boolean;
  bringToFront(): WakeStatus;
}

/** Null in tests, Expo Go and APKs built before Day 7 (0.1.4 and older). */
export const AwaazWake: AwaazWakeApi | null = requireOptionalNativeModule<AwaazWakeApi>('AwaazWake');
