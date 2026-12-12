import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { Brand, Font, Lift, Radius, TAB_SPACE, useTheme } from '@/lib/theme';
import type { Post } from '@/lib/types';

const SEVERITY = {
  critical: { color: Brand.berry, tint: Brand.blush, icon: 'warning' as const, label: 'Urgent' },
  warning: { color: '#8A5A00', tint: Brand.butter, icon: 'alert-circle' as const, label: 'Warning' },
  info: { color: Brand.ink, tint: Brand.sky, icon: 'information-circle' as const, label: 'Heads up' },
};

/** Moderator warnings about scams that are spreading now. */
export default function Warnings() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [alerts, setAlerts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.feed({ kind: 'alert', limit: 50 });
      setAlerts(r.posts);
    } catch {
      setAlerts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const header = (
    <View>
      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <Text style={styles.kicker}>FROM OUR MODERATORS</Text>
        <Text style={styles.big}>Warnings</Text>
        <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 15 }}>Scams spreading right now, in plain words.</Text>
      </View>
      <Pressable onPress={() => Linking.openURL('tel:1930')} style={[styles.help, { backgroundColor: Brand.mint }]}>
        <View style={[styles.helpIcon, { backgroundColor: Brand.leaf }]}>
          <Ionicons name="call" size={20} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: Brand.ink, fontFamily: Font.head, fontSize: 17 }}>Lost money? Call 1930</Text>
          <Text style={{ color: Brand.ink, fontFamily: Font.body, fontSize: 13, lineHeight: 18 }}>Calling in the first hours helps freeze the money.</Text>
        </View>
        <Ionicons name="arrow-forward" size={18} color={Brand.ink} />
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 12 }}>
      <FlatList
        data={loading ? [] : alerts}
        keyExtractor={(a) => String(a.id)}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingBottom: TAB_SPACE }}
        renderItem={({ item }) => {
          const s = SEVERITY[item.severity ?? 'info'] ?? SEVERITY.info;
          return (
            <Pressable onPress={() => router.push(`/post/${item.id}`)} style={({ pressed }) => [styles.card, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.9 : 1 }, Lift]}>
              <View style={[styles.strip, { backgroundColor: s.color }]} />
              <View style={{ flex: 1, padding: 14, gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[styles.tag, { backgroundColor: s.tint }]}>
                    <Ionicons name={s.icon} size={13} color={s.color} />
                    <Text style={{ color: s.color, fontFamily: Font.bodyBold, fontSize: 12 }}>{s.label}</Text>
                  </View>
                  <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 12 }}>{timeAgo(item.created_at)} ago</Text>
                </View>
                <Text style={{ color: Brand.ink, fontFamily: Font.head, fontSize: 18, lineHeight: 23 }}>{item.title}</Text>
                <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 14, lineHeight: 20 }} numberOfLines={2}>{item.summary}</Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={loading ? <Loading /> : <Empty icon="megaphone-outline" title="All quiet for now" body="Moderators post warnings here when a new scam starts spreading." />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Brand.coral} colors={[Brand.coral]} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: { color: Brand.coralDeep, fontFamily: Font.bodyBold, fontSize: 12, letterSpacing: 1.2 },
  big: { color: Brand.ink, fontFamily: Font.head, fontSize: 34, lineHeight: 40 },
  help: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginBottom: 16, padding: 14, borderRadius: Radius.xl },
  helpIcon: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  card: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 12, borderRadius: Radius.xl, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  strip: { width: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 3, borderRadius: Radius.pill },
});
