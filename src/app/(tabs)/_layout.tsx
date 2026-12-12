import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, Font, Lift, useTheme } from '@/lib/theme';

const TABS: Record<string, { on: keyof typeof Ionicons.glyphMap; off: keyof typeof Ionicons.glyphMap; label: string }> = {
  index: { on: 'newspaper', off: 'newspaper-outline', label: 'Stories' },
  explore: { on: 'shield-checkmark', off: 'shield-checkmark-outline', label: 'Check' },
  alerts: { on: 'megaphone', off: 'megaphone-outline', label: 'Warnings' },
  profile: { on: 'happy', off: 'happy-outline', label: 'Me' },
};

/**
 * Floating pill navigation with labels, and a raised coral "flag" button in the
 * middle for sharing a story (the brand's "Raise the flag").
 */
function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={[styles.pill, { backgroundColor: t.card, borderColor: t.border }, Lift]}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const onPress = () => {
            const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            Haptics.selectionAsync();
            if (!focused && !e.defaultPrevented) navigateToTab(route.key);
          };
          if (route.name === 'create') {
            return (
              <Pressable key={route.key} onPress={onPress} accessibilityRole="tab" accessibilityLabel="Raise a flag: share your story" style={styles.flagWrap}>
                <View style={[styles.flag, { backgroundColor: Brand.coral }]}>
                  <Ionicons name="flag" size={24} color={Brand.ink} />
                </View>
              </Pressable>
            );
          }
          const tab = TABS[route.name];
          if (!tab) return null;
          return (
            <Pressable key={route.key} onPress={onPress} style={styles.item} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: focused }}>
              <View style={[styles.iconBox, focused && { backgroundColor: Brand.sky }]}>
                <Ionicons name={focused ? tab.on : tab.off} size={21} color={focused ? Brand.ink : t.textMuted} />
              </View>
              <Text style={{ fontFamily: focused ? Font.bodyBold : Font.bodyMedium, fontSize: 11, color: focused ? Brand.ink : t.textMuted }}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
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

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  pill: { flexDirection: 'row', alignItems: 'center', borderRadius: 30, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 6, paddingVertical: 6 },
  item: { flex: 1, alignItems: 'center', gap: 1 },
  iconBox: { width: 46, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  flagWrap: { flex: 1, alignItems: 'center' },
  flag: { width: 54, height: 54, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginTop: -26, transform: [{ rotate: '-8deg' }], borderWidth: 4, borderColor: '#FFFFFF' },
});
