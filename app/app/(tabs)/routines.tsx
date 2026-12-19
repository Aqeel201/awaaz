import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '../../src/components';
import { useTheme } from '../../src/theme';

/** Placeholder until Day 2-3 (screen designs). */
export default function RoutinesScreen() {
  const { colors, spacing } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={{ padding: spacing.lg, gap: spacing.xs }}>
        <Text variant="h1">Routines</Text>
        <Text variant="body" color="text2">
          Routines jald aa rahi hain
        </Text>
      </View>
    </SafeAreaView>
  );
}
