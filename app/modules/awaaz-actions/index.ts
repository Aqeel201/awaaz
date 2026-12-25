import { requireOptionalNativeModule } from 'expo';

/** Status codes the native side returns (see AwaazActionsModule.kt). */
export type NativeStatus = 'ok' | 'notified' | 'no_notify' | 'no_app' | 'not_installed' | 'denied' | 'busy' | 'no_flash' | 'bad_time' | 'no_context' | 'no_audio' | 'error' | (string & {});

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
  /**
   * v0.2.1 (absent in older APKs). Background commands: open a link (from the background it may
   * come back "notified" = a tap-to-open notification was posted), ask before call/SMS/WhatsApp,
   * and what Android lets Awaaz do while it is closed.
   */
  openUrl?(url: string): NativeStatus;
  showConfirm?(title: string, body: string, yesLabel: string, urls: string[]): ConfirmStatus;
  backgroundAccess?(): BackgroundAccess;
  openOverlaySettings?(): NativeStatus;
}

/** overlay = card on screen (+ notification); notification = heads-up with Haan / Nahi. */
export type ConfirmStatus = 'overlay' | 'notification' | 'no_app' | 'no_notify' | 'no_context' | 'error' | (string & {});

export interface BackgroundAccess {
  /** Awaaz is on in Accessibility: Android lets it open screens from the background. */
  accessibility: boolean;
  /** "Display over other apps" is allowed. */
  overlay: boolean;
  /** An Awaaz screen is visible right now. */
  visible: boolean;
}

/** Null in tests, Expo Go and APKs built before Day 5 (0.1.2 and older). */
export const AwaazActions: AwaazActionsApi | null = requireOptionalNativeModule<AwaazActionsApi>('AwaazActions');
