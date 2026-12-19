import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { Orb, Text } from '../../src/components';
import { fonts } from '../../src/components/onboarding';
import { textTop, useDesignFrame } from '../../src/layout';
import { useOnboarding } from '../../src/onboarding';
import { splashGradient, useTheme } from '../../src/theme';

/** How long the splash stays before moving on (ms). */
export const SPLASH_MS = 1600;

/** Screen 01: logo mark (orb + two sound arcs), "awaaz", tagline, loader, languages. */
export default function Splash() {
  const router = useRouter();
  const { colors, scheme, isDark } = useTheme();
  const { done } = useOnboarding();
  const f = useDesignFrame();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: SPLASH_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    const t = setTimeout(() => router.replace(done ? '/' : '/intro'), SPLASH_MS);
    return () => clearTimeout(t);
  }, [done, progress, router]);

  const [top, bottom] = splashGradient[scheme];
  const logo = 260 * f.k; // logo box: 260 design units around the orb centre (179.3, 360)
  const arc = colors.primary;

  return (
    <View style={{ flex: 1 }} testID="splash">
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="spl" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={top} />
              <Stop offset="1" stopColor={bottom} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#spl)" />
        </Svg>
      </View>

      <View
        testID="logo-mark"
        style={{ position: 'absolute', left: f.x(179.3) - logo / 2, top: f.y(360) - logo / 2, width: logo, height: logo, alignItems: 'center', justifyContent: 'center' }}
      >
        <Orb size={2 * 62 * 2.05 * f.k} halo={false} state="idle" mode="madadgar" style={{ position: 'absolute' }} testID="logo-mark-orb" />
        <Svg width={logo} height={logo} viewBox="49.3 230 260 260" style={StyleSheet.absoluteFill}>
          <Path d="M245.3 308.5 A83.7 83.7 0 0 1 245.3 411.5" stroke={arc} strokeWidth={9.9} strokeLinecap="round" fill="none" opacity={0.95} />
          <Path d="M264.8 293.2 A108.5 108.5 0 0 1 264.8 426.8" stroke={arc} strokeWidth={9.9} strokeLinecap="round" fill="none" opacity={0.6} />
        </Svg>
      </View>

      <Text
        accessibilityRole="header"
        style={{ position: 'absolute', left: 0, right: 0, top: f.y(textTop(500, 46, 56)), textAlign: 'center', fontSize: 46, lineHeight: 56, fontFamily: fonts.XBOLD, color: colors.text }}
      >
        awaaz
      </Text>
      <Text style={{ position: 'absolute', left: 0, right: 0, top: f.y(textTop(534, 16, 22)), textAlign: 'center', fontSize: 16, lineHeight: 22, color: colors.text2 }}>
        Bas boliye. Baqi hum par.
      </Text>

      <View
        testID="loader"
        style={{ position: 'absolute', left: f.x(195) - 40, top: f.y(700), width: 80, height: 4, borderRadius: 2, backgroundColor: isDark ? colors.border : '#E8E1D6', overflow: 'hidden' }}
      >
        <Animated.View style={{ height: 4, borderRadius: 2, backgroundColor: colors.primary, width: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 80] }) }} />
      </View>

      <Text
        style={{ position: 'absolute', left: 0, right: 0, top: f.y(textTop(790, 12.5, 17)), textAlign: 'center', fontSize: 12.5, lineHeight: 17, fontFamily: fonts.SEMI, color: colors.text3 }}
      >
        Urdu · Roman Urdu · Hindi
      </Text>
    </View>
  );
}
