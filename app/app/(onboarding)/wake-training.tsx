import { useRouter } from 'expo-router';
import { useEffect, useReducer } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { Button, Icon, Orb, Text } from '../../src/components';
import { ScreenBackground, TakeStep, TopBar, fonts } from '../../src/components/onboarding';
import { textTop, useDesignFrame } from '../../src/layout';
import { initialTraining, isTrainingComplete, takeStates, trainingReducer, useOnboarding, wakePhrase } from '../../src/onboarding';
import { useTheme } from '../../src/theme';
import { useWakeTraining } from '../../src/voice/useWakeTraining';

/**
 * Screen 07 (Step 2 / 2): say the wake phrase three times.
 * Each take uses Android speech recognition (ur-PK → hi-IN → en-IN) and counts when the
 * name is roughly heard; the live transcript shows in the hint box. A tap on the orb starts
 * listening again. The always-on wake-word model (openWakeWord) arrives on Day 7.
 */
export default function WakeTraining() {
  const router = useRouter();
  const { colors } = useTheme();
  const f = useDesignFrame();
  const ob = useOnboarding();
  const [training, dispatch] = useReducer(trainingReducer, initialTraining);
  const complete = isTrainingComplete(training);
  const steps = takeStates(training);
  const phrase = wakePhrase(ob.name);
  const listen = useWakeTraining({ name: ob.name, phrase, active: !complete, onTake: () => dispatch({ type: 'heard' }) });
  const { start, stop } = listen;

  // Start listening for the first take as soon as the screen opens.
  useEffect(() => {
    start();
    return () => stop();
  }, [start, stop]);

  const onOrb = () => {
    if (listen.status === 'denied') {
      Linking.openSettings().catch(() => undefined);
      return;
    }
    start();
  };
  const retry = () => {
    stop();
    dispatch({ type: 'retry' });
    setTimeout(start, 300);
  };
  const listening = listen.status === 'listening' || listen.status === 'starting';
  const hint = complete ? 'Teeno takes ho gayin ✓' : listen.transcript ? `“${listen.transcript}”` : listen.message;

  const finish = () => {
    ob.setWakeTrained(complete);
    ob.complete();
    router.replace('/');
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/name-voice'));

  const body = 92;
  const orbSize = 2 * body * 2.05 * f.k;
  const stepY = f.y(560);
  const centres = [52, 195, 338].map(f.x);

  return (
    <ScreenBackground>
      <TopBar title="Step 2 / 2" onBack={back} top={f.y(52)} />
      <Text
        accessibilityRole="header"
        style={{ position: 'absolute', left: 20, right: 20, top: f.y(textTop(142, 26, 34)), textAlign: 'center', fontSize: 26, lineHeight: 34, fontFamily: fonts.XBOLD, color: colors.text }}
      >
        Teen baar boliye
      </Text>
      <Text
        testID="wake-phrase"
        style={{ position: 'absolute', left: 20, right: 20, top: f.y(textTop(172, 22, 28)), textAlign: 'center', fontSize: 22, lineHeight: 28, fontFamily: fonts.XBOLD, color: colors.accent }}
      >
        “{wakePhrase(ob.name)}”
      </Text>
      <Text style={{ position: 'absolute', left: 20, right: 20, top: f.y(textTop(198, 14, 20)), textAlign: 'center', fontSize: 14, lineHeight: 20, color: colors.text2 }}>
        {complete ? 'Shabaash! Ab aap ki awaaz pehchan li gayi' : 'Normal awaaz mein, jaise roz bolenge'}
      </Text>

      <Pressable
        testID="training-orb"
        accessibilityRole="button"
        accessibilityLabel={complete ? 'Training mukammal' : listening ? 'Sun rahe hain' : `Orb dabayein aur ${phrase} boliye`}
        disabled={complete}
        onPress={onOrb}
        style={{ position: 'absolute', left: f.x(195) - orbSize / 2, top: f.y(370) - orbSize / 2, width: orbSize, height: orbSize }}
      >
        <Orb state={complete ? 'done' : listening ? 'listening' : 'idle'} size={orbSize} />
      </Pressable>

      {/* connectors between the three takes */}
      {[0, 1].map(i => (
        <View
          key={i}
          testID={`take-connector-${i + 1}`}
          style={{
            position: 'absolute',
            left: centres[i] + 30,
            width: centres[i + 1] - centres[i] - 60,
            top: stepY - 1.5,
            height: 3,
            borderRadius: 1.5,
            backgroundColor: i < training.done ? colors.success : colors.border,
          }}
        />
      ))}
      {steps.map((s, i) => (
        <View key={i} style={{ position: 'absolute', left: centres[i] - 44, top: stepY - 26 }}>
          <TakeStep index={i} state={s} />
        </View>
      ))}

      <View
        style={{
          position: 'absolute',
          left: 20,
          right: 20,
          top: f.y(636),
          height: 52,
          borderRadius: 16,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 16,
          gap: 10,
        }}
      >
        <Icon name={listening ? 'mic' : 'info'} size={22} color={listening ? colors.accent : colors.text2} strokeWidth={1.8} />
        <Text testID="live-transcript" numberOfLines={2} style={{ flex: 1, paddingRight: 12, fontSize: 13.5, lineHeight: 18, fontFamily: fonts.SEMI, color: colors.text2 }}>
          {hint}
        </Text>
      </View>

      <Button
        testID="btn-retry"
        variant="secondary"
        icon="refresh"
        label="Dobara"
        onPress={retry}
        style={{ position: 'absolute', left: 20, top: f.y(728), width: 120 * f.kx, paddingHorizontal: 0 }}
      />
      <Button
        testID="btn-continue"
        label="Aage"
        onPress={finish}
        style={{ position: 'absolute', left: 20 + 130 * f.kx, right: 20, top: f.y(728), paddingHorizontal: 0 }}
      />
    </ScreenBackground>
  );
}
