import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, ScrollView } from 'react-native';

import { Button, Text } from '../../src/components';
import { PermissionCard, ScreenBackground, TopBar, fonts } from '../../src/components/onboarding';
import { textTop, useDesignFrame } from '../../src/layout';
import {
  PERMISSIONS,
  allowedLabel,
  checkAll,
  emptyPermissions,
  openAppSettings,
  requestAllRuntime,
  requestPermission,
  type PermissionKey,
  type PermissionMap,
} from '../../src/onboarding';
import { useTheme } from '../../src/theme';

/** Screen 05: why each permission is needed (Roman Urdu), per-row Allow, and "Sab allow karein". */
export default function Permissions() {
  const router = useRouter();
  const { colors } = useTheme();
  const f = useDesignFrame();
  const [perms, setPerms] = useState<PermissionMap>(emptyPermissions);
  const [askedAll, setAskedAll] = useState(false);

  const refresh = useCallback(() => {
    checkAll()
      .then(setPerms)
      .catch(() => undefined);
  }, []);

  // Re-check when the screen opens and when the user comes back from Android settings.
  useFocusEffect(
    useCallback(() => {
      refresh();
      const sub = AppState.addEventListener('change', s => s === 'active' && refresh());
      return () => sub.remove();
    }, [refresh]),
  );

  const onRow = async (key: PermissionKey) => {
    if (perms[key] === 'blocked') {
      await openAppSettings();
      return;
    }
    const status = await requestPermission(key);
    setPerms(p => ({ ...p, [key]: key === 'accessibility' ? p[key] : status }));
  };

  const runtimeDone = PERMISSIONS.filter(p => p.key !== 'accessibility').every(p => perms[p.key] === 'granted');
  const canContinue = askedAll || runtimeDone;

  const onFooter = async () => {
    if (canContinue) {
      router.push('/name-voice');
      return;
    }
    const next = await requestAllRuntime(perms);
    setPerms(next);
    setAskedAll(true);
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/intro'));
  const listTop = f.y(236) - 2;
  const footerTop = f.y(textTop(716, 12.5, 17));

  return (
    <ScreenBackground>
      <TopBar title="Ijazatein" onBack={back} top={f.y(52)} />
      <Text
        accessibilityRole="header"
        style={{ position: 'absolute', left: 24, right: 24, top: f.y(textTop(142, 26, 34)), fontSize: 26, lineHeight: 34, fontFamily: fonts.XBOLD, color: colors.text }}
      >
        Kuch ijazatein chahiye
      </Text>
      <Text style={{ position: 'absolute', left: 24, right: 24, top: f.y(textTop(182, 14.5, 20)), fontSize: 14.5, lineHeight: 20, color: colors.text2 }}>
        Har ijazat sirf usi kaam ke liye hai. Aap kabhi bhi Settings se band kar sakte hain.
      </Text>

      <ScrollView
        style={{ position: 'absolute', left: 0, right: 0, top: listTop, height: footerTop - listTop - 8 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 2, paddingBottom: 10, gap: 8 }}
        showsVerticalScrollIndicator={false}
        testID="perm-list"
      >
        {PERMISSIONS.map(p => (
          <PermissionCard key={p.key} item={p} status={perms[p.key]} onPress={() => onRow(p.key)} />
        ))}
      </ScrollView>

      <Text
        testID="perm-progress"
        style={{ position: 'absolute', left: 0, right: 0, top: footerTop, textAlign: 'center', fontSize: 12.5, lineHeight: 17, fontFamily: fonts.SEMI, color: colors.text3 }}
      >
        {allowedLabel(perms)}
      </Text>
      <Button
        testID="btn-allow-all"
        label={canContinue ? 'Aage' : 'Sab allow karein'}
        onPress={onFooter}
        style={{ position: 'absolute', left: 20, right: 20, top: f.y(728) }}
      />
    </ScreenBackground>
  );
}
