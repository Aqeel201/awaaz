import { Linking, PermissionsAndroid, Platform, type Permission } from 'react-native';

import { isAwaazServiceEnabled } from '../../modules/awaaz-accessibility';
import { PERMISSIONS, emptyPermissions, type PermissionKey, type PermissionMap, type PermissionStatus } from './model';

const P = PermissionsAndroid.PERMISSIONS;

/** Android runtime permissions behind each row of screen 05. Accessibility has none (system settings). */
export const ANDROID_PERMISSIONS: Record<Exclude<PermissionKey, 'accessibility'>, Permission[]> = {
  microphone: [P.RECORD_AUDIO],
  contacts: [P.READ_CONTACTS],
  phone: [P.CALL_PHONE, P.SEND_SMS],
  notifications: [P.POST_NOTIFICATIONS],
};

const RESULT = PermissionsAndroid.RESULTS;

function needsRuntime(key: PermissionKey): key is Exclude<PermissionKey, 'accessibility'> {
  return key !== 'accessibility';
}

/** POST_NOTIFICATIONS only exists from Android 13 (API 33); older phones always allow. */
function applies(perm: Permission): boolean {
  if (perm === P.POST_NOTIFICATIONS) return Platform.OS === 'android' && Number(Platform.Version) >= 33;
  return true;
}

export async function checkPermission(key: PermissionKey): Promise<PermissionStatus> {
  if (Platform.OS !== 'android') return 'unknown';
  if (!needsRuntime(key)) {
    // Native check (modules/awaaz-accessibility): is the Awaaz service turned on in Android settings?
    const on = isAwaazServiceEnabled();
    return on === null ? 'unknown' : on ? 'granted' : 'denied';
  }
  const perms = ANDROID_PERMISSIONS[key].filter(applies);
  if (perms.length === 0) return 'granted';
  const results = await Promise.all(perms.map(p => PermissionsAndroid.check(p)));
  return results.every(Boolean) ? 'granted' : 'denied';
}

export async function checkAll(): Promise<PermissionMap> {
  const map = emptyPermissions();
  for (const p of PERMISSIONS) {
    try {
      map[p.key] = await checkPermission(p.key);
    } catch {
      map[p.key] = 'unknown';
    }
  }
  return map;
}

/** Ask for one row. Accessibility opens Android's Accessibility settings instead. */
export async function requestPermission(key: PermissionKey): Promise<PermissionStatus> {
  if (Platform.OS !== 'android') return 'unknown';
  if (!needsRuntime(key)) {
    await Linking.sendIntent('android.settings.ACCESSIBILITY_SETTINGS').catch(() => Linking.openSettings());
    return 'unknown';
  }
  const perms = ANDROID_PERMISSIONS[key].filter(applies);
  if (perms.length === 0) return 'granted';
  const res = await PermissionsAndroid.requestMultiple(perms);
  const values = perms.map(p => res[p]);
  if (values.every(v => v === RESULT.GRANTED)) return 'granted';
  if (values.some(v => v === RESULT.NEVER_ASK_AGAIN)) return 'blocked';
  return 'denied';
}

/** "Sab allow karein": all runtime permissions in one system dialog sequence (accessibility stays manual). */
export async function requestAllRuntime(current: PermissionMap): Promise<PermissionMap> {
  const next = { ...current };
  for (const p of PERMISSIONS) {
    if (p.key === 'accessibility' || next[p.key] === 'granted') continue;
    try {
      next[p.key] = await requestPermission(p.key);
    } catch {
      next[p.key] = 'unknown';
    }
  }
  return next;
}

/** A blocked permission can only be changed from the app's settings page. */
export const openAppSettings = () => Linking.openSettings();
