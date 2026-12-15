import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Band, Empty, Loading, SectionTitle } from '@/components/ui';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { Brand, Font, Radius, TAB_SPACE, useTheme } from '@/lib/theme';
import type { Post } from '@/lib/types';

const SEVERITY = {
  critical: { color: Brand.berry, tint: Brand.blush, icon: 'warning' as const, label: 'Urgent' },
  warning: { color: Brand.gold, tint: Brand.butter, icon: 'alert-circle' as const, label: 'Warning' },
  info: { color: Brand.ink, tint: Brand.sky, icon: 'information-circle' as const, label: 'Advisory' },
};

/** Moderator warnings about scams that are spreading now. */
export default function Warnings() {
  const t = useTheme();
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
      <Pressable onPress={() => Linking.openURL('tel:1930')} style={({ pressed }) => [styles.help, { backgroundColor: Brand.mint, opacity: pressed ? 0.85 : 1 }]}>
        <View style={[styles.helpIcon, { backgroundColor: Brand.leaf }]}>
          <Ionicons name="call" size={19} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 15 }}>Lost money? Call 1930</Text>
          <Text style={{ color: t.text, fontFamily: Font.body, fontSize: 13, lineHeight: 18 }}>National cyber crime helpline. Report within hours to improve the chance of recovery.</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={t.textFaint} />
      </Pressable>
      <SectionTitle title={`Active alerts${alerts.length ? ` (${alerts.length})` : ''}`} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Band title="Alerts" subtitle="Active scams, verified by our moderators." />
      <FlatList
        data={loading ? [] : alerts}
        keyExtractor={(a) => String(a.id)}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingBottom: TAB_SPACE }}
        renderItem={({ item }) => {
          const s = SEVERITY[item.severity ?? 'info'] ?? SEVERITY.info;
          return (
            <Pressable onPress={() => router.push(`/post/${item.id}`)} style={({ pressed }) => [styles.card, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.9 : 1 }]}>
              <View style={[styles.strip, { backgroundColor: s.color }]} />
              <View style={{ flex: 1, padding: 14, gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[styles.tag, { backgroundColor: s.tint }]}>
                    <Ionicons name={s.icon} size={13} color={s.color} />
                    <Text style={{ color: s.color, fontFamily: Font.bodyBold, fontSize: 12 }}>{s.label}</Text>
                  </View>
                  <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 12 }}>{timeAgo(item.created_at)} ago</Text>
                </View>
                <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 16, lineHeight: 22 }}>{item.title}</Text>
                <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 14, lineHeight: 20 }} numberOfLines={2}>{item.summary}</Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={loading ? <Loading /> : <Empty icon="notifications-outline" title="No active alerts" body="Moderators post warnings here when a new scam starts spreading." />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Brand.ink} colors={[Brand.deep]} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  help: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 16, padding: 14, borderRadius: Radius.xl },
  helpIcon: { width: 40, height: 40, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  card: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 10, borderRadius: Radius.xl, borderWidth: 1, overflow: 'hidden' },
  strip: { width: 4 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.sm },
});
