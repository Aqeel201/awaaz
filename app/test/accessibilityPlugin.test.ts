/* eslint-disable @typescript-eslint/no-require-imports */
const plugin = require('../plugins/withAwaazAccessibility');

describe('withAwaazAccessibility (config plugin)', () => {
  const manifest = () => ({ manifest: { $: {}, application: [{ $: { 'android:name': '.MainApplication' }, activity: [] }] } });

  it('declares the service with BIND_ACCESSIBILITY_SERVICE, intent filter and config xml', () => {
    const m = plugin.addAccessibilityService(manifest());
    const [svc] = m.manifest.application[0].service;
    expect(svc.$).toMatchObject({
      'android:name': 'com.aqeel.awaaz.accessibility.AwaazAccessibilityService',
      'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE',
      'android:exported': 'true',
    });
    expect(svc['intent-filter'][0].action[0].$['android:name']).toBe('android.accessibilityservice.AccessibilityService');
    expect(svc['meta-data'][0].$).toEqual({ 'android:name': 'android.accessibilityservice', 'android:resource': '@xml/awaaz_accessibility_service' });
  });

  it('is idempotent (prebuild twice → one service)', () => {
    const m = plugin.addAccessibilityService(plugin.addAccessibilityService(manifest()));
    expect(m.manifest.application[0].service).toHaveLength(1);
  });

  it('ships a valid service class, config xml and a Roman Urdu + English description', () => {
    expect(plugin.KOTLIN).toMatch(/class AwaazAccessibilityService : AccessibilityService\(\)/);
    expect(plugin.KOTLIN).toMatch(/override fun onAccessibilityEvent/);
    expect(plugin.KOTLIN).toMatch(/override fun onInterrupt/);
    expect(plugin.XML).toMatch(/android:description="@string\/awaaz_accessibility_description"/);
    expect(plugin.DESCRIPTION).toMatch(/sirf aap ki ijazat/);
    expect(plugin.DESCRIPTION).toMatch(/only after you confirm/);
  });

  it('is registered in app.json', () => {
    const app = require('../app.json');
    expect(app.expo.plugins).toContain('./plugins/withAwaazAccessibility');
  });
});
