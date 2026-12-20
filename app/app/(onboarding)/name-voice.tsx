import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Icon, Text } from '../../src/components';
import { ScreenBackground, TopBar, VoiceCard, fonts } from '../../src/components/onboarding';
import { useDesignFrame } from '../../src/layout';
import { NAME_MAX, NAME_SUGGESTIONS, VOICES, cleanName, isValidName, useOnboarding, wakePhrase, type VoiceId } from '../../src/onboarding';
import { useTheme } from '../../src/theme';
import { FALLBACK_TTS_MESSAGE, NO_TTS_MESSAGE, openTtsSettings, playSample, stopSpeaking } from '../../src/voice/tts';

/** Safety stop for the preview animation after speech started, if the engine never reports the end. */
export const PREVIEW_MS = 9000;
/** Safety stop while the TTS fallback chain is still trying (it ends by itself well before this). */
export const TRY_TIMEOUT_MS = 20000;

/** Screen 06 (Step 1 / 2): name the assistant (wake phrase preview) and choose a voice. */
export default function NameVoice() {
  const router = useRouter();
  const { colors } = useTheme();
  const f = useDesignFrame();
  const insets = useSafeAreaInsets();
  const ob = useOnboarding();
  const [name, setName] = useState(ob.name);
  const [focused, setFocused] = useState(false);
  const [playing, setPlaying] = useState<VoiceId | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [ttsNote, setTtsNote] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playId = useRef(0);
  const input = useRef<TextInputInstance>(null);

  const clearTimers = () => {
    if (timer.current) clearTimeout(timer.current);
    if (startTimer.current) clearTimeout(startTimer.current);
  };
  useEffect(
    () => () => {
      clearTimers();
      stopSpeaking();
    },
    [],
  );

  const valid = isValidName(name);
  const onChange = (t: string) => setName(cleanName(t));

  const play = (id: VoiceId) => {
    clearTimers();
    const my = ++playId.current;
    if (playing === id) {
      setPlaying(null);
      stopSpeaking();
      return;
    }
    ob.setVoice(id);
    setPlaying(id);
    setTtsError(null);
    setTtsNote(null);
    const finish = () => {
      if (playId.current !== my) return;
      clearTimers();
      setPlaying(null);
    };
    // The chain in tts.ts tries the planned voice, then language-only fallbacks, then the engine default.
    startTimer.current = setTimeout(finish, TRY_TIMEOUT_MS);
    playSample(id, {
      onStart: info => {
        if (playId.current !== my) return;
        if (startTimer.current) clearTimeout(startTimer.current);
        timer.current = setTimeout(finish, PREVIEW_MS);
        if (info.fallback) setTtsNote(FALLBACK_TTS_MESSAGE);
      },
      onEnd: (outcome, _error, info) => {
        // Only when nothing could be spoken at all.
        if (outcome === 'error' && !info && playId.current === my) setTtsError(NO_TTS_MESSAGE);
        finish();
      },
    }).catch(() => {
      if (playId.current === my) setTtsError(NO_TTS_MESSAGE);
      finish();
    });
  };

  const next = () => {
    if (!valid) return;
    ob.setName(name.trim());
    router.push('/wake-training');
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/permissions'));
  const top = f.y(52);

  return (
    <ScreenBackground>
      <TopBar title="Step 1 / 2" onBack={back} top={top} />
      <ScrollView
        style={{ position: 'absolute', left: 0, right: 0, top: top + 40, bottom: 0 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 54 + 20 + Math.max(insets.bottom, 34) + 28 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        testID="name-voice-scroll"
      >
        {/* heading baseline 140 → 22 below the top bar; subheading baseline 166 */}
        <Text accessibilityRole="header" style={{ marginTop: 17, marginLeft: 4, fontSize: 26, lineHeight: 34, fontFamily: fonts.XBOLD, color: colors.text }}>
          Naam rakhiye
        </Text>
        <Text style={{ marginLeft: 4, fontSize: 14.5, lineHeight: 20, color: colors.text2 }}>Isi naam se aap bulayenge: “Hey ___”</Text>

        <Pressable
          onPress={() => input.current?.focus()}
          style={{
            marginTop: 14,
            height: 60,
            borderRadius: 18,
            backgroundColor: colors.surface,
            borderWidth: focused ? 1.5 : 1,
            borderColor: valid ? (focused ? colors.primary : colors.primary) : colors.danger,
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: 20,
            paddingRight: 16,
          }}
        >
          <TextInput
            ref={input}
            testID="name-input"
            value={name}
            onChangeText={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={NAME_MAX}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            selectionColor={colors.primary}
            cursorColor={colors.primary}
            placeholder="Naam likhiye"
            placeholderTextColor={colors.text3}
            accessibilityLabel="Assistant ka naam"
            style={{ flex: 1, fontSize: 20, fontFamily: fonts.BOLD, color: colors.text, padding: 0 }}
          />
          <Icon name="edit" size={20} color={colors.text3} strokeWidth={1.8} />
        </Pressable>

        <View style={{ marginTop: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {NAME_SUGGESTIONS.map(s => {
            const sel = name.trim().toLowerCase() === s.toLowerCase();
            return (
              <Pressable
                key={s}
                testID={`suggest-${s}`}
                accessibilityRole="button"
                accessibilityState={{ selected: sel }}
                onPress={() => setName(s)}
                style={{
                  height: 34,
                  borderRadius: 17,
                  paddingHorizontal: 14,
                  justifyContent: 'center',
                  backgroundColor: sel ? colors.primary : colors.surface,
                  borderWidth: sel ? 0 : 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ fontSize: 13, lineHeight: 17, fontFamily: fonts.SEMI, color: sel ? colors.onPrimary : colors.text }}>{s}</Text>
              </Pressable>
            );
          })}
        </View>

        <View
          testID="wake-preview"
          style={{ marginTop: 14, height: 46, borderRadius: 14, backgroundColor: colors.primarySoft, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, gap: 8 }}
        >
          <Icon name="sparkle" size={22} color={colors.onPrimarySoft} strokeWidth={1.8} />
          <Text style={{ fontSize: 14, lineHeight: 18, fontFamily: fonts.SEMI, color: colors.text2 }}>
            Wake phrase:{' '}
            <Text testID="wake-value" style={{ fontSize: 14, lineHeight: 18, fontFamily: fonts.XBOLD, color: colors.onPrimarySoft }}>
              “{wakePhrase(name)}”
            </Text>
          </Text>
        </View>
        {!valid ? (
          <Text testID="name-error" style={{ marginTop: 6, marginLeft: 4, fontSize: 12.5, lineHeight: 16, color: colors.danger }}>
            Kam az kam 2 huroof ka naam rakhiye
          </Text>
        ) : null}

        {/* voice heading baseline 396 = 42 below the preview box */}
        <Text style={{ marginTop: valid ? 23 : 1, marginLeft: 4, fontSize: 18, lineHeight: 24, fontFamily: fonts.XBOLD, color: colors.text }}>Awaaz chuniye</Text>
        <View style={{ marginTop: 10, gap: 10 }} accessibilityRole="radiogroup">
          {VOICES.map(v => (
            <VoiceCard key={v.id} voice={v} selected={ob.voice === v.id} playing={playing === v.id} onSelect={() => ob.setVoice(v.id)} onPlay={() => play(v.id)} />
          ))}
        </View>
        {ttsError ? (
          <Pressable testID="tts-error" accessibilityRole="button" onPress={() => openTtsSettings()} style={{ marginTop: 10, marginHorizontal: 4 }}>
            <Text style={{ fontSize: 12.5, lineHeight: 17, color: colors.danger }}>{ttsError}</Text>
            <Text style={{ marginTop: 2, fontSize: 12.5, lineHeight: 17, fontFamily: fonts.BOLD, color: colors.primary }}>TTS settings kholein →</Text>
          </Pressable>
        ) : ttsNote ? (
          <Pressable testID="tts-note" accessibilityRole="button" onPress={() => openTtsSettings()} style={{ marginTop: 10, marginHorizontal: 4 }}>
            <Text style={{ fontSize: 12.5, lineHeight: 17, color: colors.text2 }}>{ttsNote}</Text>
            <Text style={{ marginTop: 2, fontSize: 12.5, lineHeight: 17, fontFamily: fonts.BOLD, color: colors.primary }}>TTS settings kholein →</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <Button
        testID="btn-continue"
        label="Aage"
        disabled={!valid}
        onPress={next}
        style={{ position: 'absolute', left: 20, right: 20, top: f.y(728) }}
      />
    </ScreenBackground>
  );
}
