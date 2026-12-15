import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Field } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Font, useIsDark, useTheme } from '@/lib/theme';

export default function Login() {
  const t = useTheme();
  const dark = useIsDark();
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
        <Image source={dark ? require('@/assets/images/logo-on-dark.png') : require('@/assets/images/logo-on-light.png')} style={styles.logo} contentFit="contain" />
        <Text style={{ color: t.text, textAlign: 'center', fontSize: 22, fontFamily: Font.head, letterSpacing: -0.4, marginTop: 8 }}>Sign in</Text>
        <Text style={{ color: t.textMuted, textAlign: 'center', fontSize: 14, lineHeight: 20, marginBottom: 14, fontFamily: Font.body }}>
          Verified scam reports from people across India.
        </Text>
        <Field placeholder="User ID or email" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" />
        <View>
          <Field placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry={!show} autoComplete="password" textContentType="password" onSubmitEditing={submit} />
          <Pressable onPress={() => setShow(!show)} style={styles.show} hitSlop={8}>
            <Text style={{ color: t.link, fontFamily: Font.bodyBold }}>{show ? 'Hide' : 'Show'}</Text>
          </Pressable>
        </View>
        {error && <Text style={{ color: t.danger, textAlign: 'center', fontFamily: Font.bodyMedium }}>{error}</Text>}
        <Button title="Sign in" onPress={submit} loading={loading} disabled={!identifier || password.length < 1} style={{ marginTop: 6 }} />
        <View style={styles.or}>
          <View style={[styles.line, { backgroundColor: t.border }]} />
          <Text style={{ color: t.textMuted, fontFamily: Font.bodyBold, fontSize: 13 }}>OR</Text>
          <View style={[styles.line, { backgroundColor: t.border }]} />
        </View>
        <Button title="Create new account" variant="secondary" onPress={() => router.replace('/register')} />
        <Button title="Server settings" variant="ghost" icon="cloud-outline" onPress={() => router.push('/server')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 },
  logo: { width: 180, height: 42, alignSelf: 'center' },
  show: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 10 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
});
