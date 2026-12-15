import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IdentifierRow } from '@/components/identifier-row';
import { Button, CategoryMark } from '@/components/ui';
import { api } from '@/lib/api';
import { category, CONTACTS, rupees } from '@/lib/format';
import { Font, Radius, themed, useTheme } from '@/lib/theme';
import type { Identifier, Story } from '@/lib/types';

/** Close the lesson; when opened from a link there is no history, so go Home. */
const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

type Lesson = { key: string; kicker: string; body: ReactNode; cta?: { label: string; onPress: () => void } };

/** A short lesson about one scam type, built from community stories. Step through it at your own pace. */
export default function LessonDeck() {
  const t = useTheme();
  const styles = useStyles();
  const { category: cat } = useLocalSearchParams<{ category: string }>();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<{ story: Story; identifiers: Identifier[] } | null>(null);
  const [index, setIndex] = useState(0);
  const c = category(cat);

  useEffect(() => {
    api.story(cat).then(setData).catch(() => close());
  }, [cat]);

  const lessons: Lesson[] = [];
  if (data) {
    const s = data.story;
    const lost = rupees(s.amount_lost);
    lessons.push({
      key: 'intro',
      kicker: 'Overview',
      body: (
        <>
          <CategoryMark id={cat} size={52} />
          <Text style={styles.big}>{c.label}</Text>
          <Text style={styles.body}>
            {s.stories} {s.stories === 1 ? 'report' : 'reports'} from the community{s.this_week ? `, ${s.this_week} in the last 7 days` : ''}.
          </Text>
          {lost && (
            <View style={styles.stat}>
              <Text style={styles.statLabel}>REPORTED LOSSES</Text>
              <Text style={{ color: t.danger, fontFamily: Font.head, fontSize: 24, letterSpacing: -0.4 }}>{lost}</Text>
              <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 13 }}>across {s.lost_count} {s.lost_count === 1 ? 'victim' : 'victims'}</Text>
            </View>
          )}
        </>
      ),
    });
    if (s.flags.length)
      lessons.push({
        key: 'flags',
        kicker: 'Warning signs',
        body: (
          <>
            <Text style={styles.big}>How to recognise it</Text>
            {s.flags.slice(0, 5).map((f, i) => (
              <View key={f} style={[styles.flag, i > 0 && { borderTopWidth: 1, borderTopColor: t.border }]}>
                <Ionicons name="alert-circle-outline" size={18} color={t.danger} />
                <Text style={styles.flagText}>{f}</Text>
              </View>
            ))}
          </>
        ),
      });
    if (s.channels.length)
      lessons.push({
        key: 'channels',
        kicker: 'Channels',
        body: (
          <>
            <Text style={styles.big}>Where it starts</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {s.channels.map((ch) => (
                <View key={ch} style={styles.channel}>
                  <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 14 }}>{CONTACTS[ch] ?? ch}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.body}>Treat unexpected messages on these channels with caution, and verify the sender independently before acting.</Text>
          </>
        ),
      });
    if (data.identifiers.length)
      lessons.push({
        key: 'ids',
        kicker: 'Known scammers',
        body: (
          <>
            <Text style={styles.big}>Most reported details</Text>
            <View style={{ marginHorizontal: -16 }}>
              {data.identifiers.slice(0, 4).map((i) => <IdentifierRow key={i.id} i={i} />)}
            </View>
          </>
        ),
        cta: { label: 'Check a number', onPress: () => { close(); router.navigate('/explore'); } },
      });
    lessons.push({
      key: 'do',
      kicker: 'Protect yourself',
      body: (
        <>
          <Text style={styles.big}>What to do</Text>
          {['Never share an OTP, PIN or password.', 'Real police and banks never ask for money on a call.', 'If you lost money, call 1930 immediately.'].map((tip) => (
            <View key={tip} style={styles.tip}>
              <Ionicons name="checkmark-circle" size={20} color={t.safe} />
              <Text style={styles.flagText}>{tip}</Text>
            </View>
          ))}
        </>
      ),
      cta: s.top_post ? { label: 'Read a report', onPress: () => { const id = s.top_post!.id; close(); router.push(`/post/${id}`); } } : undefined,
    });
  }

  const count = lessons.length;
  const lesson = lessons[index];
  const last = index === count - 1;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }}>
      <View style={styles.head}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <View style={styles.badge}>
            <Ionicons name="book-outline" size={14} color={t.text} />
            <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 13 }}>Scam guide</Text>
          </View>
          {count > 0 && <Text style={{ color: t.textMuted, fontFamily: Font.bodyMedium }}>{index + 1} of {count}</Text>}
        </View>
        <Pressable onPress={close} hitSlop={12} style={styles.close} accessibilityLabel="Close lesson">
          <Ionicons name="close" size={22} color={t.text} />
        </Pressable>
      </View>

      {!data ? (
        <ActivityIndicator color={t.text} style={{ flex: 1 }} />
      ) : (
        <>
          <View style={styles.dots}>
            {lessons.map((l, i) => (
              <View key={l.key} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i <= index ? t.text : t.border }} />
            ))}
          </View>
          <View style={{ flexShrink: 1, marginHorizontal: 16 }}>
            <View style={styles.card}>
              <ScrollView contentContainerStyle={{ padding: 22, gap: 14 }}>
                <Text style={styles.kicker}>{lesson?.kicker}</Text>
                {lesson?.body}
              </ScrollView>
            </View>
          </View>
          <View style={{ flex: 1 }} />
          <View style={styles.nav}>
            {index > 0 ? (
              <Button title="Back" variant="secondary" icon="arrow-back" onPress={() => setIndex(index - 1)} style={{ flex: 1 }} />
            ) : null}
            {lesson?.cta && <Button title={lesson.cta.label} variant="secondary" onPress={lesson.cta.onPress} style={{ flex: 1.4 }} />}
            <Button title={last ? 'Done' : 'Next'} icon={last ? 'checkmark' : 'arrow-forward'} onPress={() => (last ? close() : setIndex(index + 1))} style={{ flex: 1 }} />
          </View>
        </>
      )}
    </View>
  );
}

const useStyles = themed((t) => ({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.bg, borderWidth: 1, borderColor: t.border, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.md },
  close: { width: 40, height: 40, borderRadius: Radius.lg, backgroundColor: t.bg, borderWidth: 1, borderColor: t.border, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, marginBottom: 14 },
  card: { flexShrink: 1, backgroundColor: t.bg, borderRadius: Radius.xl, borderWidth: 1, borderColor: t.border, overflow: 'hidden' },
  kicker: { color: t.textMuted, fontFamily: Font.bodyBold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
  big: { color: t.text, fontFamily: Font.head, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  body: { color: t.textMuted, fontFamily: Font.body, fontSize: 15, lineHeight: 23 },
  stat: { alignSelf: 'stretch', padding: 14, borderRadius: Radius.lg, borderWidth: 1, borderColor: t.border, gap: 2 },
  statLabel: { color: t.textFaint, fontFamily: Font.bodyBold, fontSize: 10, letterSpacing: 0.8 },
  flag: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 12 },
  flagText: { color: t.text, fontFamily: Font.body, fontSize: 15, lineHeight: 22, flex: 1 },
  channel: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.md, borderWidth: 1, borderColor: t.border, backgroundColor: t.bg },
  tip: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  nav: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 16 },
}));
