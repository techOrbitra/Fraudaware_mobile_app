import { router } from 'expo-router';
import { Alert, Linking, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileButton, ProfileView } from '@/components/profile-view';
import { useSheet } from '@/components/sheet';
import { Button, Empty, IconButton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { Brand, Font, TAB_SPACE, useTheme } from '@/lib/theme';

export default function Me() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const sheet = useSheet();
  const { user, signOut } = useAuth();

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top, justifyContent: 'center' }}>
        <Empty
          icon="person-circle-outline"
          title="Join FraudAware"
          body="Share stories, save warnings and see how many people your stories helped."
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
        { label: 'Saved stories', onPress: () => router.push('/saved') },
        { label: 'Server', onPress: () => router.push('/server') },
        { label: 'Call cyber helpline 1930', onPress: () => Linking.openURL('tel:1930') },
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
      <Text style={{ color: Brand.ink, fontFamily: Font.head, fontSize: 26, letterSpacing: -0.5 }}>Profile</Text>
      <IconButton name="settings-outline" label="Settings" onPress={menu} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 6 }}>
      <ProfileView
        key={user.username}
        username={user.username}
        topBar={topBar}
        bottomSpace={TAB_SPACE}
        isMe
        actions={
          <>
            <ProfileButton title="Saved" icon="bookmark-outline" onPress={() => router.push('/saved')} />
            <ProfileButton title="Invite" icon="person-add-outline" onPress={() => Share.share({ message: 'FraudAware: check phone numbers, UPI IDs and links against real scam reports before you pay.' })} />
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12 },
});
