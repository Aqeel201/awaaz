import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, Icon, ModeSwitch, Orb, Text, type OrbState } from '../../src/components';
import { useTheme } from '../../src/theme';

/** Awaaz home (Day 1 placeholder: real screen 08 comes on Day 2). Tap the orb to preview states. */
export default function Home() {
  const { colors, spacing } = useTheme();
  const order: OrbState[] = ['idle', 'listening', 'thinking', 'done'];
  const [state, setState] = useState<OrbState>('idle');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={{ flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xl }}>
        <Link href="/settings" asChild>
          <Pressable
            testID="btn-settings"
            accessibilityRole="button"
            accessibilityLabel="Settings"
            hitSlop={8}
            style={{ position: 'absolute', right: spacing.lg, top: spacing.md, width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', zIndex: 2 }}
          >
            <Icon name="settings" size={20} color={colors.text} />
          </Pressable>
        </Link>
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
