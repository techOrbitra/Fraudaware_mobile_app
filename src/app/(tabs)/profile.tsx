import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Linking, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileButton, ProfileView } from '@/components/profile-view';
import { useSheet } from '@/components/sheet';
import { Button, Empty, IconButton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

export default function Profile() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const sheet = useSheet();
  const { user, signOut } = useAuth();

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top, justifyContent: 'center' }}>
        <Empty
          icon="person-circle-outline"
          title="Your FraudAware profile"
          body="Sign in to share stories, save warnings and help others spot scams."
          action={
            <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 8 }}>
              <Button title="Sign in" onPress={() => router.push('/login')} />
              <Button title="Create account" variant="secondary" onPress={() => router.push('/register')} />
            </View>
          }
        />
      </View>
    );
  }

  const menu = () =>
    sheet({
      options: [
        { label: 'Saved', onPress: () => router.push('/saved') },
        { label: 'Report a fraud to police (1930)', onPress: () => Linking.openURL('tel:1930') },
        { label: 'Open cybercrime.gov.in', onPress: () => Linking.openURL('https://cybercrime.gov.in') },
        {
          label: 'Log out',
          destructive: true,
          onPress: () => Alert.alert('Log out?', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Log out', style: 'destructive', onPress: signOut }]),
        },
      ],
    });

  const topBar = (
    <View style={styles.bar}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Ionicons name="lock-closed-outline" size={16} color={t.text} />
        <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }}>{user.username}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 18 }}>
        <IconButton name="add-circle-outline" label="New story" onPress={() => router.push('/create')} />
        <IconButton name="menu" label="Menu" onPress={menu} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <ProfileView
        key={user.username}
        username={user.username}
        topBar={topBar}
        actions={
          <>
            <ProfileButton title="Saved" icon="bookmark-outline" onPress={() => router.push('/saved')} />
            <ProfileButton title="Share profile" onPress={() => Share.share({ message: `Follow ${user.username} on FraudAware to learn how to spot scams.` })} />
            <ProfileButton icon="person-add-outline" onPress={() => Share.share({ message: 'Join me on FraudAware: real scam stories that help you stay safe.' })} />
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 50 },
});
