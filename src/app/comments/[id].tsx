import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { Font, Radius, useTheme, themed } from '@/lib/theme';
import type { Comment } from '@/lib/types';

const QUICK = ['Stay safe', 'Thanks for sharing', 'Same happened to me', 'Call 1930'];

export default function Comments() {
  const t = useTheme();
  const styles = useStyles();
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
      Alert.alert('Could not post reply', e.message);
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
                <Text style={{ color: t.text, fontSize: 13, fontFamily: Font.body }}>
                  <Text style={{ fontFamily: Font.bodyBold }}>{item.author.username}</Text>
                  <Text style={{ color: t.textMuted }}>  {timeAgo(item.created_at)}</Text>
                </Text>
                <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, marginTop: 2, fontFamily: Font.body }}>{item.body}</Text>
              </View>
            </View>
          )}
          ListEmptyComponent={<Empty icon="chatbubbles-outline" title="No replies yet" body="Share advice or kind words for the person who posted." />}
        />
      )}
      <View style={[styles.quick, { borderTopColor: t.border }]}>
        {QUICK.map((e) => (
          <Pressable key={e} onPress={() => setBody((b) => (b ? b + ' ' : '') + e)} hitSlop={6}>
            <Text style={{ fontSize: 13, color: t.text, fontFamily: Font.bodyMedium, backgroundColor: t.bg, borderWidth: 1, borderColor: t.border, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, overflow: 'hidden' }}>{e}</Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Avatar uri={user?.avatar_url} name={user?.username ?? '?'} size={36} />
        <View style={[styles.input, { borderColor: t.border }]}>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={user ? 'Write a reply…' : 'Log in to reply'}
            placeholderTextColor={t.textMuted}
            style={{ flex: 1, color: t.text, fontSize: 15, maxHeight: 100, paddingVertical: 10, fontFamily: Font.body }}
            multiline
            onFocus={() => !user && requireAuth()}
          />
          {body.trim().length > 0 && (
            <Pressable onPress={send} disabled={sending}>
              <Text style={{ color: t.text, fontFamily: Font.bodyBold, opacity: sending ? 0.5 : 1 }}>Post</Text>
            </Pressable>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = themed((t) => ({
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 4 },
  input: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: t.bg, borderWidth: 1.5, borderRadius: Radius.xl, paddingHorizontal: 14, gap: 8 },
}));
