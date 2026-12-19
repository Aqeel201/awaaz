import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button, Chip, ModeSwitch, Orb, ORB_LABELS, ORB_STATES, TabBar, Text, type TabKey } from '../src/components';
import { MODE_ORDER, modes, useTheme, type ThemePreference } from '../src/theme';

/**
 * Dev "storybook": every orb state for the current mode, all 4 mode palettes,
 * and the basic components, in light/dark. Open via the link on Home or /dev.
 */
export default function DevScreen() {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const [tab, setTab] = useState<TabKey>('awaaz');
  const [animated, setAnimated] = useState(true);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }} testID="dev-screen">
        <View style={{ gap: spacing.xs }}>
          <Text variant="overline" color="text3">
            THEME
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {(['system', 'light', 'dark'] as ThemePreference[]).map(p => (
              <Chip key={p} label={p} selected={theme.preference === p} onPress={() => theme.setPreference(p)} />
            ))}
            <Chip label={animated ? 'Animated' : 'Static'} selected={animated} onPress={() => setAnimated(a => !a)} />
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text variant="overline" color="text3">
            ORB STATES · {modes[theme.mode].label.toUpperCase()}
          </Text>
          <ModeSwitch />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md }}>
            {ORB_STATES.map(s => (
              <View key={s} style={{ alignItems: 'center', width: '48%' }}>
                <Orb state={s} size={150} animated={animated} testID={`dev-orb-${s}`} />
                <Text variant="caption" color="text2">
                  {s} · {ORB_LABELS[s]}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text variant="overline" color="text3">
            MODE PALETTES
          </Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {MODE_ORDER.map(m => (
              <View key={m} style={{ alignItems: 'center' }}>
                <Orb mode={m} size={80} animated={animated} />
                <Text variant="caption">{modes[m].label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text variant="overline" color="text3">
            BUTTONS · CHIPS
          </Text>
          <Button label="Haan, bhej do" icon="send" />
          <View style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
            <Button variant="secondary" label="Edit" icon="edit" />
            <Button variant="tonal" label="Sun kar dekhein" icon="volume" />
            <Button variant="danger" label="Hatayein" />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
            <Chip label="Roman Urdu" icon="globe" selected />
            <Chip label="Hindi" />
            <Chip label="“Ammi ko call lagao”" icon="phone" />
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text variant="overline" color="text3">
            TYPE
          </Text>
          <Text variant="display">Salaam, Aqeel</Text>
          <Text variant="h1">Kuch ijazatein chahiye</Text>
          <Text variant="h2">Awaaz chuniye</Text>
          <Text variant="title">Rishte aur nicknames</Text>
          <Text variant="body">Boliye, main haazir hoon</Text>
          <Text variant="bodySmall" color="text2">
            Har ijazat sirf usi kaam ke liye
          </Text>
          <Text variant="caption" color="text3">
            Bhej diya · 10:17 PM
          </Text>
        </View>
      </ScrollView>
      <TabBar active={tab} onTabPress={setTab} />
    </View>
  );
}
