import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, screenTint } from '../theme/tokens';
import type { PermissionItem, PermissionStatus, TakeState, Voice } from '../onboarding/model';
import { TAKE_LABELS } from '../onboarding/model';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

const SEMI = 'PlusJakartaSans-SemiBold';
const BOLD = 'PlusJakartaSans-Bold';
const XBOLD = 'PlusJakartaSans-ExtraBold';

/** Ivory/dark background with the teal (top-left) and coral (top-right) washes. */
export function ScreenBackground({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors, scheme } = useTheme();
  const t = screenTint[scheme];
  return (
    <View style={[{ flex: 1, backgroundColor: colors.bg }, style]} testID="screen-bg">
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="tintA" cx="0.05" cy="0.02" r="0.75">
              <Stop offset="0" stopColor={t.teal} stopOpacity={t.tealOpacity} />
              <Stop offset="1" stopColor={t.teal} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="tintB" cx="1" cy="0.12" r="0.6">
              <Stop offset="0" stopColor={t.coral} stopOpacity={t.coralOpacity} />
              <Stop offset="1" stopColor={t.coral} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#tintA)" />
          <Rect width="100%" height="100%" fill="url(#tintB)" />
        </Svg>
      </View>
      {children}
    </View>
  );
}

/** Top bar of screens 05–07: round back button (40, surface + border) and a centred 17/700 title. */
export function TopBar({ title, onBack, top }: { title: string; onBack?: () => void; top: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: top, height: 40, justifyContent: 'center' }}>
      {onBack ? (
        <Pressable
          testID="btn-back"
          accessibilityRole="button"
          accessibilityLabel="Wapas"
          hitSlop={4}
          onPress={onBack}
          style={({ pressed }) => ({
            position: 'absolute',
            left: 16,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Icon name="back" size={20} color={colors.text} strokeWidth={1.8} />
        </Pressable>
      ) : null}
      <Text variant="title" accessibilityRole="header" style={{ textAlign: 'center', fontSize: 17 }}>
        {title}
      </Text>
    </View>
  );
}

/** Floating chip on the intro illustrations: 48 high pill, 36 round icon, 14/600 label. */
export function FloatChip({
  icon,
  iconColor,
  iconBg,
  label,
  style,
  testID,
}: {
  icon: IconName;
  iconColor: string;
  iconBg: string;
  label: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { colors, scheme } = useTheme();
  return (
    <View
      testID={testID}
      style={[
        {
          position: 'absolute',
          height: 48,
          borderRadius: 24,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 6,
          paddingRight: 18,
          gap: 8,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          boxShadow: cardShadow[scheme],
        },
        style,
      ]}
    >
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: iconBg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={iconColor} strokeWidth={1.9} />
      </View>
      <Text style={{ fontSize: 14, lineHeight: 18, fontFamily: SEMI, color: colors.text }}>{label}</Text>
    </View>
  );
}

/** Pager: active = 26×8 teal pill, others 8×8 border colour, 6 apart. */
export function PageDots({ count, index }: { count: number; index: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`Page ${index + 1} of ${count}`} testID="page-dots">
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          testID={`page-dot-${i + 1}`}
          style={{ width: i === index ? 26 : 8, height: 8, borderRadius: 4, backgroundColor: i === index ? colors.primary : colors.border }}
        />
      ))}
    </View>
  );
}

/** Permission row (screen 05): 84 high card, 44 icon tile, title 15.5/700, reason 12.5/500, status pill or button. */
export function PermissionCard({ item, status, onPress }: { item: PermissionItem; status: PermissionStatus; onPress: () => void }) {
  const { colors, scheme, isDark } = useTheme();
  const granted = status === 'granted';
  const tint = isDark ? item.tint.dark : item.tint.light;
  const tintSoft = isDark ? item.tint.darkSoft : item.tint.lightSoft;
  const label = status === 'blocked' ? 'Settings' : item.action;
  return (
    <View
      testID={`perm-${item.key}`}
      style={{
        minHeight: 84,
        borderRadius: 20,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        boxShadow: cardShadow[scheme],
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 14,
        paddingRight: 14,
        paddingVertical: 12,
        gap: 14,
      }}
    >
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: tintSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={item.icon} size={22} color={tint} strokeWidth={1.8} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ fontSize: 15.5, lineHeight: 20, fontFamily: BOLD, color: colors.text }}>{item.title}</Text>
        <Text style={{ fontSize: 12.5, lineHeight: 16, fontFamily: 'PlusJakartaSans-Medium', color: colors.text2 }}>{item.reason}</Text>
      </View>
      {granted ? (
        <View
          testID={`perm-${item.key}-allowed`}
          style={{ height: 28, borderRadius: 14, backgroundColor: colors.successSoft, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, gap: 4 }}
        >
          <Icon name="check" size={16} color={colors.success} strokeWidth={2.2} />
          <Text style={{ fontSize: 12, lineHeight: 16, fontFamily: BOLD, color: colors.success }}>Allowed</Text>
        </View>
      ) : (
        <Pressable
          testID={`perm-${item.key}-btn`}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}: ${label}`}
          onPress={onPress}
          hitSlop={6}
          style={({ pressed }) => ({
            height: 32,
            borderRadius: 16,
            paddingHorizontal: 14,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Text style={{ fontSize: 13, lineHeight: 17, fontFamily: BOLD, color: colors.onPrimarySoft }}>{label}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Small 5-bar waveform (screen 06). Animates while `playing`. */
function Wave({ color, playing }: { color: string; playing: boolean }) {
  const heights = [8, 14, 20, 12, 7];
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!playing) {
      anim.stopAnimation();
      anim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 260, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 260, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [playing, anim]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 20 }} testID="voice-wave">
      {heights.map((h, i) => (
        <Animated.View
          key={i}
          style={{
            width: 3,
            height: h,
            borderRadius: 1.5,
            backgroundColor: color,
            opacity: 0.8,
            transform: [{ scaleY: anim.interpolate({ inputRange: [0, 1], outputRange: [1, i % 2 ? 0.45 : 1.35] }) }],
          }}
        />
      ))}
    </View>
  );
}

/** Voice row (screen 06): 64 high, avatar 36, name 15.5/700, desc 12.5/500, wave, 32 play button. */
export function VoiceCard({
  voice,
  selected,
  playing,
  onSelect,
  onPlay,
}: {
  voice: Voice;
  selected: boolean;
  playing: boolean;
  onSelect: () => void;
  onPlay: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={`voice-${voice.id}`}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={`${voice.name}, ${voice.description}`}
      onPress={onSelect}
      style={{
        height: 64,
        borderRadius: 18,
        backgroundColor: colors.surface,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? colors.primary : colors.border,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: selected ? 13 : 14,
        paddingRight: selected ? 9 : 10,
      }}
    >
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: voice.color, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 16.2, lineHeight: 20, fontFamily: BOLD, color: '#FFFFFF' }}>{voice.name[0]}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: 12, gap: 1 }}>
        <Text style={{ fontSize: 15.5, lineHeight: 20, fontFamily: BOLD, color: colors.text }}>{voice.name}</Text>
        <Text style={{ fontSize: 12.5, lineHeight: 16, fontFamily: 'PlusJakartaSans-Medium', color: colors.text2 }}>{voice.description}</Text>
      </View>
      <Wave color={voice.color} playing={playing} />
      <Pressable
        testID={`voice-${voice.id}-play`}
        accessibilityRole="button"
        accessibilityLabel={`${voice.name} ki awaaz sunein`}
        onPress={onPlay}
        hitSlop={6}
        style={{
          marginLeft: 23,
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: selected ? colors.primary : colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Svg width={32} height={32} viewBox="312 428 32 32">
          {playing ? (
            <Path d="M323 438h3.2v12H323zM329.8 438h3.2v12h-3.2z" fill={selected ? colors.onPrimary : colors.primary} />
          ) : (
            <Path d="M324 437v14l11-7z" fill={selected ? colors.onPrimary : colors.primary} />
          )}
        </Svg>
      </Pressable>
    </Pressable>
  );
}

/** One wake-word take (screen 07): 44 circle + label below. */
export function TakeStep({ index, state }: { index: number; state: TakeState }) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (state !== 'listening') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [state, pulse]);

  const labelColor = state === 'done' ? colors.success : state === 'listening' ? colors.accent : colors.text3;
  return (
    <View style={{ width: 88, alignItems: 'center' }} testID={`take-${index + 1}`} accessibilityLabel={`Take ${index + 1}: ${TAKE_LABELS[state]}`}>
      <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
        {state === 'listening' ? (
          <Animated.View
            style={{
              position: 'absolute',
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: colors.accentSoft,
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }],
            }}
          />
        ) : null}
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: state === 'done' ? colors.success : state === 'listening' ? colors.accent : colors.surface,
            borderWidth: state === 'waiting' ? 1.5 : 0,
            borderColor: colors.border,
          }}
        >
          {state === 'done' ? <Icon name="check" size={22} color="#FFFFFF" strokeWidth={2.6} /> : null}
          {state === 'listening' ? <Icon name="mic" size={22} color="#FFFFFF" strokeWidth={2.2} /> : null}
          {state === 'waiting' ? <Text style={{ fontSize: 16, lineHeight: 20, fontFamily: BOLD, color: colors.text3 }}>{index + 1}</Text> : null}
        </View>
      </View>
      <Text style={{ marginTop: 10, fontSize: 12.5, lineHeight: 16, fontFamily: state === 'waiting' ? SEMI : BOLD, color: labelColor }}>
        {TAKE_LABELS[state]}
      </Text>
    </View>
  );
}

export const fonts = { SEMI, BOLD, XBOLD };
