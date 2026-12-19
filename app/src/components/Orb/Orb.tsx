import {
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  LinearGradient,
  Path,
  RadialGradient,
  Skia,
  TwoPointConicalGradient,
  vec,
} from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeProvider';
import type { ModeName } from '../../theme/tokens';
import {
  ORB_LABELS,
  ORB_RATIOS,
  THINK_DOTS,
  bodyRadius,
  fibonacciSphere,
  orbPalette,
  projectDots,
  voiceBars,
  type OrbState,
} from './orbGeometry';

export interface OrbProps {
  state?: OrbState;
  /** Defaults to the mode from ThemeProvider. */
  mode?: ModeName;
  /** Full width/height of the orb view in dp (body diameter is ~size / 2.05). */
  size?: number;
  /** Mic level 0..1 while listening (drives bar length). */
  level?: number;
  /** Turn animations off (screenshots, reduced motion). */
  animated?: boolean;
  /** Draw the soft halo behind the orb (off for the splash logo). */
  halo?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const DOT_COUNT = 160;
const BAR_COUNT = 80;
/** Dots are drawn in 4 opacity buckets so each bucket is one Skia path. */
const BUCKETS = [0.3, 0.45, 0.6, 0.75];

const SPHERE = fibonacciSphere(DOT_COUNT);

const CHECK_PATH = 'M5 12.5l4.5 4.5L19 7';
const WIFI_OFF_PATH =
  'M3 3l18 18M8.6 16.4a5 5 0 0 1 6.5-.3M5.2 12.9a10 10 0 0 1 4.6-2.6M18.8 12.9a10 10 0 0 0-2.4-1.7M2 8.8a15 15 0 0 1 4-2.6M22 8.8a15 15 0 0 0-11.5-3.9M12 20h.01';

/** One opacity bucket of the rotating dot-sphere, as a single Skia path. */
function useDotBucket(bucket: number, spin: SharedValue<number>, c: number, R: number) {
  return useDerivedValue(() => {
    const path = Skia.PathBuilder.Make();
    const dots = projectDots(SPHERE, spin.value, c, c, R);
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      let b = 0;
      if (d.opacity > 0.66) b = 3;
      else if (d.opacity > 0.52) b = 2;
      else if (d.opacity > 0.37) b = 1;
      if (b === bucket) path.addCircle(d.x, d.y, d.r);
    }
    return path.detach();
  });
}

export function Orb({ state = 'idle', mode, size = 220, level = 0.6, animated = true, halo = true, style, testID = 'orb' }: OrbProps) {
  const theme = useTheme();
  const activeMode = mode ?? theme.mode;
  const pal = orbPalette(state, activeMode);

  const c = size / 2;
  const R = bodyRadius(size);
  const center = vec(c, c);

  // ── animation drivers ─────────────────────────────────────────────
  const spin = useSharedValue(0); // dot-sphere rotation (radians)
  const phase = useSharedValue(0); // listening bars wave
  const think = useSharedValue(0); // thinking arcs rotation (radians)
  const breathe = useSharedValue(1); // body scale
  const badge = useSharedValue(state === 'done' || state === 'offline' ? 1 : 0);
  const levelSv = useSharedValue(level);

  useEffect(() => {
    levelSv.value = withTiming(level, { duration: 120 });
  }, [level, levelSv]);

  useEffect(() => {
    [spin, phase, think, breathe].forEach(v => cancelAnimation(v));
    if (!animated) {
      breathe.value = 1;
      badge.value = state === 'done' || state === 'offline' ? 1 : 0;
      return;
    }
    const linear = Easing.linear;
    const spinMs = state === 'thinking' ? 6000 : state === 'listening' ? 9000 : 16000;
    if (state !== 'offline') {
      spin.value = 0;
      spin.value = withRepeat(withTiming(Math.PI * 2, { duration: spinMs, easing: linear }), -1, false);
    }
    if (state === 'idle') {
      breathe.value = withRepeat(withTiming(1.035, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
    } else if (state === 'listening') {
      breathe.value = withRepeat(withTiming(1.05, { duration: 420, easing: Easing.inOut(Easing.sin) }), -1, true);
      phase.value = 0;
      phase.value = withRepeat(withTiming(Math.PI * 2, { duration: 1400, easing: linear }), -1, false);
    } else if (state === 'thinking') {
      breathe.value = withTiming(0.97, { duration: 300 });
      think.value = 0;
      think.value = withRepeat(withTiming(Math.PI * 2, { duration: 1600, easing: linear }), -1, false);
    } else {
      breathe.value = withTiming(1, { duration: 200 });
    }
    if (state === 'done' || state === 'offline') {
      badge.value = 0;
      badge.value = withSequence(withTiming(0, { duration: 60 }), withSpring(1, { damping: 11, stiffness: 180 }));
    } else {
      badge.value = withTiming(0, { duration: 150 });
    }
  }, [state, animated, spin, phase, think, breathe, badge]);

  // ── derived drawing data ─────────────────────────────────────────
  const bodyTransform = useDerivedValue(() => [{ scale: breathe.value }]);

  const dotPaths = [
    useDotBucket(0, spin, c, R),
    useDotBucket(1, spin, c, R),
    useDotBucket(2, spin, c, R),
    useDotBucket(3, spin, c, R),
  ];

  const barsPath = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make();
    if (state !== 'listening') return path.detach();
    const bars = voiceBars(BAR_COUNT, c, c, R, phase.value, levelSv.value);
    for (let i = 0; i < bars.length; i++) {
      path.moveTo(bars[i].x1, bars[i].y1);
      path.lineTo(bars[i].x2, bars[i].y2);
    }
    return path.detach();
  });

  const arc1Transform = useDerivedValue(() => [{ rotate: think.value }]);
  const arc2Transform = useDerivedValue(() => [{ rotate: (130 * Math.PI) / 180 - think.value * 0.7 }]);
  const badgeTransform = useDerivedValue(() => [{ scale: badge.value }]);

  const haloR = R * (state === 'listening' ? ORB_RATIOS.haloListening : ORB_RATIOS.haloIdle);
  const ringR = R * ORB_RATIOS.ring;
  const badgeR = R * ORB_RATIOS.badge;
  const iconScale = (badgeR * 2 * 0.57) / 24; // icon ≈ 0.57 of badge diameter, as in the design

  const thinkDots = useMemo(
    () =>
      THINK_DOTS.map(d => {
        const a = (d.angle * Math.PI) / 180;
        const dist = R * ORB_RATIOS.thinkDots;
        return { cx: c + Math.cos(a) * dist, cy: c + Math.sin(a) * dist, r: d.r * R, color: pal[d.color], opacity: d.opacity };
      }),
    [R, c, pal],
  );

  const arc1R = R * ORB_RATIOS.thinkArc1;
  const arc2R = R * ORB_RATIOS.thinkArc2;
  const arc1Circ = 2 * Math.PI * arc1R;
  const arc2Circ = 2 * Math.PI * arc2R;

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={ORB_LABELS[state]}
      accessibilityState={{ busy: state === 'thinking' || state === 'listening' }}
      style={[{ width: size, height: size }, style]}
    >
      <Canvas style={{ width: size, height: size }}>
        {/* halo */}
        {halo && (
        <Circle cx={c} cy={c} r={haloR}>
          <RadialGradient
            c={center}
            r={haloR}
            colors={[pal.mid + '4D', pal.mid + '4D', pal.deep + '1F', pal.deep + '00']}
            positions={[0, 0.45, 0.7, 1]}
          />
        </Circle>
        )}

        {/* ring */}
        <Circle cx={c} cy={c} r={ringR} style="stroke" strokeWidth={1.2} opacity={0.55}>
          <LinearGradient start={vec(c - ringR, c - ringR)} end={vec(c + ringR, c + ringR)} colors={[pal.deep, pal.mid, pal.light]} />
        </Circle>

        {/* listening: voice bars */}
        {state === 'listening' && (
          <Path path={barsPath} style="stroke" strokeWidth={3 * (R / 36)} strokeCap="round" opacity={0.9}>
            <LinearGradient start={vec(c - ringR, c - ringR)} end={vec(c + ringR, c + ringR)} colors={[pal.deep, pal.mid, pal.light]} />
          </Path>
        )}

        {/* thinking: two counter-rotating arcs + trailing dots */}
        {state === 'thinking' && (
          <>
            <Group origin={center} transform={arc1Transform}>
              <Circle cx={c} cy={c} r={arc1R} style="stroke" strokeWidth={4 * (R / 36)} color={pal.deep}>
                <DashPathEffect intervals={[arc1Circ * 0.255, arc1Circ * 0.745]} />
              </Circle>
            </Group>
            <Group origin={center} transform={arc2Transform}>
              <Circle cx={c} cy={c} r={arc2R} style="stroke" strokeWidth={3 * (R / 36)} strokeCap="round" color={pal.mid}>
                <DashPathEffect intervals={[arc2Circ * 0.0914, arc2Circ * 0.1856]} />
              </Circle>
            </Group>
            <Group origin={center} transform={arc1Transform}>
              {thinkDots.map((d, i) => (
                <Circle key={i} cx={d.cx} cy={d.cy} r={d.r} color={d.color} opacity={d.opacity} />
              ))}
            </Group>
          </>
        )}

        <Group origin={center} transform={bodyTransform}>
          {/* body */}
          <Circle cx={c} cy={c} r={R}>
            <TwoPointConicalGradient
              start={vec(c - 0.2 * R, c - 0.28 * R)}
              startR={0}
              end={center}
              endR={R}
              colors={[pal.light, pal.mid, pal.deep, pal.deep + 'D9']}
              positions={[0, 0.38, 0.82, 1]}
            />
          </Circle>
          {/* dot sphere */}
          {dotPaths.map((p, i) => (
            <Path key={i} path={p} color="#FFFFFF" opacity={BUCKETS[i]} />
          ))}
          {/* shine */}
          <Circle cx={c} cy={c} r={R}>
            <RadialGradient c={vec(c - 0.28 * R, c - 0.44 * R)} r={R * ORB_RATIOS.shine} colors={['#FFFFFFBF', '#FFFFFF00']} />
          </Circle>
          {/* rim */}
          <Circle cx={c} cy={c} r={R - 0.5} style="stroke" strokeWidth={1.2} color="#FFFFFF" opacity={0.5} />
        </Group>

        {/* done / offline badge */}
        {(state === 'done' || state === 'offline') && (
          <Group origin={center} transform={badgeTransform}>
            <Circle cx={c} cy={c} r={badgeR} color="#FFFFFF" opacity={0.95} />
            <Group transform={[{ translateX: c - 12 * iconScale }, { translateY: c - 12 * iconScale }, { scale: iconScale }]}>
              <Path
                path={state === 'done' ? CHECK_PATH : WIFI_OFF_PATH}
                style="stroke"
                strokeWidth={state === 'done' ? 3 : 2.4}
                strokeCap="round"
                strokeJoin="round"
                color={state === 'done' ? '#1FA463' : '#6B7976'}
              />
            </Group>
          </Group>
        )}
      </Canvas>
    </View>
  );
}

export default Orb;
