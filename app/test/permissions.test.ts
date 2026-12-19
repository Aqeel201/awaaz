import { Linking, PermissionsAndroid, Platform } from 'react-native';

import { emptyPermissions } from '../src/onboarding/model';
import { ANDROID_PERMISSIONS, checkAll, requestAllRuntime, requestPermission } from '../src/onboarding/permissions';

const P = PermissionsAndroid.PERMISSIONS;
const R = PermissionsAndroid.RESULTS;

beforeEach(() => {
  jest.restoreAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(34);
});

it('maps each row to the right Android permissions', () => {
  expect(ANDROID_PERMISSIONS.microphone).toEqual([P.RECORD_AUDIO]);
  expect(ANDROID_PERMISSIONS.phone).toEqual([P.CALL_PHONE, P.SEND_SMS]);
  expect(ANDROID_PERMISSIONS.notifications).toEqual([P.POST_NOTIFICATIONS]);
});

it('checks every row (accessibility stays unknown)', async () => {
  jest.spyOn(PermissionsAndroid, 'check').mockImplementation(async p => p === P.RECORD_AUDIO || p === P.READ_CONTACTS);
  const m = await checkAll();
  expect(m).toEqual({ microphone: 'granted', contacts: 'granted', phone: 'denied', accessibility: 'unknown', notifications: 'denied' });
});

it('treats notifications as granted before Android 13', async () => {
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(30);
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
  expect((await checkAll()).notifications).toBe('granted');
});

it('requests Phone aur SMS together and reports blocked', async () => {
  const spy = jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({ [P.CALL_PHONE]: R.GRANTED, [P.SEND_SMS]: R.NEVER_ASK_AGAIN } as never);
  expect(await requestPermission('phone')).toBe('blocked');
  expect(spy).toHaveBeenCalledWith([P.CALL_PHONE, P.SEND_SMS]);
});

it('opens Accessibility settings instead of a dialog', async () => {
  const send = jest.spyOn(Linking, 'sendIntent').mockResolvedValue(undefined);
  expect(await requestPermission('accessibility')).toBe('unknown');
  expect(send).toHaveBeenCalledWith('android.settings.ACCESSIBILITY_SETTINGS');
});

it('Sab allow karein asks only for rows not yet granted', async () => {
  const spy = jest.spyOn(PermissionsAndroid, 'requestMultiple').mockImplementation(async perms => Object.fromEntries(perms.map(p => [p, R.GRANTED])) as never);
  const start = { ...emptyPermissions(), microphone: 'granted' as const };
  const next = await requestAllRuntime(start);
  expect(next).toEqual({ microphone: 'granted', contacts: 'granted', phone: 'granted', accessibility: 'unknown', notifications: 'granted' });
  expect(spy).toHaveBeenCalledTimes(3);
});

it('does nothing off Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  expect(await requestPermission('microphone')).toBe('unknown');
});

describe('Accessibility row reads the native service state', () => {
  const load = (enabled: boolean | null) => {
    let mod: typeof import('../src/onboarding/permissions') | undefined;
    jest.isolateModules(() => {
      jest.doMock('../modules/awaaz-accessibility', () => ({ isAwaazServiceEnabled: () => enabled }));
      mod = require('../src/onboarding/permissions');
    });
    return mod!;
  };
  afterEach(() => jest.dontMock('../modules/awaaz-accessibility'));

  it.each([
    [true, 'granted'],
    [false, 'denied'],
    [null, 'unknown'],
  ])('service enabled=%s → %s', async (enabled, status) => {
    const { checkPermission } = load(enabled);
    expect(await checkPermission('accessibility')).toBe(status);
  });
});
