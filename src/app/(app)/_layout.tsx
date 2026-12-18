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
      <Stack.Screen name="dashboard" options={{ title: 'My Dashboard' }} />
      <Stack.Screen name="guide/[sectionId]" options={{ title: 'Guide' }} />
      <Stack.Screen name="daily-tracking" options={{ title: 'Daily Tracking' }} />
      <Stack.Screen name="progress" options={{ title: 'My Progress' }} />
      <Stack.Screen name="profile" options={{ title: 'My Profile' }} />
    </Stack>
  );
}
