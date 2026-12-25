import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OnboardingProvider } from '../src/onboarding';
import { ThemeProvider, fontAssets, useTheme } from '../src/theme';
import { WakeHost } from '../src/wake/WakeHost';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function ThemedStack() {
  const { colors, isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(onboarding)" options={{ animation: 'fade' }} />
        <Stack.Screen name="settings/index" />
        <Stack.Screen name="settings/contacts" />
        <Stack.Screen name="listening" options={{ animation: 'fade' }} />
        <Stack.Screen name="thinking" options={{ animation: 'fade' }} />
        <Stack.Screen name="confirm" options={{ animation: 'fade' }} />
        <Stack.Screen name="done" options={{ animation: 'fade' }} />
        <Stack.Screen name="offline" options={{ animation: 'fade' }} />
        <Stack.Screen name="dev" options={{ headerShown: true, title: 'Dev · Orb states' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <OnboardingProvider>
            <ThemedStack />
            <WakeHost />
          </OnboardingProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
