import { Redirect, Tabs } from 'expo-router';

import { TabBar, type TabKey } from '../../src/components';
import { useOnboarding } from '../../src/onboarding';

const ROUTE_TO_TAB: Record<string, TabKey> = { chat: 'chat', index: 'awaaz', routines: 'routines' };
const TAB_TO_ROUTE: Record<TabKey, string> = { chat: 'chat', awaaz: 'index', routines: 'routines' };

export default function TabsLayout() {
  const { ready, done } = useOnboarding();
  // First run: show onboarding (splash → intro → permissions → name & voice → wake word).
  if (!ready) return null;
  if (!done) return <Redirect href="/splash" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => (
        <TabBar
          active={ROUTE_TO_TAB[state.routes[state.index]?.name ?? 'index'] ?? 'awaaz'}
          onTabPress={tab => {
            const route = state.routes.find(r => r.name === TAB_TO_ROUTE[tab]);
            if (route) navigateToTab(route.key);
          }}
        />
      )}
    >
      <Tabs.Screen name="chat" />
      <Tabs.Screen name="index" />
      <Tabs.Screen name="routines" />
    </Tabs>
  );
}
