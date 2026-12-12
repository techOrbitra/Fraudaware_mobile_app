import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

const ICONS: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap, string]> = {
  index: ['home', 'home-outline', 'Home'],
  explore: ['search', 'search-outline', 'Search and scam check'],
  create: ['add-circle', 'add-circle-outline', 'Share your story'],
  alerts: ['notifications', 'notifications-outline', 'Alerts'],
};

/** Instagram-style bottom bar: icons only, no labels, profile picture on the right. */
function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  return (
    <View style={[styles.bar, { backgroundColor: t.bg, borderTopColor: t.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const onPress = () => {
          const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          Haptics.selectionAsync();
          if (!focused && !e.defaultPrevented) navigateToTab(route.key);
        };
        if (route.name === 'profile') {
          return (
            <Pressable key={route.key} onPress={onPress} style={styles.item} accessibilityRole="tab" accessibilityLabel="Profile" accessibilityState={{ selected: focused }}>
              <View style={{ padding: 1.5, borderRadius: 16, borderWidth: focused ? 2 : 0, borderColor: t.text }}>
                {user ? <Avatar uri={user.avatar_url} name={user.username} size={focused ? 24 : 27} /> : <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={28} color={t.text} />}
              </View>
            </Pressable>
          );
        }
        const [on, off, label] = ICONS[route.name] ?? ['ellipse', 'ellipse-outline', route.name];
        return (
          <Pressable key={route.key} onPress={onPress} style={styles.item} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: focused }}>
            <Ionicons name={focused ? on : off} size={route.name === 'create' ? 30 : 27} color={t.text} />
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="create" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 40 },
});
