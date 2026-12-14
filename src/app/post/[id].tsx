import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { CONTACTS } from '@/lib/format';
import { Brand, Font, Radius, useTheme } from '@/lib/theme';
import type { Post } from '@/lib/types';

const SECTIONS = [
  ['how_it_started', 'How it started'],
  ['what_promised', 'What they promised'],
  ['steps_taken', 'What I did'],
  ['how_realised', 'How I realised'],
] as const;

export default function PostScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.post(id).then((r) => setPost(r.post)).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <Empty icon="alert-circle-outline" title="Report not found" body={error} />;
  if (!post) return <Loading />;

  const flags = (post.warning_signs ?? '').split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
            <PostCard post={post} full onDeleted={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={{ paddingHorizontal: 16, gap: 16, paddingTop: 8 }}>
        {SECTIONS.map(([k, label]) => {
          const v = post[k];
          return v ? (
            <View key={label}>
              <Text style={[styles.h, { color: t.text }]}>{label}</Text>
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 23, fontFamily: Font.body }}>{v}</Text>
            </View>
          ) : null;
        })}
        {post.contact_method && (
          <Text style={{ color: t.textMuted, fontFamily: Font.body }}>Contacted via <Text style={{ color: t.text, fontFamily: Font.bodyBold }}>{CONTACTS[post.contact_method] ?? post.contact_method}</Text></Text>
        )}
        {flags.length > 0 && (
          <View style={[styles.box, { backgroundColor: t.card, borderWidth: 1, borderColor: t.border, borderLeftWidth: 4, borderLeftColor: Brand.coralDeep }]}>
            <Text style={[styles.h, { color: Brand.ink }]}>Warning signs</Text>
            {flags.map((f) => (
              <View key={f} style={{ flexDirection: 'row', gap: 8 }}>
                <Ionicons name="alert-circle-outline" size={17} color={Brand.coralDeep} style={{ marginTop: 2 }} />
                <Text style={{ color: Brand.ink, flex: 1, lineHeight: 22, fontFamily: Font.body, fontSize: 15 }}>{f}</Text>
              </View>
            ))}
          </View>
        )}
        {!!post.links?.length &&
          post.links.map((l) => (
            <Pressable key={l} onPress={() => Linking.openURL(l)} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <Ionicons name="link" size={16} color={t.link} />
              <Text style={{ color: t.link, fontFamily: Font.bodyMedium }} numberOfLines={1}>{l}</Text>
            </Pressable>
          ))}
        <View style={[styles.box, { backgroundColor: t.surface2 }]}>
          <Text style={{ color: t.textMuted, fontSize: 13, lineHeight: 19, fontFamily: Font.body }}>
            This is a user-submitted experience and has not been verified by FraudAware. If you lost money, call the cyber helpline 1930 or report at cybercrime.gov.in.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  h: { fontFamily: Font.bodyBold, fontSize: 16, marginBottom: 4, color: Brand.ink },
  box: { padding: 14, borderRadius: Radius.xl, gap: 8 },
});
