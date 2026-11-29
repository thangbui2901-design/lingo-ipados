import { Tabs } from 'expo-router';
import React from 'react';

import { ResponsiveShell } from '@/components/navigation';
import { useTheme } from '@/theme';

const EMPTY_TAB_BAR = () => null;

export default function MainLayout() {
  const { colors } = useTheme();

  return (
    <ResponsiveShell>
      <Tabs
        tabBar={EMPTY_TAB_BAR}
        screenOptions={{
          headerShown: false,
          lazy: true,
          freezeOnBlur: true,
          animation: 'none',
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        <Tabs.Screen name="home" options={{ title: 'Home' }} />
        <Tabs.Screen name="vocabulary" options={{ title: 'Vocabulary' }} />
        <Tabs.Screen name="review" options={{ title: 'Review' }} />
        <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      </Tabs>
    </ResponsiveShell>
  );
}
