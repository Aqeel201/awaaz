import { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, View } from 'react-native';

import { AwaazActions, type AwaazActionsApi } from '../../modules/awaaz-actions';
import { AwaazWake, type AwaazWakeApi } from '../../modules/awaaz-wake';
import { Icon, Text, type IconName } from '../components';
import { fonts } from '../components/onboarding';
import { useTheme } from '../theme';
import { BG_TEXT, makerLabel, needsAutostart, onOff, readBackgroundStatus, type BackgroundStatus } from './background';

/**
 * Settings section "APP BAND HO TAB" (v0.2.1): Display over other apps, battery optimization,
 * the phone maker's Autostart screen, and an honest note about Force stop. Statuses refresh when
 * the user comes back from Android's settings.
 */
export function BackgroundCard({ card, wake = AwaazWake, actions = AwaazActions }: { card: object; wake?: AwaazWakeApi | null; actions?: AwaazActionsApi | null }) {
  const { colors } = useTheme();
  const [st, setSt] = useState<BackgroundStatus>(() => readBackgroundStatus(wake, actions));
  const refresh = useCallback(() => setSt(readBackgroundStatus(wake, actions)), [wake, actions]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const maker = makerLabel(st.maker);
  const showAutostart = needsAutostart(st.maker);

  return (
    <>
      <Text testID="bg-intro" style={{ marginHorizontal: 24, marginBottom: 10, fontSize: 12.5, lineHeight: 18, color: colors.text2 }}>
        {BG_TEXT.intro}
      </Text>
      <View style={card}>
        <NoteRow icon="bubble" label="Display over other apps" value={onOff(st.overlay)} note={BG_TEXT.overlay} testID="row-overlay" onPress={actions?.openOverlaySettings ? () => actions.openOverlaySettings!() : undefined} />
        <NoteRow icon="access" label="Accessibility" value={onOff(st.accessibility)} note={BG_TEXT.accessibility} testID="row-bg-accessibility" divider />
        <NoteRow icon="shield" label="Battery optimization se bahar" value={onOff(st.battery, 'Ho gaya', 'Nahi')} note={BG_TEXT.battery} testID="row-battery" divider onPress={wake?.requestBatteryExemption ? () => wake.requestBatteryExemption!() : undefined} />
        {showAutostart ? (
          <NoteRow icon="refresh" label={`Autostart (${maker})`} note={BG_TEXT.autostart(maker)} testID="row-autostart" divider onPress={wake?.openAutostartSettings ? () => wake.openAutostartSettings!() : undefined} />
        ) : null}
        <NoteRow icon="info" label="Force stop ke baad" note={BG_TEXT.forceStop} testID="row-force-stop" divider />
        <NoteRow icon="lock" label="Call / message" note={BG_TEXT.confirm} testID="row-bg-confirm" divider />
      </View>
    </>
  );
}

function NoteRow({ icon, label, value, note, onPress, divider, testID }: { icon: IconName; label: string; value?: string; note: string; onPress?: () => void; divider?: boolean; testID?: string }) {
  const { colors } = useTheme();
  return (
    <>
      {divider ? <View style={{ height: 1, marginLeft: 52, marginRight: 16, backgroundColor: colors.border }} /> : null}
      <Pressable testID={testID} accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 16, paddingRight: 18, paddingVertical: 12, opacity: pressed ? 0.7 : 1 })}>
        <Icon name={icon} size={24} color={colors.text2} />
        <View style={{ flex: 1, marginLeft: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 15.5, lineHeight: 20, fontFamily: fonts.BOLD, color: colors.text }}>
              {label}
            </Text>
            {value ? (
              <Text testID={testID ? `${testID}-value` : undefined} numberOfLines={1} style={{ maxWidth: 130, fontSize: 14, lineHeight: 18, fontFamily: fonts.SEMI, color: colors.text3, marginRight: onPress ? 8 : 0 }}>
                {value}
              </Text>
            ) : null}
            {onPress ? <Icon name="chevron" size={18} color={colors.text3} /> : null}
          </View>
          <Text style={{ marginTop: 4, fontSize: 12.5, lineHeight: 18, color: colors.text2 }}>{note}</Text>
        </View>
      </Pressable>
    </>
  );
}
