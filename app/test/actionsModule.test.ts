import * as fs from 'fs';
import * as path from 'path';

import { AwaazActions } from '../modules/awaaz-actions';

const dir = path.join(__dirname, '..', 'modules', 'awaaz-actions');

describe('awaaz-actions native module', () => {
  it('is autolinked as an Android Expo module', () => {
    const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'expo-module.config.json'), 'utf8'));
    expect(cfg.android.modules).toEqual(['expo.modules.awaazactions.AwaazActionsModule']);
  });
  it('manifest: SET_ALARM permission and package visibility for launcher apps', () => {
    const xml = fs.readFileSync(path.join(dir, 'android/src/main/AndroidManifest.xml'), 'utf8');
    expect(xml).toContain('com.android.alarm.permission.SET_ALARM');
    expect(xml).toMatch(/<queries>[\s\S]*android.intent.category.LAUNCHER[\s\S]*<\/queries>/);
    expect(xml).toContain('android.intent.action.SET_TIMER');
    // Torch and volume need no dangerous permission: nothing else is requested.
    expect(xml.match(/uses-permission/g)).toHaveLength(1);
  });
  it('Kotlin exposes every function the JS side calls', () => {
    const kt = fs.readFileSync(path.join(dir, 'android/src/main/java/expo/modules/awaazactions/AwaazActionsModule.kt'), 'utf8');
    for (const fn of ['setAlarm', 'setTimer', 'listApps', 'launchApp', 'openSystem', 'setTorch', 'getVolume', 'adjustVolume', 'setVolumePercent']) {
      expect(kt).toContain(`Function("${fn}")`);
    }
    expect(kt).toContain('Name("AwaazActions")');
  });
  it('is null under Jest (no native code), so callers must handle it', () => {
    expect(AwaazActions).toBeNull();
  });
});
