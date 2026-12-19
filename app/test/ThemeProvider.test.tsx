import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import * as RN from 'react-native';

import { MODE_STORAGE_KEY, THEME_STORAGE_KEY, ThemeProvider, resolveScheme, useTheme, type Theme } from '../src/theme/ThemeProvider';
import { darkColors, lightColors } from '../src/theme/tokens';

let latest: Theme;
function Probe() {
  latest = useTheme();
  return <Text testID="probe">{`${latest.preference}:${latest.scheme}:${latest.mode}`}</Text>;
}

describe('resolveScheme', () => {
  it('follows the phone in system mode', async () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
    expect(resolveScheme('system', null)).toBe('light');
  });
  it('forces light/dark when chosen', async () => {
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
  });
});

describe('ThemeProvider', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  it('throws a clear error outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<Probe />)).rejects.toThrow('useTheme() must be used inside <ThemeProvider>');
  });

  it('uses the system scheme by default', async () => {
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('system:dark:madadgar'));
    expect(latest.colors).toBe(darkColors);
    expect(latest.isDark).toBe(true);
  });

  it('switches palette and saves the choice', async () => {
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    await act(async () => latest.setPreference('light'));
    expect(screen.getByTestId('probe')).toHaveTextContent('light:light:madadgar');
    expect(latest.colors).toBe(lightColors);
    await act(async () => latest.setMode('josh'));
    expect(screen.getByTestId('probe')).toHaveTextContent('light:light:josh');
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(await AsyncStorage.getItem(MODE_STORAGE_KEY)).toBe('josh');
  });

  it('restores saved theme + mode and ignores junk values', async () => {
    await AsyncStorage.multiSet([
      [THEME_STORAGE_KEY, 'dark'],
      [MODE_STORAGE_KEY, 'sukoon'],
    ]);
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('dark:dark:sukoon'));

    await AsyncStorage.multiSet([
      [THEME_STORAGE_KEY, 'purple'],
      [MODE_STORAGE_KEY, 'nope'],
    ]);
    await render(
      <ThemeProvider initialPreference="light">
        <Probe />
      </ThemeProvider>,
    );
    await waitFor(() => expect(latest.preference).toBe('light'));
    expect(latest.mode).toBe('madadgar');
  });
});
