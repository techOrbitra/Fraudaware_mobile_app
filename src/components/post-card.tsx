import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { category, compact, IDENTIFIER_LABELS, rupees, timeAgo } from '@/lib/format';
import { Brand, Font, Lift, Radius, Tints, useTheme } from '@/lib/theme';
import type { Post } from '@/lib/types';

import { MediaStrip, VoicePlayer } from './media';
import { useSheet } from './sheet';
import { Avatar } from './ui';

type Counts = Pick<Post, 'liked' | 'saved' | 'reposted' | 'metoo' | 'like_count' | 'save_count' | 'repost_count' | 'metoo_count'>;

const SEVERITY = {
  critical: { tint: Brand.blush, color: Brand.berry, label: 'Urgent warning' },
  warning: { tint: Brand.butter, color: '#8A5A00', label: 'Warning' },
  info: { tint: Brand.sky, color: Brand.ink, label: 'Heads up' },
};

/**
 * A story card: category and time on top, the headline in Baloo, an excerpt,
 * evidence pictures inside the card, scammer details, then labelled actions.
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
  const tint = Tints[post.id % Tints.length];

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

  const share = () => Share.share({ message: `${post.title}\n\nRead this on FraudAware before it happens to you. Raise the flag.` });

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
    <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }, Lift]}>
      {/* Top line: what kind of scam, and when */}
      <View style={styles.top}>
        {isAlert ? (
          <View style={[styles.tag, { backgroundColor: sev.tint }]}>
            <Ionicons name="megaphone" size={13} color={sev.color} />
            <Text style={[styles.tagText, { color: sev.color }]}>{sev.label}</Text>
          </View>
        ) : (
          <View style={[styles.tag, { backgroundColor: tint }]}>
            <Text style={{ fontSize: 13 }}>{cat.emoji}</Text>
            <Text style={[styles.tagText, { color: Brand.ink }]}>{cat.short}</Text>
          </View>
        )}
        {(promoted || post.amplified_until) && (
          <View style={[styles.tag, { backgroundColor: Brand.butter }]}>
            <Ionicons name="trending-up" size={13} color={Brand.ink} />
            <Text style={[styles.tagText, { color: Brand.ink }]}>Boosted</Text>
          </View>
        )}
        <View style={{ flex: 1 }} />
        <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 13 }}>{timeAgo(post.created_at)} ago</Text>
        <Pressable onPress={more} hitSlop={12} accessibilityLabel="Story options">
          <Ionicons name="ellipsis-vertical" size={18} color={t.textMuted} />
        </Pressable>
      </View>

      {/* Headline and excerpt */}
      <Pressable onPress={open}>
        <Text style={styles.title}>{post.title}</Text>
        <Text style={[styles.summary, { color: t.textMuted }]} numberOfLines={full ? undefined : 3}>{post.summary}</Text>
      </Pressable>

      {lost && (
        <View style={[styles.lost, { backgroundColor: Brand.blush }]}>
          <Ionicons name="trending-down" size={15} color={Brand.berry} />
          <Text style={{ color: Brand.berry, fontFamily: Font.bodyBold, fontSize: 14 }}>{lost} lost</Text>
        </View>
      )}

      {voice && <VoicePlayer media={voice} />}
      <MediaStrip media={post.media ?? []} />

      {!!post.identifiers?.length && (
        <View style={styles.ids}>
          {post.identifiers.slice(0, full ? 10 : 3).map((i) => (
            <Pressable key={i.id} onPress={() => router.push(`/check/${i.id}`)} style={[styles.idChip, { borderColor: Brand.coral }]}>
              <Ionicons name="flag" size={12} color={Brand.coralDeep} />
              <Text style={{ color: t.text, fontFamily: Font.body, fontSize: 13 }} numberOfLines={1}>
                <Text style={{ fontFamily: Font.bodyBold }}>{IDENTIFIER_LABELS[i.type] ?? i.type}</Text> {i.display}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Who shared it */}
      <Pressable onPress={() => router.push(`/user/${post.author.username}`)} style={styles.author}>
        <Avatar uri={post.author.avatar_url} name={post.author.username} size={26} />
        <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 13 }}>
          Shared by <Text style={{ color: t.text, fontFamily: Font.bodyBold }}>{post.author.username}</Text>
        </Text>
        {post.author.role === 'admin' && <Ionicons name="shield-checkmark" size={14} color={Brand.leaf} />}
      </Pressable>

      {/* Actions with words, not just icons */}
      <View style={[styles.actions, { borderTopColor: t.border }]}>
        <Action icon={s.liked ? 'thumbs-up' : 'thumbs-up-outline'} label="Helpful" count={s.like_count} active={s.liked} onPress={() => toggle('like')} />
        {!isAlert && <Action icon={s.metoo ? 'hand-left' : 'hand-left-outline'} label="Me too" count={s.metoo_count} active={s.metoo} onPress={() => toggle('metoo')} />}
        <Action icon="chatbubble-ellipses-outline" label="Reply" count={post.comment_count} onPress={() => router.push(`/comments/${post.id}`)} />
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => toggle('save')} hitSlop={10} accessibilityLabel={s.saved ? 'Remove from saved' : 'Save'} style={styles.iconBtn}>
          <Ionicons name={s.saved ? 'bookmark' : 'bookmark-outline'} size={20} color={s.saved ? Brand.coralDeep : t.textMuted} />
        </Pressable>
        <Pressable onPress={share} hitSlop={10} accessibilityLabel="Share" style={styles.iconBtn}>
          <Ionicons name="share-social-outline" size={20} color={t.textMuted} />
        </Pressable>
      </View>
    </View>
  );
});

function Action({ icon, label, onPress, count, active }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; count?: number; active?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.action, { backgroundColor: active ? Brand.sky : 'transparent', opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={17} color={active ? Brand.ink : t.textMuted} />
      <Text style={{ color: active ? Brand.ink : t.textMuted, fontFamily: Font.bodyBold, fontSize: 13 }}>
        {label}{count ? ` ${compact(count)}` : ''}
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
    <Pressable onPress={() => router.push(`/post/${post.id}`)} style={({ pressed }) => [styles.row, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.85 : 1 }]}>
      <View style={[styles.rowIcon, { backgroundColor: Tints[post.id % Tints.length] }]}>
        <Text style={{ fontSize: 22 }}>{cat.emoji}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: t.text, fontFamily: Font.headSemi, fontSize: 16, lineHeight: 20 }} numberOfLines={2}>{post.title}</Text>
        <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 13 }} numberOfLines={1}>
          {cat.short} · {timeAgo(post.created_at)} ago{lost ? ` · ${lost} lost` : ''}{post.like_count ? ` · ${post.like_count} helpful` : ''}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginBottom: 14, borderRadius: Radius.xl, borderWidth: StyleSheet.hairlineWidth, padding: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  tagText: { fontFamily: Font.bodyBold, fontSize: 12 },
  title: { color: Brand.ink, fontFamily: Font.head, fontSize: 21, lineHeight: 26 },
  summary: { fontFamily: Font.body, fontSize: 15, lineHeight: 22, marginTop: 6 },
  lost: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.pill },
  ids: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  idChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill, borderWidth: 1, borderStyle: 'dashed', maxWidth: '100%' },
  author: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 7, borderRadius: Radius.pill },
  iconBtn: { padding: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginBottom: 10, padding: 12, borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth },
  rowIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
