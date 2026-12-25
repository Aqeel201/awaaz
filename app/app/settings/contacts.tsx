import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Text } from '../../src/components';
import { TopBar, fonts } from '../../src/components/onboarding';
import { ALIAS_GROUPS, nickKey, norm, type Nicknames, type PhoneContact } from '../../src/contacts/match';
import { syncContacts } from '../../src/contacts/phone';
import { loadCachedContacts, loadNicknames, removeNickname, setNickname } from '../../src/contacts/store';
import { useTheme } from '../../src/theme';
import { cardShadow } from '../../src/theme/tokens';

/**
 * Day 8: Contacts aur nicknames. Sync the phone's contacts, and teach Awaaz "Ammi", "Bhai"... once.
 * Not in the Figma file (added after the design), so it reuses the Settings cards and tokens.
 */
export default function ContactsSettings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useTheme();
  const [contacts, setContacts] = useState<PhoneContact[]>([]);
  const [nicks, setNicks] = useState<Nicknames>({});
  const [status, setStatus] = useState('Contacts abhi sync nahi hue');
  const [busy, setBusy] = useState(false);
  const [nick, setNick] = useState('');
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<PhoneContact | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([loadCachedContacts(), loadNicknames()]).then(([c, n]) => {
      if (!alive) return;
      setContacts(c);
      setNicks(n);
      if (c.length) setStatus(`${c.length} contacts yaad hain`);
    });
    return () => {
      alive = false;
    };
  }, []);

  const sync = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    const r = await syncContacts(true);
    if (r.ok) {
      setContacts(await loadCachedContacts());
      setStatus(`${r.count} contacts sync ho gaye`);
    } else {
      setStatus(r.reason === 'denied' ? 'Contacts ki ijazat nahi mili. Android Settings → Apps → Awaaz → Permissions se dein' : 'Contacts nahi parhe gaye, dobara koshish karein');
    }
    setBusy(false);
  }, [busy]);

  const matches = useMemo(() => {
    const q = norm(query);
    if (!q || chosen) return [];
    return contacts.filter(c => norm(c.name).includes(q)).slice(0, 5);
  }, [query, contacts, chosen]);

  const canSave = nickKey(nick).length > 0 && !!chosen;
  const save = async () => {
    if (!canSave || !chosen) return;
    setNicks(await setNickname(nick, chosen.id));
    setNick('');
    setQuery('');
    setChosen(null);
  };
  const nameOf = (id: string) => contacts.find(c => c.id === id)?.name ?? 'Contact nahi mila (dobara sync karein)';
  const back = () => (router.canGoBack() ? router.back() : router.replace('/settings'));
  const card = { marginHorizontal: 20, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, boxShadow: cardShadow[scheme], overflow: 'hidden' as const };
  const input = { height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, paddingHorizontal: 14, fontSize: 16, fontFamily: fonts.BOLD, color: colors.text } as const;
  const entries = Object.entries(nicks);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }} testID="contacts-screen">
      <TopBar title="Contacts aur nicknames" onBack={back} top={insets.top + 8} />
      <ScrollView style={{ flex: 1, marginTop: insets.top + 62 }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[card, { padding: 16 }]}>
          <Text style={{ fontSize: 14, lineHeight: 20, color: colors.text2 }}>
            “Ammi ko call lagao” tab hi seedha chalta hai jab Awaaz ko pata ho Ammi kaun hain. Contacts sync karein, aur zaroorat ho to apna nickname chunen.
          </Text>
          <Pressable testID="btn-sync" accessibilityRole="button" onPress={sync} style={{ marginTop: 14, height: 48, borderRadius: 24, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Icon name="refresh" size={20} color={colors.onPrimary} />}
            <Text style={{ fontSize: 15.5, lineHeight: 20, fontFamily: fonts.BOLD, color: colors.onPrimary }}>Contacts sync karein</Text>
          </Pressable>
          <Text testID="sync-status" style={{ marginTop: 10, fontSize: 13, lineHeight: 18, color: colors.text2 }}>
            {status}
          </Text>
        </View>

        <Text style={{ marginTop: 26, marginBottom: 10, marginLeft: 24, fontSize: 12, lineHeight: 16, letterSpacing: 1, fontFamily: fonts.BOLD, color: colors.text3 }}>NAYA NICKNAME</Text>
        <View style={[card, { padding: 16, gap: 10 }]}>
          <TextInput testID="nick-input" value={nick} onChangeText={setNick} placeholder="Nickname (jaise Ammi, Bhai)" placeholderTextColor={colors.text3} maxLength={30} autoCorrect={false} style={input} accessibilityLabel="Nickname" />
          <TextInput
            testID="contact-search"
            value={chosen ? chosen.name : query}
            onChangeText={t => {
              setChosen(null);
              setQuery(t);
            }}
            placeholder="Contact ka naam dhoondein"
            placeholderTextColor={colors.text3}
            autoCorrect={false}
            style={input}
            accessibilityLabel="Contact dhoondein"
          />
          {matches.map(c => (
            <Pressable key={c.id} testID={`match-${c.id}`} accessibilityRole="button" onPress={() => setChosen(c)} style={{ paddingVertical: 8 }}>
              <Text style={{ fontSize: 15, lineHeight: 20, fontFamily: fonts.BOLD, color: colors.text }}>{c.name}</Text>
              <Text style={{ fontSize: 12.5, lineHeight: 17, color: colors.text3 }}>{c.numbers[0]}</Text>
            </Pressable>
          ))}
          <Pressable testID="btn-save-nick" accessibilityRole="button" accessibilityState={{ disabled: !canSave }} disabled={!canSave} onPress={save} style={{ height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: canSave ? colors.primary : colors.surface2 }}>
            <Text style={{ fontSize: 15, lineHeight: 20, fontFamily: fonts.BOLD, color: canSave ? colors.onPrimary : colors.text3 }}>Nickname save karein</Text>
          </Pressable>
        </View>

        <Text style={{ marginTop: 26, marginBottom: 10, marginLeft: 24, fontSize: 12, lineHeight: 16, letterSpacing: 1, fontFamily: fonts.BOLD, color: colors.text3 }}>AAP KE NICKNAMES</Text>
        <View style={card}>
          {entries.length === 0 ? (
            <Text testID="nick-empty" style={{ padding: 16, fontSize: 14, lineHeight: 20, color: colors.text2 }}>
              Abhi koi nickname nahi. Bina nickname ke bhi “Ammi” jaise naam contacts ke “Ammi / Mummy / Mom” se mil jate hain.
            </Text>
          ) : (
            entries.map(([k, id], idx) => (
              <View key={k} testID={`nick-${k}`} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 58, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.border }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15.5, lineHeight: 20, fontFamily: fonts.BOLD, color: colors.text }}>{k}</Text>
                  <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: colors.text2 }}>
                    {nameOf(id)}
                  </Text>
                </View>
                <Pressable testID={`nick-remove-${k}`} accessibilityRole="button" accessibilityLabel={`${k} hatayein`} hitSlop={10} onPress={async () => setNicks(await removeNickname(k))}>
                  <Icon name="x" size={20} color={colors.text3} />
                </Pressable>
              </View>
            ))
          )}
        </View>
        <Text style={{ marginTop: 14, marginHorizontal: 28, fontSize: 12.5, lineHeight: 18, color: colors.text3, textAlign: 'center' }}>
          Awaaz yeh naam khud pehchanti hai: {ALIAS_GROUPS.slice(0, 3).map(g => g.slice(0, 3).join('/')).join(', ')} wagera.
        </Text>
      </ScrollView>
    </View>
  );
}
