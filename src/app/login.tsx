import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Field } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

export default function Login() {
  const t = useTheme();
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await api.login(identifier.trim(), password);
      await signIn(r.token, r.user);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Image source={t.dark ? require('@/assets/images/logo-on-dark.png') : require('@/assets/images/logo-on-light.png')} style={styles.logo} contentFit="contain" />
        <Text style={{ color: t.textMuted, textAlign: 'center', fontSize: 15, marginBottom: 18 }}>
          Real scam stories, shared so you never become the next one.
        </Text>
        <Field placeholder="User ID or email" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" />
        <View>
          <Field placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry={!show} autoComplete="password" textContentType="password" onSubmitEditing={submit} />
          <Pressable onPress={() => setShow(!show)} style={styles.show} hitSlop={8}>
            <Text style={{ color: t.text, fontWeight: '600' }}>{show ? 'Hide' : 'Show'}</Text>
          </Pressable>
        </View>
        {error && <Text style={{ color: t.danger, textAlign: 'center' }}>{error}</Text>}
        <Button title="Log in" onPress={submit} loading={loading} disabled={!identifier || password.length < 1} style={{ marginTop: 6 }} />
        <View style={styles.or}>
          <View style={[styles.line, { backgroundColor: t.border }]} />
          <Text style={{ color: t.textMuted, fontWeight: '600', fontSize: 13 }}>OR</Text>
          <View style={[styles.line, { backgroundColor: t.border }]} />
        </View>
        <Button title="Create new account" variant="secondary" onPress={() => router.replace('/register')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 },
  logo: { width: 220, height: 70, alignSelf: 'center', marginBottom: 4 },
  show: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 10 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
});
