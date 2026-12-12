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
import { useState, type ReactNode } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSheet } from '@/components/sheet';
import { Button, Empty } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { IDENTIFIER_LABELS } from '@/lib/format';
import { Brand, Font, Lift, Radius, TAB_SPACE, useTheme } from '@/lib/theme';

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

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.step, { backgroundColor: t.card, borderColor: t.border }, Lift]}>
      <View style={styles.stepHead}>
        <View style={styles.stepNum}>
          <Text style={{ color: Brand.ink, fontFamily: Font.head, fontSize: 15 }}>{n}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: Brand.ink, fontFamily: Font.head, fontSize: 18 }}>{title}</Text>
          {hint && <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 13 }}>{hint}</Text>}
        </View>
      </View>
      {children}
    </View>
  );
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
        <Empty icon="flag-outline" title="Raise the flag" body="Sign in to share a scam you faced. Your story could stop it happening to someone else. Your email and phone are never shown." action={<Button title="Sign in" onPress={() => router.push('/login')} style={{ marginTop: 8, alignSelf: 'stretch' }} />} />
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
      Alert.alert('Could not share', e.message);
    } finally {
      setPosting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: TAB_SPACE }} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Text style={styles.kicker}>SHARE YOUR STORY</Text>
            <Text style={styles.big}>
              Raise the <Text style={{ color: Brand.coralDeep }}>flag.</Text>
            </Text>
            <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 15, lineHeight: 21 }}>It happened to a careful person too. Telling it helps the next person spot it.</Text>
          </View>
        </View>

        <Step n={1} title="What happened?" hint="A short heading, then your story in your own words.">
          <TextInput value={title} onChangeText={setTitle} placeholder="e.g. Fake electricity bill SMS" placeholderTextColor="#8A91B4" maxLength={160} style={[styles.input, styles.titleInput]} />
          <TextInput
            value={summary}
            onChangeText={setSummary}
            placeholder="How did they contact you? What did they promise? When did you realise?"
            placeholderTextColor="#8A91B4"
            multiline
            style={[styles.input, { minHeight: 120, textAlignVertical: 'top' }]}
          />
          <Pressable onPress={toggleRecord} style={[styles.voice, { backgroundColor: rec.isRecording ? Brand.blush : Brand.butter }]}>
            <View style={[styles.mic, { backgroundColor: rec.isRecording ? Brand.berry : Brand.ink }]}>
              <Ionicons name={rec.isRecording ? 'stop' : 'mic'} size={18} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: Brand.ink, fontFamily: Font.bodyBold, fontSize: 15 }}>
                {rec.isRecording ? `Recording… ${Math.floor(rec.durationMillis / 1000)}s` : voice ? `Voice story added · ${voice.seconds}s` : 'Rather speak it?'}
              </Text>
              <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 13 }}>{rec.isRecording ? 'Tap to stop' : voice ? 'Tap to record again' : 'Record up to 5 minutes instead of typing'}</Text>
            </View>
            {voice && !rec.isRecording && (
              <Pressable onPress={() => setVoice(null)} hitSlop={10} accessibilityLabel="Remove voice story">
                <Ionicons name="trash-outline" size={20} color={Brand.ink} />
              </Pressable>
            )}
          </Pressable>
          {hint && (
            <View style={[styles.hint, { backgroundColor: Brand.blush }]}>
              <Ionicons name="alert-circle" size={18} color={Brand.berry} />
              <Text style={{ color: Brand.ink, flex: 1, fontFamily: Font.body }}>{hint}</Text>
            </View>
          )}
        </Step>

        <Step n={2} title="Add proof" hint="Screenshots of the message, call log or payment page. Optional.">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {media.length < 6 && (
              <Pressable onPress={pick} style={[styles.addTile, { borderColor: Brand.coral }]}>
                <Ionicons name="add" size={28} color={Brand.coralDeep} />
                <Text style={{ color: Brand.coralDeep, fontFamily: Font.bodyBold, fontSize: 12 }}>Add</Text>
              </Pressable>
            )}
            {media.map((m, i) => (
              <View key={m.uri}>
                <Image source={m.uri} style={styles.thumb} contentFit="cover" />
                {m.type === 'video' && <Ionicons name="videocam" size={16} color="#fff" style={{ position: 'absolute', left: 6, bottom: 6 }} />}
                <Pressable onPress={() => setMedia((cur) => cur.filter((_, j) => j !== i))} style={styles.remove} hitSlop={6} accessibilityLabel="Remove picture">
                  <Ionicons name="close" size={14} color={Brand.ink} />
                </Pressable>
              </View>
            ))}
          </ScrollView>
          <Text style={{ color: t.textMuted, fontFamily: Font.body, fontSize: 12 }}>Cover OTPs, card, Aadhaar and PAN numbers before adding.</Text>
        </Step>

        <Step n={3} title="Flag the scammer" hint="Their number, UPI ID or link, so others can check it. Optional.">
          {idents.map((i, idx) => (
            <View key={idx} style={[styles.identRow, { backgroundColor: t.surface, borderColor: t.border }]}>
              <Text style={{ color: t.textMuted, fontFamily: Font.bodyBold, fontSize: 13, width: 80 }}>{IDENTIFIER_LABELS[i.type]}</Text>
              <TextInput
                value={i.value}
                onChangeText={(v) => setIdents((cur) => cur.map((c, j) => (j === idx ? { ...c, value: v } : c)))}
                placeholder={i.type === 'upi' ? 'name@okbank' : i.type === 'website' ? 'https://…' : 'Enter it here'}
                placeholderTextColor="#8A91B4"
                autoCapitalize="none"
                keyboardType={i.type === 'phone' || i.type === 'whatsapp' ? 'phone-pad' : 'default'}
                style={{ flex: 1, color: t.text, fontFamily: Font.body, fontSize: 15, paddingVertical: 11 }}
              />
              <Pressable onPress={() => setIdents((cur) => cur.filter((_, j) => j !== idx))} hitSlop={10} accessibilityLabel="Remove">
                <Ionicons name="close-circle" size={18} color={t.textMuted} />
              </Pressable>
            </View>
          ))}
          <Pressable onPress={addIdentifier} style={[styles.dashed, { borderColor: t.border }]}>
            <Ionicons name="flag-outline" size={18} color={Brand.coralDeep} />
            <Text style={{ color: Brand.coralDeep, fontFamily: Font.bodyBold, fontSize: 14 }}>Add number, UPI ID or link</Text>
          </Pressable>
          <View style={[styles.identRow, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={{ color: t.textMuted, fontFamily: Font.bodyBold, fontSize: 13, width: 80 }}>Money lost</Text>
            <Text style={{ color: t.text, fontFamily: Font.bodyBold, fontSize: 16 }}>₹</Text>
            <TextInput value={amount} onChangeText={setAmount} placeholder="0 if you stopped in time" placeholderTextColor="#8A91B4" keyboardType="numeric" style={{ flex: 1, color: t.text, fontFamily: Font.body, fontSize: 15, paddingVertical: 11 }} />
          </View>
        </Step>

        <View style={[styles.notice, { backgroundColor: Brand.mint }]}>
          <Ionicons name="call" size={18} color={Brand.leaf} />
          <Text style={{ color: Brand.ink, flex: 1, fontFamily: Font.body, fontSize: 13, lineHeight: 18 }}>
            Lost money? Call <Text style={{ fontFamily: Font.bodyBold }}>1930</Text> right away or report at cybercrime.gov.in.
          </Text>
        </View>
        <Button title={posting ? 'Sharing…' : 'Raise the flag'} icon="flag" onPress={submit} disabled={!canPost} loading={posting} style={{ marginHorizontal: 16, marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingBottom: 14 },
  kicker: { color: Brand.coralDeep, fontFamily: Font.bodyBold, fontSize: 12, letterSpacing: 1.2 },
  big: { color: Brand.ink, fontFamily: Font.head, fontSize: 34, lineHeight: 40 },
  step: { marginHorizontal: 16, marginBottom: 12, padding: 16, borderRadius: Radius.xl, borderWidth: StyleSheet.hairlineWidth, gap: 12 },
  stepHead: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  stepNum: { width: 32, height: 32, borderRadius: 11, backgroundColor: Brand.sky, alignItems: 'center', justifyContent: 'center' },
  input: { backgroundColor: '#F5F9FD', borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 12, color: Brand.ink, fontFamily: Font.body, fontSize: 16, lineHeight: 22 },
  titleInput: { fontFamily: Font.headSemi, fontSize: 18 },
  voice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: Radius.lg },
  mic: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  hint: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderRadius: Radius.md },
  addTile: { width: 92, height: 112, borderRadius: Radius.lg, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: Brand.blush },
  thumb: { width: 92, height: 112, borderRadius: Radius.lg },
  remove: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  identRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: Radius.md, borderWidth: StyleSheet.hairlineWidth },
  dashed: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: Radius.md, borderWidth: 1.5, borderStyle: 'dashed' },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 4, padding: 14, borderRadius: Radius.lg },
});
