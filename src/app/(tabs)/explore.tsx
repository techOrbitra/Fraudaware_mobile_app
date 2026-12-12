import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { FlatList, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IdentifierRow } from '@/components/identifier-row';
import { PostTile } from '@/components/post-card';
import { Chip, Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { CATEGORIES, category } from '@/lib/format';
import { Radius, useTheme } from '@/lib/theme';
import type { Identifier, Post } from '@/lib/types';

export default function Explore() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tile = (width - 2) / 3;
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | undefined>();
  const [posts, setPosts] = useState<Post[]>([]);
  const [matches, setMatches] = useState<Identifier[]>([]);
  const [top, setTop] = useState<Identifier[]>([]);
  const [loading, setLoading] = useState(true);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    api.checkTop().then((r) => setTop(r.identifiers)).catch(() => {});
  }, []);

  useEffect(() => {
    const query = q.trim();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [feed, check] = await Promise.all([
          api.feed({ q: query || undefined, category: cat, sort: query ? 'latest' : 'top', limit: 45 }),
          query.length >= 3 ? api.check(query).catch(() => ({ results: [] as Identifier[] })) : Promise.resolve({ results: [] as Identifier[] }),
        ]);
        setPosts(feed.posts);
        setMatches(check.results);
      } catch {
        setPosts([]);
      } finally {
        setLoading(false);
      }
    }, query ? 350 : 0);
    return () => clearTimeout(timer);
  }, [q, cat]);

  const searching = q.trim().length > 0;

  const header = (
    <View>
      {searching && q.trim().length >= 3 && (
        <View style={[styles.checkCard, { backgroundColor: matches.length ? t.softDanger : t.softSafe }]}>
          <Ionicons name={matches.length ? 'warning' : 'shield-checkmark'} size={22} color={matches.length ? t.danger : t.safe} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontWeight: '800', fontSize: 15 }}>
              {matches.length ? `Reported by the community` : 'No reports found'}
            </Text>
            <Text style={{ color: t.textMuted, fontSize: 13 }}>
              {matches.length ? 'Be careful. People flagged this as part of a scam.' : 'That doesn’t make it safe. Never share an OTP, PIN or password.'}
            </Text>
          </View>
        </View>
      )}
      {searching && matches.map((i) => <IdentifierRow key={i.id} i={i} />)}

      {!searching && (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 12, paddingVertical: 10 }}>
            <Chip label="For you" active={!cat} onPress={() => setCat(undefined)} />
            {Object.entries(CATEGORIES).map(([id, c]) => (
              <Chip key={id} label={`${c.emoji} ${c.short}`} active={cat === id} onPress={() => setCat(cat === id ? undefined : id)} />
            ))}
          </ScrollView>
          {!cat && top.length > 0 && (
            <View style={{ paddingBottom: 6 }}>
              <Text style={[styles.section, { color: t.text }]}>Most reported this month</Text>
              {top.slice(0, 4).map((i) => <IdentifierRow key={i.id} i={i} />)}
            </View>
          )}
        </>
      )}
      {searching && <Text style={[styles.section, { color: t.text }]}>Stories</Text>}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={styles.searchRow}>
        <View style={[styles.search, { backgroundColor: t.surface2 }]}>
          <Ionicons name="search" size={18} color={t.textMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Search or check a number, UPI ID, link…"
            placeholderTextColor={t.textMuted}
            style={{ flex: 1, color: t.text, fontSize: 15, paddingVertical: 9 }}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {q.length > 0 && (
            <Pressable onPress={() => setQ('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={t.textMuted} />
            </Pressable>
          )}
        </View>
        {(focused || searching) && (
          <Pressable onPress={() => { setQ(''); Keyboard.dismiss(); }}>
            <Text style={{ color: t.text, fontWeight: '600', fontSize: 15 }}>Cancel</Text>
          </Pressable>
        )}
      </View>
      <FlatList
        data={loading ? [] : posts}
        numColumns={3}
        keyExtractor={(p) => String(p.id)}
        columnWrapperStyle={{ gap: 1 }}
        contentContainerStyle={{ gap: 1, paddingBottom: 24 }}
        renderItem={({ item }) => <PostTile post={item} size={tile} />}
        ListHeaderComponent={header}
        ListEmptyComponent={loading ? <Loading /> : <Empty icon="search-outline" title="Nothing found" body={cat ? `No stories in ${category(cat).label} yet.` : 'Try another word, number or UPI ID.'} />}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 8 },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: Radius.md, paddingHorizontal: 12 },
  section: { fontWeight: '800', fontSize: 16, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6 },
  checkCard: { flexDirection: 'row', gap: 12, alignItems: 'center', margin: 12, padding: 14, borderRadius: Radius.lg },
});
