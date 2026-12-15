import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mediaUrl } from '@/lib/api';
import { Font, Radius, useTheme, themed } from '@/lib/theme';
import type { Media } from '@/lib/types';

function VideoBox({ uri, width, height }: { uri: string; width: number; height: number }) {
  const player = useVideoPlayer(uri, (p) => {
    p.muted = true;
  });
  return <VideoView player={player} style={{ width, height, borderRadius: Radius.lg }} contentFit="cover" nativeControls />;
}

/**
 * Evidence strip inside a story card: one wide picture, or a row of rounded
 * thumbnails. Tap a picture to see it full size.
 */
export function MediaStrip({ media, inset = 16 }: { media: Media[]; inset?: number }) {
  const { width } = useWindowDimensions();
  const t = useTheme();
  const styles = useStyles();
  const [open, setOpen] = useState<string | null>(null);
  const visual = media.filter((m) => m.type === 'image' || m.type === 'video');
  if (!visual.length) return null;
  const full = width - inset * 2 - 32;
  const single = visual.length === 1;
  const w = single ? full : Math.min(full * 0.62, 220);
  const h = single ? full * 0.62 : w * 1.2;

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginTop: 12 }}>
        {visual.map((m, i) => {
          const uri = mediaUrl(m.url)!;
          return m.type === 'video' ? (
            <VideoBox key={i} uri={uri} width={w} height={h} />
          ) : (
            <Pressable key={i} onPress={() => setOpen(uri)}>
              <Image source={uri} style={{ width: w, height: h, borderRadius: Radius.lg, backgroundColor: t.pressed }} contentFit="cover" transition={150} />
              {i === 0 && visual.length > 1 && (
                <View style={styles.count}>
                  <Ionicons name="images" size={12} color={t.text} />
                  <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 12 }}>{visual.length}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
      <Viewer uri={open} onClose={() => setOpen(null)} />
    </>
  );
}

function Viewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const t = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!uri} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: t.bg }]} onPress={onClose}>
        {uri && <Image source={uri} style={{ flex: 1, margin: 16, marginTop: insets.top + 56 }} contentFit="contain" />}
      </Pressable>
      <Pressable onPress={onClose} style={[styles.close, { top: insets.top + 10 }]} accessibilityLabel="Close picture">
        <Ionicons name="close" size={24} color={t.text} />
      </Pressable>
    </Modal>
  );
}

/** Voice note player: big play button, bar waveform, tap to seek, 1× / 1.5× / 2×. */
export function VoicePlayer({ media }: { media: Media }) {
  const t = useTheme();
  const styles = useStyles();
  const player = useAudioPlayer(mediaUrl(media.url)!);
  const status = useAudioPlayerStatus(player);
  const [rate, setRate] = useState(1);
  const [barsWidth, setBarsWidth] = useState(1);
  const duration = status.duration || media.duration || 0;
  const progress = duration ? Math.min(status.currentTime / duration, 1) : 0;
  const bars = 32;
  const heights = Array.from({ length: bars }, (_, i) => 6 + Math.abs(Math.sin(i * 1.7 + media.url.length)) * 18);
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
    <View style={[styles.voice, { backgroundColor: t.bg, borderWidth: 1, borderColor: t.border }]}>
      <Pressable onPress={toggle} style={[styles.play, { backgroundColor: t.text }]} accessibilityLabel={status.playing ? 'Pause voice note' : 'Play voice note'}>
        <Ionicons name={status.playing ? 'pause' : 'play'} size={20} color={t.onPrimary} style={{ marginLeft: status.playing ? 0 : 2 }} />
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 12 }}>Voice note</Text>
        <Pressable
          onLayout={(e) => setBarsWidth(e.nativeEvent.layout.width || 1)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 2, height: 26 }}
          onPress={(e) => duration && player.seekTo((e.nativeEvent.locationX / barsWidth) * duration)}>
          {heights.map((h, i) => (
            <View key={i} style={{ flex: 1, height: h, borderRadius: 2, backgroundColor: t.text, opacity: i / bars <= progress ? 1 : 0.25 }} />
          ))}
        </Pressable>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Text style={{ color: t.textMuted, fontFamily: Font.bodyMedium, fontSize: 12, fontVariant: ['tabular-nums'] }}>{fmt(status.playing ? status.currentTime : duration)}</Text>
        <Pressable onPress={cycle} style={styles.rate}>
          <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 11 }}>{rate}×</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = themed((t) => ({
  count: { position: 'absolute', top: 8, left: 8, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: t.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.pill },
  close: { position: 'absolute', right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' },
  voice: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, padding: 12, borderRadius: Radius.lg },
  play: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  rate: { backgroundColor: t.bg, borderRadius: Radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
}));
