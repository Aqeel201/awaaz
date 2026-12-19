import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';
import { tabMicGradient } from '../theme/tokens';
import { Icon } from './Icon';
import { Text } from './Text';

export type TabKey = 'chat' | 'awaaz' | 'routines';

export interface TabBarProps {
  active: TabKey;
  onTabPress: (tab: TabKey) => void;
  /** Centre orb-mic tap (starts listening). Falls back to onTabPress('awaaz'). */
  onMicPress?: () => void;
}

/** Bottom bar: Chat · Awaaz (raised gradient mic) · Routines. 90 high incl. gesture area. */
export function TabBar({ active, onTabPress, onMicPress }: TabBarProps) {
  const { colors, components } = useTheme();
  const insets = useSafeAreaInsets();
  const { micRadius, micRingRadius } = components.tabBar;
  const side = (key: 'chat' | 'routines', label: string) => {
    const on = active === key;
    const c = on ? colors.primary : colors.text3;
    return (
      <Pressable
        testID={`tab-${key}`}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: on }}
        onPress={() => onTabPress(key)}
        style={styles.side}
      >
        <Icon name={key} size={24} color={c} strokeWidth={1.9} />
        <Text variant="caption" style={{ color: c, marginTop: 4 }}>
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      testID="tab-bar"
      accessibilityRole="tablist"
      style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 12) }]}
    >
      {side('chat', 'Chat')}
      <Pressable
        testID="tab-awaaz"
        accessibilityRole="tab"
        accessibilityLabel="Awaaz"
        accessibilityHint="Bolne ke liye dabayein"
        accessibilityState={{ selected: active === 'awaaz' }}
        onPress={() => (onMicPress ? onMicPress() : onTabPress('awaaz'))}
        style={styles.center}
      >
        <View style={{ width: micRingRadius * 2, height: micRingRadius * 2, marginTop: -micRingRadius + 8 }}>
          <Svg width={micRingRadius * 2} height={micRingRadius * 2}>
            <Defs>
              <LinearGradient id="tabMic" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={tabMicGradient[0]} />
                <Stop offset="0.5" stopColor={tabMicGradient[1]} />
                <Stop offset="1" stopColor={tabMicGradient[2]} />
              </LinearGradient>
            </Defs>
            <Circle cx={micRingRadius} cy={micRingRadius} r={micRingRadius} fill={colors.bg} />
            <Circle cx={micRingRadius} cy={micRingRadius} r={micRadius} fill="url(#tabMic)" />
          </Svg>
          <View style={[StyleSheet.absoluteFill, styles.micIcon]} pointerEvents="none">
            <Icon name="mic" size={24} color="#FFFFFF" strokeWidth={2.1} />
          </View>
        </View>
        <Text variant="caption" style={{ color: colors.primary, fontFamily: 'PlusJakartaSans-Bold', marginTop: 2 }}>
          Awaaz
        </Text>
      </Pressable>
      {side('routines', 'Routines')}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'flex-start', borderTopWidth: 1, paddingTop: 12, minHeight: 90 },
  side: { flex: 1, alignItems: 'center', minHeight: 44 },
  center: { flex: 1, alignItems: 'center' },
  micIcon: { alignItems: 'center', justifyContent: 'center' },
});
