import React from 'react';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBar } from '@/components/layout';
import { colors, layout } from '@/theme';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomClearance =
    layout.floatingTabBarHeight + Math.max(insets.bottom, layout.floatingTabBarBottom) + 16;

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      sceneContainerStyle={{
        backgroundColor: colors.background,
        paddingBottom: bottomClearance,
      }}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />
      <Tabs.Screen name="products" options={{ title: 'Products' }} />
      <Tabs.Screen name="schools" options={{ title: 'Schools' }} />
      <Tabs.Screen name="notifications" options={{ title: 'Alerts' }} />
    </Tabs>
  );
}
