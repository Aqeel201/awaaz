import { requireOptionalNativeModule } from 'expo';

interface AwaazAccessibilityNative {
  isServiceEnabled(serviceClass: string): boolean;
  /** Day 9 (absent in APKs older than 0.4.0). */
  armAutoSend?(windowMs: number): boolean;
  autoSendResult?(): string;
  cancelAutoSend?(): boolean;
}

export type AutoSendResult = 'waiting' | 'sent' | 'no_button' | 'none';

/** What the actions layer needs; tests inject a fake with the same shape. */
export interface AutoSendApi {
  /** true when the user wants auto-send, the Awaaz service is on and this APK can do it. */
  available(): Promise<boolean>;
  /** Allow one Send press in WhatsApp within windowMs. false = could not arm. */
  arm(windowMs: number): boolean;
  result(): AutoSendResult;
  cancel(): void;
}

/** Null on platforms/builds without the native module (tests, Expo Go, web). */
const Native = requireOptionalNativeModule<AwaazAccessibilityNative>('AwaazAccessibility');

/** Fully-qualified class of the service the config plugin declares. */
export const AWAAZ_SERVICE_CLASS = 'com.aqeel.awaaz.accessibility.AwaazAccessibilityService';

/** true / false when the phone can tell, null when the native module is not in this build. */
export function isAwaazServiceEnabled(): boolean | null {
  if (!Native) return null;
  try {
    return Native.isServiceEnabled(AWAAZ_SERVICE_CLASS);
  } catch {
    return null;
  }
}

/** Native side of WhatsApp auto-send; null in tests and APKs older than 0.4.0. */
export const nativeAutoSend: Pick<AutoSendApi, 'arm' | 'result' | 'cancel'> | null =
  Native && Native.armAutoSend && Native.autoSendResult
    ? {
        arm: ms => {
          try {
            return !!Native.armAutoSend!(ms);
          } catch {
            return false;
          }
        },
        result: () => {
          try {
            const r = Native.autoSendResult!();
            return r === 'waiting' || r === 'sent' || r === 'no_button' ? r : 'none';
          } catch {
            return 'none';
          }
        },
        cancel: () => {
          try {
            Native.cancelAutoSend?.();
          } catch {
            /* ignore */
          }
        },
      }
    : null;
