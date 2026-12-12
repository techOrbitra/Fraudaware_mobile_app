import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IdentifierRow } from '@/components/identifier-row';
import { Button } from '@/components/ui';
import { api } from '@/lib/api';
import { category, CONTACTS, rupees } from '@/lib/format';
import { Brand, Font, Lift, Radius, Tints } from '@/lib/theme';
import type { Identifier, Story } from '@/lib/types';

/** Close the lesson; when opened from a link there is no history, so go Home. */
const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

type Lesson = { key: string; kicker: string; body: ReactNode; cta?: { label: string; onPress: () => void } };

/** A short lesson about one scam type, built from community stories. Step through it at your own pace. */
export default function LessonDeck() {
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
      kicker: 'WHAT IT IS',
      body: (
        <>
          <Text style={{ fontSize: 64 }}>{c.emoji}</Text>
          <Text style={styles.big}>{c.label}</Text>
          <Text style={styles.body}>
            {s.stories} {s.stories === 1 ? 'person has' : 'people have'} shared this scam{s.this_week ? `, ${s.this_week} this week` : ''}.
          </Text>
          {lost && (
            <View style={[styles.stat, { backgroundColor: Brand.blush }]}>
              <Text style={{ color: Brand.berry, fontFamily: Font.head, fontSize: 26 }}>{lost}</Text>
              <Text style={{ color: Brand.berry, fontFamily: Font.bodyMedium }}>lost by {s.lost_count} {s.lost_count === 1 ? 'person' : 'people'}</Text>
            </View>
          )}
        </>
      ),
    });
    if (s.flags.length)
      lessons.push({
        key: 'flags',
        kicker: 'RED FLAGS',
        body: (
          <>
            <Text style={styles.big}>Spot these signs</Text>
            {s.flags.slice(0, 5).map((f, i) => (
              <View key={f} style={[styles.flag, { backgroundColor: Tints[(i + 1) % Tints.length] }]}>
                <Ionicons name="flag" size={16} color={Brand.coralDeep} />
                <Text style={styles.flagText}>{f}</Text>
              </View>
            ))}
          </>
        ),
      });
    if (s.channels.length)
      lessons.push({
        key: 'channels',
        kicker: 'HOW THEY REACH YOU',
        body: (
          <>
            <Text style={styles.big}>Watch out on</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {s.channels.map((ch) => (
                <View key={ch} style={[styles.channel, { backgroundColor: Brand.sky }]}>
                  <Text style={{ color: Brand.ink, fontFamily: Font.head, fontSize: 20 }}>{CONTACTS[ch] ?? ch}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.body}>Pause before you reply to unknown messages on these. Check, then act.</Text>
          </>
        ),
      });
    if (data.identifiers.length)
      lessons.push({
        key: 'ids',
        kicker: 'MOST REPORTED',
        body: (
          <>
            <Text style={styles.big}>Already flagged</Text>
            <View style={{ marginHorizontal: -16 }}>
              {data.identifiers.slice(0, 4).map((i) => <IdentifierRow key={i.id} i={i} />)}
            </View>
          </>
        ),
        cta: { label: 'Check a number', onPress: () => { close(); router.navigate('/explore'); } },
      });
    lessons.push({
      key: 'do',
      kicker: 'WHAT TO DO',
      body: (
        <>
          <Text style={styles.big}>
            Pause. Check. <Text style={{ color: Brand.coralDeep }}>Then pay.</Text>
          </Text>
          {['Never share an OTP, PIN or password.', 'Real police and banks never ask for money on a call.', 'Lost money? Call 1930 in the first hours.'].map((tip) => (
            <View key={tip} style={styles.tip}>
              <Ionicons name="checkmark-circle" size={20} color={Brand.leaf} />
              <Text style={styles.flagText}>{tip}</Text>
            </View>
          ))}
        </>
      ),
      cta: s.top_post ? { label: 'Read a real story', onPress: () => { const id = s.top_post!.id; close(); router.push(`/post/${id}`); } } : undefined,
    });
  }

  const count = lessons.length;
  const lesson = lessons[index];
  const last = index === count - 1;

  return (
    <View style={{ flex: 1, backgroundColor: Brand.sky, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }}>
      <View style={styles.head}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <View style={styles.badge}>
            <Ionicons name="school" size={14} color={Brand.ink} />
            <Text style={{ color: Brand.ink, fontFamily: Font.bodyBold, fontSize: 13 }}>Scam lesson</Text>
          </View>
          {count > 0 && <Text style={{ color: Brand.mute, fontFamily: Font.bodyMedium }}>{index + 1} of {count}</Text>}
        </View>
        <Pressable onPress={close} hitSlop={12} style={styles.close} accessibilityLabel="Close lesson">
          <Ionicons name="close" size={22} color={Brand.ink} />
        </Pressable>
      </View>

      {!data ? (
        <ActivityIndicator color={Brand.coral} style={{ flex: 1 }} />
      ) : (
        <>
          <View style={styles.dots}>
            {lessons.map((l, i) => (
              <View key={l.key} style={{ width: i === index ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i <= index ? Brand.coral : 'rgba(43,52,103,0.15)' }} />
            ))}
          </View>
          {/* Stacked-card look: a tinted card peeks out behind the main one */}
          <View style={{ flexShrink: 1, marginHorizontal: 16 }}>
            <View style={[styles.behind, { backgroundColor: Brand.blush }]} />
            <View style={[styles.card, Lift]}>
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

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.pill },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 14 },
  behind: { position: 'absolute', left: 14, right: 14, top: 10, bottom: -10, borderRadius: Radius.xl, transform: [{ rotate: '2deg' }] },
  card: { flexShrink: 1, backgroundColor: '#fff', borderRadius: Radius.xl, overflow: 'hidden' },
  kicker: { color: Brand.coralDeep, fontFamily: Font.bodyBold, fontSize: 12, letterSpacing: 1.4 },
  big: { color: Brand.ink, fontFamily: Font.head, fontSize: 30, lineHeight: 36 },
  body: { color: Brand.mute, fontFamily: Font.body, fontSize: 17, lineHeight: 25 },
  stat: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 10, borderRadius: Radius.lg },
  flag: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 14, borderRadius: Radius.lg },
  flagText: { color: Brand.ink, fontFamily: Font.bodyMedium, fontSize: 16, lineHeight: 22, flex: 1 },
  channel: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: Radius.lg },
  tip: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  nav: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 16 },
});
