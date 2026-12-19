import { Text as RNText, type TextProps } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import type { Palette, TypeVariant } from '../theme/tokens';

export interface AppTextProps extends TextProps {
  variant?: TypeVariant;
  color?: keyof Palette;
}

/** Text with the Awaaz type scale and theme colours. */
export function Text({ variant = 'body', color = 'text', style, ...rest }: AppTextProps) {
  const { typography, colors } = useTheme();
  const { fontWeight: _w, ...type } = typography[variant];
  return <RNText {...rest} style={[type, { color: colors[color] }, style]} />;
}
