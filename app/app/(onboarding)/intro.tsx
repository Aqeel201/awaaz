import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';

import { Button, Icon, Orb, Text } from '../../src/components';
import { FloatChip, PageDots, ScreenBackground, fonts } from '../../src/components/onboarding';
import { textTop, useDesignFrame, type Frame } from '../../src/layout';
import { useTheme } from '../../src/theme';

export interface IntroPage {
  key: string;
  title: string;
  body: string;
  next: string;
}

/** Copy for screens 02–04, word for word from the design. */
export const INTRO_PAGES: IntroPage[] = [
  {
    key: 'speak',
    title: 'Bas boliye, kaam ho jayega',
    body: 'Call, WhatsApp, SMS, alarm, apps, YouTube aur Google — sab sirf aapki awaaz se. Ek bhi tap nahi.',
    next: 'Aage',
  },
  {
    key: 'language',
    title: 'Apni zubaan mein baat karein',
    body: 'Urdu, Roman Urdu, Hindi ya mix — “Bhai ko msg karo ke late ho jaunga” bhi samajh aata hai.',
    next: 'Aage',
  },
  {
    key: 'privacy',
    title: 'Aapka phone, aapka control',
    body: '“Hey Awaaz” phone par hi suna jata hai. Koi bhi message ya call se pehle hum aap se confirm karte hain.',
    next: 'Shuru karein',
  },
];

/** Orb centred on a design point with a given body radius. */
function OrbAt({ f, cx, cy, body, state }: { f: Frame; cx: number; cy: number; body: number; state: 'idle' | 'listening' }) {
  const size = 2 * body * 2.05 * f.k;
  return <Orb state={state} size={size} style={{ position: 'absolute', left: f.x(cx) - size / 2, top: f.y(cy) - size / 2 }} />;
}

function LangChip({ f, x, y, label, selected }: { f: Frame; x: number; y: number; label: string; selected?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      testID={`lang-chip-${label}`}
      style={{
        position: 'absolute',
        left: f.x(x),
        top: f.y(y),
        height: 40,
        borderRadius: 20,
        paddingLeft: selected ? 14 : 14,
        paddingRight: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: selected ? colors.primary : colors.surface,
        borderWidth: selected ? 0 : 1,
        borderColor: colors.border,
      }}
    >
      {selected ? <Icon name="globe" size={17} color={colors.onPrimary} strokeWidth={1.9} /> : null}
      <Text style={{ fontSize: 14, lineHeight: 18, fontFamily: fonts.SEMI, color: selected ? colors.onPrimary : colors.text }}>{label}</Text>
    </View>
  );
}

function Illustration({ page, f }: { page: number; f: Frame }) {
  const { colors } = useTheme();
  if (page === 0) {
    return (
      <>
        <OrbAt f={f} cx={195} cy={300} body={96} state="idle" />
        <FloatChip testID="float-chip-call" icon="phone" iconColor={colors.primary} iconBg={colors.primarySoft} label="“Ammi ko call lagao”" style={{ left: f.x(22), top: f.y(128) }} />
        <FloatChip testID="float-chip-alarm" icon="alarm" iconColor={colors.accent} iconBg={colors.accentSoft} label="“Subah 6 baje alarm”" style={{ left: f.x(150), top: f.y(430) }} />
      </>
    );
  }
  if (page === 1) {
    return (
      <>
        <OrbAt f={f} cx={195} cy={300} body={80} state="listening" />
        <LangChip f={f} x={22} y={118} label="Roman Urdu" selected />
        <LangChip f={f} x={278} y={128} label="Hindi" />
        <LangChip f={f} x={40} y={440} label="Urdu" />
        <LangChip f={f} x={236} y={452} label="English" />
      </>
    );
  }
  const halo = 150 * f.k;
  const inner = 104 * f.k;
  const shield = 112 * f.k;
  return (
    <>
      <View style={{ position: 'absolute', left: f.x(195) - halo, top: f.y(290) - halo, width: halo * 2, height: halo * 2, borderRadius: halo, backgroundColor: colors.primarySoft, opacity: 0.6 }} />
      <View style={{ position: 'absolute', left: f.x(195) - inner, top: f.y(290) - inner, width: inner * 2, height: inner * 2, borderRadius: inner, backgroundColor: colors.primarySoft }} />
      <View style={{ position: 'absolute', left: f.x(195) - shield / 2, top: f.y(286) - shield / 2 }} testID="icon-shield-hero">
        <Icon name="shield" size={shield} color={colors.primary} strokeWidth={1.5} />
      </View>
      <FloatChip testID="float-chip-ondevice" icon="lock" iconColor={colors.primary} iconBg={colors.primarySoft} label="Wake word phone par" style={{ left: f.x(28), top: f.y(120) }} />
      <FloatChip testID="float-chip-confirm" icon="check" iconColor={colors.success} iconBg={colors.successSoft} label="Bhejne se pehle poochein" style={{ left: f.x(120), top: f.y(440) }} />
    </>
  );
}

/** Screens 02–04: three swipeable intro pages with Skip, pager dots and Aage / Shuru karein. */
export default function Intro() {
  const router = useRouter();
  const { colors } = useTheme();
  const f = useDesignFrame();
  const { width } = useWindowDimensions();
  const pageWidth = width || 390;
  const scroller = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const last = page === INTRO_PAGES.length - 1;

  const finish = () => router.replace('/permissions');
  const goTo = (i: number) => {
    setPage(i);
    scroller.current?.scrollTo({ x: i * pageWidth, animated: true });
  };
  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    if (i !== page && i >= 0 && i < INTRO_PAGES.length) setPage(i);
  };

  return (
    <ScreenBackground>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        testID="intro-pager"
        style={{ flex: 1 }}
      >
        {INTRO_PAGES.map((p, i) => (
          <View key={p.key} style={{ width: pageWidth, flex: 1 }} testID={`intro-page-${i + 1}`}>
            <Illustration page={i} f={f} />
            <Text
              accessibilityRole="header"
              style={{ position: 'absolute', left: 28, right: 28, top: f.y(textTop(560, 30, 38)), fontSize: 30, lineHeight: 38, fontFamily: fonts.XBOLD, color: colors.text }}
            >
              {p.title}
            </Text>
            <Text style={{ position: 'absolute', left: 28, right: 28, top: f.y(textTop(642, 15.5, 24)), fontSize: 15.5, lineHeight: 24, color: colors.text2 }}>{p.body}</Text>
          </View>
        ))}
      </ScrollView>

      <Pressable testID="btn-skip" accessibilityRole="button" accessibilityLabel="Skip" onPress={finish} hitSlop={12} style={{ position: 'absolute', right: 24, top: f.y(textTop(82, 15, 20)) }}>
          <Text style={{ fontSize: 15, lineHeight: 20, fontFamily: fonts.BOLD, color: colors.text2 }}>Skip</Text>
      </Pressable>

      <View style={{ position: 'absolute', left: 28, top: f.y(742) }}>
        <PageDots count={INTRO_PAGES.length} index={page} />
      </View>
      <Button
        testID="btn-next"
        label={INTRO_PAGES[page].next}
        onPress={() => (last ? finish() : goTo(page + 1))}
        style={{ position: 'absolute', right: 28, top: f.y(722), height: 50, width: last ? 172 : 140, paddingHorizontal: 0 }}
      />
    </ScreenBackground>
  );
}
