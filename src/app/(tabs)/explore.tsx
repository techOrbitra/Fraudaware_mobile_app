import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { IdentifierRow } from '@/components/identifier-row';
import { PostRow } from '@/components/post-card';
import { Band, Button, CategoryMark, Empty, Loading, SectionTitle, Stat } from '@/components/ui';
import { api } from '@/lib/api';
import { CATEGORIES, category, compact, rupees } from '@/lib/format';
import { Font, Radius, TAB_SPACE, useTheme, themed } from '@/lib/theme';
import type { Identifier, Post, Story } from '@/lib/types';

/** Check a number, UPI ID or link, then learn about and browse the scam types. */
export default function Check() {
  const t = useTheme();
  const styles = useStyles();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | undefined>();
  const [posts, setPosts] = useState<Post[]>([]);
  const [matches, setMatches] = useState<Identifier[]>([]);
  const [top, setTop] = useState<Identifier[]>([]);
  const [guides, setGuides] = useState<Story[]>([]);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof api.stats>> | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.checkTop().then((r) => setTop(r.identifiers)).catch(() => {});
    api.stories().then((r) => setGuides(r.stories)).catch(() => {});
    api.stats().then(setStats).catch(() => {});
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
      <Band title="Scam check" subtitle="Search community reports before you pay or reply.">
        <View style={styles.search}>
          <Ionicons name="search" size={19} color={t.primary} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Number, UPI ID, email or link"
            placeholderTextColor={t.textMuted}
            style={styles.input}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {q.length > 0 && (
            <Pressable onPress={() => { setQ(''); Keyboard.dismiss(); }} hitSlop={10} accessibilityLabel="Clear">
              <Ionicons name="close-circle" size={20} color={t.textMuted} />
            </Pressable>
          )}
        </View>
        {stats && !active && (
          <View style={styles.stats}>
            <Stat value={compact(stats.experiences)} label="Reports" />
            {Number(stats.amount_reported) > 0 && <Stat value={rupees(stats.amount_reported)!} label="Reported lost" />}
            <Stat value={String(cats.length)} label="Scam types" />
            <Stat value={compact(stats.members)} label="Members" />
          </View>
        )}
      </Band>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_SPACE }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {/* Verdict */}
        {query.length >= 3 && !loading && (
          <View style={[styles.verdict, { borderColor: matches.length ? t.danger : t.safe }]}>
            <Ionicons name={matches.length ? 'warning' : 'checkmark-circle'} size={26} color={matches.length ? t.danger : t.safe} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: matches.length ? t.danger : t.safe, fontFamily: Font.bodyBold, fontSize: 16 }}>
                {matches.length ? `High risk: reported ${matches.reduce((n, m) => n + (m.reports || 1), 0)} times` : 'No reports found'}
              </Text>
              <Text style={{ color: t.text, fontFamily: Font.body, fontSize: 13, lineHeight: 19 }}>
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
            {cat && guides.some((g) => g.category === cat) && (
              <Button title="Read the scam guide" variant="secondary" icon="book-outline" onPress={() => router.push(`/story/${cat}`)} style={{ marginHorizontal: 16, marginBottom: 8 }} />
            )}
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
            {guides.length > 0 && (
              <>
                <SectionTitle title="Learn how scams work" />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.guides}>
                  {guides.map((g) => {
                    const c = category(g.category);
                    return (
                      <Pressable
                        key={g.category}
                        onPress={() => router.push(`/story/${g.category}`)}
                        accessibilityRole="button"
                        accessibilityLabel={`Scam guide: ${c.label}`}
                        style={({ pressed }) => [styles.guide, { opacity: pressed ? 0.85 : 1 }]}>
                        <Ionicons name={c.icon} size={24} color={t.text} />
                        <View style={{ gap: 4 }}>
                          <Text style={styles.guideTitle} numberOfLines={3}>{c.label}</Text>
                          <Text style={styles.guideMeta}>{g.stories} {g.stories === 1 ? 'report' : 'reports'}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            )}
            <SectionTitle title="All scam types" />
            <View style={styles.grid}>
              {cats.map(([id, c]) => (
                <Pressable key={id} onPress={() => setCat(id)} style={({ pressed }) => [styles.gridItem, { opacity: pressed ? 0.7 : 1 }]}>
                  <CategoryMark id={id} size={48} />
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

const useStyles = themed((t) => ({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: t.border, borderRadius: Radius.lg, paddingHorizontal: 14, marginTop: 12 },
  input: { flex: 1, color: t.text, fontFamily: Font.body, fontSize: 15, height: 46, paddingVertical: 0 },
  stats: { flexDirection: 'row', gap: 12, marginTop: 16 },
  verdict: { flexDirection: 'row', gap: 12, alignItems: 'center', marginHorizontal: 16, marginTop: 16, padding: 14, borderRadius: Radius.xl, borderWidth: 1 },
  guides: { paddingHorizontal: 16, gap: 10 },
  guide: { width: 148, height: 140, borderWidth: 1, borderColor: t.border, borderRadius: Radius.xl, padding: 14, justifyContent: 'space-between' },
  guideTitle: { color: t.text, fontFamily: Font.bodyBold, fontSize: 14, lineHeight: 19 },
  guideMeta: { color: t.textMuted, fontFamily: Font.bodyMedium, fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, paddingHorizontal: 8 },
  gridItem: { width: '25%', alignItems: 'center', gap: 7, paddingHorizontal: 4 },
  gridTitle: { fontFamily: Font.bodyMedium, fontSize: 12, lineHeight: 16, textAlign: 'center' },
}));
