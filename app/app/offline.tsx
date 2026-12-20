import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { Button } from '../src/components';
import { AppHeader, DIcon, DText, DesignOrb, FloatCard } from '../src/components/main';
import { ScreenBackground } from '../src/components/onboarding';
import { isOnline } from '../src/flow/model';
import { useDesignFrame } from '../src/layout';
import { useTheme } from '../src/theme';

const CAPS = [
  { id: 'phone', icon: 'phone', label: 'Call lagana', y: 564 },
  { id: 'alarm', icon: 'alarm', label: 'Alarm aur reminder', y: 604 },
  { id: 'open', icon: 'open', label: 'Apps kholna', y: 644 },
] as const;

/** Opens Android's Wi-Fi settings (falls back to the general settings). */
export async function openWifiSettings(): Promise<void> {
  try {
    await Linking.sendIntent('android.settings.WIFI_SETTINGS');
  } catch {
    await Linking.openSettings().catch(() => undefined);
  }
}

/** Screen 19: no internet. Says what still works offline (call, alarm, open apps) and offers retry. */
export default function Offline() {
  const router = useRouter();
  const f = useDesignFrame();
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [still, setStill] = useState(false);

  const retry = async () => {
    if (busy) return;
    setBusy(true);
    setStill(false);
    const ok = await isOnline();
    setBusy(false);
    if (ok) router.replace('/thinking');
    else setStill(true);
  };

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }} testID="offline-screen">
        <AppHeader f={f} offline />
        <DesignOrb f={f} cx={195} cy={280} body={96} state="offline" />
        <DText f={f} x={195} y={440} size={26} weight={800} color={colors.text} align="center" w={350} lh={32} testID="error-title">
          Internet nahi mil raha
        </DText>
        <DText f={f} x={195} y={470} size={14.5} weight={500} color={still ? colors.danger : colors.text2} align="center" w={350} lh={21} lines={2} testID="error-body">
          {still ? 'Abhi bhi internet nahi mila.\nWi-Fi ya mobile data check karein.' : 'Sawal-jawab aur Google ke liye internet\nchahiye. Lekin yeh kaam abhi bhi ho sakte hain:'}
        </DText>

        <FloatCard f={f} x={20} y={530} w={350} h={136} rx={20} shadow={false} testID="offline-capabilities" />
        {CAPS.map(c => (
          <View key={c.id} testID={`offline-${c.id}`}>
            <DIcon f={f} x={36} y={c.y - 14} scale={0.75} name="check" color={colors.success} sw={2.6} />
            <DIcon f={f} x={64} y={c.y - 16} scale={0.8333} name={c.icon} color={colors.text2} sw={1.8} />
            <DText f={f} x={96} y={c.y} size={14.5} weight={600} color={colors.text}>
              {c.label}
            </DText>
          </View>
        ))}

        <Button
          testID="btn-retry"
          label={busy ? 'Dekh rahe hain…' : 'Dobara koshish karein'}
          icon="refresh"
          onPress={retry}
          disabled={busy}
          style={{ position: 'absolute', left: f.x(20), top: f.y(690), width: f.x(350) }}
        />
        <Pressable testID="link-wifi" accessibilityRole="link" accessibilityLabel="Wi-Fi settings kholein" onPress={openWifiSettings} hitSlop={10} style={{ position: 'absolute', left: f.x(95), width: f.x(200), top: f.y(764), height: 28 * f.ky }} />
        <DText f={f} x={195} y={784} size={14.5} weight={700} color={colors.primary} align="center" w={260}>
          Wi-Fi settings kholein
        </DText>
      </View>
    </ScreenBackground>
  );
}
