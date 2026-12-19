import { Stack } from 'expo-router';

import { useTheme } from '../../src/theme';

/** First-run flow: splash → intro (3 pages) → permissions → name & voice → wake-word training. */
export default function OnboardingLayout() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.bg } }} />;
}
