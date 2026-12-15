import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { category, IDENTIFIER_LABELS, rupees, timeAgo } from '@/lib/format';
import { Font, Radius, useTheme, themed } from '@/lib/theme';
import type { Identifier, Post } from '@/lib/types';

export default function CheckScreen() {
  const t = useTheme();
  const styles = useStyles();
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
    <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name="warning" size={16} color={t.danger} />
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
              <Text style={{ color: t.text, fontSize: 12, fontFamily: Font.bodyBold }}>{category(c).short}</Text>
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
  const t = useTheme();
  return (
    <View>
      <Text style={{ color: t.text, fontSize: 22, fontFamily: Font.head, letterSpacing: -0.4 }}>{n}</Text>
      <Text style={{ color: t.textMuted, fontSize: 12, fontFamily: Font.bodyMedium }}>{label}</Text>
    </View>
  );
}

const useStyles = themed((t) => ({
  card: { margin: 16, padding: 16, borderRadius: Radius.xl, borderWidth: 1, borderLeftWidth: 4, borderLeftColor: t.danger, gap: 10 },
  kicker: { color: t.danger, fontFamily: Font.bodyBold, fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  value: { color: t.text, fontFamily: Font.head, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  stats: { flexDirection: 'row', gap: 28, paddingVertical: 4 },
  meta: { color: t.textMuted, fontSize: 12, fontFamily: Font.body },
  tag: { borderWidth: 1, borderColor: t.border, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.sm },
}));
