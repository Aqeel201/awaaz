import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Text, type IconName } from '../../src/components';
import { TopBar, fonts } from '../../src/components/onboarding';
import { VOICES, useOnboarding, wakePhrase } from '../../src/onboarding';
import { BackgroundCard } from '../../src/settings/BackgroundCard';
import { THEME_LABEL, initials, nextTheme, useBehaviourPrefs, type BehaviourPrefs } from '../../src/settings/prefs';
import { useTheme } from '../../src/theme';
import { ensureNotificationPermission } from '../../src/wake/useWakeWord';
import { cardShadow } from '../../src/theme/tokens';
import { ABOUT_TEXT, PHASE_TEXT, RELEASES_URL, checkAndApplyUpdate, getAppInfo, type UpdateState } from '../../src/updates/updates';

/** Screen 17: Settings (light + dark), plus an "App" section with Check for updates and build info. */
export default function Settings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, scheme, preference, setPreference } = useTheme();
  const ob = useOnboarding();
  const { prefs, toggle } = useBehaviourPrefs();
  const [update, setUpdate] = useState<UpdateState>({ phase: 'idle' });
  const info = useMemo(getAppInfo, []);
  const voiceName = VOICES.find(v => v.id === ob.voice)?.name ?? 'Zara';
  const busy = update.phase === 'checking' || update.phase === 'downloading' || update.phase === 'ready';

  const onToggleWake = async () => {
    if (!prefs.wakeWord) await ensureNotificationPermission(); // the "Awaaz sun rahi hai" notification needs it on Android 13+
    toggle('wakeWord');
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const onCheck = () => {
    if (busy) return;
    checkAndApplyUpdate(setUpdate);
  };

  const card = { marginHorizontal: 20, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, boxShadow: cardShadow[scheme], overflow: 'hidden' as const };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }} testID="settings-screen">
      <TopBar title="Settings" onBack={back} top={insets.top + 8} />
      <ScrollView style={{ flex: 1, marginTop: insets.top + 62 }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} showsVerticalScrollIndicator={false}>
        {/* Profile card */}
        <Pressable testID="row-profile" onPress={() => router.push('/name-voice')} style={[card, { height: 76, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 18 }]}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 19, lineHeight: 24, fontFamily: fonts.XBOLD, color: colors.onPrimary }}>{initials(ob.name)}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ fontSize: 17, lineHeight: 22, fontFamily: fonts.BOLD, color: colors.text }}>{ob.name}</Text>
            <Text style={{ fontSize: 13.5, lineHeight: 18, color: colors.text2 }}>{wakePhrase(ob.name)} · Roman Urdu</Text>
          </View>
          <Icon name="chevron" size={20} color={colors.text3} />
        </Pressable>

        <Section title="ASSISTANT" />
        <View style={card}>
          <Row icon="sparkle" label="Naam" value={ob.name} onPress={() => router.push('/name-voice')} testID="row-name" />
          <Row icon="volume" label="Awaaz (voice)" value={voiceName} onPress={() => router.push('/name-voice')} testID="row-voice" divider />
          <Row icon="mic" label="Wake phrase" value={wakePhrase(ob.name)} onPress={() => router.push('/wake-training')} testID="row-wake" divider />
          <Row icon="contacts" label="Contacts aur nicknames" onPress={() => router.push('/settings/contacts')} testID="row-contacts" divider />
          <Row icon="globe" label="Zubaan" value="Roman Urdu" testID="row-language" divider />
        </View>

        <Section title="BEHAVIOUR" />
        <View style={card}>
          <ToggleRow icon="mic" label={`${wakePhrase(ob.name)} se jagayein`} k="wakeWord" prefs={prefs} toggle={toggle} onPress={onToggleWake} />
          <ToggleRow icon="shield" divider label="Bhejne se pehle poochein" k="confirmBeforeSend" prefs={prefs} toggle={toggle} />
          <ToggleRow icon="send" divider label="WhatsApp message khud bhejein" k="autoSendWhatsApp" prefs={prefs} toggle={toggle} />
          <ToggleRow icon="lock" label="Lock screen par chale" k="lockScreen" prefs={prefs} toggle={toggle} divider />
          <ToggleRow icon="bubble" label="Floating bubble" k="floatingBubble" prefs={prefs} toggle={toggle} divider />
        </View>

        <Section title="APP BAND HO TAB" />
        <BackgroundCard card={card} />

        <Section title="PRIVACY" />
        <View style={card}>
          <Row icon="history" label="History saaf karein" value="30 din" testID="row-history" />
          <Row icon="palette" label="Theme" value={THEME_LABEL[preference]} onPress={() => setPreference(nextTheme(preference))} testID="row-theme" divider />
        </View>

        <Section title="APP" />
        <View style={card}>
          <Pressable testID="btn-check-updates" accessibilityRole="button" onPress={onCheck} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 18, paddingVertical: 10 }}>
            <Icon name="refresh" size={24} color={colors.text2} />
            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={{ fontSize: 15.5, lineHeight: 20, fontFamily: fonts.BOLD, color: colors.text }}>Check for updates</Text>
              <Text testID="update-status" style={{ fontSize: 12.5, lineHeight: 17, color: update.phase === 'error' ? colors.danger : update.phase === 'uptodate' ? colors.success : colors.text2 }}>
                {PHASE_TEXT[update.phase]}
              </Text>
            </View>
            {busy ? <ActivityIndicator color={colors.primary} testID="update-spinner" /> : null}
          </Pressable>
          <Divider />
          <InfoLine label="Version" value={`${info.version} (versionCode ${info.versionCode})`} testID="info-version" />
          <InfoLine label="Runtime" value={info.runtimeVersion} testID="info-runtime" />
          <InfoLine label="Channel" value={info.channel} testID="info-channel" />
          <InfoLine label="Update ID" value={info.updateId} testID="info-update-id" last />
          <Divider />
          <Row icon="download" label="Naya APK (GitHub Releases)" onPress={() => Linking.openURL(RELEASES_URL)} testID="row-releases" />
        </View>
        <Text testID="about-text" style={{ marginTop: 14, marginHorizontal: 28, fontSize: 12.5, lineHeight: 18, color: colors.text3, textAlign: 'center' }}>
          {ABOUT_TEXT}
        </Text>
      </ScrollView>
    </View>
  );
}

function Section({ title }: { title: string }) {
  const { colors } = useTheme();
  return (
    <Text style={{ marginTop: 26, marginBottom: 10, marginLeft: 24, fontSize: 12, lineHeight: 16, letterSpacing: 1, fontFamily: fonts.BOLD, color: colors.text3 }}>{title}</Text>
  );
}

function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, marginLeft: 52, marginRight: 16, backgroundColor: colors.border }} />;
}

function Row({ icon, label, value, onPress, divider, testID }: { icon: IconName; label: string; value?: string; onPress?: () => void; divider?: boolean; testID?: string }) {
  const { colors } = useTheme();
  return (
    <>
      {divider ? <Divider /> : null}
      <Pressable testID={testID} accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 18, opacity: pressed ? 0.7 : 1 })}>
        <Icon name={icon} size={24} color={colors.text2} />
        <Text numberOfLines={1} style={{ flex: 1, marginLeft: 16, fontSize: 15.5, lineHeight: 20, fontFamily: fonts.BOLD, color: colors.text }}>
          {label}
        </Text>
        {value ? (
          <Text numberOfLines={1} style={{ maxWidth: 150, fontSize: 14, lineHeight: 18, fontFamily: fonts.SEMI, color: colors.text3, marginRight: onPress ? 8 : 0 }}>
            {value}
          </Text>
        ) : null}
        {onPress ? <Icon name="chevron" size={18} color={colors.text3} /> : null}
      </Pressable>
    </>
  );
}

function ToggleRow({ icon, label, k, prefs, toggle, divider, onPress }: { icon: IconName; label: string; k: keyof BehaviourPrefs; prefs: BehaviourPrefs; toggle: (k: keyof BehaviourPrefs) => void; divider?: boolean; onPress?: () => void }) {
  const { colors, isDark } = useTheme();
  const on = prefs[k];
  return (
    <>
      {divider ? <Divider /> : null}
      <Pressable testID={`toggle-${k}`} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress ?? (() => toggle(k))} style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 14 }}>
        <Icon name={icon} size={24} color={colors.text2} />
        <Text style={{ flex: 1, marginLeft: 16, fontSize: 15.5, lineHeight: 20, fontFamily: fonts.BOLD, color: colors.text }}>{label}</Text>
        <View style={{ width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: on ? colors.primary : isDark ? colors.surface2 : colors.surface2, borderWidth: on ? 0 : 1, borderColor: colors.border, alignItems: on ? 'flex-end' : 'flex-start' }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', marginTop: on ? 0 : -1 }} />
        </View>
      </Pressable>
    </>
  );
}

function InfoLine({ label, value, last, testID }: { label: string; value: string; last?: boolean; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', paddingLeft: 56, paddingRight: 18, paddingTop: 6, paddingBottom: last ? 12 : 0, gap: 10 }}>
      <Text style={{ width: 74, fontSize: 12.5, lineHeight: 17, fontFamily: fonts.SEMI, color: colors.text3 }}>{label}</Text>
      <Text testID={testID} selectable style={{ flex: 1, fontSize: 12.5, lineHeight: 17, fontFamily: fonts.SEMI, color: colors.text2 }}>
        {value}
      </Text>
    </View>
  );
}
