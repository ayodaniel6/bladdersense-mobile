import { Stack } from 'expo-router';

import { AppHeader } from '@/components/app-header';
import { colors } from '@/theme/tokens';

// Screens that need a signed-in user (guarded in the root layout).
export default function SignedInLayout() {
  return (
    <Stack
      screenOptions={{
        header: (props) => <AppHeader {...props} />,
        contentStyle: { backgroundColor: colors.bg },
      }}>
      <Stack.Screen name="dashboard" options={{ title: 'Bladder Health Guide' }} />
      <Stack.Screen name="profile" options={{ title: 'My Profile' }} />
    </Stack>
  );
}
