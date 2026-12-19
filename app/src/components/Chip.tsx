import { Pressable } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  icon?: IconName;
  onPress?: () => void;
  testID?: string;
}

/** Chip: 36 high, pill, 13.5/600. Selected = teal fill; default/suggestion = surface + border. */
export function Chip({ label, selected = false, icon, onPress, testID }: ChipProps) {
  const { colors, components } = useTheme();
  const fg = selected ? colors.onPrimary : colors.text;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: components.chip.height,
        minWidth: components.minTapTarget,
        paddingHorizontal: 14,
        borderRadius: components.chip.radius,
        backgroundColor: selected ? colors.primary : colors.surface,
        borderWidth: selected ? 0 : 1,
        borderColor: colors.border,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {icon ? <Icon name={icon} size={16} color={selected ? colors.onPrimary : colors.primary} /> : null}
      <Text variant="bodySmall" style={{ fontSize: components.chip.fontSize, fontFamily: 'PlusJakartaSans-SemiBold', color: fg }}>
        {label}
      </Text>
    </Pressable>
  );
}
