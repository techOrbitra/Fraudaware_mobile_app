import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { Brand, Radius, useTheme } from '@/lib/theme';
import type { Post } from '@/lib/types';

const SEVERITY = {
  critical: { color: Brand.berry, icon: 'warning' as const, label: 'Critical' },
  warning: { color: Brand.coral, icon: 'alert-circle' as const, label: 'Warning' },
  info: { color: Brand.ink, icon: 'information-circle' as const, label: 'Heads up' },
};

/** Activity-style list of moderator awareness alerts. */
export default function Alerts() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [alerts, setAlerts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [now] = useState(() => Date.now());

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

  const week = now - 7 * 864e5;
  const recent = alerts.filter((a) => new Date(a.created_at).getTime() > week);
  const older = alerts.filter((a) => new Date(a.created_at).getTime() <= week);
  const rows: ({ header: string } | Post)[] = [
    ...(recent.length ? [{ header: 'This week' }, ...recent] : []),
    ...(older.length ? [{ header: 'Earlier' }, ...older] : []),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={styles.bar}>
        <Text style={{ color: t.text, fontSize: 24, fontWeight: '800' }}>Alerts</Text>
      </View>
      <Pressable onPress={() => Linking.openURL('tel:1930')} style={[styles.help, { backgroundColor: t.dark ? t.surface : Brand.blush }]}>
        <View style={[styles.icon, { backgroundColor: Brand.coralDeep }]}>
          <Ionicons name="call" size={20} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 15 }}>Lost money to a scam?</Text>
          <Text style={{ color: t.textMuted, fontSize: 13 }}>Call 1930 within the first hours. It helps freeze the money.</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
      </Pressable>
      {loading ? (
        <Loading />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r, i) => ('header' in r ? `h${i}` : String(r.id))}
          renderItem={({ item }) => {
            if ('header' in item) return <Text style={[styles.section, { color: t.text }]}>{item.header}</Text>;
            const s = SEVERITY[item.severity ?? 'info'] ?? SEVERITY.info;
            return (
              <Pressable onPress={() => router.push(`/post/${item.id}`)} style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.surface }]}>
                <View style={[styles.icon, { backgroundColor: s.color }]}>
                  <Ionicons name={s.icon} size={22} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontSize: 14, lineHeight: 19 }} numberOfLines={3}>
                    <Text style={{ fontWeight: '700' }}>{s.label}: </Text>
                    {item.title}
                    <Text style={{ color: t.textMuted }}>  {timeAgo(item.created_at)}</Text>
                  </Text>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={<Empty icon="notifications-outline" title="No alerts right now" body="Moderators post warnings here when a new scam is spreading." />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={t.textMuted} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 16, height: 50, justifyContent: 'center' },
  help: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 12, marginBottom: 6, padding: 12, borderRadius: Radius.lg },
  section: { fontWeight: '800', fontSize: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
