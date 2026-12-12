import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { Radius, useTheme } from '@/lib/theme';
import type { Comment } from '@/lib/types';

const QUICK = ['🙏', '⚠️', '😡', '😢', '👏', '🚩'];

export default function Comments() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, requireAuth } = useAuth();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.comments(id).then((r) => setComments(r.comments)).catch(() => setComments([]));
  }, [id]);

  const send = async () => {
    if (!requireAuth() || !body.trim()) return;
    setSending(true);
    try {
      const r = await api.addComment(id, body.trim());
      setComments((c) => [...(c ?? []), r.comment]);
      setBody('');
    } catch (e: any) {
      Alert.alert('Could not post comment', e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={60}>
      {comments === null ? (
        <Loading />
      ) : (
        <FlatList
          data={comments}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={{ paddingVertical: 8 }}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Pressable onPress={() => router.push(`/user/${item.author.username}`)}>
                <Avatar uri={item.author.avatar_url} name={item.author.username} size={34} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 13 }}>
                  <Text style={{ fontWeight: '700' }}>{item.author.username}</Text>
                  <Text style={{ color: t.textMuted }}>  {timeAgo(item.created_at)}</Text>
                </Text>
                <Text style={{ color: t.text, fontSize: 14, lineHeight: 19, marginTop: 2 }}>{item.body}</Text>
              </View>
            </View>
          )}
          ListEmptyComponent={<Empty icon="chatbubbles-outline" title="No comments yet" body="Share advice or support for the person who posted." />}
        />
      )}
      <View style={[styles.quick, { borderTopColor: t.border }]}>
        {QUICK.map((e) => (
          <Pressable key={e} onPress={() => setBody((b) => b + e)} hitSlop={6}>
            <Text style={{ fontSize: 24 }}>{e}</Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Avatar uri={user?.avatar_url} name={user?.username ?? '?'} size={36} />
        <View style={[styles.input, { borderColor: t.border }]}>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={user ? 'Add a comment…' : 'Log in to comment'}
            placeholderTextColor={t.textMuted}
            style={{ flex: 1, color: t.text, fontSize: 15, maxHeight: 100, paddingVertical: 8 }}
            multiline
            onFocus={() => !user && requireAuth()}
          />
          {body.trim().length > 0 && (
            <Pressable onPress={send} disabled={sending}>
              <Text style={{ color: '#3897F0', fontWeight: '700', opacity: sending ? 0.5 : 1 }}>Post</Text>
            </Pressable>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  quick: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 4 },
  input: { flex: 1, flexDirection: 'row', alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.xl, paddingHorizontal: 14, gap: 8 },
});
