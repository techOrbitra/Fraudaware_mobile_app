import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IdentifierRow } from '@/components/identifier-row';
import { PostRow } from '@/components/post-card';
import { CategoryMark, Empty, Label, Loading, SectionTitle } from '@/components/ui';
import { api } from '@/lib/api';
import { CATEGORIES, category } from '@/lib/format';
import { Brand, Font, Radius, TAB_SPACE, useTheme } from '@/lib/theme';
import type { Identifier, Post } from '@/lib/types';

const QUICK = ['UPI ID', 'Phone number', 'Website link', 'Job offer'];

/** "Is this a scam?": check a number / UPI / link, then browse scam types as a bento grid. */
export default function Check() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | undefined>();
  const [posts, setPosts] = useState<Post[]>([]);
  const [matches, setMatches] = useState<Identifier[]>([]);
  const [top, setTop] = useState<Identifier[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.checkTop().then((r) => setTop(r.identifiers)).catch(() => {});
  }, []);

  const query = q.trim();
  const active = query.length >= 2 || !!cat;

  useEffect(() => {
    if (!active) return;
    let live = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [feed, check] = await Promise.all([
          api.feed({ q: query || undefined, category: cat, limit: 30 }),
          query.length >= 3 ? api.check(query).catch(() => ({ results: [] as Identifier[] })) : Promise.resolve({ results: [] as Identifier[] }),
        ]);
        if (!live) return;
        setPosts(feed.posts);
        setMatches(check.results);
      } catch {
        if (live) setPosts([]);
      } finally {
        if (live) setLoading(false);
      }
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query, cat, active]);

  const cats = Object.entries(CATEGORIES);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: TAB_SPACE }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {/* Hero checker */}
        <View style={styles.hero}>
          <Label>Scam check</Label>
          <Text style={styles.heroTitle}>Verify before you trust</Text>
          <Text style={styles.heroBody}>Search a phone number, UPI ID, email or website against reports from the community.</Text>
          <View style={[styles.search, { borderColor: t.border }]}>
            <Ionicons name="search" size={20} color={Brand.mute} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="e.g. 98765 43210 or name@okbank"
              placeholderTextColor={t.textFaint}
              style={styles.input}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {q.length > 0 && (
              <Pressable onPress={() => { setQ(''); Keyboard.dismiss(); }} hitSlop={10} accessibilityLabel="Clear">
                <Ionicons name="close-circle" size={20} color={Brand.mute} />
              </Pressable>
            )}
          </View>
          {!q && (
            <View style={styles.quick}>
              {QUICK.map((k) => (
                <View key={k} style={[styles.quickChip, { borderColor: t.border }]}>
                  <Text style={{ color: t.textMuted, fontFamily: Font.bodyMedium, fontSize: 12 }}>{k}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Verdict */}
        {query.length >= 3 && !loading && (
          <View style={[styles.verdict, { backgroundColor: t.card, borderColor: matches.length ? Brand.coralDeep : Brand.leaf }]}>
            <Ionicons name={matches.length ? 'warning' : 'checkmark-circle'} size={26} color={matches.length ? Brand.coralDeep : Brand.leaf} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: matches.length ? Brand.coralDeep : Brand.leaf, fontFamily: Font.bodyBold, fontSize: 16 }}>
                {matches.length ? `High risk: reported ${matches.reduce((n, m) => n + (m.reports || 1), 0)} times` : 'No reports found'}
              </Text>
              <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 13, lineHeight: 19 }}>
                {matches.length ? 'People flagged this in their scam stories. Do not pay or share any code.' : 'That does not make it safe. Never share an OTP, PIN or password.'}
              </Text>
            </View>
          </View>
        )}
        {query.length >= 3 && matches.length > 0 && (
          <View style={{ marginTop: 10 }}>{matches.map((i) => <IdentifierRow key={i.id} i={i} />)}</View>
        )}

        {active ? (
          <>
            <SectionTitle title={cat ? category(cat).label : 'Matching stories'} action={cat ? 'All types' : undefined} onAction={() => setCat(undefined)} />
            {loading ? <Loading /> : posts.length ? posts.map((p) => <PostRow key={p.id} post={p} />) : (
              <Empty icon="search-outline" title="Nothing found" body="Try another word, number or UPI ID." />
            )}
          </>
        ) : (
          <>
            {top.length > 0 && (
              <>
                <SectionTitle title="Most reported this month" />
                {top.slice(0, 4).map((i) => <IdentifierRow key={i.id} i={i} />)}
              </>
            )}
            <SectionTitle title="Browse by scam type" />
            <View style={styles.grid}>
              {cats.map(([id, c]) => (
                <Pressable
                  key={id}
                  onPress={() => setCat(id)}
                  style={({ pressed }) => [styles.gridItem, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.85 : 1 }]}>
                  <CategoryMark id={id} size={34} />
                  <Text style={[styles.gridTitle, { color: t.text }]} numberOfLines={2}>{c.short}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { marginHorizontal: 16, gap: 6, paddingBottom: 4 },
  heroTitle: { color: Brand.ink, fontFamily: Font.head, fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
  heroBody: { color: Brand.mute, fontFamily: Font.body, fontSize: 14, lineHeight: 20 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: Radius.lg, borderWidth: 1, paddingHorizontal: 14, marginTop: 10 },
  input: { flex: 1, color: Brand.ink, fontFamily: Font.body, fontSize: 15, paddingVertical: 13 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  quickChip: { borderWidth: 1, paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.sm },
  verdict: { flexDirection: 'row', gap: 12, alignItems: 'center', marginHorizontal: 16, marginTop: 14, padding: 14, borderRadius: Radius.xl, borderWidth: 1, borderLeftWidth: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, paddingHorizontal: 16 },
  gridItem: { width: '32%', minHeight: 92, borderRadius: Radius.xl, borderWidth: 1, padding: 10, gap: 8 },
  gridTitle: { fontFamily: Font.bodyBold, fontSize: 12, lineHeight: 16 },
});
