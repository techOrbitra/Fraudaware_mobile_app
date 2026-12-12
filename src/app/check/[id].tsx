import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { category, IDENTIFIER_LABELS, rupees, timeAgo } from '@/lib/format';
import { Brand, Font, Radius, useTheme } from '@/lib/theme';
import type { Identifier, Post } from '@/lib/types';

export default function CheckScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<{ identifier: Identifier; posts: Post[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.identifier(id).then(setData).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <Empty icon="shield-outline" title="Nothing to show" body={error} />;
  if (!data) return <Loading />;
  const { identifier: i, posts } = data;
  const lost = rupees(i.amount_lost);

  const header = (
    <View style={[styles.card, { backgroundColor: Brand.berry }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name="warning" size={18} color="#fff" />
        <Text style={styles.kicker}>{IDENTIFIER_LABELS[i.type] ?? i.type} reported as a scam</Text>
      </View>
      <Text style={styles.value} selectable>{i.display}</Text>
      <View style={styles.stats}>
        <Stat n={String(i.reports)} label={i.reports === 1 ? 'report' : 'reports'} />
        <Stat n={String(i.reporters)} label="people" />
        {lost && <Stat n={lost} label="lost" />}
      </View>
      <Text style={styles.meta}>
        First seen {timeAgo(i.first_seen)} ago · last seen {timeAgo(i.last_seen)} ago
      </Text>
      {!!i.categories?.length && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {i.categories.map((c) => (
            <View key={c} style={styles.tag}>
              <Text style={{ color: '#fff', fontSize: 12, fontFamily: Font.bodyBold }}>{category(c).emoji} {category(c).short}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      data={posts}
      keyExtractor={(p) => String(p.id)}
      renderItem={({ item }) => <PostCard post={item} />}
      ListHeaderComponent={header}
    />
  );
}

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <View>
      <Text style={{ color: '#fff', fontSize: 26, fontFamily: Font.head }}>{n}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontFamily: Font.body }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { margin: 16, padding: 20, borderRadius: Radius.xl, gap: 10 },
  kicker: { color: '#fff', fontFamily: Font.bodyBold, fontSize: 13 },
  value: { color: '#fff', fontFamily: Font.head, fontSize: 28, lineHeight: 34 },
  stats: { flexDirection: 'row', gap: 28 },
  meta: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontFamily: Font.body },
  tag: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
});
