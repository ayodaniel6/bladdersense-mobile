import { Redirect } from 'expo-router';

import { useAuth } from '@/lib/auth';

/*
 * TEMPORARY entry point until Landing is migrated (worklist item 4):
 * returning users go straight to the dashboard, everyone else to sign in.
 */
export default function Index() {
  const { user } = useAuth();
  return <Redirect href={user ? '/dashboard' : '/signin'} />;
}
