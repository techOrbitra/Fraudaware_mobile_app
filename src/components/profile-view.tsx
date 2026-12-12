import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { api } from '@/lib/api';
import { compact } from '@/lib/format';
import { Brand, Font, Lift, Radius, Tints, useTheme } from '@/lib/theme';
import type { Post, User, UserStats } from '@/lib/types';

import { PostRow } from './post-card';
import { Avatar, Empty, Loading, Segmented } from './ui';

type Tab = 'posts' | 'reposts';

/** A member's page: who they are, how many people they helped, and their stories as a list. */
export function ProfileView({ username, actions, topBar, bottomSpace = 40, isMe }: { username: string; actions?: ReactNode; topBar?: ReactNode; bottomSpace?: number; isMe?: boolean }) {
  const t = useTheme();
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
      const [u, p, r] = await Promise.all([api.user(username), api.feed({ author: username, limit: 50 }), api.reposts(username)]);
      setError(null);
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
  const impact = [
    { icon: 'thumbs-up' as const, value: stats.likes_received, label: 'found it helpful' },
    { icon: 'hand-left' as const, value: stats.metoo_received, label: 'said “me too”' },
    { icon: 'flag' as const, value: stats.identifiers_reported, label: 'scammers flagged' },
    { icon: 'shield-checkmark' as const, value: stats.spotted, label: 'scams spotted in time' },
  ];

  const header = (
    <View>
      {topBar}
      <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }, Lift]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar uri={user.avatar_url} name={user.username} size={72} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ color: Brand.ink, fontFamily: Font.head, fontSize: 24 }} numberOfLines={1}>{user.username}</Text>
              {user.role === 'admin' && <Ionicons name="shield-checkmark" size={18} color={Brand.leaf} />}
            </View>
            <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 14 }}>
              {user.role === 'admin' ? 'FraudAware moderator' : 'Community member'}
              {user.created_at ? ` since ${new Date(user.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}` : ''}
            </Text>
            <View style={[styles.flagCount, { backgroundColor: Brand.blush }]}>
              <Ionicons name="flag" size={13} color={Brand.coralDeep} />
              <Text style={{ color: Brand.coralDeep, fontFamily: Font.bodyBold, fontSize: 13 }}>
                {stats.posts} {stats.posts === 1 ? 'flag raised' : 'flags raised'}
              </Text>
            </View>
          </View>
        </View>
        {actions && <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>{actions}</View>}
      </View>

      <Text style={styles.sectionTitle}>{isMe ? 'Your impact' : 'Their impact'}</Text>
      <View style={styles.impact}>
        {impact.map((b, i) => (
          <View key={b.label} style={[styles.tile, { backgroundColor: Tints[i % Tints.length] }]}>
            <Ionicons name={b.icon} size={18} color={Brand.ink} />
            <Text style={{ color: Brand.ink, fontFamily: Font.head, fontSize: 26, lineHeight: 30, marginTop: 6 }}>{compact(b.value)}</Text>
            <Text style={{ color: Brand.ink, fontFamily: Font.bodyMedium, fontSize: 13, lineHeight: 16 }}>{b.label}</Text>
          </View>
        ))}
      </View>

      <View style={{ paddingHorizontal: 16, marginTop: 20, marginBottom: 12 }}>
        <Segmented options={[{ key: 'posts', label: `Stories ${posts.length}` }, { key: 'reposts', label: `Reposts ${reposts.length}` }]} value={tab} onChange={setTab} />
      </View>
    </View>
  );

  return (
    <FlatList
      data={data}
      keyExtractor={(p) => String(p.id)}
      contentContainerStyle={{ paddingBottom: bottomSpace }}
      renderItem={({ item }) => <PostRow post={item} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Empty
          icon={tab === 'posts' ? 'flag-outline' : 'repeat-outline'}
          title={tab === 'posts' ? 'No stories yet' : 'No reposts yet'}
          body={tab === 'posts' ? 'Stories shared will show up here.' : 'Stories reposted to warn others will show up here.'}
        />
      }
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Brand.coral} colors={[Brand.coral]} />}
    />
  );
}

export function ProfileButton({ title, onPress, icon }: { title?: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityLabel={title ?? 'More'} style={({ pressed }) => [styles.pbtn, { backgroundColor: t.surface2, opacity: pressed ? 0.7 : 1, flex: title ? 1 : 0, paddingHorizontal: title ? 0 : 14 }]}>
      {icon && <Ionicons name={icon} size={17} color={t.text} />}
      {title && <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 14 }}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, padding: 18, borderRadius: Radius.xl, borderWidth: StyleSheet.hairlineWidth },
  flagCount: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.pill },
  sectionTitle: { color: Brand.ink, fontFamily: Font.head, fontSize: 20, paddingHorizontal: 20, marginTop: 22, marginBottom: 10 },
  impact: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, paddingHorizontal: 16 },
  tile: { width: '48.5%', borderRadius: Radius.xl, padding: 14 },
  pbtn: { height: 42, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
});
