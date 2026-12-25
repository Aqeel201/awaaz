import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import type { AwaazActionsApi } from '../modules/awaaz-actions';
import type { AwaazWakeApi } from '../modules/awaaz-wake';
import { BackgroundCard } from '../src/settings/BackgroundCard';
import { BG_TEXT, makerLabel, needsAutostart, onOff, readBackgroundStatus } from '../src/settings/background';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { useWakeWord, type WakeHostOptions } from '../src/wake/useWakeWord';

const stt = (global as unknown as { __stt: any }).__stt;

const wake = (over: Partial<AwaazWakeApi> = {}): AwaazWakeApi => ({
  startListening: jest.fn(() => 'ok'),
  stopListening: jest.fn(() => 'ok'),
  isRunning: jest.fn(() => true),
  bringToFront: jest.fn(() => 'ok'),
  isIgnoringBatteryOptimizations: jest.fn(() => false),
  requestBatteryExemption: jest.fn(() => 'ok'),
  manufacturer: jest.fn(() => 'INFINIX MOBILITY LIMITED'),
  openAutostartSettings: jest.fn(() => 'ok'),
  ...over,
});
const actions = (over: Partial<AwaazActionsApi> = {}) =>
  ({
    backgroundAccess: jest.fn(() => ({ accessibility: true, overlay: false, visible: true })),
    openOverlaySettings: jest.fn(() => 'ok'),
    ...over,
  }) as unknown as AwaazActionsApi;

describe('background settings model', () => {
  it('knows the phones that need Autostart', () => {
    for (const m of ['Xiaomi', 'OPPO', 'vivo', 'INFINIX MOBILITY LIMITED', 'TECNO', 'realme']) expect(needsAutostart(m)).toBe(true);
    for (const m of ['Google', 'samsung', '']) expect(needsAutostart(m)).toBe(false);
    expect(makerLabel('INFINIX MOBILITY LIMITED')).toBe('Infinix');
    expect(makerLabel('Xiaomi')).toBe('Xiaomi');
  });
  it('reads status from the native modules, null on old APKs', () => {
    expect(readBackgroundStatus(wake(), actions())).toEqual({ overlay: false, accessibility: true, battery: false, maker: 'INFINIX MOBILITY LIMITED' });
    expect(readBackgroundStatus(null, null)).toEqual({ overlay: null, accessibility: null, battery: null, maker: '' });
    expect(onOff(null)).toBe('Naya APK chahiye');
    expect(readBackgroundStatus(wake({ isIgnoringBatteryOptimizations: () => { throw new Error('x'); } }), null).battery).toBeNull();
  });
  it('is honest about Force stop, in Roman Urdu', () => {
    expect(BG_TEXT.forceStop).toMatch(/Force stop/);
    expect(BG_TEXT.forceStop).toMatch(/kaam nahi karega jab tak aap Awaaz ek dafa khud na kholein/);
    expect(BG_TEXT.overlay).toMatch(/Display over other apps/);
  });
});

describe('BackgroundCard', () => {
  it('shows statuses and opens the right Android screens', async () => {
    const w = wake();
    const a = actions();
    await render(
      <ThemeProvider initialPreference="light">
        <BackgroundCard card={{}} wake={w} actions={a} />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('row-overlay-value')).toHaveTextContent('Off');
    expect(screen.getByTestId('row-bg-accessibility-value')).toHaveTextContent('On');
    expect(screen.getByTestId('row-battery-value')).toHaveTextContent('Nahi');
    expect(screen.getByTestId('row-autostart')).toHaveTextContent(/Autostart \(Infinix\)/);
    expect(screen.getByTestId('row-force-stop')).toHaveTextContent(/Force stop/);
    await fireEvent.press(screen.getByTestId('row-overlay'));
    expect(a.openOverlaySettings).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('row-battery'));
    expect(w.requestBatteryExemption).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('row-autostart'));
    expect(w.openAutostartSettings).toHaveBeenCalled();
  });
  it('no Autostart row on phones that do not need it', async () => {
    await render(
      <ThemeProvider initialPreference="light">
        <BackgroundCard card={{}} wake={wake({ manufacturer: () => 'Google' })} actions={actions()} />
      </ThemeProvider>,
    );
    expect(screen.queryByTestId('row-autostart')).toBeNull();
  });
});

describe('useWakeWord keeps the service across swipe-away', () => {
  function Probe(props: WakeHostOptions) {
    const s = useWakeWord(props);
    return <Text testID="state">{s.state}</Text>;
  }
  it('unmounting (screen gone) does not stop the service; turning the switch off does', async () => {
    const native = wake();
    const view = await render(<Probe enabled active name="Awaaz" onWake={jest.fn()} engine={stt} native={native} />);
    await act(async () => {});
    expect(native.startListening).toHaveBeenCalled();
    await view.unmount();
    expect(native.stopListening).not.toHaveBeenCalled();

    const n2 = wake();
    const v2 = await render(<Probe enabled active name="Awaaz" onWake={jest.fn()} engine={stt} native={n2} />);
    await v2.rerender(<Probe enabled={false} active name="Awaaz" onWake={jest.fn()} engine={stt} native={n2} />);
    expect(n2.stopListening).toHaveBeenCalledTimes(1);
  });
  it('does not stop a running service while settings are still loading (off → on)', async () => {
    const native = wake();
    const v = await render(<Probe enabled={false} active name="Awaaz" onWake={jest.fn()} engine={stt} native={native} />);
    await v.rerender(<Probe enabled active name="Awaaz" onWake={jest.fn()} engine={stt} native={native} />);
    expect(native.stopListening).not.toHaveBeenCalled();
    expect(native.startListening).toHaveBeenCalled();
  });
});
