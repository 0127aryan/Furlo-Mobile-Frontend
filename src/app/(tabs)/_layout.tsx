import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { BottomTabBar, type BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AdMobBanner } from '@/components/ads/AdMobBanner';

import { AppFonts, TapTarget } from '@/constants/theme';
import { usePostVerb } from '@/hooks/usePostVerb';
import { useTheme } from '@/hooks/use-theme';
import { registerPushTokenWithBackend } from '@/lib/pushNotifications';
import { startFollowRealtime } from '@/lib/subscribeFollowEvents';
import { subscribePetBadges } from '@/lib/subscribePetBadges';
import { subscribePackStatus } from '@/lib/subscribePackStatus';
import { subscribeLoggedOutPrompt } from '@/lib/loggedOutPrompt';
import { useAuthStore } from '@/store/useAuthStore';

function TabBarWithAd(props: BottomTabBarProps) {
  return (
    <View>
      <AdMobBanner />
      <BottomTabBar {...props} />
    </View>
  );
}

export default function TabsLayout() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const activePet = useAuthStore((s) => s.activePet);
  const { verb } = usePostVerb(activePet);
  const [loggedOutPromptOpen, setLoggedOutPromptOpen] = useState(false);

  useEffect(() => subscribeLoggedOutPrompt(setLoggedOutPromptOpen), []);

  useEffect(() => {
    if (!user?.id) return;
    startFollowRealtime();
    void registerPushTokenWithBackend();
    const unsubBadges = subscribePetBadges(() => undefined);
    const unsubPacks = subscribePackStatus(() => undefined);
    return () => {
      unsubBadges();
      unsubPacks();
    };
  }, [user?.id]);

  if (isHydrated && !user && !loggedOutPromptOpen) {
    return <Redirect href="/join" />;
  }

  return (
    <Tabs
      initialRouteName="feed"
      tabBar={(props) => <TabBarWithAd {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          minHeight: TapTarget + 8,
        },
        tabBarLabelStyle: {
          fontFamily: AppFonts.bodyMedium,
          fontSize: 11,
        },
      }}>
      <Tabs.Screen
        name="feed"
        options={{
          title: 'The Yard',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="packs"
        options={{
          title: 'Discover Packs',
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: `Post ${verb}`,
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="qa"
        options={{
          title: 'Q&A',
          tabBarIcon: ({ color, size }) => <Ionicons name="help-circle-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'My Paw Print',
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
