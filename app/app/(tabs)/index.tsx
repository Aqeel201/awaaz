import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Icon, ModeSwitch } from '../../src/components';
import { AppHeader, DText, DesignOrb, FloatCard, SuggestChip } from '../../src/components/main';
import { ScreenBackground } from '../../src/components/onboarding';
import { DEMO_ACTIONS, OWNER_NAME, setHeard, startLive, type DemoKind } from '../../src/flow/model';
import { useDesignFrame } from '../../src/layout';
import { wakePhrase, useOnboarding } from '../../src/onboarding';
import { useTheme } from '../../src/theme';

/** Screen 08: Awaaz home (idle). Tap the orb, the hint pill or a suggestion to start listening. */
export default function Home() {
  const router = useRouter();
  const f = useDesignFrame();
  const { colors } = useTheme();
  const { name } = useOnboarding(); // the assistant's name (wake phrase)

  /** No kind = real microphone (Day 4); a chip plays its demo phrase. */
  const listen = (kind?: DemoKind) => {
    startLive();
    if (kind) {
      // A suggestion chip runs its phrase through the real brain (no demo playback).
      setHeard(DEMO_ACTIONS[kind].phrase);
      router.push('/thinking');
      return;
    }
    router.push('/listening');
  };

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }} testID="home-screen">
        <AppHeader f={f} />
        <DText f={f} x={195} y={150} size={30} weight={800} color={colors.text} align="center" w={350} lh={38} testID="greeting-title">
          {`Salaam, ${OWNER_NAME}`}
        </DText>
        <DText f={f} x={195} y={178} size={15.5} weight={500} color={colors.text2} align="center" w={350} lh={22} testID="greeting-subtitle">
          Boliye, main haazir hoon
        </DText>

        <Pressable
          testID="home-orb"
          accessibilityRole="button"
          accessibilityLabel="Orb: bolne ke liye dabayein"
          onPress={() => listen()}
          style={{ position: 'absolute', left: f.x(195 - 140), top: f.y(372 - 140), width: f.x(280), height: 280 * f.ky, borderRadius: 140 * f.kx }}
        />
        <DesignOrb f={f} cx={195} cy={372} body={112} state="idle" testID="home-orb-art" />

        <Pressable testID="hint-pill" accessibilityRole="button" accessibilityLabel={`Tap karein ya “${wakePhrase(name)}” boliye`} onPress={() => listen()}>
          <FloatCard f={f} x={62.9} y={540} w={264.3} h={40} rx={20}>
            <View style={{ position: 'absolute', left: 14 * f.kx - 1, top: 10 * f.ky - 1 }}>
              <Icon name="mic" size={19} color={colors.accent} strokeWidth={2} />
            </View>
          </FloatCard>
          <DText f={f} x={102.9} y={565} size={13.5} weight={600} color={colors.text} testID="hint-label">
            {`Tap karein ya “${wakePhrase(name)}” boliye`}
          </DText>
        </Pressable>

        <DText f={f} x={20} y={620} size={12.5} weight={700} color={colors.text3} testID="suggest-heading">
          Aaj try karein
        </DText>
        <SuggestChip f={f} x={20} y={632} w={178.4} icon="phone" label="“Ammi ko call lagao”" testID="suggest-call" onPress={() => listen('call')} />
        <SuggestChip f={f} x={206.4} y={632} w={162.5} icon="cloud" label="“Kal ka mausam?”" testID="suggest-weather" onPress={() => listen('weather')} />

        <View style={{ position: 'absolute', left: f.x(20), top: f.y(682), width: f.x(350) }}>
          <ModeSwitch />
        </View>
      </View>
    </ScreenBackground>
  );
}
