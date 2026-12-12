import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Field } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Brand, Font, useTheme } from '@/lib/theme';

export default function Register() {
  const t = useTheme();
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!r.canceled) setAvatar(r.assets[0]);
  };

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('username', username.trim().toLowerCase());
      form.append('email', email.trim());
      form.append('phone', phone.trim());
      form.append('password', password);
      if (avatar) form.append('avatar', { uri: avatar.uri, name: avatar.fileName ?? 'avatar.jpg', type: avatar.mimeType ?? 'image/jpeg' } as any);
      const r = await api.register(form);
      await signIn(r.token, r.user);
      router.dismissTo('/');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const validUser = /^[a-z0-9_.]{3,30}$/.test(username.trim().toLowerCase());

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Pressable onPress={pick} style={{ alignSelf: 'center', marginBottom: 8 }}>
          <Avatar uri={avatar?.uri} name={username || '+'} size={96} />
          <View style={[styles.cam, { backgroundColor: Brand.coralDeep, borderColor: t.bg }]}>
            <Ionicons name="camera" size={14} color="#fff" />
          </View>
        </Pressable>
        <Field icon="at" placeholder="User ID (e.g. riya.safe)" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} />
        {username.length > 0 && !validUser && <Text style={{ color: t.textMuted, fontSize: 12, fontFamily: Font.body }}>3 to 30 characters: lowercase letters, numbers, _ or .</Text>}
        <Field icon="mail-outline" placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <Field icon="call-outline" placeholder="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" />
        <Field icon="lock-closed-outline" placeholder="Password (8+ characters)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
        <Text style={{ color: t.textMuted, fontSize: 13, textAlign: 'center', fontFamily: Font.body }}>Your email and phone are never shown to anyone.</Text>
        {error && <Text style={{ color: t.danger, textAlign: 'center', fontFamily: Font.bodyMedium }}>{error}</Text>}
        <Button title="Join FraudAware" onPress={submit} loading={loading} disabled={!validUser || !email || !phone || password.length < 8} />
        <Pressable onPress={() => router.replace('/login')} style={{ alignSelf: 'center', padding: 8 }}>
          <Text style={{ color: t.textMuted, fontFamily: Font.body }}>Have an account? <Text style={{ color: t.link, fontFamily: Font.bodyBold }}>Log in</Text></Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, padding: 24, gap: 12 },
  cam: { position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});
