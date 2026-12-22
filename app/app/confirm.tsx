import { Redirect, useRouter } from 'expo-router';
import { Alert, Linking, Pressable, View } from 'react-native';

import { Button, Text } from '../src/components';
import { AppHeader, DIcon, DText, DesignOrb, WEIGHT, useTileColors } from '../src/components/main';
import { ScreenBackground } from '../src/components/onboarding';
import { clock12, getCurrentAction } from '../src/flow/model';
import { useDesignFrame } from '../src/layout';
import { useTheme } from '../src/theme';

/** Screen 11: confirm sheet. Nothing is sent or called before the user says yes ("Haan, bhej do" or by voice). */
export default function Confirm() {
  const router = useRouter();
  const f = useDesignFrame();
  const { colors } = useTheme();
  const tiles = useTileColors();
  const action = getCurrentAction();
  const c = action.confirm;
  if (!c) return <Redirect href="/" />;
  const cancel = () => router.replace('/');
  const soon = () => Alert.alert('Jald aa raha hai', 'Message ya contact badalna Din 5 (Actions) mein judega. Abhi “Haan” ya “Cancel” chunein.');
  const tile = tiles[c.tile];
  const ink = c.tile === 'teal' ? colors.onPrimary : '#FFFFFF';
  const time = clock12(new Date());

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }} testID="confirm-screen">
        <AppHeader f={f} />
        <DesignOrb f={f} cx={195} cy={220} body={64} state="idle" testID="orb-mini" />

        <Pressable testID="scrim" accessibilityLabel="Band karein" onPress={cancel} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#0B1110', opacity: 0.28 }} />

        {/* Sheet */}
        <View
          testID="confirm-sheet"
          style={{ position: 'absolute', left: 0, right: 0, top: f.y(330), bottom: 0, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: colors.surface }}
        />
        <View style={{ position: 'absolute', left: f.x(173), top: f.y(340), width: 44 * f.kx, height: 5, borderRadius: 2.5, backgroundColor: colors.border }} />

        <View style={{ position: 'absolute', left: f.x(24), top: f.y(364), width: 44 * f.kx, height: 44 * f.kx, borderRadius: 14, backgroundColor: tile }} />
        <DIcon f={f} x={35} y={375} scale={0.9167} name={c.tileIcon} color={ink} sw={1.9} />
        <DText f={f} x={80} y={382} size={16} weight={800} color={colors.text} testID="action-title">
          {c.title}
        </DText>
        <DText f={f} x={80} y={401} size={12.5} weight={500} color={colors.text2} testID="action-sub">
          {c.sub}
        </DText>

        <View testID="recipient" style={{ position: 'absolute', left: f.x(20), top: f.y(428), width: f.x(350), height: 64 * f.ky, borderRadius: 18, backgroundColor: colors.surface2 }} />
        <View style={{ position: 'absolute', left: f.x(34), top: f.y(440), width: 40 * f.kx, height: 40 * f.kx, borderRadius: 20 * f.kx, backgroundColor: c.recipient.color, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 18, lineHeight: 24, fontFamily: WEIGHT[700], color: '#FFFFFF', includeFontPadding: false }}>{c.recipient.initial}</Text>
        </View>
        <DText f={f} x={86} y={456} size={15.5} weight={700} color={colors.text} testID="recipient-name">
          {c.recipient.name}
        </DText>
        <DText f={f} x={86} y={475} size={12.5} weight={500} color={colors.text2} testID="recipient-number">
          {c.recipient.number}
        </DText>
        <Pressable testID="recipient-change" accessibilityRole="button" accessibilityLabel="Badlein" hitSlop={10} onPress={soon} style={{ position: 'absolute', left: f.x(292), width: f.x(60), top: f.y(448), height: 32 * f.ky }} />
        <DText f={f} x={352} y={466} size={13} weight={700} color={colors.primary} align="right" w={80}>
          Badlein
        </DText>

        {c.message ? (
          <>
            <View testID="message-preview" style={{ position: 'absolute', left: f.x(20), top: f.y(510), width: f.x(350), height: 76 * f.ky, borderRadius: 18, backgroundColor: colors.successSoft }} />
            <DText f={f} x={38} y={542} size={16} weight={600} color={colors.text} testID="message-text">
              {c.message}
            </DText>
            <DIcon f={f} x={282} y={557} scale={0.5833} name="check" color={colors.text3} sw={2.4} />
            <DText f={f} x={352} y={568} size={11.5} weight={600} color={colors.text3} align="right" w={80}>
              {time}
            </DText>
          </>
        ) : null}

        <DText f={f} x={24} y={630} size={26} weight={800} color={colors.text} lh={32} testID="question">
          {c.question}
        </DText>
        <DIcon f={f} x={22} y={644} scale={0.75} name="mic" color={colors.accent} sw={2} />
        <DText f={f} x={46} y={658} size={13.5} weight={600} color={colors.text2}>
          Ya bas “haan” ya “nahi” boliye
        </DText>

        <Button
          testID="btn-edit"
          label="Edit"
          icon="edit"
          variant="secondary"
          onPress={soon}
          style={{ position: 'absolute', left: f.x(20), top: f.y(682), width: f.x(110) }}
        />
        <Button
          testID="btn-send"
          label={c.sendLabel}
          icon={c.sendIcon}
          onPress={async () => {
            const url = action.openUrl;
            if (url) {
              try {
                await Linking.openURL(url);
              } catch {
                Alert.alert('Nahi khula', 'Ye app phone par nahi mili.');
                return;
              }
            }
            router.replace('/done');
          }}
          style={{ position: 'absolute', left: f.x(140), top: f.y(682), width: f.x(230) }}
        />
        <Pressable testID="btn-cancel" accessibilityRole="button" accessibilityLabel="Cancel" onPress={cancel} hitSlop={12} style={{ position: 'absolute', left: f.x(95), width: f.x(200), top: f.y(750), height: 32 * f.ky }} />
        <DText f={f} x={195} y={770} size={15} weight={700} color={colors.text2} align="center" w={200}>
          Cancel
        </DText>
      </View>
    </ScreenBackground>
  );
}
