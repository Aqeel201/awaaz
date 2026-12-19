import { useRouter } from 'expo-router';
import { useReducer } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Icon, Orb, Text } from '../../src/components';
import { ScreenBackground, TakeStep, TopBar, fonts } from '../../src/components/onboarding';
import { textTop, useDesignFrame } from '../../src/layout';
import { initialTraining, isTrainingComplete, takeStates, trainingReducer, useOnboarding, wakePhrase } from '../../src/onboarding';
import { useTheme } from '../../src/theme';

/**
 * Screen 07 (Step 2 / 2): say the wake phrase three times.
 * Day 2 = UI. The on-device wake-word model (openWakeWord) is wired in on Day 7;
 * until then a tap on the orb counts as one take.
 */
export default function WakeTraining() {
  const router = useRouter();
  const { colors } = useTheme();
  const f = useDesignFrame();
  const ob = useOnboarding();
  const [training, dispatch] = useReducer(trainingReducer, initialTraining);
  const complete = isTrainingComplete(training);
  const steps = takeStates(training);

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
        accessibilityLabel={complete ? 'Training mukammal' : `${wakePhrase(ob.name)} boliye`}
        disabled={complete}
        onPress={() => dispatch({ type: 'heard' })}
        style={{ position: 'absolute', left: f.x(195) - orbSize / 2, top: f.y(370) - orbSize / 2, width: orbSize, height: orbSize }}
      >
        <Orb state={complete ? 'done' : 'listening'} size={orbSize} />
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
        <Icon name="info" size={22} color={colors.text2} strokeWidth={1.8} />
        <Text style={{ fontSize: 13.5, lineHeight: 18, fontFamily: fonts.SEMI, color: colors.text2 }}>Khamosh jagah par behtar seekhta hai</Text>
      </View>

      <Button
        testID="btn-retry"
        variant="secondary"
        icon="refresh"
        label="Dobara"
        onPress={() => dispatch({ type: 'retry' })}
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
