import { requireOptionalNativeModule } from 'expo';

export type WakeStatus = 'ok' | 'denied' | 'no_context' | 'blocked' | 'fallback' | 'error' | (string & {});

/** What the native module offers. Tests inject a fake with the same shape. */
export interface AwaazWakeApi {
  startListening(): WakeStatus;
  stopListening(): WakeStatus;
  isRunning(): boolean;
  bringToFront(): WakeStatus;
  /** v0.2.1 (absent in 0.2.0 APKs). */
  isIgnoringBatteryOptimizations?(): boolean;
  requestBatteryExemption?(): WakeStatus;
  manufacturer?(): string;
  openAutostartSettings?(): WakeStatus;
}

/** Null in tests, Expo Go and APKs built before Day 7 (0.1.4 and older). */
export const AwaazWake: AwaazWakeApi | null = requireOptionalNativeModule<AwaazWakeApi>('AwaazWake');
