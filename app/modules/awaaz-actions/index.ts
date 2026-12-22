import { requireOptionalNativeModule } from 'expo';

/** Status codes the native side returns (see AwaazActionsModule.kt). */
export type NativeStatus = 'ok' | 'no_app' | 'not_installed' | 'denied' | 'busy' | 'no_flash' | 'bad_time' | 'no_context' | 'no_audio' | 'error' | (string & {});

export interface VolumeState {
  status: NativeStatus;
  /** Current media volume step (0..max). */
  level: number;
  max: number;
  muted: boolean;
}

export interface InstalledApp {
  label: string;
  package: string;
}

export type SystemScreen = 'camera' | 'settings' | 'wifi' | 'bluetooth' | 'dialer' | 'alarms';

/** What the native module offers. Tests inject a fake with the same shape. */
export interface AwaazActionsApi {
  setAlarm(hour: number, minute: number, message: string, skipUi: boolean): NativeStatus;
  setTimer(seconds: number, message: string, skipUi: boolean): NativeStatus;
  listApps(): InstalledApp[];
  launchApp(pkg: string): NativeStatus;
  openSystem(kind: SystemScreen): NativeStatus;
  setTorch(on: boolean): NativeStatus;
  getVolume(): VolumeState;
  adjustVolume(direction: 'up' | 'down' | 'mute' | 'unmute' | 'max', steps: number): VolumeState;
  setVolumePercent(percent: number): VolumeState;
}

/** Null in tests, Expo Go and APKs built before Day 5 (0.1.2 and older). */
export const AwaazActions: AwaazActionsApi | null = requireOptionalNativeModule<AwaazActionsApi>('AwaazActions');
