import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Alert, Animated, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { api, mediaUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { category, compact, IDENTIFIER_LABELS, rupees, timeAgo } from '@/lib/format';
import { Brand, Radius, useTheme } from '@/lib/theme';
import type { Post } from '@/lib/types';

import { MediaCarousel, TextCard, VoicePlayer } from './media';
import { useSheet } from './sheet';
import { Avatar } from './ui';

type Counts = Pick<Post, 'liked' | 'saved' | 'reposted' | 'metoo' | 'like_count' | 'save_count' | 'repost_count' | 'metoo_count'>;

export const PostCard = memo(function PostCard({ post, promoted, onDeleted }: { post: Post; promoted?: boolean; onDeleted?: (id: number) => void }) {
  const t = useTheme();
  const { user, requireAuth } = useAuth();
  const sheet = useSheet();
  const [s, setS] = useState<Counts>({
    liked: post.liked, saved: post.saved, reposted: post.reposted, metoo: post.metoo,
    like_count: post.like_count, save_count: post.save_count, repost_count: post.repost_count, metoo_count: post.metoo_count,
  });
  const [expanded, setExpanded] = useState(false);
  const [heart] = useState(() => new Animated.Value(0));
  const cat = category(post.category);
  const voice = post.media?.find((m) => m.type === 'audio');
  const hasVisual = post.media?.some((m) => m.type === 'image' || m.type === 'video');
  const lost = rupees(post.amount_lost);
  const isAlert = post.kind === 'alert';

  const toggle = async (action: 'like' | 'save' | 'repost' | 'metoo') => {
    if (!requireAuth()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const key = ({ like: 'liked', save: 'saved', repost: 'reposted', metoo: 'metoo' } as const)[action];
    const countKey = ({ like: 'like_count', save: 'save_count', repost: 'repost_count', metoo: 'metoo_count' } as const)[action];
    const prev = s;
    setS({ ...s, [key]: !s[key], [countKey]: s[countKey] + (s[key] ? -1 : 1) });
    try {
      const r = await api.toggle(post.id, action);
      setS((cur) => ({ ...cur, [key]: r.active, [countKey]: r.count }));
    } catch (e: any) {
      setS(prev);
      Alert.alert('Could not update', e.message);
    }
  };

  const doubleTapLike = () => {
    heart.setValue(0);
    Animated.sequence([
      Animated.spring(heart, { toValue: 1, useNativeDriver: true, friction: 4 }),
      Animated.delay(350),
      Animated.timing(heart, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();
    if (!s.liked) toggle('like');
  };

  const share = () =>
    Share.share({ message: `⚠️ ${post.title}\n\nRead this scam experience on FraudAware before it happens to you.` });

  const more = () => {
    const mine = user && (user.id === post.user_id || user.role === 'admin');
    sheet({
      options: [
        ...(mine
          ? [{
            label: 'Delete', destructive: true, onPress: () =>
              Alert.alert('Delete this story?', 'This cannot be undone.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: async () => { await api.deletePost(post.id); onDeleted?.(post.id); } },
              ]),
          }]
          : [{ label: 'Report', destructive: true, onPress: report }]),
        { label: s.saved ? 'Remove from saved' : 'Save', onPress: () => toggle('save') },
        { label: 'Share', onPress: share },
        { label: 'Go to story', onPress: () => router.push(`/post/${post.id}`) },
      ],
    });
  };

  const report = () => {
    if (!requireAuth()) return;
    const reasons = [['misleading', 'It’s misleading or false'], ['personal_info', 'It shows someone’s personal info'], ['false_accusation', 'It wrongly accuses someone'], ['harassment', 'Harassment or bullying'], ['spam', 'Spam'], ['off_topic', 'Not about fraud']];
    sheet({
      title: 'Why are you reporting this story?',
      options: reasons.map(([id, label]) => ({
        label,
        onPress: async () => {
          try { await api.report(post.id, id); Alert.alert('Thanks for letting us know', 'Our moderators will review it.'); }
          catch (e: any) { Alert.alert('Could not report', e.message); }
        },
      })),
    });
  };

  const openPost = () => router.push(`/post/${post.id}`);
  const caption = post.summary ?? '';
  const long = caption.length > 120;

  return (
    <View style={{ backgroundColor: t.bg, paddingBottom: 14 }}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.push(`/user/${post.author.username}`)} style={styles.author}>
          <Avatar uri={post.author.avatar_url} name={post.author.username} size={34} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ color: t.text, fontWeight: '700', fontSize: 14 }}>{post.author.username}</Text>
              {post.author.role === 'admin' && <Ionicons name="checkmark-circle" size={14} color="#3897F0" />}
              <Text style={{ color: t.textMuted, fontSize: 14 }}>· {timeAgo(post.created_at)}</Text>
            </View>
            <Text style={{ color: t.textMuted, fontSize: 12 }} numberOfLines={1}>
              {promoted || post.amplified_until ? 'Amplified · ' : ''}{isAlert ? 'Awareness alert' : `${cat.emoji} ${cat.label}`}
            </Text>
          </View>
        </Pressable>
        <Pressable onPress={more} hitSlop={12} accessibilityLabel="More options">
          <Ionicons name="ellipsis-horizontal" size={20} color={t.text} />
        </Pressable>
      </View>

      {/* Media */}
      <View>
        {hasVisual ? <MediaCarousel media={post.media} onDoubleTap={doubleTapLike} /> : <TextCard post={post} onDoubleTap={doubleTapLike} />}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, { opacity: heart, transform: [{ scale: heart.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>
          <Ionicons name="heart" size={110} color="#fff" style={{ textShadowColor: 'rgba(0,0,0,0.25)', textShadowRadius: 12 }} />
        </Animated.View>
        {lost && (
          <View style={[styles.lost, { backgroundColor: Brand.berry }]}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Lost {lost}</Text>
          </View>
        )}
      </View>
      {voice && <VoicePlayer media={voice} />}

      {/* Actions */}
      <View style={styles.actions}>
        <View style={styles.actionGroup}>
          <Action icon={s.liked ? 'heart' : 'heart-outline'} color={s.liked ? '#FF3040' : undefined} count={s.like_count} onPress={() => toggle('like')} label="Helpful" />
          <Action icon="chatbubble-outline" count={post.comment_count} onPress={() => router.push(`/comments/${post.id}`)} label="Comments" />
          <Action icon={s.reposted ? 'repeat' : 'repeat-outline'} color={s.reposted ? Brand.leaf : undefined} count={s.repost_count} onPress={() => toggle('repost')} label="Repost" />
          <Action icon="paper-plane-outline" onPress={share} label="Share" />
        </View>
        <Action icon={s.saved ? 'bookmark' : 'bookmark-outline'} onPress={() => toggle('save')} label="Save" />
      </View>

      {/* Me too */}
      {!isAlert && (
        <Pressable onPress={() => toggle('metoo')} style={[styles.metoo, { backgroundColor: s.metoo ? Brand.blush : t.surface }]}>
          <Text style={{ fontSize: 13 }}>🙋</Text>
          <Text style={{ color: s.metoo ? Brand.ink : t.text, fontWeight: '600', fontSize: 13 }}>
            {s.metoo ? 'This happened to me too' : 'Me too'}{s.metoo_count ? ` · ${compact(s.metoo_count)}` : ''}
          </Text>
        </Pressable>
      )}

      {/* Caption */}
      {hasVisual ? (
        <Pressable onPress={() => (long && !expanded ? setExpanded(true) : openPost())} style={{ paddingHorizontal: 14, marginTop: 8 }}>
          <Text style={{ color: t.text, fontSize: 14, lineHeight: 19 }} numberOfLines={expanded ? undefined : 2}>
            <Text style={{ fontWeight: '700' }}>{post.author.username} </Text>
            <Text style={{ fontWeight: '600' }}>{post.title}. </Text>
            {caption}
          </Text>
          {long && !expanded && <Text style={{ color: t.textMuted, marginTop: 2 }}>more</Text>}
        </Pressable>
      ) : (
        <Pressable onPress={openPost} style={{ paddingHorizontal: 14, marginTop: 8 }}>
          <Text style={{ color: t.textMuted, fontSize: 14 }}>Read the full story</Text>
        </Pressable>
      )}

      {!!post.identifiers?.length && (
        <View style={styles.idRow}>
          {post.identifiers.slice(0, 3).map((i) => (
            <Pressable key={i.id} onPress={() => router.push(`/check/${i.id}`)} style={[styles.idChip, { backgroundColor: t.softDanger }]}>
              <Ionicons name="flag" size={11} color={t.danger} />
              <Text style={{ color: t.text, fontSize: 12 }} numberOfLines={1}>
                <Text style={{ fontWeight: '700' }}>{IDENTIFIER_LABELS[i.type] ?? i.type}</Text> {i.display}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {post.comment_count > 0 && (
        <Pressable onPress={() => router.push(`/comments/${post.id}`)} style={{ paddingHorizontal: 14, marginTop: 6 }}>
          <Text style={{ color: t.textMuted, fontSize: 14 }}>View all {post.comment_count} comments</Text>
        </Pressable>
      )}
    </View>
  );
});

function Action({ icon, onPress, count, color, label }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; count?: number; color?: string; label: string }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityLabel={label} style={({ pressed }) => [styles.action, { opacity: pressed ? 0.5 : 1 }]}>
      <Ionicons name={icon} size={26} color={color ?? t.text} />
      {!!count && <Text style={{ color: t.text, fontWeight: '600', fontSize: 14 }}>{compact(count)}</Text>}
    </Pressable>
  );
}

/** Square tile used in Explore and profile grids. */
export function PostTile({ post, size }: { post: Post; size: number }) {
  const t = useTheme();
  const img = post.media?.find((m) => m.type === 'image');
  const multi = (post.media?.filter((m) => m.type !== 'audio').length ?? 0) > 1;
  const voice = post.media?.some((m) => m.type === 'audio');
  const bg = [Brand.sky, Brand.blush, Brand.butter, Brand.mint][post.id % 4];
  return (
    <Pressable onPress={() => router.push(`/post/${post.id}`)} style={{ width: size, height: size * 1.25, backgroundColor: t.surface }}>
      {img ? (
        <Image source={mediaUrl(img.url)} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={120} />
      ) : (
        <View style={{ flex: 1, backgroundColor: bg, padding: 10, justifyContent: 'flex-end' }}>
          <Text style={{ fontSize: 18, marginBottom: 4 }}>{category(post.category).emoji}</Text>
          <Text style={{ color: Brand.ink, fontWeight: '800', fontSize: 13, lineHeight: 16 }} numberOfLines={4}>{post.title}</Text>
        </View>
      )}
      <View style={{ position: 'absolute', top: 6, right: 6 }}>
        {multi && <Ionicons name="copy" size={16} color="#fff" style={styles.shadow} />}
        {!multi && voice && <Ionicons name="mic" size={16} color={img ? '#fff' : Brand.ink} style={img ? styles.shadow : undefined} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 10 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  lost: { position: 'absolute', left: 12, bottom: 12, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.pill },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingTop: 10 },
  actionGroup: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 2 },
  metoo: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginLeft: 14, marginTop: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.pill },
  idRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, marginTop: 8 },
  idChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.pill, maxWidth: '100%' },
  shadow: { textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4 },
});
