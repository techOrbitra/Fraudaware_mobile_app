import { Stack, useLocalSearchParams } from 'expo-router';
import { Share, View } from 'react-native';

import { ProfileButton, ProfileView } from '@/components/profile-view';
import { useTheme } from '@/lib/theme';

export default function UserScreen() {
  const t = useTheme();
  const { username } = useLocalSearchParams<{ username: string }>();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: 8 }}>
      <Stack.Screen options={{ title: '' }} />
      <ProfileView
        username={username}
        actions={<ProfileButton title="Share profile" icon="share-social-outline" onPress={() => Share.share({ message: `See ${username}'s scam stories on FraudAware.` })} />}
      />
    </View>
  );
}
