import { router } from 'expo-router';
import { Alert, Linking, Share, View } from 'react-native';

import { ProfileButton, ProfileView } from '@/components/profile-view';
import { useSheet } from '@/components/sheet';
import { Band, Button, Empty, IconButton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { setThemeMode, TAB_SPACE, useTheme, useThemeMode, type ThemeMode } from '@/lib/theme';

const MODES: Record<ThemeMode, string> = { system: 'Same as phone', light: 'Light', dark: 'Dark' };

export default function Me() {
  const t = useTheme();
  const mode = useThemeMode();
  const sheet = useSheet();
  const { user, signOut } = useAuth();

  const appearance = {
    label: `Appearance: ${MODES[mode]}`,
    onPress: () =>
      sheet({
        title: 'Appearance',
        options: (Object.keys(MODES) as ThemeMode[]).map((m) => ({ label: MODES[m], selected: m === mode, onPress: () => setThemeMode(m) })),
      }),
  };
  const guestMenu = () => sheet({ options: [appearance, { label: 'Server', onPress: () => router.push('/server') }] });

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <Band title="Profile" right={<IconButton name="settings-outline" label="Settings" onPress={guestMenu} />} />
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
        appearance,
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

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Band title="Profile" right={<IconButton name="settings-outline" label="Settings" onPress={menu} />} />
      <ProfileView
        key={user.username}
        username={user.username}
        topBar={<View style={{ height: 16 }} />}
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
