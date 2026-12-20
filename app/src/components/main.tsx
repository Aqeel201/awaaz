import { useRouter } from 'expo-router';
import { Pressable, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { textTop, type Frame } from '../layout';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, modes } from '../theme/tokens';
import { Icon, type IconName } from './Icon';
import { Orb, type OrbState } from './Orb';
import { Text } from './Text';

/** Design weights → the bundled Plus Jakarta Sans static fonts. */
export const WEIGHT = { 500: 'PlusJakartaSans-Medium', 600: 'PlusJakartaSans-SemiBold', 700: 'PlusJakartaSans-Bold', 800: 'PlusJakartaSans-ExtraBold' } as const;
export type Weight = keyof typeof WEIGHT;

interface DTextProps {
  f: Frame;
  /** Design x of the anchor (left edge, centre or right edge, see `align`). */
  x: number;
  /** Design y of the FIRST baseline, as written in the SVG. */
  y: number;
  size: number;
  weight?: Weight;
  color: string;
  align?: 'left' | 'center' | 'right';
  /** Line height in design units (default round(size × 1.4)). */
  lh?: number;
  /** Width of the text box in design units (centre / right aligned text, or wrapping). */
  w?: number;
  lines?: number;
  children: React.ReactNode;
  testID?: string;
  style?: StyleProp<TextStyle>;
}

/** Text placed by its SVG baseline. */
export function DText({ f, x, y, size, weight = 500, color, align = 'left', lh, w = 340, lines = 1, children, testID, style }: DTextProps) {
  const lineHeight = lh ?? Math.round(size * 1.4);
  const top = f.y(textTop(y, size, lineHeight));
  const left = align === 'left' ? f.x(x) : align === 'center' ? f.x(x - w / 2) : f.x(x - w);
  return (
    <Text
      testID={testID}
      numberOfLines={lines}
      style={[
        { position: 'absolute', left, top, width: align === 'left' && w === 340 ? undefined : f.x(w), fontSize: size, lineHeight, fontFamily: WEIGHT[weight], color, textAlign: align, includeFontPadding: false },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** Absolute box in design coordinates. */
export function Box({ f, x, y, w, h, style, children, testID }: { f: Frame; x: number; y: number; w: number; h: number; style?: StyleProp<ViewStyle>; children?: React.ReactNode; testID?: string }) {
  return (
    <View testID={testID} style={[{ position: 'absolute', left: f.x(x), top: f.y(y), width: f.x(w), height: h * f.ky }, style]}>
      {children}
    </View>
  );
}

/** Floating card / pill: surface fill, 1 px border and the design's two flat shadows. */
export function FloatCard({ f, x, y, w, h, rx, children, testID, fill, shadow = true, style }: { f: Frame; x: number; y: number; w: number; h: number; rx: number; children?: React.ReactNode; testID?: string; fill?: string; shadow?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors, scheme } = useTheme();
  return (
    <Box
      f={f}
      x={x}
      y={y}
      w={w}
      h={h}
      testID={testID}
      style={[{ borderRadius: rx, backgroundColor: fill ?? colors.surface, borderWidth: 1, borderColor: colors.border }, shadow ? { boxShadow: cardShadow[scheme] } : null, style]}
    >
      {children}
    </Box>
  );
}

/** Icon at a design position (the SVG's translate(x,y) scale(s) on the 24 grid → size 24·s). */
export function DIcon({ f, x, y, scale = 1, name, color, sw = 1.8, testID }: { f: Frame; x: number; y: number; scale?: number; name: IconName; color: string; sw?: number; testID?: string }) {
  const size = 24 * scale;
  return (
    <View testID={testID} pointerEvents="none" style={{ position: 'absolute', left: f.x(x), top: f.y(y), width: size, height: size }}>
      <Icon name={name} size={size} color={color} strokeWidth={sw} />
    </View>
  );
}

/** Round button (design: circle, surface, 1 px border, icon centred). */
export function RoundButton({ f, cx, cy, r, icon, iconSize, label, onPress, testID, fill, border = true, color, sw = 1.8, shadow = false }: { f: Frame; cx: number; cy: number; r: number; icon: IconName; iconSize: number; label: string; onPress?: () => void; testID?: string; fill?: string; border?: boolean; color?: string; sw?: number; shadow?: boolean }) {
  const { colors, scheme } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        position: 'absolute',
        left: f.x(cx - r),
        top: f.y(cy - r),
        width: 2 * r * f.kx,
        height: 2 * r * f.kx,
        borderRadius: r * f.kx,
        backgroundColor: fill ?? colors.surface,
        borderWidth: border ? 1 : 0,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.8 : 1,
        boxShadow: shadow ? cardShadow[scheme] : undefined,
      })}
    >
      <Icon name={icon} size={iconSize} color={color ?? colors.text} strokeWidth={sw} />
    </Pressable>
  );
}

/** Header of screens 08–12 and 19: menu · "AWAAZ / <mode> mode" pill · history. */
export function AppHeader({ f, offline = false }: { f: Frame; offline?: boolean }) {
  const router = useRouter();
  const { colors, mode } = useTheme();
  const dot = offline ? '#B9C1BF' : '#FF7A59';
  return (
    <>
      <RoundButton f={f} cx={36} cy={72} r={20} icon="menu" iconSize={20} label="Settings" testID="btn-menu" onPress={() => router.push('/settings')} />
      <FloatCard f={f} x={123.3} y={52} w={143.5} h={40} rx={20} shadow={false} testID="assistant-pill">
        <View style={{ position: 'absolute', left: 10 * f.kx - 1, top: 10 * f.ky - 1, width: 20 * f.kx, height: 20 * f.kx, borderRadius: 10 * f.kx, backgroundColor: dot, opacity: 0.2 }} />
        <View testID="assistant-status-dot" style={{ position: 'absolute', left: 14 * f.kx - 1, top: 14 * f.ky - 1, width: 12 * f.kx, height: 12 * f.kx, borderRadius: 6 * f.kx, backgroundColor: dot }} />
      </FloatCard>
      <DText f={f} x={159.3} y={69} size={12} weight={800} color={colors.text} testID="assistant-name">
        AWAAZ
      </DText>
      <DText f={f} x={159.3} y={84} size={11} weight={500} color={colors.text2} testID="assistant-mode">
        {`${modes[mode].label} mode`}
      </DText>
      <RoundButton f={f} cx={354} cy={72} r={20} icon="history" iconSize={20} label="History" testID="btn-history" onPress={() => router.push('/chat')} />
    </>
  );
}

/** An orb placed by its design centre and body radius (size = 2·R·2.05, see Orb). */
export function DesignOrb({ f, cx, cy, body, state, halo = true, level, testID }: { f: Frame; cx: number; cy: number; body: number; state: OrbState; halo?: boolean; level?: number; testID?: string }) {
  const size = 2 * body * 2.05 * f.k;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: f.x(cx) - size / 2, top: f.y(cy) - size / 2 }}>
      <Orb state={state} size={size} halo={halo} level={level} testID={testID ?? `orb-${state}`} />
    </View>
  );
}

/** Rounded 36-high suggestion chip at a design position, icon + label (screens 08 and 12). */
export function SuggestChip({ f, x, y, w, h = 36, icon, label, onPress, testID }: { f: Frame; x: number; y: number; w: number; h?: number; icon: IconName; label: string; onPress?: () => void; testID?: string }) {
  const { colors } = useTheme();
  return (
    <>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => ({
          position: 'absolute',
          left: f.x(x),
          top: f.y(y),
          width: f.x(w),
          height: h * f.ky,
          borderRadius: h / 2,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        })}
      />
      <DIcon f={f} x={x + 14} y={y + (h === 36 ? 9.5 : 10.5)} scale={0.7083} name={icon} color={colors.text} sw={1.9} />
      <DText f={f} x={x + 36} y={y + (h === 36 ? 22.7 : 23.7)} size={13} weight={600} color={colors.text} lines={1}>
        {label}
      </DText>
    </>
  );
}

/** Space the tab bar takes at the bottom (90 design units + gesture inset handled by TabBar). */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return 90 - 34 + Math.max(insets.bottom, 12);
}

/** Tile colours of action icons (WhatsApp green is the brand colour; dark value from the design). */
export function useTileColors() {
  const { colors, scheme } = useTheme();
  return {
    green: scheme === 'dark' ? '#2FCB6E' : '#1FAF5A',
    teal: colors.primary,
    coral: colors.accentSoft,
  } as const;
}
