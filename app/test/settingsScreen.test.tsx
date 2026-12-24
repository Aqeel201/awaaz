import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OnboardingProvider } from '../src/onboarding/OnboardingProvider';
import { DEFAULT_PREFS, initials, nextTheme, parsePrefs } from '../src/settings/prefs';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { darkColors, lightColors } from '../src/theme/tokens';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const mockCheck = jest.fn();
jest.mock('../src/updates/updates', () => {
  const real = jest.requireActual('../src/updates/updates');
  return {
    ...real,
    checkAndApplyUpdate: (...a: unknown[]) => mockCheck(...a),
    getAppInfo: () => ({ version: '0.1.2', versionCode: '3', runtimeVersion: '0.1.2', channel: 'production', updateId: 'abc-123', updateCreatedAt: null }),
  };
});

// eslint-disable-next-line import/first
import Settings from '../app/settings/index';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const wrap = (scheme: 'light' | 'dark' = 'light') =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference={scheme}>
        <OnboardingProvider initial={{ done: true, name: 'Jugnu', voice: 'hamza', wakeTrained: true }}>
          <Settings />
        </OnboardingProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );

beforeEach(() => jest.clearAllMocks());

it('has a Hey <name> toggle, off by default, that turns on and persists', async () => {
  await wrap();
  const t = screen.getByTestId('toggle-wakeWord');
  expect(t).toHaveTextContent(/Hey Jugnu se jagayein/);
  expect(t.props.accessibilityState.checked).toBe(false);
  await fireEvent.press(t);
  await waitFor(() => expect(screen.getByTestId('toggle-wakeWord').props.accessibilityState.checked).toBe(true));
  expect(parsePrefs(JSON.stringify({ wakeWord: true })).wakeWord).toBe(true);
  expect(DEFAULT_PREFS.wakeWord).toBe(false);
});

it('shows the design rows with the saved name, voice and wake phrase', async () => {
  await wrap();
  expect(screen.getByText('Settings')).toBeTruthy();
  expect(screen.getByText('JU')).toBeTruthy();
  expect(screen.getByTestId('row-voice')).toHaveTextContent(/Hamza/);
  expect(screen.getByTestId('row-wake')).toHaveTextContent(/Hey Jugnu/);
  for (const t of ['ASSISTANT', 'BEHAVIOUR', 'PRIVACY', 'Bhejne se pehle poochein', 'Lock screen par chale', 'Floating bubble', 'History saaf karein']) {
    expect(screen.getByText(t)).toBeTruthy();
  }
  await fireEvent.press(screen.getByTestId('row-wake'));
  expect(mockRouter.push).toHaveBeenCalledWith('/wake-training');
});

it('uses the dark palette in dark mode', async () => {
  await wrap('dark');
  expect(screen.getByTestId('settings-screen')).toHaveStyle({ backgroundColor: darkColors.bg });
});

it('toggles behaviour switches and cycles the theme', async () => {
  await wrap();
  expect(screen.getByTestId('settings-screen')).toHaveStyle({ backgroundColor: lightColors.bg });
  const bubble = screen.getByTestId('toggle-floatingBubble');
  expect(bubble).not.toBeChecked();
  await fireEvent.press(bubble);
  expect(screen.getByTestId('toggle-floatingBubble')).toBeChecked();
  expect(screen.getByTestId('row-theme')).toHaveTextContent(/Light/);
  await fireEvent.press(screen.getByTestId('row-theme'));
  expect(screen.getByTestId('row-theme')).toHaveTextContent(/Dark/);
});

it('shows version, runtime, channel and update id', async () => {
  await wrap();
  expect(screen.getByTestId('info-version')).toHaveTextContent('0.1.2 (versionCode 3)');
  expect(screen.getByTestId('info-runtime')).toHaveTextContent('0.1.2');
  expect(screen.getByTestId('info-channel')).toHaveTextContent('production');
  expect(screen.getByTestId('info-update-id')).toHaveTextContent('abc-123');
});

it('Check for updates shows each Roman Urdu state', async () => {
  let report: (s: { phase: string }) => void = () => undefined;
  mockCheck.mockImplementation(async (cb: typeof report) => {
    report = cb;
  });
  await wrap();
  expect(screen.getByTestId('update-status')).toHaveTextContent('Naya update check karein');
  await fireEvent.press(screen.getByTestId('btn-check-updates'));
  expect(mockCheck).toHaveBeenCalledTimes(1);
  await act(async () => report({ phase: 'checking' }));
  expect(screen.getByTestId('update-status')).toHaveTextContent(/dhoond raha hai/);
  expect(screen.getByTestId('update-spinner')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('btn-check-updates')); // busy: ignored
  expect(mockCheck).toHaveBeenCalledTimes(1);
  await act(async () => report({ phase: 'uptodate' }));
  expect(screen.getByTestId('update-status')).toHaveTextContent(/App up to date hai/);
  await act(async () => report({ phase: 'error' }));
  expect(screen.getByTestId('update-status')).toHaveTextContent(/nahi ho saka/);
});

it('links to GitHub Releases for a full new APK', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await wrap();
  await fireEvent.press(screen.getByTestId('row-releases'));
  await waitFor(() => expect(open).toHaveBeenCalledWith('https://github.com/Aqeel201/awaaz/releases'));
});

describe('settings prefs helpers', () => {
  it('parses saved prefs safely', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{bad')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{"floatingBubble":true,"lockScreen":"x"}')).toEqual({ ...DEFAULT_PREFS, floatingBubble: true });
  });
  it('cycles theme and makes initials', () => {
    expect([nextTheme('system'), nextTheme('light'), nextTheme('dark')]).toEqual(['light', 'dark', 'system']);
    expect(initials('Aqeel Ahmed')).toBe('AA');
    expect(initials('Awaaz')).toBe('AW');
  });
});
