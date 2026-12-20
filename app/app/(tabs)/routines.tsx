import { Alert, Pressable, ScrollView, View } from 'react-native';

import { Icon, Text } from '../../src/components';
import { DText, RoundButton, WEIGHT } from '../../src/components/main';
import { ScreenBackground } from '../../src/components/onboarding';
import { useDesignFrame } from '../../src/layout';
import { ROUTINES, useRoutines, type Routine } from '../../src/routines/model';
import { useTheme } from '../../src/theme';

/** Tile + icon colours per routine tone. Light from the design; dark derived (tone at ~16% over the dark surface). */
export function toneColors(tone: Routine['tone'], scheme: 'light' | 'dark', c: { primary: string; primarySoft: string; accent: string; accentSoft: string; amber: string }) {
  const light = { amber: ['#FFF2DC', '#FFB547'], teal: [c.primarySoft, c.primary], violet: ['#EEE7FF', '#8B5CF6'], coral: [c.accentSoft, c.accent] } as const;
  const dark = { amber: ['#3A2F18', '#FFC56B'], teal: [c.primarySoft, c.primary], violet: ['#2A2347', '#A78BFA'], coral: [c.accentSoft, c.accent] } as const;
  const [bg, fg] = (scheme === 'dark' ? dark : light)[tone];
  return { bg, fg };
}

/** Screen 15: Routines. One phrase, several steps; each routine has an on/off switch. */
export default function Routines() {
  const f = useDesignFrame();
  const { colors, scheme } = useTheme();
  const { state, toggle } = useRoutines();
  const soon = () => Alert.alert('Naya routine', 'Apna routine banana Din 11 (Routines) mein aayega. Abhi in 4 ko on/off kar sakte hain.');

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }} testID="routines-screen">
        <DText f={f} x={20} y={80} size={28} weight={800} color={colors.text} lh={34} testID="title">
          Routines
        </DText>
        <RoundButton f={f} cx={354} cy={70} r={20} icon="plus" iconSize={20} label="Naya routine" testID="btn-add" onPress={soon} />
        <DText f={f} x={20} y={124} size={14.5} weight={500} color={colors.text2} testID="subheading">
          Ek jumla, kai kaam
        </DText>

        <ScrollView style={{ position: 'absolute', left: 0, right: 0, top: f.y(142), bottom: 0 }} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
          {ROUTINES.map(r => {
            const on = state[r.id];
            const t = toneColors(r.tone, scheme, colors);
            return (
              <View key={r.id} testID={`routine-${r.id}`} style={{ marginHorizontal: 20, marginBottom: 10, height: 120, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
                <View style={{ position: 'absolute', left: 13, top: 15, width: 44, height: 44, borderRadius: 14, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={r.icon} size={22} color={t.fg} strokeWidth={1.9} />
                </View>
                <Text numberOfLines={1} style={{ position: 'absolute', left: 69, right: 76, top: 14, fontSize: 15.5, lineHeight: 22, fontFamily: WEIGHT[700], color: colors.text, includeFontPadding: false }}>
                  {r.title}
                </Text>
                <View style={{ position: 'absolute', left: 69, top: 42, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="mic" size={14} color={colors.text3} strokeWidth={2} />
                  <Text style={{ fontSize: 12.5, lineHeight: 17, fontFamily: WEIGHT[600], color: colors.text2, includeFontPadding: false }}>{r.trigger}</Text>
                </View>
                <Pressable
                  testID={`toggle-${r.id}`}
                  accessibilityRole="switch"
                  accessibilityLabel={r.title}
                  accessibilityState={{ checked: on }}
                  onPress={() => toggle(r.id)}
                  hitSlop={8}
                  style={{ position: 'absolute', left: 289, top: 23, width: 46, height: 28, borderRadius: 14, backgroundColor: on ? colors.primary : colors.surface2, borderWidth: on ? 0 : 1, borderColor: colors.border }}
                >
                  <View style={{ position: 'absolute', top: on ? 3 : 2, left: on ? 21 : 2, width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', borderWidth: on ? 0 : 1, borderColor: colors.border }} />
                </Pressable>
                <View style={{ position: 'absolute', left: 13, top: 73, flexDirection: 'row', gap: 6 }}>
                  {r.steps.map((s, i) => (
                    <View key={i} testID={`step-${r.id}-${i + 1}`} style={{ height: 30, paddingHorizontal: 14, borderRadius: 15, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
                      <Text style={{ fontSize: 12, lineHeight: 16, fontFamily: WEIGHT[600], color: colors.text2, includeFontPadding: false }}>{s}</Text>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
          <Pressable testID="new-routine" accessibilityRole="button" accessibilityLabel="Naya routine banaiye" onPress={soon} style={{ marginHorizontal: 20, height: 46, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Icon name="plus" size={20} color={colors.primary} strokeWidth={2.2} />
            <Text style={{ fontSize: 14, lineHeight: 20, fontFamily: WEIGHT[700], color: colors.primary, includeFontPadding: false }}>Naya routine banaiye</Text>
          </Pressable>
        </ScrollView>
      </View>
    </ScreenBackground>
  );
}
