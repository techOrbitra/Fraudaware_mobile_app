import { Ionicons } from '@expo/vector-icons';
import { router, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { Avatar, Button, Divider, Empty, IconButton, Loading, Ring } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { category } from '@/lib/format';
import { Brand, useTheme } from '@/lib/theme';
import type { Post, Story } from '@/lib/types';

const PAGE = 10;

/** Mixes amplified posts into slots 2, 6 and 10 like the web feed. */
function mix(posts: Post[], promoted: Post[]) {
  const out = posts.filter((p) => !promoted.some((x) => x.id === p.id)).map((p) => ({ post: p, promoted: false }));
  [1, 5, 9].forEach((slot, i) => promoted[i] && out.splice(Math.min(slot, out.length), 0, { post: promoted[i], promoted: true }));
  return out;
}

export default function Home() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [items, setItems] = useState<{ post: Post; promoted: boolean }[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [alerts, setAlerts] = useState<Post[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingMore = useRef(false);
  const listRef = useRef<FlatList>(null);
  useScrollToTop(listRef);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [feed, s] = await Promise.all([api.feed({ limit: PAGE }), api.stories().catch(() => ({ alerts: [], stories: [] }))]);
      setItems(mix(feed.posts, feed.promoted));
      setHasMore(feed.hasMore);
      setStories(s.stories);
      setAlerts(s.alerts);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, user?.id]);

  const loadMore = async () => {
    if (!hasMore || loadingMore.current || loading) return;
    loadingMore.current = true;
    try {
      const offset = items.filter((i) => !i.promoted).length;
      const feed = await api.feed({ limit: PAGE, offset });
      setItems((cur) => [...cur, ...feed.posts.filter((p) => !cur.some((c) => c.post.id === p.id)).map((p) => ({ post: p, promoted: false }))]);
      setHasMore(feed.hasMore);
    } catch {
      /* keep what we have */
    } finally {
      loadingMore.current = false;
    }
  };

  const header = (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
        <Pressable onPress={() => router.push('/create')} style={styles.story}>
          <View>
            <View style={{ padding: 3 }}>
              <Avatar uri={user?.avatar_url} name={user?.username ?? 'You'} size={66} />
            </View>
            <View style={[styles.plus, { borderColor: t.bg, backgroundColor: '#3897F0' }]}>
              <Ionicons name="add" size={16} color="#fff" />
            </View>
          </View>
          <Text style={[styles.storyLabel, { color: t.textMuted }]} numberOfLines={1}>Your story</Text>
        </Pressable>
        {alerts.map((a) => (
          <Pressable key={`a${a.id}`} onPress={() => router.push(`/post/${a.id}`)} style={styles.story}>
            <Ring size={72}>
              <View style={[styles.storyInner, { backgroundColor: a.severity === 'critical' ? Brand.berry : a.severity === 'warning' ? Brand.coral : Brand.ink }]}>
                <Ionicons name="megaphone" size={26} color="#fff" />
              </View>
            </Ring>
            <Text style={[styles.storyLabel, { color: t.text }]} numberOfLines={1}>Alert</Text>
          </Pressable>
        ))}
        {stories.map((s) => {
          const c = category(s.category);
          return (
            <Pressable key={s.category} onPress={() => router.push(`/story/${s.category}`)} style={styles.story}>
              <Ring size={72} seen={!s.this_week}>
                <View style={[styles.storyInner, { backgroundColor: t.dark ? t.surface2 : Brand.sky }]}>
                  <Text style={{ fontSize: 28 }}>{c.emoji}</Text>
                </View>
              </Ring>
              <Text style={[styles.storyLabel, { color: t.text }]} numberOfLines={1}>{c.short}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Divider />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={styles.topbar}>
        <Text style={[styles.logo, { color: t.text }]}>
          Fraud<Text style={{ color: Brand.coral }}>Aware</Text>
        </Text>
        <View style={{ flexDirection: 'row', gap: 18 }}>
          <IconButton name="shield-checkmark-outline" label="Scam check" onPress={() => router.push('/explore')} />
          <IconButton name="bookmark-outline" label="Saved" onPress={() => router.push(user ? '/saved' : '/login')} />
        </View>
      </View>
      {loading ? (
        <Loading />
      ) : (
        <FlatList
          ref={listRef}
          data={items}
          keyExtractor={(i) => `${i.promoted ? 'p' : ''}${i.post.id}`}
          renderItem={({ item }) => (
            <PostCard post={item.post} promoted={item.promoted} onDeleted={(id) => setItems((cur) => cur.filter((c) => c.post.id !== id))} />
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={
            error ? (
              <Empty icon="cloud-offline-outline" title="Can't load stories" body={error} action={<Button title="Try again" onPress={() => { setLoading(true); load(); }} />} />
            ) : (
              <Empty icon="flag-outline" title="No stories yet" body="Be the first to warn others about a scam you faced." action={<Button title="Share your story" onPress={() => router.push('/create')} />} />
            )
          }
          ListFooterComponent={hasMore && items.length ? <Loading /> : <View style={{ height: 24 }} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.6}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={t.textMuted} colors={[Brand.coral]} />}
          windowSize={7}
          removeClippedSubviews
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 50 },
  logo: { fontSize: 26, fontWeight: '800', letterSpacing: -0.8 },
  stories: { paddingHorizontal: 10, paddingVertical: 10, gap: 12 },
  story: { width: 76, alignItems: 'center', gap: 5 },
  storyInner: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  storyLabel: { fontSize: 12, maxWidth: 76 },
  plus: { position: 'absolute', right: 0, bottom: 0, width: 24, height: 24, borderRadius: 12, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});
