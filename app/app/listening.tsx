import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text as RNText, View } from 'react-native';

import { Icon } from '../src/components';
import { AppHeader, DText, DesignOrb, FloatCard, RoundButton, WEIGHT } from '../src/components/main';
import { ScreenBackground } from '../src/components/onboarding';
import { getCurrentAction, isLive, setHeard, transcriptAt, words } from '../src/flow/model';
import { textTop, useDesignFrame } from '../src/layout';
import { useTheme } from '../src/theme';
import { useLiveSpeech } from '../src/voice/useLiveSpeech';

/** Delay between the demo words, and the pause after the last one before Awaaz starts thinking. */
export const WORD_MS = 380;
export const END_PAUSE_MS = 1100;
const WAVE = [5, 9, 13, 8, 4];

/**
 * Screen 09: Listening. Live transcript (dark = settled words, grey = the word still being heard),
 * orb with voice bars, "Haan ji, boliye…" pill, and Likhein / Rokein / Band controls.
 * A suggestion chip plays its demo phrase (Day 3); the orb listens for real (Day 4: Android speech
 * recognition, Urdu → Hindi → English).
 */
export default function Listening() {
  const router = useRouter();
  const f = useDesignFrame();
  const { colors } = useTheme();
  const live = useRef(isLive()).current;
  const speech = useLiveSpeech(live);
  const action = getCurrentAction();
  const total = live ? 0 : words(action.phrase).length;
  const [count, setCount] = useState(0);
  const done = useRef(false);

  const toThinking = () => {
    if (done.current) return;
    done.current = true;
    router.replace('/thinking');
  };

  useEffect(() => {
    if (live) {
      if (speech.final) {
        setHeard(speech.final);
        toThinking();
      }
      return;
    }
    if (count < total) {
      const t = setTimeout(() => setCount(c => c + 1), WORD_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(toThinking, END_PAUSE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, total, speech.final]);

  const liveWords = words(speech.text);
  const { final, partial } = live
    ? { final: liveWords.slice(0, -1).join(' '), partial: liveWords.length ? `${liveWords[liveWords.length - 1]}…` : '' }
    : transcriptAt(action.phrase, count);
  const cancel = () => {
    done.current = true;
    router.canGoBack() ? router.back() : router.replace('/');
  };
  const level = live ? 0.35 + 0.5 * ((liveWords.length % 3) / 2) : 0.35 + 0.5 * ((count % 3) / 2);
  const stop = () => {
    if (!live) return toThinking();
    if (speech.error || !speech.text.trim()) return cancel();
    speech.finish();
  };

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }} testID="listening-screen">
        <AppHeader f={f} />

        <View testID="rec-dot" style={{ position: 'absolute', left: f.x(150.5), top: f.y(123.5), width: 9 * f.kx, height: 9 * f.kx, borderRadius: 5 * f.kx, backgroundColor: colors.danger }} />
        <DText f={f} x={165} y={133} size={13} weight={700} color={colors.danger} testID="live-text">
          Sun rahe hain
        </DText>

        <RNText
          testID="live-transcript"
          style={{
            position: 'absolute',
            left: f.x(30),
            width: f.x(330),
            top: f.y(textTop(172, 21, 30)),
            textAlign: 'center',
            fontSize: 21,
            lineHeight: 30,
            fontFamily: WEIGHT[700],
            color: colors.text,
            includeFontPadding: false,
          }}
        >
          {speech.error ? speech.error : final}
          {!speech.error && final && partial ? ' ' : ''}
          <RNText testID="transcript-partial" style={{ color: colors.text3 }}>
            {speech.error ? '' : partial}
          </RNText>
        </RNText>

        <DesignOrb f={f} cx={195} cy={400} body={104} state="listening" level={level} />

        <FloatCard f={f} x={111.5} y={578} w={167} h={40} rx={20} testID="listening-pill">
          {WAVE.map((h, i) => (
            <View key={i} style={{ position: 'absolute', left: (16 + i * 5) * f.kx - 1, top: (20 - h / 2) * f.ky - 1, width: 3 * f.kx, height: h * f.ky, borderRadius: 1.5, backgroundColor: colors.accent }} />
          ))}
        </FloatCard>
        <DText f={f} x={159.5} y={603} size={14} weight={700} color={colors.text} testID="listening-label">
          Haan ji, boliye…
        </DText>

        <RoundButton f={f} cx={86} cy={726} r={26} icon="keyboard" iconSize={20} label="Likhein" testID="btn-keyboard" onPress={() => router.replace('/chat')} />
        <View testID="btn-stop-pulse" pointerEvents="none" style={{ position: 'absolute', left: f.x(195 - 42), top: f.y(726 - 42), width: 84 * f.kx, height: 84 * f.kx, borderRadius: 42 * f.kx, backgroundColor: colors.accentSoft }} />
        <Pressable
          testID="btn-stop"
          accessibilityRole="button"
          accessibilityLabel="Rokein"
          onPress={stop}
          style={{ position: 'absolute', left: f.x(195 - 34), top: f.y(726 - 34), width: 68 * f.kx, height: 68 * f.kx, borderRadius: 34 * f.kx, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="stop" size={24} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
        <RoundButton f={f} cx={304} cy={726} r={26} icon="x" iconSize={20} label="Band" testID="btn-cancel" onPress={cancel} />
        <DText f={f} x={86} y={792} size={12} weight={600} color={colors.text3} align="center" w={80}>
          Likhein
        </DText>
        <DText f={f} x={195} y={790} size={12} weight={700} color={colors.accent} align="center" w={80}>
          Rokein
        </DText>
        <DText f={f} x={304} y={792} size={12} weight={600} color={colors.text3} align="center" w={80}>
          Band
        </DText>
      </View>
    </ScreenBackground>
  );
}
