import { requireOptionalNativeModule } from 'expo';

interface AwaazAccessibilityNative {
  isServiceEnabled(serviceClass: string): boolean;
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
