import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { AuthProvider, useAuth } from '@/lib/auth';
import { TextSizeProvider } from '@/theme/text-size';
import { colors } from '@/theme/tokens';

// Keep the splash screen up until the stored session has been read, so a
// returning user goes straight in without a flash of the sign-in screen.
SplashScreen.preventAutoHideAsync();

function RootStack() {
  const { ready, user } = useAuth();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack
      screenOptions={{
        header: (props) => <AppHeader {...props} />,
        contentStyle: { backgroundColor: colors.bg },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="signin" options={{ title: 'Sign In' }} />
      <Stack.Screen name="register" options={{ title: 'Register' }} />
      <Stack.Screen name="verify-registration" options={{ title: 'Verify Your Email' }} />
      <Stack.Screen name="privacy" options={{ title: 'Privacy Policy' }} />
      <Stack.Screen name="delete-account" options={{ title: 'Delete Account' }} />

      {/* Signed-in area: unreachable without a session. */}
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <TextSizeProvider>
        <AuthProvider>
          <StatusBar style="light" />
          <RootStack />
        </AuthProvider>
      </TextSizeProvider>
    </SafeAreaProvider>
  );
}
