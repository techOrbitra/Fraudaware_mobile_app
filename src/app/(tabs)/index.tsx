import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, Text, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { Band, Button, Empty, IconButton, Loading, Segmented } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Font, Radius, TAB_SPACE, useIsDark, useTheme, themed } from '@/lib/theme';
import type { Post } from '@/lib/types';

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
  const styles = useStyles();
  const dark = useIsDark();
  const { user } = useAuth();
  const [sort, setSort] = useState<Sort>('latest');
  const [items, setItems] = useState<{ post: Post; promoted: boolean }[]>([]);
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

  const urgent = latestAlert?.severity === 'critical';
  const header = (
    <View>
      {/* One slim line for the latest advisory, so reports start right below it */}
      {latestAlert && (
        <Pressable
          onPress={() => router.push(`/post/${latestAlert.id}`)}
          accessibilityLabel={`Latest advisory: ${latestAlert.title}`}
          style={({ pressed }) => [styles.alert, { borderBottomColor: t.border, opacity: pressed ? 0.8 : 1 }]}>
          <Ionicons name="warning" size={17} color={urgent ? t.danger : t.warn} />
          <Text style={{ flex: 1, color: t.text, fontFamily: Font.bodyBold, fontSize: 13 }} numberOfLines={1}>{latestAlert.title}</Text>
          <Ionicons name="chevron-forward" size={16} color={t.text} />
        </Pressable>
      )}
      <View style={{ paddingHorizontal: 16, paddingTop: 4 }}>
        <Segmented options={[{ key: 'latest', label: 'Latest reports' }, { key: 'top', label: 'Most helpful' }]} value={sort} onChange={(k) => { setSort(k); setLoading(true); }} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Band>
        <View style={styles.topbar}>
          <Image source={dark ? require('@/assets/images/logo-on-dark.png') : require('@/assets/images/logo-on-light.png')} style={styles.logo} contentFit="contain" contentPosition="left" accessibilityLabel="FraudAware" />
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Pressable onPress={() => Linking.openURL('tel:1930')} style={styles.help} accessibilityRole="button" accessibilityLabel="Call cyber crime helpline 1930">
              <Ionicons name="call" size={14} color={t.danger} />
              <Text style={{ color: t.danger, fontFamily: Font.bodyBold, fontSize: 14 }}>1930</Text>
            </Pressable>
            <IconButton name="bookmark-outline" label="Saved" onPress={() => router.push(user ? '/saved' : '/login')} />
          </View>
        </View>
        <Pressable onPress={() => router.navigate('/explore')} accessibilityRole="button" style={styles.search}>
          <Ionicons name="search" size={19} color={t.primary} />
          <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 15 }} numberOfLines={1}>Check a number, UPI ID or link</Text>
        </Pressable>
      </Band>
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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={t.primary} colors={[t.primary]} />}
        windowSize={7}
      />
    </View>
  );
}

const useStyles = themed((t) => ({
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 40 },
  logo: { width: 152, height: 34, marginLeft: -6 },
  help: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 40, borderRadius: Radius.lg, borderWidth: 1, borderColor: t.danger },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, marginTop: 14, paddingHorizontal: 14, borderRadius: Radius.lg, borderWidth: 1, borderColor: t.border },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, height: 44, borderBottomWidth: 1 },
}));
