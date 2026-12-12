import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { mediaUrl } from '@/lib/api';
import { category } from '@/lib/format';
import { Brand, Radius, useTheme } from '@/lib/theme';
import type { Media, Post } from '@/lib/types';

function VideoSlide({ uri, width }: { uri: string; width: number }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
  });
  return <VideoView player={player} style={{ width, height: width }} contentFit="cover" nativeControls />;
}

/** Swipeable square media carousel with Instagram-style page dots and "1/3" counter. */
export function MediaCarousel({ media, onDoubleTap }: { media: Media[]; onDoubleTap?: () => void }) {
  const { width } = useWindowDimensions();
  const t = useTheme();
  const [index, setIndex] = useState(0);
  const [lastTap, setLastTap] = useState(0);
  const visual = media.filter((m) => m.type === 'image' || m.type === 'video');
  if (!visual.length) return null;

  const tap = () => {
    const now = Date.now();
    if (now - lastTap < 280) onDoubleTap?.();
    setLastTap(now);
  };

  return (
    <View>
      <FlatList
        data={visual}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(m, i) => `${m.url}-${i}`}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => {
          const uri = mediaUrl(item.url)!;
          return item.type === 'video' ? (
            <VideoSlide uri={uri} width={width} />
          ) : (
            <Pressable onPress={tap}>
              <Image source={uri} style={{ width, height: width, backgroundColor: t.surface }} contentFit="cover" transition={150} />
            </Pressable>
          );
        }}
      />
      {visual.length > 1 && (
        <>
          <View style={[styles.counter, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{index + 1}/{visual.length}</Text>
          </View>
          <View style={styles.dots}>
            {visual.map((_, i) => (
              <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i === index ? '#3897F0' : t.border }} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const TEXT_GRADIENTS: [string, string][] = [
  [Brand.sky, '#C3E2FA'],
  [Brand.blush, '#FFD3C7'],
  [Brand.butter, '#FFE79A'],
  [Brand.mint, '#BDEBD2'],
];

/** For stories without photos: a big, readable quote card (like a text post on Instagram). */
export function TextCard({ post, onDoubleTap, compact }: { post: Post; onDoubleTap?: () => void; compact?: boolean }) {
  const { width } = useWindowDimensions();
  const [lastTap, setLastTap] = useState(0);
  const g = TEXT_GRADIENTS[post.id % TEXT_GRADIENTS.length];
  const cat = category(post.category);
  const tap = () => {
    const now = Date.now();
    if (now - lastTap < 280) onDoubleTap?.();
    setLastTap(now);
  };
  return (
    <Pressable onPress={tap}>
      <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width, minHeight: compact ? width * 0.75 : width * 0.9, padding: 28, justifyContent: 'center', gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.pill }}>
          <Text style={{ fontSize: 12 }}>{cat.emoji}</Text>
          <Text style={{ color: Brand.ink, fontSize: 12, fontWeight: '700' }}>{cat.label}</Text>
        </View>
        <Text style={{ color: Brand.ink, fontSize: 26, lineHeight: 32, fontWeight: '800' }} numberOfLines={4}>
          {post.title}
        </Text>
        <Text style={{ color: '#3A4275', fontSize: 16, lineHeight: 23 }} numberOfLines={5}>
          “{post.summary}”
        </Text>
      </LinearGradient>
    </Pressable>
  );
}

/** WhatsApp/Instagram-DM style voice note player with waveform, seek and speed. */
export function VoicePlayer({ media }: { media: Media }) {
  const t = useTheme();
  const player = useAudioPlayer(mediaUrl(media.url)!);
  const status = useAudioPlayerStatus(player);
  const [rate, setRate] = useState(1);
  const duration = status.duration || media.duration || 0;
  const progress = duration ? Math.min(status.currentTime / duration, 1) : 0;
  const bars = 36;
  const heights = Array.from({ length: bars }, (_, i) => 6 + Math.abs(Math.sin(i * 1.7 + media.url.length)) * 20);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const toggle = () => {
    if (status.playing) return player.pause();
    if (status.didJustFinish || (duration && status.currentTime >= duration - 0.2)) player.seekTo(0);
    player.play();
  };
  const cycle = () => {
    const next = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1;
    setRate(next);
    player.setPlaybackRate(next);
  };

  return (
    <View style={[styles.voice, { backgroundColor: t.surface }]}>
      <Pressable onPress={toggle} style={[styles.play, { backgroundColor: t.primary }]} accessibilityLabel={status.playing ? 'Pause voice note' : 'Play voice note'}>
        <Ionicons name={status.playing ? 'pause' : 'play'} size={20} color="#fff" style={{ marginLeft: status.playing ? 0 : 2 }} />
      </Pressable>
      <Pressable
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2, height: 32 }}
        onPress={(e) => duration && player.seekTo((e.nativeEvent.locationX / 200) * duration)}>
        {heights.map((h, i) => (
          <View key={i} style={{ flex: 1, height: h, borderRadius: 2, backgroundColor: i / bars <= progress ? t.primary : t.textMuted, opacity: i / bars <= progress ? 1 : 0.35 }} />
        ))}
      </Pressable>
      <Text style={{ color: t.textMuted, fontSize: 12, fontVariant: ['tabular-nums'], width: 34 }}>{fmt(status.playing ? status.currentTime : duration)}</Text>
      <Pressable onPress={cycle} style={[styles.rate, { borderColor: t.border }]}>
        <Text style={{ color: t.text, fontSize: 11, fontWeight: '700' }}>{rate}×</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  counter: { position: 'absolute', top: 12, right: 12, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.pill },
  dots: { flexDirection: 'row', gap: 4, justifyContent: 'center', position: 'absolute', bottom: -18, left: 0, right: 0 },
  voice: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 12, marginTop: 10, padding: 10, borderRadius: Radius.xl },
  play: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rate: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 7, paddingVertical: 3 },
});
