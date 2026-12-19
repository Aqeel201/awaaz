import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'danger';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Buttons from the design system: 54 high, radius 18, label 16/700.
 * primary = teal gradient ("Haan, bhej do"), secondary = outlined ("Edit"),
 * tonal = soft teal ("Sun kar dekhein"), danger = soft red ("Hatayein").
 */
export function Button({ label, onPress, variant = 'primary', icon, disabled, fullWidth, style, testID }: ButtonProps) {
  const { colors, components } = useTheme();
  const { height, radius } = components.button;

  const fg =
    variant === 'primary' ? colors.onPrimary : variant === 'secondary' ? colors.text : variant === 'tonal' ? colors.onPrimarySoft : colors.danger;
  const bg = variant === 'secondary' ? colors.surface : variant === 'tonal' ? colors.primarySoft : variant === 'danger' ? colors.dangerSoft : 'transparent';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          borderRadius: radius,
          backgroundColor: bg,
          borderWidth: variant === 'secondary' ? 1.2 : 0,
          borderColor: colors.border,
          opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {variant === 'primary' && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="btnGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={colors.primary} />
                <Stop offset="1" stopColor={colors.primaryPressed} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width="100%" height="100%" rx={radius} fill="url(#btnGrad)" />
          </Svg>
        </View>
      )}
      {icon ? <Icon name={icon} size={20} color={fg} strokeWidth={2} /> : null}
      <Text variant="title" style={{ fontSize: components.button.fontSize, color: fg }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 22, overflow: 'hidden' },
});
