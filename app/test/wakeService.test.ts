import * as fs from 'fs';
import * as path from 'path';

const dir = path.join(__dirname, '..', 'modules', 'awaaz-wake', 'android');
const read = (p: string) => fs.readFileSync(path.join(dir, p), 'utf8');
const kt = (f: string) => read(`src/main/java/expo/modules/awaazwake/${f}`);

describe('awaaz-wake service survives swipe-away (v0.2.1)', () => {
  const manifest = read('src/main/AndroidManifest.xml');
  it('stopWithTask=false, microphone type, boot receiver', () => {
    expect(manifest).toMatch(/AwaazWakeService"[\s\S]*android:stopWithTask="false"/);
    expect(manifest).toContain('android:foregroundServiceType="microphone"');
    expect(manifest).toContain('android.intent.action.BOOT_COMPLETED');
    expect(manifest).toContain('android.permission.RECEIVE_BOOT_COMPLETED');
    expect(manifest).toContain('android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS');
    expect(manifest).toContain('android.permission.WAKE_LOCK');
  });
  it('START_STICKY, onTaskRemoved restart, headless agent task', () => {
    const svc = kt('AwaazWakeService.kt');
    expect(svc).toContain('HeadlessJsTaskService()');
    expect(svc).toContain('return START_STICKY');
    expect(svc).toMatch(/override fun onTaskRemoved[\s\S]*scheduleRestart/);
    expect(svc).toContain('const val TASK_KEY = "AwaazAgent"');
    expect(svc).toContain('HeadlessJsTaskConfig(TASK_KEY, Arguments.createMap(), 0, true)');
    // The JS task ending must not stop the microphone service.
    expect(svc).toMatch(/override fun onHeadlessJsTaskFinish\(taskId: Int\) \{\s*\/\/[^\n]*\n\s*\/\/[^\n]*\n\s*\}/);
  });
  it('restarts only while the Settings switch is on', () => {
    expect(kt('WakeRestartReceiver.kt')).toContain('if (!WakePrefs.isEnabled(context)) return');
    const mod = kt('AwaazWakeModule.kt');
    expect(mod).toMatch(/Function\("startListening"\)[\s\S]*WakePrefs.setEnabled\(ctx, true\)/);
    expect(mod).toMatch(/Function\("stopListening"\)[\s\S]*WakePrefs.setEnabled\(ctx, false\)/);
    for (const fn of ['isIgnoringBatteryOptimizations', 'requestBatteryExemption', 'manufacturer', 'openAutostartSettings']) expect(mod).toContain(`Function("${fn}")`);
    expect(mod).toContain('OnActivityEntersBackground');
  });
  it('module depends on react-android for HeadlessJsTaskService', () => {
    expect(read('build.gradle')).toContain("implementation 'com.facebook.react:react-android'");
  });
  it('the agent task is registered before the app entry', () => {
    const entry = fs.readFileSync(path.join(__dirname, '..', 'index.js'), 'utf8');
    expect(entry.indexOf('./src/background/register')).toBeLessThan(entry.indexOf('expo-router/entry'));
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    expect(pkg.main).toBe('index.js');
    expect(fs.readFileSync(path.join(__dirname, '..', 'src/background/register.ts'), 'utf8')).toContain("registerHeadlessTask(AGENT_TASK");
  });
});
