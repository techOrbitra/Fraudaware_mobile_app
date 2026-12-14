import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { api } from '@/lib/api';
import { compact } from '@/lib/format';
import { Brand, Font, Radius, useTheme } from '@/lib/theme';
import type { Post, User, UserStats } from '@/lib/types';

import { PostRow } from './post-card';
import { Avatar, Empty, Loading, SectionTitle, Segmented } from './ui';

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
    { icon: 'thumbs-up-outline' as const, value: stats.likes_received, label: 'Marked helpful' },
    { icon: 'people-outline' as const, value: stats.metoo_received, label: 'Faced the same scam' },
    { icon: 'alert-circle-outline' as const, value: stats.identifiers_reported, label: 'Scammer details flagged' },
    { icon: 'shield-checkmark-outline' as const, value: stats.spotted, label: 'Scams stopped in time' },
  ];

  const header = (
    <View>
      {topBar}
      <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar uri={user.avatar_url} name={user.username} size={60} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ color: t.text, fontFamily: Font.head, fontSize: 20, letterSpacing: -0.3 }} numberOfLines={1}>{user.username}</Text>
              {user.role === 'admin' && <Ionicons name="shield-checkmark" size={16} color={Brand.leaf} />}
            </View>
            <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 13 }}>
              {user.role === 'admin' ? 'FraudAware moderator' : 'Community member'}
              {user.created_at ? ` since ${new Date(user.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}` : ''}
            </Text>
            <Text style={{ color: t.text, fontFamily: Font.bodyMedium, fontSize: 13, marginTop: 4 }}>
              <Text style={{ fontFamily: Font.bodyBold }}>{stats.posts}</Text> {stats.posts === 1 ? 'scam reported' : 'scams reported'}
            </Text>
          </View>
        </View>
        {actions && <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>{actions}</View>}
      </View>

      <SectionTitle title={isMe ? 'Your impact' : 'Their impact'} />
      <View style={[styles.impact, { backgroundColor: t.card, borderColor: t.border }]}>
        {impact.map((b, i) => (
          <View key={b.label} style={[styles.tile, { borderColor: t.border }, i % 2 === 1 && { borderLeftWidth: 1 }, i > 1 && { borderTopWidth: 1 }]}>
            <Ionicons name={b.icon} size={16} color={t.textMuted} />
            <Text style={{ color: t.text, fontFamily: Font.head, fontSize: 22, letterSpacing: -0.4, marginTop: 6 }}>{compact(b.value)}</Text>
            <Text style={{ color: t.textMuted, fontFamily: Font.bodyMedium, fontSize: 12, lineHeight: 16 }}>{b.label}</Text>
          </View>
        ))}
      </View>

      <View style={{ paddingHorizontal: 16, marginTop: 20 }}>
        <Segmented options={[{ key: 'posts', label: `Reports (${posts.length})` }, { key: 'reposts', label: `Reposts (${reposts.length})` }]} value={tab} onChange={setTab} />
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
          icon={tab === 'posts' ? 'document-text-outline' : 'repeat-outline'}
          title={tab === 'posts' ? 'No reports yet' : 'No reposts yet'}
          body={tab === 'posts' ? 'Stories shared will show up here.' : 'Stories reposted to warn others will show up here.'}
        />
      }
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Brand.ink} colors={[Brand.ink]} />}
    />
  );
}

export function ProfileButton({ title, onPress, icon }: { title?: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityLabel={title ?? 'More'} style={({ pressed }) => [styles.pbtn, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.7 : 1, flex: title ? 1 : 0, paddingHorizontal: title ? 0 : 14 }]}>
      {icon && <Ionicons name={icon} size={17} color={t.text} />}
      {title && <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 14 }}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, padding: 16, borderRadius: Radius.xl, borderWidth: 1 },
  impact: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 16, borderRadius: Radius.xl, borderWidth: 1, overflow: 'hidden' },
  tile: { width: '50%', padding: 14 },
  pbtn: { height: 40, borderRadius: Radius.lg, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
});
