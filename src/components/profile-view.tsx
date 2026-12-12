import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { api } from '@/lib/api';
import { compact } from '@/lib/format';
import { Brand, useTheme } from '@/lib/theme';
import type { Post, User, UserStats } from '@/lib/types';

import { PostTile } from './post-card';
import { Avatar, Empty, Loading, Ring } from './ui';

type Tab = 'posts' | 'reposts';

/** Instagram-style profile: avatar + counters, bio line, highlight-like badges and a 3-column grid. */
export function ProfileView({ username, actions, topBar }: { username: string; actions?: ReactNode; topBar?: ReactNode }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const tile = (width - 2) / 3;
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [tab, setTab] = useState<Tab>('posts');
  const [posts, setPosts] = useState<Post[]>([]);
  const [reposts, setReposts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [u, p, r] = await Promise.all([api.user(username), api.feed({ author: username, limit: 50 }), api.reposts(username)]);
      setUser(u.user);
      setStats(u.stats);
      setPosts(p.posts);
      setReposts(r.posts);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [username]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loading />;
  if (error || !user || !stats) return <Empty icon="person-outline" title="Profile unavailable" body={error ?? undefined} />;

  const data = tab === 'posts' ? posts : reposts;
  const badges = [
    { icon: '🛡️', label: 'Spotted', value: stats.spotted },
    { icon: '🚩', label: 'Flagged', value: stats.identifiers_reported },
    { icon: '🙋', label: 'Me too', value: stats.metoo_received },
    { icon: '💬', label: 'Replies', value: stats.replies_given },
  ];

  const header = (
    <View>
      {topBar}
      <View style={styles.head}>
        <Ring size={92} seen={!posts.length}>
          <Avatar uri={user.avatar_url} name={user.username} size={82} />
        </Ring>
        <View style={styles.counts}>
          <Count n={stats.posts} label="stories" />
          <Count n={stats.likes_received} label="helpful" />
          <Count n={stats.reposts_received} label="reposts" />
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>{user.username}</Text>
          {user.role === 'admin' && <Ionicons name="checkmark-circle" size={15} color="#3897F0" />}
        </View>
        <Text style={{ color: t.textMuted, fontSize: 14 }}>
          {user.role === 'admin' ? 'FraudAware moderator' : 'Fraud awareness member'}
          {user.created_at ? ` · since ${new Date(user.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}` : ''}
        </Text>
      </View>
      {actions && <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 14 }}>{actions}</View>}

      <View style={styles.badges}>
        {badges.map((b) => (
          <View key={b.label} style={{ alignItems: 'center', gap: 6, width: 72 }}>
            <View style={[styles.badge, { borderColor: t.border, backgroundColor: t.dark ? t.surface : Brand.sky }]}>
              <Text style={{ fontSize: 24 }}>{b.icon}</Text>
            </View>
            <Text style={{ color: t.text, fontSize: 12 }} numberOfLines={1}>{compact(b.value)} {b.label}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.tabs, { borderBottomColor: t.border }]}>
        {(['posts', 'reposts'] as const).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.tab, tab === k && { borderBottomColor: t.text, borderBottomWidth: 1.5 }]}>
            <Ionicons name={k === 'posts' ? 'grid-outline' : 'repeat-outline'} size={24} color={tab === k ? t.text : t.textMuted} />
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <FlatList
      data={data}
      numColumns={3}
      keyExtractor={(p) => String(p.id)}
      columnWrapperStyle={{ gap: 1 }}
      contentContainerStyle={{ gap: 1, paddingBottom: 30 }}
      renderItem={({ item }) => <PostTile post={item} size={tile} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Empty
          icon={tab === 'posts' ? 'camera-outline' : 'repeat-outline'}
          title={tab === 'posts' ? 'No stories yet' : 'No reposts yet'}
          body={tab === 'posts' ? 'Stories shared will show up here.' : 'Stories reposted to warn others will show up here.'}
        />
      }
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={t.textMuted} />}
    />
  );
}

function Count({ n, label }: { n: number; label: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ color: t.text, fontWeight: '800', fontSize: 18 }}>{compact(n)}</Text>
      <Text style={{ color: t.text, fontSize: 13 }}>{label}</Text>
    </View>
  );
}

export function ProfileButton({ title, onPress, icon }: { title?: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.pbtn, { backgroundColor: t.surface2, opacity: pressed ? 0.7 : 1, flex: title ? 1 : 0, paddingHorizontal: title ? 0 : 10 }]}>
      {icon && <Ionicons name={icon} size={16} color={t.text} />}
      {title && <Text style={{ color: t.text, fontWeight: '600', fontSize: 14 }}>{title}</Text>}
    </Pressable>
  );
}

export const goToSaved = () => router.push('/saved');

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 16 },
  counts: { flex: 1, flexDirection: 'row' },
  badges: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 8, paddingVertical: 18 },
  badge: { width: 62, height: 62, borderRadius: 31, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  pbtn: { height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
});
