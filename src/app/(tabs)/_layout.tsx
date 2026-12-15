import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Font, Radius, useTheme, themed } from '@/lib/theme';

const TABS: Record<string, { on: keyof typeof Ionicons.glyphMap; off: keyof typeof Ionicons.glyphMap; label: string }> = {
  index: { on: 'home', off: 'home-outline', label: 'Home' },
  explore: { on: 'shield-checkmark', off: 'shield-checkmark-outline', label: 'Check' },
  create: { on: 'add', off: 'add', label: 'Report' },
  alerts: { on: 'notifications', off: 'notifications-outline', label: 'Alerts' },
  profile: { on: 'person', off: 'person-outline', label: 'Profile' },
};

/** Docked tab bar with labels; "Report" sits in the middle as the one filled button. */
function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: t.card, borderTopColor: t.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === i;
        const onPress = () => {
          const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          Haptics.selectionAsync();
          if (!focused && !e.defaultPrevented) navigateToTab(route.key);
        };
        const report = route.name === 'create';
        return (
          <Pressable key={route.key} onPress={onPress} style={styles.item} accessibilityRole="tab" accessibilityLabel={report ? 'Report a scam' : tab.label} accessibilityState={{ selected: focused }}>
            {report ? (
              <View style={styles.report}>
                <Ionicons name="add" size={22} color={t.onPrimary} />
              </View>
            ) : (
              <Ionicons name={focused ? tab.on : tab.off} size={22} color={focused ? t.primary : t.textFaint} />
            )}
            <Text style={{ fontFamily: focused ? Font.bodyBold : Font.bodyMedium, fontSize: 11, color: focused || report ? t.primary : t.textFaint }}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'shift' }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="create" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const useStyles = themed((t) => ({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', borderTopWidth: 1, paddingTop: 8 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 3, height: 50 },
  report: { width: 46, height: 30, borderRadius: Radius.md, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' },
}));
