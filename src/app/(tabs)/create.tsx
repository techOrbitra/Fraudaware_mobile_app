import { Ionicons } from '@expo/vector-icons';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Button, Empty } from '@/components/ui';
import { useSheet } from '@/components/sheet';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { IDENTIFIER_LABELS } from '@/lib/format';
import { Brand, Radius, useTheme } from '@/lib/theme';

type Picked = { uri: string; type: 'image' | 'video'; mime: string; name: string };
type Ident = { type: string; value: string };

/** Quick client-side warning; the server does the real check. */
function sensitiveHint(text: string) {
  if (/\b(?:\d[ -]?){13,19}\b/.test(text)) return 'This looks like a card number. Please remove it.';
  if (/\b\d{4}\s?\d{4}\s?\d{4}\b/.test(text)) return 'This looks like an Aadhaar number. Please remove it.';
  if (/\b[A-Z]{5}\d{4}[A-Z]\b/.test(text)) return 'This looks like a PAN number. Please remove it.';
  if (/\b(otp|password|pin)\b[^\n]{0,12}\d{4,8}/i.test(text)) return 'Never share OTPs, PINs or passwords, even old ones.';
  return null;
}

export default function Create() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const sheet = useSheet();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [amount, setAmount] = useState('');
  const [media, setMedia] = useState<Picked[]>([]);
  const [idents, setIdents] = useState<Ident[]>([]);
  const [voice, setVoice] = useState<{ uri: string; seconds: number } | null>(null);
  const [posting, setPosting] = useState(false);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const rec = useAudioRecorderState(recorder, 250);

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top, justifyContent: 'center' }}>
        <Empty icon="megaphone-outline" title="Share your story" body="Sign in to warn others about a scam you faced. Your email and phone are never shown." action={<Button title="Sign in" onPress={() => router.push('/login')} style={{ marginTop: 8, alignSelf: 'stretch' }} />} />
      </View>
    );
  }

  const hint = sensitiveHint(`${title}\n${summary}`);
  const canPost = !posting && !hint && (voice || (title.trim().length >= 5 && summary.trim().length >= 20));

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsMultipleSelection: true, selectionLimit: 6 - media.length, quality: 0.8 });
    if (r.canceled) return;
    setMedia((cur) => [
      ...cur,
      ...r.assets.slice(0, 6 - cur.length).map((a, i) => {
        const video = a.type === 'video';
        const mime = a.mimeType ?? (video ? 'video/mp4' : 'image/jpeg');
        return { uri: a.uri, type: video ? ('video' as const) : ('image' as const), mime, name: a.fileName ?? `upload-${Date.now()}-${i}.${mime.split('/')[1]}` };
      }),
    ]);
  };

  const toggleRecord = async () => {
    if (rec.isRecording) {
      await recorder.stop();
      const secs = Math.round(rec.durationMillis / 1000);
      if (recorder.uri && secs >= 1) setVoice({ uri: recorder.uri, seconds: secs });
      return;
    }
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) return Alert.alert('Microphone needed', 'Allow microphone access to record your story.');
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const addIdentifier = () =>
    sheet({
      title: 'What did the scammer use?',
      options: ['phone', 'whatsapp', 'upi', 'website', 'email', 'telegram', 'app'].map((type) => ({
        label: IDENTIFIER_LABELS[type],
        onPress: () => setIdents((cur) => [...cur, { type, value: '' }]),
      })),
    });

  const submit = async () => {
    setPosting(true);
    try {
      const form = new FormData();
      form.append('title', title.trim());
      form.append('summary', summary.trim());
      if (amount) form.append('amount_lost', amount.replace(/[^\d.]/g, ''));
      const ids = idents.filter((i) => i.value.trim());
      if (ids.length) form.append('identifiers', JSON.stringify(ids));
      media.forEach((m) => form.append('media', { uri: m.uri, name: m.name, type: m.mime } as any));
      if (voice) {
        form.append('voice', { uri: voice.uri, name: `voice-${Date.now()}.m4a`, type: 'audio/mp4' } as any);
        form.append('voice_duration', String(voice.seconds));
      }
      const { id } = await api.createPost(form);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTitle(''); setSummary(''); setAmount(''); setMedia([]); setIdents([]); setVoice(null);
      router.push(`/post/${id}`);
    } catch (e: any) {
      Alert.alert('Could not post', e.message);
    } finally {
      setPosting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.top, { paddingTop: insets.top, borderBottomColor: t.border }]}>
        <Pressable onPress={() => router.navigate('/')} hitSlop={10}>
          <Ionicons name="close" size={28} color={t.text} />
        </Pressable>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>New story</Text>
        <Pressable onPress={submit} disabled={!canPost} hitSlop={10}>
          <Text style={{ color: canPost ? '#3897F0' : t.textMuted, fontSize: 16, fontWeight: '700' }}>{posting ? 'Sharing…' : 'Share'}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {/* Media strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, padding: 14 }}>
          {media.length < 6 && (
            <Pressable onPress={pick} style={[styles.addTile, { borderColor: t.border, backgroundColor: t.surface }]}>
              <Ionicons name="images-outline" size={28} color={t.text} />
              <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 4 }}>Screenshots</Text>
            </Pressable>
          )}
          {media.map((m, i) => (
            <View key={m.uri}>
              <Image source={m.uri} style={styles.thumb} contentFit="cover" />
              {m.type === 'video' && <Ionicons name="videocam" size={16} color="#fff" style={{ position: 'absolute', left: 6, bottom: 6 }} />}
              <Pressable onPress={() => setMedia((cur) => cur.filter((_, j) => j !== i))} style={styles.remove} hitSlop={6}>
                <Ionicons name="close" size={14} color="#fff" />
              </Pressable>
            </View>
          ))}
        </ScrollView>

        <View style={styles.author}>
          <Avatar uri={user.avatar_url} name={user.username} size={36} />
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Give it a heading…"
            placeholderTextColor={t.textMuted}
            maxLength={160}
            style={{ flex: 1, color: t.text, fontSize: 18, fontWeight: '700' }}
          />
        </View>
        <TextInput
          value={summary}
          onChangeText={setSummary}
          placeholder="What happened? How did they contact you, what did they promise, and when did you realise it was a scam?"
          placeholderTextColor={t.textMuted}
          multiline
          style={[styles.body, { color: t.text }]}
        />
        {hint && (
          <View style={[styles.hint, { backgroundColor: t.softDanger }]}>
            <Ionicons name="alert-circle" size={18} color={t.danger} />
            <Text style={{ color: t.text, flex: 1 }}>{hint}</Text>
          </View>
        )}

        {/* Voice note */}
        <Pressable onPress={toggleRecord} style={[styles.row, { borderTopColor: t.border }]}>
          <View style={[styles.rowIcon, { backgroundColor: rec.isRecording ? '#FF3040' : t.surface2 }]}>
            <Ionicons name={rec.isRecording ? 'stop' : 'mic-outline'} size={20} color={rec.isRecording ? '#fff' : t.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 16 }}>
              {rec.isRecording ? `Recording… ${Math.floor(rec.durationMillis / 1000)}s` : voice ? `Voice note · ${voice.seconds}s` : 'Don’t want to type? Speak it'}
            </Text>
            <Text style={{ color: t.textMuted, fontSize: 13 }}>{rec.isRecording ? 'Tap to stop' : voice ? 'Tap to record again' : 'Up to 5 minutes'}</Text>
          </View>
          {voice && !rec.isRecording && (
            <Pressable onPress={() => setVoice(null)} hitSlop={10}>
              <Ionicons name="trash-outline" size={20} color={t.textMuted} />
            </Pressable>
          )}
        </Pressable>

        {/* Scammer details */}
        <Pressable onPress={addIdentifier} style={[styles.row, { borderTopColor: t.border }]}>
          <View style={[styles.rowIcon, { backgroundColor: t.surface2 }]}>
            <Ionicons name="flag-outline" size={20} color={t.text} />
          </View>
          <Text style={{ color: t.text, fontSize: 16, flex: 1 }}>Add scammer’s number, UPI ID or link</Text>
          <Ionicons name="add" size={22} color={t.text} />
        </Pressable>
        {idents.map((i, idx) => (
          <View key={idx} style={[styles.identRow, { backgroundColor: t.surface }]}>
            <Text style={{ color: t.textMuted, fontSize: 13, width: 78 }}>{IDENTIFIER_LABELS[i.type]}</Text>
            <TextInput
              value={i.value}
              onChangeText={(v) => setIdents((cur) => cur.map((c, j) => (j === idx ? { ...c, value: v } : c)))}
              placeholder={i.type === 'upi' ? 'name@okbank' : i.type === 'website' ? 'https://…' : 'Enter it here'}
              placeholderTextColor={t.textMuted}
              autoCapitalize="none"
              keyboardType={i.type === 'phone' || i.type === 'whatsapp' ? 'phone-pad' : 'default'}
              style={{ flex: 1, color: t.text, fontSize: 15, paddingVertical: 10 }}
            />
            <Pressable onPress={() => setIdents((cur) => cur.filter((_, j) => j !== idx))} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={t.textMuted} />
            </Pressable>
          </View>
        ))}

        {/* Amount */}
        <View style={[styles.row, { borderTopColor: t.border, borderBottomColor: t.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
          <View style={[styles.rowIcon, { backgroundColor: t.surface2 }]}>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>₹</Text>
          </View>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            placeholder="Money lost (optional)"
            placeholderTextColor={t.textMuted}
            keyboardType="numeric"
            style={{ flex: 1, color: t.text, fontSize: 16 }}
          />
        </View>

        <View style={[styles.notice, { backgroundColor: t.dark ? t.surface : Brand.sky }]}>
          <Ionicons name="shield-checkmark" size={18} color={t.dark ? t.text : Brand.ink} />
          <Text style={{ color: t.dark ? t.text : Brand.ink, flex: 1, fontSize: 13, lineHeight: 18 }}>
            Hide OTPs, card, Aadhaar and PAN numbers in screenshots. Lost money? Call 1930 or report at cybercrime.gov.in.
          </Text>
        </View>
        <Button title="Share story" onPress={submit} disabled={!canPost} loading={posting} style={{ marginHorizontal: 14, marginTop: 18 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  addTile: { width: 96, height: 120, borderRadius: Radius.md, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 96, height: 120, borderRadius: Radius.md },
  remove: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  author: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingTop: 4 },
  body: { fontSize: 16, lineHeight: 22, paddingHorizontal: 14, paddingTop: 12, minHeight: 130, textAlignVertical: 'top' },
  hint: { flexDirection: 'row', gap: 8, alignItems: 'center', marginHorizontal: 14, marginBottom: 8, padding: 12, borderRadius: Radius.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
  rowIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  identRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 14, marginBottom: 8, paddingHorizontal: 12, borderRadius: Radius.md },
  notice: { flexDirection: 'row', gap: 10, margin: 14, marginBottom: 0, padding: 12, borderRadius: Radius.md },
});
