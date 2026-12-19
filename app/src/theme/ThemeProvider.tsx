import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { colors, components, modes, radii, spacing, typography, type ColorScheme, type ModeName, type Palette } from './tokens';

/** What the user picked in Settings > Appearance. */
export type ThemePreference = 'system' | 'light' | 'dark';

export const THEME_STORAGE_KEY = 'awaaz.theme';
export const MODE_STORAGE_KEY = 'awaaz.mode';

export interface Theme {
  preference: ThemePreference;
  scheme: ColorScheme;
  isDark: boolean;
  colors: Palette;
  /** Current assistant mode (tints the orb). */
  mode: ModeName;
  typography: typeof typography;
  spacing: typeof spacing;
  radii: typeof radii;
  components: typeof components;
  setPreference: (p: ThemePreference) => void;
  setMode: (m: ModeName) => void;
}

const ThemeContext = createContext<Theme | null>(null);

export function resolveScheme(preference: ThemePreference, system: string | null | undefined): ColorScheme {
  if (preference === 'system') return system === 'dark' ? 'dark' : 'light';
  return preference;
}

const isPreference = (v: unknown): v is ThemePreference => v === 'system' || v === 'light' || v === 'dark';
const isMode = (v: unknown): v is ModeName => typeof v === 'string' && v in modes;

interface Props {
  children: React.ReactNode;
  /** Start value (tests, previews). Saved choice from storage wins once loaded. */
  initialPreference?: ThemePreference;
  initialMode?: ModeName;
}

export function ThemeProvider({ children, initialPreference = 'system', initialMode = 'madadgar' }: Props) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>(initialPreference);
  const [mode, setModeState] = useState<ModeName>(initialMode);

  useEffect(() => {
    let alive = true;
    AsyncStorage.multiGet([THEME_STORAGE_KEY, MODE_STORAGE_KEY])
      .then(entries => {
        if (!alive) return;
        const [[, p], [, m]] = entries;
        if (isPreference(p)) setPreferenceState(p);
        if (isMode(m)) setModeState(m);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const setPreference = useCallback((p: ThemePreference) => {
    setPreferenceState(p);
    AsyncStorage.setItem(THEME_STORAGE_KEY, p).catch(() => undefined);
  }, []);

  const setMode = useCallback((m: ModeName) => {
    setModeState(m);
    AsyncStorage.setItem(MODE_STORAGE_KEY, m).catch(() => undefined);
  }, []);

  const value = useMemo<Theme>(() => {
    const scheme = resolveScheme(preference, system);
    return {
      preference,
      scheme,
      isDark: scheme === 'dark',
      colors: colors[scheme],
      mode,
      typography,
      spacing,
      radii,
      components,
      setPreference,
      setMode,
    };
  }, [preference, system, mode, setPreference, setMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme() must be used inside <ThemeProvider>');
  return t;
}
