import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { Button, Empty, IconButton, Loading, Segmented, SectionTitle } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { category } from '@/lib/format';
import { Brand, Font, Radius, TAB_SPACE, Tints, useTheme } from '@/lib/theme';
import type { Post, Story } from '@/lib/types';

const PAGE = 10;
type Sort = 'latest' | 'top';

/** Mixes boosted posts into slots 2, 6 and 10 like the web feed. */
function mix(posts: Post[], promoted: Post[]) {
  const out = posts.filter((p) => !promoted.some((x) => x.id === p.id)).map((p) => ({ post: p, promoted: false }));
  [1, 5, 9].forEach((slot, i) => promoted[i] && out.splice(Math.min(slot, out.length), 0, { post: promoted[i], promoted: true }));
  return out;
}

export default function Home() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [sort, setSort] = useState<Sort>('latest');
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
      const [feed, s] = await Promise.all([api.feed({ limit: PAGE, sort }), api.stories().catch(() => ({ alerts: [], stories: [] }))]);
      setError(null);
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
  }, [sort]);

  useEffect(() => {
    load();
  }, [load, user?.id]);

  const loadMore = async () => {
    if (!hasMore || loadingMore.current || loading) return;
    loadingMore.current = true;
    try {
      const offset = items.filter((i) => !i.promoted).length;
      const feed = await api.feed({ limit: PAGE, offset, sort });
      setItems((cur) => [...cur, ...feed.posts.filter((p) => !cur.some((c) => c.post.id === p.id)).map((p) => ({ post: p, promoted: false }))]);
      setHasMore(feed.hasMore);
    } catch {
      /* keep what we have */
    } finally {
      loadingMore.current = false;
    }
  };

  const latestAlert = alerts[0];

  const header = (
    <View>
      {/* Greeting */}
      <View style={styles.greet}>
        <Text style={styles.hello}>
          {user ? `Hi ${user.username},` : 'Hi there,'}
        </Text>
        <Text style={styles.line}>
          Pause. Check. <Text style={{ color: Brand.coralDeep }}>Then pay.</Text>
        </Text>
      </View>

      {/* Latest warning */}
      {latestAlert && (
        <Pressable onPress={() => router.push(`/post/${latestAlert.id}`)} style={[styles.alert, { backgroundColor: latestAlert.severity === 'critical' ? Brand.blush : Brand.butter }]}>
          <View style={styles.alertIcon}>
            <Ionicons name="megaphone" size={20} color={Brand.coralDeep} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: Brand.coralDeep, fontFamily: Font.bodyBold, fontSize: 12, letterSpacing: 0.6 }}>NEW WARNING</Text>
            <Text style={{ color: Brand.ink, fontFamily: Font.headSemi, fontSize: 16, lineHeight: 20 }} numberOfLines={2}>{latestAlert.title}</Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={Brand.ink} />
        </Pressable>
      )}

      {/* Scam radar: trending scam types as tiles */}
      {stories.length > 0 && (
        <>
          <SectionTitle title="Scam radar" action="Check a number" onAction={() => router.navigate('/explore')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.radar}>
            {stories.map((s, i) => {
              const c = category(s.category);
              return (
                <Pressable key={s.category} onPress={() => router.push(`/story/${s.category}`)} style={({ pressed }) => [styles.tile, { backgroundColor: Tints[i % Tints.length], transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
                  <Text style={{ fontSize: 30 }}>{c.emoji}</Text>
                  <Text style={styles.tileTitle} numberOfLines={2}>{c.short}</Text>
                  <View style={styles.tileFoot}>
                    {s.this_week > 0 ? (
                      <Text style={styles.tileNew}>{s.this_week} new this week</Text>
                    ) : (
                      <Text style={styles.tileOld}>{s.stories} {s.stories === 1 ? 'story' : 'stories'}</Text>
                    )}
                  </View>
                  <View style={styles.tilePlay}>
                    <Ionicons name="school-outline" size={14} color={Brand.ink} />
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      )}

      <View style={{ paddingHorizontal: 16, marginTop: 22, marginBottom: 14 }}>
        <Segmented options={[{ key: 'latest', label: 'Latest stories' }, { key: 'top', label: 'Most helpful' }]} value={sort} onChange={(k) => { setSort(k); setLoading(true); }} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={styles.topbar}>
        <Image source={require('@/assets/images/logo-on-light.png')} style={styles.logo} contentFit="contain" />
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Pressable onPress={() => Linking.openURL('tel:1930')} style={styles.help} accessibilityLabel="Call cyber helpline 1930">
            <Ionicons name="call" size={14} color="#fff" />
            <Text style={{ color: '#fff', fontFamily: Font.bodyBold, fontSize: 13 }}>1930</Text>
          </Pressable>
          <IconButton name="bookmark-outline" label="Saved" onPress={() => router.push(user ? '/saved' : '/login')} />
        </View>
      </View>
      <FlatList
        ref={listRef}
        data={loading ? [] : items}
        keyExtractor={(i) => `${i.promoted ? 'p' : ''}${i.post.id}`}
        renderItem={({ item }) => (
          <PostCard post={item.post} promoted={item.promoted} onDeleted={(id) => setItems((cur) => cur.filter((c) => c.post.id !== id))} />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? <Loading /> : error ? (
            <Empty icon="cloud-offline-outline" title="Can't load stories" body={error} action={<Button title="Try again" onPress={() => { setLoading(true); load(); }} />} />
          ) : (
            <Empty icon="flag-outline" title="No stories yet" body="Be the first to raise the flag on a scam you faced." action={<Button title="Share your story" icon="flag" onPress={() => router.navigate('/create')} />} />
          )
        }
        ListFooterComponent={hasMore && items.length > 0 && !loading ? <Loading /> : undefined}
        contentContainerStyle={{ paddingBottom: TAB_SPACE }}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Brand.coral} colors={[Brand.coral]} />}
        windowSize={7}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 58 },
  logo: { width: 148, height: 40 },
  help: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Brand.coralDeep, paddingHorizontal: 12, height: 34, borderRadius: Radius.pill },
  greet: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 4 },
  hello: { color: Brand.mute, fontFamily: Font.bodyMedium, fontSize: 16 },
  line: { color: Brand.ink, fontFamily: Font.head, fontSize: 30, lineHeight: 36 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 14, padding: 14, borderRadius: Radius.xl },
  alertIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  radar: { paddingHorizontal: 16, gap: 10 },
  tile: { width: 128, height: 150, borderRadius: Radius.xl, padding: 14, justifyContent: 'space-between' },
  tileTitle: { color: Brand.ink, fontFamily: Font.head, fontSize: 17, lineHeight: 20 },
  tileFoot: { flexDirection: 'row' },
  tileNew: { color: Brand.coralDeep, fontFamily: Font.bodyBold, fontSize: 12 },
  tileOld: { color: Brand.mute, fontFamily: Font.bodyMedium, fontSize: 12 },
  tilePlay: { position: 'absolute', top: 12, right: 12, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.75)', alignItems: 'center', justifyContent: 'center' },
});
