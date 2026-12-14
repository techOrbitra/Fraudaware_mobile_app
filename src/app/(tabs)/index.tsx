import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { Button, CategoryMark, Empty, IconButton, Label, Loading, Segmented, SectionTitle, Stat } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { CATEGORIES, category, compact, rupees } from '@/lib/format';
import { Brand, Font, Radius, TAB_SPACE, useTheme } from '@/lib/theme';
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
  const [stats, setStats] = useState<{ experiences: number; members: number; amount_reported: string | number } | null>(null);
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
      api.stats().then(setStats).catch(() => {});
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

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const header = (
    <View>
      {/* Greeting and community summary */}
      <View style={styles.greet}>
        <Text style={[styles.hello, { color: t.textMuted }]}>{greeting}{user ? `, ${user.username}` : ''}</Text>
        <Text style={[styles.line, { color: t.text }]}>Check before you pay.</Text>
      </View>

      {stats && (
        <View style={[styles.summary, { backgroundColor: t.card, borderColor: t.border }]}>
          <Label>Community protection</Label>
          <View style={styles.statsRow}>
            <Stat value={compact(stats.experiences)} label="Reports" />
            <View style={[styles.vr, { backgroundColor: t.border }]} />
            {Number(stats.amount_reported) > 0 ? (
              <Stat value={rupees(stats.amount_reported)!} label="Reported lost" color={Brand.coralDeep} />
            ) : (
              <Stat value={String(Object.keys(CATEGORIES).length)} label="Scam types" />
            )}
            <View style={[styles.vr, { backgroundColor: t.border }]} />
            <Stat value={compact(stats.members)} label="Members" />
          </View>
        </View>
      )}

      {/* Latest advisory */}
      {latestAlert && (
        <Pressable onPress={() => router.push(`/post/${latestAlert.id}`)} style={({ pressed }) => [styles.alert, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.85 : 1 }]}>
          <View style={[styles.alertRule, { backgroundColor: latestAlert.severity === 'critical' ? Brand.coralDeep : Brand.gold }]} />
          <View style={{ flex: 1, gap: 3 }}>
            <Label color={latestAlert.severity === 'critical' ? Brand.coralDeep : Brand.gold}>Latest advisory</Label>
            <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 15, lineHeight: 21 }} numberOfLines={2}>{latestAlert.title}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.textFaint} />
        </Pressable>
      )}

      {/* Trending scam types */}
      {stories.length > 0 && (
        <>
          <SectionTitle title="Trending scam types" action="Check a number" onAction={() => router.navigate('/explore')} />
          <View style={[styles.list, { backgroundColor: t.card, borderColor: t.border }]}>
            {stories.slice(0, 4).map((s, i) => {
              const c = category(s.category);
              return (
                <Pressable key={s.category} onPress={() => router.push(`/story/${s.category}`)} style={({ pressed }) => [styles.typeRow, i > 0 && { borderTopWidth: 1, borderTopColor: t.border }, pressed && { backgroundColor: t.surface }]}>
                  <CategoryMark id={s.category} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 14 }} numberOfLines={1}>{c.label}</Text>
                    <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 12 }}>
                      {s.stories} {s.stories === 1 ? 'report' : 'reports'}
                      {s.this_week > 0 ? <Text style={{ color: Brand.coralDeep, fontFamily: Font.bodyBold }}>{`  ·  ${s.this_week} this week`}</Text> : null}
                    </Text>
                  </View>
                  <Text style={{ color: t.link, fontFamily: Font.bodyBold, fontSize: 12 }}>Learn</Text>
                  <Ionicons name="chevron-forward" size={15} color={t.link} />
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      <View style={{ paddingHorizontal: 16, marginTop: 20, marginBottom: 8 }}>
        <Segmented options={[{ key: 'latest', label: 'Latest reports' }, { key: 'top', label: 'Most helpful' }]} value={sort} onChange={(k) => { setSort(k); setLoading(true); }} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={[styles.topbar, { backgroundColor: t.bg }]}>
        <Image source={require('@/assets/images/logo-on-light.png')} style={styles.logo} contentFit="contain" />
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Pressable onPress={() => Linking.openURL('tel:1930')} style={[styles.help, { borderColor: t.border, backgroundColor: t.card }]} accessibilityLabel="Call cyber crime helpline 1930">
            <Ionicons name="call-outline" size={15} color={Brand.coralDeep} />
            <Text style={{ color: Brand.coralDeep, fontFamily: Font.bodyBold, fontSize: 13 }}>1930</Text>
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
            <Empty icon="cloud-offline-outline" title="Can't load reports" body={error} action={<Button title="Try again" variant="secondary" onPress={() => { setLoading(true); load(); }} style={{ marginTop: 8 }} />} />
          ) : (
            <Empty icon="document-text-outline" title="No reports yet" body="Be the first to report a scam you faced." action={<Button title="Report a scam" icon="add" onPress={() => router.navigate('/create')} style={{ marginTop: 8 }} />} />
          )
        }
        ListFooterComponent={hasMore && items.length > 0 && !loading ? <Loading /> : undefined}
        contentContainerStyle={{ paddingBottom: TAB_SPACE }}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Brand.ink} colors={[Brand.ink]} />}
        windowSize={7}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 56 },
  logo: { width: 136, height: 34 },
  help: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 40, borderRadius: Radius.lg, borderWidth: 1 },
  greet: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14 },
  hello: { fontFamily: Font.bodyMedium, fontSize: 14 },
  line: { fontFamily: Font.head, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, marginTop: 2 },
  summary: { marginHorizontal: 16, borderRadius: Radius.xl, borderWidth: 1, padding: 16, gap: 12 },
  statsRow: { flexDirection: 'row', alignItems: 'center' },
  vr: { width: 1, height: 32, marginHorizontal: 12 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 12, paddingVertical: 14, paddingRight: 14, borderRadius: Radius.xl, borderWidth: 1, overflow: 'hidden' },
  alertRule: { width: 4, alignSelf: 'stretch', marginRight: 2 },
  list: { marginHorizontal: 16, borderRadius: Radius.xl, borderWidth: 1, overflow: 'hidden' },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
});
