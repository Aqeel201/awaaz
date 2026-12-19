import { Pressable, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { MODE_ORDER, modes, type ModeName } from '../theme/tokens';
import { Text } from './Text';

export interface ModeSwitchProps {
  /** Controlled value. Defaults to the mode in ThemeProvider. */
  value?: ModeName;
  /** Called on change. When omitted, the switch updates ThemeProvider's mode. */
  onChange?: (mode: ModeName) => void;
  testID?: string;
}

/** Segmented switch for the assistant modes: Madadgar · Dost · Sukoon · Josh. */
export function ModeSwitch({ value, onChange, testID = 'mode-switch' }: ModeSwitchProps) {
  const theme = useTheme();
  const { colors, components } = theme;
  const current = value ?? theme.mode;
  const select = (m: ModeName) => (onChange ? onChange(m) : theme.setMode(m));
  const { height, radius, segmentHeight, dot } = components.modeSwitch;

  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height,
        borderRadius: radius,
        padding: (height - segmentHeight) / 2,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      {MODE_ORDER.map(m => {
        const active = m === current;
        return (
          <Pressable
            key={m}
            testID={`mode-${m}`}
            accessibilityRole="tab"
            accessibilityLabel={modes[m].label}
            accessibilityState={{ selected: active }}
            onPress={() => select(m)}
            style={{
              flex: 1,
              height: segmentHeight,
              borderRadius: segmentHeight / 2,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              backgroundColor: active ? colors.primary : 'transparent',
            }}
          >
            <View style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: active ? '#FFFFFF' : modes[m].dot }} />
            <Text
              variant="bodySmall"
              style={{ fontFamily: active ? 'PlusJakartaSans-Bold' : 'PlusJakartaSans-SemiBold', color: active ? colors.onPrimary : colors.text2 }}
            >
              {modes[m].label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
