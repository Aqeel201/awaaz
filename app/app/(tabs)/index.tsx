import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, ModeSwitch, Orb, Text, type OrbState } from '../../src/components';
import { useTheme } from '../../src/theme';

/** Awaaz home (Day 1 placeholder: real screen 08 comes on Day 2). Tap the orb to preview states. */
export default function Home() {
  const { colors, spacing } = useTheme();
  const order: OrbState[] = ['idle', 'listening', 'thinking', 'done'];
  const [state, setState] = useState<OrbState>('idle');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={{ flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xl }}>
        <Text variant="overline" color="text3">
          ASSISTANT
        </Text>
        <Text variant="display">Salaam!</Text>
        <Text variant="body" color="text2">
          Boliye, main haazir hoon
        </Text>
        <Pressable
          testID="home-orb"
          accessibilityRole="button"
          accessibilityLabel="Orb"
          onPress={() => setState(s => order[(order.indexOf(s) + 1) % order.length])}
          style={{ alignItems: 'center', marginVertical: spacing.xl }}
        >
          <Orb state={state} size={260} />
        </Pressable>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.lg }}>
          <Chip icon="phone" label="“Ammi ko call lagao”" />
          <Chip label="“Alarm 6 baje”" />
        </View>
        <ModeSwitch />
        <Link href="/dev" style={{ marginTop: spacing.md, alignSelf: 'center' }}>
          <Text variant="caption" color="text3">
            Dev: orb states →
          </Text>
        </Link>
        <Link href="/splash" style={{ marginTop: spacing.xs, alignSelf: 'center' }}>
          <Text variant="caption" color="text3">
            Dev: onboarding dobara dekhein →
          </Text>
        </Link>
      </View>
    </SafeAreaView>
  );
}
