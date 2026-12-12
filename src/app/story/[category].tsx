import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api } from '@/lib/api';
import { category, CONTACTS, IDENTIFIER_LABELS, rupees } from '@/lib/format';
import { Brand, Radius } from '@/lib/theme';
import type { Identifier, Story } from '@/lib/types';

const DURATION = 6000;

/** Close the viewer; when opened from a link there is no history, so go Home. */
const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
const BACKGROUNDS: [string, string][] = [
  [Brand.ink, '#3E4A8F'],
  ['#B0214F', '#FF7A66'],
  ['#1B7350', '#2B3467'],
  ['#2B3467', '#B0214F'],
];

type Slide = { key: string; body: ReactNode; cta?: { label: string; onPress: () => void } };

/** Full-screen Instagram-style story: tap right/left to move, hold to pause. */
export default function StoryViewer() {
  const { category: cat } = useLocalSearchParams<{ category: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [data, setData] = useState<{ story: Story; identifiers: Identifier[] } | null>(null);
  const [index, setIndex] = useState(0);
  const [progress] = useState(() => new Animated.Value(0));
  const anim = useRef<Animated.CompositeAnimation | null>(null);
  const c = category(cat);

  useEffect(() => {
    api.story(cat).then(setData).catch(() => close());
  }, [cat]);

  const slides: Slide[] = [];
  if (data) {
    const s = data.story;
    const lost = rupees(s.amount_lost);
    slides.push({
      key: 'intro',
      body: (
        <>
          <Text style={{ fontSize: 72 }}>{c.emoji}</Text>
          <Text style={styles.big}>{c.label}</Text>
          <Text style={styles.sub}>
            {s.stories} {s.stories === 1 ? 'person' : 'people'} shared this scam{s.this_week ? `, ${s.this_week} this week` : ''}.
          </Text>
          {lost && (
            <View style={styles.pill}>
              <Text style={styles.pillText}>{lost} lost by {s.lost_count} {s.lost_count === 1 ? 'person' : 'people'}</Text>
            </View>
          )}
        </>
      ),
    });
    if (s.flags.length)
      slides.push({
        key: 'flags',
        body: (
          <>
            <Text style={styles.kicker}>🚩 RED FLAGS</Text>
            {s.flags.slice(0, 5).map((f, i) => (
              <View key={f} style={styles.flag}>
                <Text style={styles.flagNum}>{i + 1}</Text>
                <Text style={styles.flagText}>{f}</Text>
              </View>
            ))}
          </>
        ),
      });
    if (s.channels.length)
      slides.push({
        key: 'channels',
        body: (
          <>
            <Text style={styles.kicker}>HOW THEY REACH YOU</Text>
            {s.channels.map((ch) => (
              <Text key={ch} style={styles.big}>{CONTACTS[ch] ?? ch}</Text>
            ))}
            <Text style={styles.sub}>Be extra careful with unknown messages on these.</Text>
          </>
        ),
      });
    if (data.identifiers.length)
      slides.push({
        key: 'ids',
        body: (
          <>
            <Text style={styles.kicker}>MOST REPORTED</Text>
            {data.identifiers.slice(0, 4).map((i) => (
              <View key={i.id} style={styles.flag}>
                <Ionicons name="flag" size={18} color="#fff" />
                <Text style={styles.flagText} numberOfLines={1}>
                  {IDENTIFIER_LABELS[i.type] ?? i.type}: {i.display} · {i.reports}×
                </Text>
              </View>
            ))}
          </>
        ),
        cta: { label: 'Check a number', onPress: () => { close(); router.navigate('/explore'); } },
      });
    if (s.top_post)
      slides.push({
        key: 'top',
        body: (
          <>
            <Text style={styles.kicker}>MOST HELPFUL STORY</Text>
            <Text style={styles.big}>“{s.top_post.title}”</Text>
          </>
        ),
        cta: { label: 'Read the story', onPress: () => { const id = s.top_post!.id; close(); router.push(`/post/${id}`); } },
      });
  }

  const count = slides.length;
  const go = (next: number) => {
    if (next >= count) return close();
    setIndex(Math.max(0, next));
  };

  const start = (from = 0) => {
    anim.current?.stop();
    progress.setValue(from);
    anim.current = Animated.timing(progress, { toValue: 1, duration: DURATION * (1 - from), easing: Easing.linear, useNativeDriver: false });
    anim.current.start(({ finished }) => finished && go(index + 1));
  };

  useEffect(() => {
    if (count) start(0);
    return () => anim.current?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, count]);

  const value = useRef(0);
  const paused = useRef(false);
  useEffect(() => {
    const sub = progress.addListener(({ value: v }) => (value.current = v));
    return () => progress.removeListener(sub);
  }, [progress]);
  const pause = () => {
    paused.current = true;
    anim.current?.stop();
  };
  const resume = () => {
    if (!paused.current) return;
    paused.current = false;
    start(value.current);
  };

  const slide = slides[index];
  const bg = BACKGROUNDS[index % BACKGROUNDS.length];

  return (
    <LinearGradient colors={bg} style={{ flex: 1 }}>
      <StatusBar style="light" />
      {!data ? (
        <ActivityIndicator color="#fff" style={{ flex: 1 }} />
      ) : (
        <>
          <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
            <View style={styles.bars}>
              {slides.map((s, i) => (
                <View key={s.key} style={styles.track}>
                  <Animated.View
                    style={[styles.fill, { width: i < index ? '100%' : i === index ? progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) : '0%' }]}
                  />
                </View>
              ))}
            </View>
            <View style={styles.head}>
              <View style={styles.avatar}>
                <Text style={{ fontSize: 16 }}>{c.emoji}</Text>
              </View>
              <Text style={{ color: '#fff', fontWeight: '700', flex: 1 }}>{c.short}</Text>
              <Pressable onPress={() => close()} hitSlop={12} accessibilityLabel="Close">
                <Ionicons name="close" size={30} color="#fff" />
              </Pressable>
            </View>
          </View>

          <View style={[styles.content, { width }]} pointerEvents="none">
            {slide?.body}
          </View>

          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <View style={{ flex: 1, flexDirection: 'row', marginTop: insets.top + 70 }}>
              <Pressable style={{ flex: 1 }} onPress={() => go(index - 1)} onLongPress={pause} onPressOut={resume} delayLongPress={200} />
              <Pressable style={{ flex: 2 }} onPress={() => go(index + 1)} onLongPress={pause} onPressOut={resume} delayLongPress={200} />
            </View>
          </View>

          {slide?.cta && (
            <Pressable onPress={slide.cta.onPress} style={[styles.cta, { bottom: insets.bottom + 24 }]}>
              <Ionicons name="chevron-up" size={20} color={Brand.ink} />
              <Text style={{ color: Brand.ink, fontWeight: '700' }}>{slide.cta.label}</Text>
            </Pressable>
          )}
        </>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 10, zIndex: 2 },
  bars: { flexDirection: 'row', gap: 4 },
  track: { flex: 1, height: 2.5, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#fff' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, gap: 16 },
  kicker: { color: 'rgba(255,255,255,0.85)', fontWeight: '800', letterSpacing: 1.5, fontSize: 13 },
  big: { color: '#fff', fontSize: 32, fontWeight: '800', lineHeight: 38 },
  sub: { color: 'rgba(255,255,255,0.9)', fontSize: 17, lineHeight: 24 },
  pill: { alignSelf: 'flex-start', backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.pill },
  pillText: { color: Brand.berry, fontWeight: '800' },
  flag: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.14)', padding: 14, borderRadius: Radius.lg },
  flagNum: { color: '#fff', fontWeight: '800', fontSize: 18, width: 18 },
  flagText: { color: '#fff', fontSize: 16, lineHeight: 22, flex: 1, fontWeight: '600' },
  cta: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', paddingHorizontal: 18, paddingVertical: 10, borderRadius: Radius.pill },
});
