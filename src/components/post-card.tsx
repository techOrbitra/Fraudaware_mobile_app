import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { category, compact, IDENTIFIER_LABELS, rupees, timeAgo } from '@/lib/format';
import { Brand, Font, Radius, useTheme } from '@/lib/theme';
import type { Post } from '@/lib/types';

import { MediaStrip, VoicePlayer } from './media';
import { useSheet } from './sheet';
import { Avatar, CategoryMark } from './ui';

type Counts = Pick<Post, 'liked' | 'saved' | 'reposted' | 'metoo' | 'like_count' | 'save_count' | 'repost_count' | 'metoo_count'>;

const SEVERITY = {
  critical: { tint: Brand.blush, color: Brand.berry, label: 'Urgent' },
  warning: { tint: Brand.butter, color: Brand.gold, label: 'Warning' },
  info: { tint: Brand.sky, color: Brand.ink, label: 'Advisory' },
};

/**
 * A story: byline, headline, excerpt, key facts (amount lost, scam type), evidence,
 * flagged scammer details, then actions.
 */
export const PostCard = memo(function PostCard({ post, promoted, full, onDeleted }: { post: Post; promoted?: boolean; full?: boolean; onDeleted?: (id: number) => void }) {
  const t = useTheme();
  const { user, requireAuth } = useAuth();
  const sheet = useSheet();
  const [s, setS] = useState<Counts>({
    liked: post.liked, saved: post.saved, reposted: post.reposted, metoo: post.metoo,
    like_count: post.like_count, save_count: post.save_count, repost_count: post.repost_count, metoo_count: post.metoo_count,
  });
  const cat = category(post.category);
  const voice = post.media?.find((m) => m.type === 'audio');
  const lost = rupees(post.amount_lost);
  const isAlert = post.kind === 'alert';
  const sev = SEVERITY[post.severity ?? 'info'] ?? SEVERITY.info;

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

  const share = () => Share.share({ message: `${post.title}\n\nRead this on FraudAware before it happens to you.` });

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

  const more = () => {
    const mine = user && (user.id === post.user_id || user.role === 'admin');
    sheet({
      options: [
        { label: s.reposted ? 'Undo repost' : 'Repost to warn others', onPress: () => toggle('repost') },
        { label: 'Share outside the app', onPress: share },
        mine
          ? {
            label: 'Delete story', destructive: true, onPress: () =>
              Alert.alert('Delete this story?', 'This cannot be undone.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: async () => { await api.deletePost(post.id); onDeleted?.(post.id); } },
              ]),
          }
          : { label: 'Report story', destructive: true, onPress: report },
      ],
    });
  };

  const open = () => !full && router.push(`/post/${post.id}`);

  return (
    <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
      {/* Byline: who shared it, what kind of scam, when */}
      <View style={styles.top}>
        <Pressable onPress={() => router.push(`/user/${post.author.username}`)} hitSlop={6}>
          <Avatar uri={post.author.avatar_url} name={post.author.username} size={34} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 14 }} numberOfLines={1}>{post.author.username}</Text>
            {post.author.role === 'admin' && <Ionicons name="shield-checkmark" size={13} color={Brand.leaf} />}
          </View>
          <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 12 }} numberOfLines={1}>
            {isAlert ? 'FraudAware advisory' : cat.label} · {timeAgo(post.created_at)} ago
          </Text>
        </View>
        <Pressable onPress={more} hitSlop={12} accessibilityLabel="Story options">
          <Ionicons name="ellipsis-horizontal" size={18} color={t.textMuted} />
        </Pressable>
      </View>

      {(isAlert || promoted || post.amplified_until) && (
        <View style={styles.tags}>
          {isAlert && (
            <View style={[styles.tag, { backgroundColor: sev.tint }]}>
              <Ionicons name="alert-circle" size={12} color={sev.color} />
              <Text style={[styles.tagText, { color: sev.color }]}>{sev.label}</Text>
            </View>
          )}
          {(promoted || post.amplified_until) && (
            <View style={[styles.tag, { backgroundColor: t.surface2 }]}>
              <Ionicons name="trending-up" size={12} color={t.textMuted} />
              <Text style={[styles.tagText, { color: t.textMuted }]}>Promoted</Text>
            </View>
          )}
        </View>
      )}

      {/* Headline and excerpt */}
      <Pressable onPress={open}>
        <Text style={[styles.title, { color: t.text }]}>{post.title}</Text>
        <Text style={[styles.summary, { color: t.textMuted }]} numberOfLines={full ? undefined : 3}>{post.summary}</Text>
      </Pressable>

      {lost && (
        <View style={[styles.facts, { borderColor: t.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.factLabel}>AMOUNT LOST</Text>
            <Text style={[styles.factValue, { color: Brand.coralDeep }]}>{lost}</Text>
          </View>
          <View style={[styles.factDivider, { backgroundColor: t.border }]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.factLabel}>SCAM TYPE</Text>
            <Text style={[styles.factValue, { color: t.text }]} numberOfLines={1}>{cat.short}</Text>
          </View>
        </View>
      )}

      {voice && <VoicePlayer media={voice} />}
      <MediaStrip media={post.media ?? []} />

      {!!post.identifiers?.length && (
        <View style={styles.ids}>
          {post.identifiers.slice(0, full ? 10 : 3).map((i) => (
            <Pressable key={i.id} onPress={() => router.push(`/check/${i.id}`)} style={[styles.idChip, { backgroundColor: t.surface, borderColor: t.border }]}>
              <Ionicons name="alert-circle-outline" size={13} color={Brand.coralDeep} />
              <Text style={{ color: t.text, fontFamily: Font.body, fontSize: 12 }} numberOfLines={1}>
                <Text style={{ fontFamily: Font.bodyBold }}>{IDENTIFIER_LABELS[i.type] ?? i.type}</Text>  {i.display}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Actions */}
      <View style={[styles.actions, { borderTopColor: t.border }]}>
        <Action icon={s.liked ? 'thumbs-up' : 'thumbs-up-outline'} label="Helpful" count={s.like_count} active={s.liked} onPress={() => toggle('like')} />
        {!isAlert && <Action icon={s.metoo ? 'people' : 'people-outline'} label="Me too" count={s.metoo_count} active={s.metoo} onPress={() => toggle('metoo')} />}
        <Action icon="chatbubble-outline" label="Reply" count={post.comment_count} onPress={() => router.push(`/comments/${post.id}`)} />
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => toggle('save')} hitSlop={10} accessibilityLabel={s.saved ? 'Remove from saved' : 'Save'} style={styles.iconBtn}>
          <Ionicons name={s.saved ? 'bookmark' : 'bookmark-outline'} size={19} color={s.saved ? Brand.ink : t.textMuted} />
        </Pressable>
        <Pressable onPress={share} hitSlop={10} accessibilityLabel="Share" style={styles.iconBtn}>
          <Ionicons name="share-outline" size={19} color={t.textMuted} />
        </Pressable>
      </View>
    </View>
  );
});

function Action({ icon, label, onPress, count, active }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; count?: number; active?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={4} style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={17} color={active ? Brand.ink : t.textMuted} />
      <Text style={{ color: active ? Brand.ink : t.textMuted, fontFamily: active ? Font.bodyBold : Font.bodyMedium, fontSize: 13 }}>
        {count ? compact(count) : label}
      </Text>
    </Pressable>
  );
}

/** Compact row used in profile, saved and search lists. */
export function PostRow({ post }: { post: Post }) {
  const t = useTheme();
  const cat = category(post.category);
  const lost = rupees(post.amount_lost);
  return (
    <Pressable onPress={() => router.push(`/post/${post.id}`)} style={({ pressed }) => [styles.row, { backgroundColor: t.card, borderBottomColor: t.border, opacity: pressed ? 0.85 : 1 }]}>
      <CategoryMark id={post.category} size={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 15, lineHeight: 20 }} numberOfLines={2}>{post.title}</Text>
        <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 12 }} numberOfLines={1}>
          {cat.short} · {timeAgo(post.created_at)} ago{lost ? ` · ${lost} lost` : ''}{post.like_count ? ` · ${post.like_count} helpful` : ''}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={t.textFaint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', marginBottom: 8, borderTopWidth: 1, borderBottomWidth: 1, paddingHorizontal: 16, paddingVertical: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  tags: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.sm },
  tagText: { fontFamily: Font.bodyBold, fontSize: 11, letterSpacing: 0.2 },
  title: { fontFamily: Font.bodyBold, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  summary: { fontFamily: Font.body, fontSize: 14, lineHeight: 21, marginTop: 4 },
  facts: { flexDirection: 'row', alignItems: 'center', marginTop: 12, borderWidth: 1, borderRadius: Radius.lg, paddingVertical: 10, paddingHorizontal: 12 },
  factLabel: { color: '#8C93A3', fontFamily: Font.bodyBold, fontSize: 10, letterSpacing: 0.8 },
  factValue: { fontFamily: Font.head, fontSize: 16, marginTop: 2 },
  factDivider: { width: 1, alignSelf: 'stretch', marginHorizontal: 12 },
  ids: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  idChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 5, borderRadius: Radius.md, borderWidth: 1, maxWidth: '100%' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12, paddingTop: 10, borderTopWidth: 1 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4 },
  iconBtn: { padding: 4, marginLeft: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
});
