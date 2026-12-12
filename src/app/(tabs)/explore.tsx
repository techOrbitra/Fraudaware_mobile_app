import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IdentifierRow } from '@/components/identifier-row';
import { PostRow } from '@/components/post-card';
import { Empty, Loading, SectionTitle } from '@/components/ui';
import { api } from '@/lib/api';
import { CATEGORIES, category } from '@/lib/format';
import { Brand, Font, Lift, Radius, TAB_SPACE, Tints, useTheme } from '@/lib/theme';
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
        <View style={[styles.hero, { backgroundColor: Brand.sky }]}>
          <Text style={styles.heroTitle}>
            Is this a <Text style={{ color: Brand.coralDeep }}>scam?</Text>
          </Text>
          <Text style={styles.heroBody}>Paste a number, UPI ID, email or link. See if our community has reported it.</Text>
          <View style={[styles.search, Lift]}>
            <Ionicons name="search" size={20} color={Brand.mute} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="e.g. 98765 43210 or name@okbank"
              placeholderTextColor="#8A91B4"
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
                <View key={k} style={styles.quickChip}>
                  <Text style={{ color: Brand.ink, fontFamily: Font.bodyMedium, fontSize: 12 }}>{k}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Verdict */}
        {query.length >= 3 && !loading && (
          <View style={[styles.verdict, { backgroundColor: matches.length ? Brand.blush : Brand.mint }]}>
            <View style={[styles.verdictIcon, { backgroundColor: matches.length ? Brand.berry : Brand.leaf }]}>
              <Ionicons name={matches.length ? 'flag' : 'checkmark'} size={22} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: matches.length ? Brand.berry : Brand.leaf, fontFamily: Font.head, fontSize: 19 }}>
                {matches.length ? 'Reported by our community' : 'No reports yet'}
              </Text>
              <Text style={{ color: Brand.ink, fontFamily: Font.body, fontSize: 14, lineHeight: 20 }}>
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
            <SectionTitle title="Learn the scam types" />
            <View style={styles.bento}>
              {cats.map(([id, c], i) => {
                const wide = i % 5 === 0;
                return (
                  <Pressable
                    key={id}
                    onPress={() => setCat(id)}
                    style={({ pressed }) => [styles.bentoTile, { width: wide ? '100%' : '48.5%', backgroundColor: Tints[i % Tints.length], minHeight: wide ? 92 : 112, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', opacity: pressed ? 0.85 : 1 }]}>
                    <Text style={{ fontSize: wide ? 36 : 28 }}>{c.emoji}</Text>
                    <View style={{ flex: 1, justifyContent: 'flex-end', marginLeft: wide ? 12 : 0 }}>
                      <Text style={styles.bentoTitle}>{wide ? c.label : c.short}</Text>
                    </View>
                    {wide && <Ionicons name="arrow-forward" size={18} color={Brand.ink} />}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { marginHorizontal: 16, borderRadius: Radius.xl, padding: 20, gap: 8 },
  heroTitle: { color: Brand.ink, fontFamily: Font.head, fontSize: 32, lineHeight: 38 },
  heroBody: { color: Brand.mute, fontFamily: Font.body, fontSize: 15, lineHeight: 21 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: Radius.lg, paddingHorizontal: 14, marginTop: 8 },
  input: { flex: 1, color: Brand.ink, fontFamily: Font.body, fontSize: 16, paddingVertical: 14 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  quickChip: { backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  verdict: { flexDirection: 'row', gap: 12, alignItems: 'center', marginHorizontal: 16, marginTop: 14, padding: 16, borderRadius: Radius.xl },
  verdictIcon: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  bento: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, paddingHorizontal: 16 },
  bentoTile: { borderRadius: Radius.xl, padding: 16 },
  bentoTitle: { color: Brand.ink, fontFamily: Font.head, fontSize: 17, lineHeight: 21, marginTop: 8 },
});
